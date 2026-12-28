<script>
  import { onMount, onDestroy, tick } from 'svelte'
  import { app, queue, toast } from '../../lib/app.svelte.js'
  import { api, get } from '../../lib/tauri.js'
  import { go, enc } from '../../lib/router.svelte.js'
  import { ago, tutorHtml } from '../../lib/format.js'
  import * as L from '../../lib/learner.js'
  import { solve } from '../../lib/maths.js'
  import { canListen, canSpeak, listen, speak, stopSpeaking, looksSwahili } from '../../lib/voice.js'
  import { shrinkPhoto } from '../../lib/photo.js'
  import Icon from '../../components/Icon.svelte'
  import Modal from '../../components/Modal.svelte'
  import VoiceSettings from '../../components/VoiceSettings.svelte'
  import TopBar from '../../components/TopBar.svelte'
  import Mwalimu from '../../components/Mwalimu.svelte'
  import Loading from '../../components/Loading.svelte'
  import ErrorBox from '../../components/ErrorBox.svelte'
  import { t } from '../../lib/i18n.js'

  let { params } = $props()
  let lesson = $state(null)
  let conversation = $state(params.conversation || null)
  let messages = $state([])
  let past = $state(null)
  let text = $state(params.ask || '')
  let busy = $state(false)
  let waited = $state(0)
  let draft = $state('')
  let photo = $state(null)
  let picker
  let error = $state(null)
  let quota = $state(null)
  let loading = $state(true)
  let showModes = $state(false)
  let mode = $state(['hint', 'steps', 'simple', 'quiz', 'check', 'kiswahili'].includes(params.mode) ? params.mode : null)
  let listening = $state(false)
  let speaking = $state(null)
  let readAloud = $state(load('cbc:tutor:read_aloud') === '1')
  let lang = $state(load('cbc:tutor:voice_lang') || 'en-KE')
  let voiceOpen = $state(false)
  let feed
  let box
  let timer
  let stopListening = null
  let spokenQuestion = false

  function load(key) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  function keep(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* private window: the setting lasts this visit */
    }
  }

  const firstName = $derived(app.session?.profile?.learner?.first_name || '')

  // How Mwalimu answers the next question: one at a time, and it stays on until changed.
  const modes = [
    ['hint', '💡', 'Just a hint'],
    ['steps', '🪜', 'Step by step'],
    ['simple', '🧒🏾', 'Simpler'],
    ['quiz', '❓', 'Quiz me'],
    ['check', '✅', 'Check my work'],
    ['kiswahili', '🇰🇪', 'Kiswahili'],
  ]

  const ideas = $derived(
    lesson
      ? [
          ['📖', 'Explain this lesson simply', 'simple'],
          ['🏡', 'Give me an example from home', null],
          ['❓', 'Ask me questions to check I understand', 'quiz'],
          ['🇰🇪', 'Nieleze somo hili kwa Kiswahili', 'kiswahili'],
        ]
      : [
          ['🔢', 'Help me understand fractions', 'steps'],
          ['🌱', 'Why do plants need sunlight?', null],
          ['✍🏾', 'Help me plan a composition about my county', 'hint'],
          ['🇰🇪', 'Nieleze maana ya methali "Haraka haraka haina baraka"', 'kiswahili'],
        ],
  )

  // After an answer: the next step a good tutor would offer.
  const followUps = [
    ['Explain it more simply', 'simple'],
    ['Give me a practice question', 'quiz'],
    ['Show me step by step', 'steps'],
    ['Nieleze kwa Kiswahili', 'kiswahili'],
  ]

  onMount(async () => {
    if (params.lesson) lesson = await L.one('lesson', params.lesson)
    quota = (await L.status()).ai_quota
    try {
      if (conversation) {
        const rows = await get('tutor.conversation', { conversation })
        messages = rows.flatMap((r) => [
          { me: true, text: r.question },
          { me: false, text: r.answer, interaction: r.interaction, feedback: r.feedback },
        ])
      }
    } catch (e) {
      error = e
    }
    loading = false
    scroll()
    if (text) {
      // A question handed over from a quiz or lesson: show all of it, ready to send or edit.
      await tick()
      grow()
      box?.focus()
    }
    // Earlier chats: the welcome screen on phones, the side panel on wide screens.
    if (!lesson) {
      get('tutor.conversations', { limit: 20 }, { cache: 'tutor:conversations' })
        .then((r) => (past = r))
        .catch(() => {})
    }
  })

  onDestroy(() => {
    clearInterval(timer)
    stopListening?.()
    stopSpeaking()
  })

  /** To the newest message: its end while waiting, its start once there is an answer to read. */
  async function scroll(block = 'end') {
    await tick()
    feed?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block })
  }

  function grow() {
    if (!box) return
    box.style.height = 'auto'
    box.style.height = Math.min(box.scrollHeight, 160) + 'px'
  }

  async function pickPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      photo = await shrinkPhoto(file)
      box?.focus()
    } catch (err) {
      toast(err.message || 'That photo could not be used.', 'error')
    }
  }

  async function send(message = text, style = mode) {
    message = message.trim()
    const sentPhoto = photo
    if ((!message && !sentPhoto) || busy) return
    if (sentPhoto && !app.online) {
      toast('Photos need the internet. Type the question to work out sums offline.', 'error')
      return
    }
    photo = null
    stopListening?.()
    stopSpeaking()
    text = ''
    error = null
    await tick()
    grow()
    const spoken = spokenQuestion
    spokenQuestion = false
    messages.push({ me: true, text: message, mode: style, photo: sentPhoto?.preview })
    // Sums are worked out on the device: instant, offline, and no tutor question used.
    const sum = sentPhoto ? null : solve(message)
    if (sum) {
      messages.push({ me: false, text: sum.markdown, local: true })
      scroll('start')
      return
    }
    if (!app.online) {
      messages.push({ me: false, text: 'I need the internet to answer that. I can still work out sums offline, like **3/4 + 1/2** or **25% of 200**.', local: true })
      scroll()
      return
    }
    busy = true
    waited = 0
    timer = setInterval(() => waited++, 1000)
    scroll()
    const styles = [style, spoken && readAloud ? 'voice' : null].filter(Boolean).join(',')
    // The answer appears as it is written: the server keeps the text so far, and we ask for it
    // twice a second until the full answer comes back.
    const stream = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())).slice(0, 36)
    draft = ''
    let polling = true
    let answered = false
    const poll = async () => {
      while (polling) {
        await new Promise((r) => setTimeout(r, 500))
        if (!polling) break
        try {
          const part = await get('tutor.partial', { stream })
          if (polling && part?.text && part.text.length > draft.length) {
            // Settle on the start of the answer, then leave the page still for reading.
            const starting = !draft
            draft = part.text
            if (starting) scroll('start')
          }
        } catch {
          /* the full answer still comes back from ask */
        }
      }
    }
    poll()
    try {
      const res = await api('tutor.ask', {
        message,
        conversation,
        lesson: lesson?.name || null,
        assignment: params.assignment || null,
        style: styles || null,
        stream,
        image: sentPhoto?.dataUrl || null,
      })
      polling = false
      conversation = res.conversation
      quota = res.quota
      const reply = { me: false, text: res.answer, interaction: res.interaction }
      const shown = !!draft
      messages.push(reply)
      answered = true
      if (!shown) scroll('start')
      if (readAloud) say(messages[messages.length - 1])
    } catch (e) {
      error = e
      messages.pop()
      text = message
      photo = sentPhoto
    } finally {
      polling = false
      draft = ''
      busy = false
      clearInterval(timer)
      if (!answered) scroll()
    }
  }

  async function say(m) {
    if (speaking === m) {
      stopSpeaking()
      speaking = null
      return
    }
    speaking = m
    await speak(m.text, {
      lang: looksSwahili(m.text) ? 'sw-KE' : 'en-KE',
      natural: m.interaction && app.online ? (part) => api('tutor.speech', { interaction: m.interaction, part }) : null,
    })
    if (speaking === m) speaking = null
  }

  function mic() {
    if (listening) {
      stopListening?.()
      return
    }
    stopSpeaking()
    const before = text ? text.trim() + ' ' : ''
    listening = true
    stopListening = listen({
      lang,
      onText: (heard) => {
        text = before + heard
        grow()
      },
      onEnd: () => {
        listening = false
        stopListening = null
        // A spoken question goes straight away, as in a conversation.
        if (text.trim() && text.trim() !== before.trim()) {
          spokenQuestion = true
          send()
        }
      },
      onError: (message) => {
        listening = false
        toast(message, 'error')
      },
    })
  }

  function toggleRead() {
    readAloud = !readAloud
    keep('cbc:tutor:read_aloud', readAloud ? '1' : '0')
    if (!readAloud) stopSpeaking()
  }

  function pickLang(tag) {
    lang = tag
    keep('cbc:tutor:voice_lang', lang)
  }

  async function copy(m) {
    try {
      await navigator.clipboard.writeText(m.text)
      toast('Copied', 'ok')
    } catch {
      toast('Could not copy on this device.', 'error')
    }
  }

  async function rate(m, helpful) {
    m.feedback = helpful ? 'Helpful' : 'Not helpful'
    await queue('ai_feedback', { interaction: m.interaction, helpful: helpful ? 1 : 0 })
  }

  function onkey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  function newChat() {
    stopSpeaking()
    go(lesson ? `/tutor?lesson=${enc(lesson.name)}&new=${Date.now()}` : `/tutor?new=${Date.now()}`)
  }

  const thinking = $derived(
    t(waited < 4 ? 'Mwalimu is thinking' : waited < 10 ? 'Working it out carefully' : 'Almost there, thanks for waiting'),
  )
  const last = $derived(messages[messages.length - 1])
  const quotaPercent = $derived(quota?.limit ? Math.max(0, Math.min(100, ((quota.remaining ?? 0) / quota.limit) * 100)) : 100)
</script>

<TopBar title={lesson ? lesson.title : 'Mwalimu'} backTo={lesson ? '/lesson/' + enc(lesson.name) : null}>
  {#if canSpeak}
    <button class="icon-btn" class:lit={readAloud} title={t("Mwalimu's voice")} aria-label={t("Mwalimu's voice")} onclick={() => (voiceOpen = true)}><Icon name={readAloud ? 'sound' : 'mute'} /></button>
  {/if}
  {#if conversation || messages.length}
    <button class="btn sm ghost" onclick={newChat}><Icon name="plus" size={18} />{t('New chat')}</button>
  {/if}
</TopBar>

<div class="tutor">
  <section class="tutor-chat">
    {#if lesson}
      <!-- What Mwalimu is focused on, so the learner knows why answers stay on this lesson. -->
      <div class="context-chip">
        <span>📌 {t('Talking about')} <b>{lesson.title}</b></span>
        <a href={`#/lesson/${enc(lesson.name)}`} class="small">{t('Open lesson')}</a>
        <a href={`#/tutor?new=${Date.now()}`} class="small muted" aria-label="Talk about anything"><Icon name="close" size={18} /></a>
      </div>
    {/if}
    {#if !app.online}
      <div class="banner info">📶 You are offline. Mwalimu can still work out sums; other questions need the internet.</div>
    {/if}

    {#if loading}
      <Loading />
    {:else if !messages.length}
      <div class="tutor-hello">
        <div class="mwalimu-face"><Mwalimu size={62} mood="happy" /></div>
        <div>
          <h2>Hujambo{firstName ? `, ${firstName}` : ''}! I'm Mwalimu</h2>
          <p class="muted">Ask me about any lesson. I'll help you think it through, one step at a time{canListen ? ', and you can talk to me too' : ''}.</p>
        </div>
      </div>
      <div class="ideas">
        {#each ideas as [icon, idea, style]}
          <button class="idea" onclick={() => send(lesson && !style ? `${idea} (lesson: ${lesson.title})` : idea, style)} disabled={!app.online || busy}>
            <span class="idea-icon">{icon}</span><span>{idea}</span>
          </button>
        {/each}
      </div>
      {#if past?.data?.length}
        <div class="section show-narrow"><h2>Earlier chats</h2></div>
        <div class="show-narrow">
          {#each past.data.slice(0, 5) as c}
            <a class="past" href={`#/tutor?conversation=${enc(c.conversation)}`}>
              <span class="past-dot">💬</span>
              <span class="grow"><b>{c.topic || 'Chat'}</b><small>{c.messages} {c.messages === 1 ? 'message' : 'messages'} · {ago(c.last)}</small></span>
              <span class="muted">›</span>
            </a>
          {/each}
        </div>
      {/if}
    {/if}

    <div class="feed" bind:this={feed} aria-live="polite">
      {#each messages as m}
        <div class="msg {m.me ? 'me' : 'ai'}">
          {#if !m.me}<div class="msg-face"><Mwalimu size={32} mood={speaking === m ? 'talk' : 'calm'} /></div>{/if}
          <div class="bubble {m.me ? 'me' : 'ai'}">
            {#if m.me}
              {#if m.mode}<span class="mode-tag">{modes.find((x) => x[0] === m.mode)?.[2]}</span>{/if}
              {#if m.photo}<img class="sent-photo" src={m.photo} alt="What you sent" />{/if}
              {m.text}
            {:else}
              <div class="prose">{@html tutorHtml(m.text)}</div>
              {#if m.local}<div class="small muted" style="margin-top: 4px">🧮 Worked out on your device</div>{/if}
              <div class="msg-tools">
                {#if canSpeak}
                  <button class="tool listen" class:on={speaking === m} onclick={() => say(m)}><Icon name={speaking === m ? 'stop' : 'sound'} size={18} />{t(speaking === m ? 'Stop reading' : 'Listen')}</button>
                {/if}
                <button class="tool" onclick={() => copy(m)}><Icon name="copy" size={17} />{t('Copy')}</button>
                {#if m.interaction}
                  {#if m.feedback}<span class="small muted">Thanks!</span>{:else}
                    <button class="tool" aria-label="Helpful" onclick={() => rate(m, true)}>👍</button>
                    <button class="tool" aria-label="Not helpful" onclick={() => rate(m, false)}>👎</button>
                  {/if}
                {/if}
              </div>
            {/if}
          </div>
        </div>
      {/each}
      {#if busy}
        <div class="msg ai">
          <div class="msg-face"><Mwalimu size={32} mood="think" /></div>
          {#if draft}
            <div class="bubble ai"><div class="prose">{@html tutorHtml(draft)}</div><span class="caret" aria-hidden="true"></span></div>
          {:else}
            <div class="bubble ai thinking"><span class="dots"><i></i><i></i><i></i></span> {thinking}{waited > 2 ? ` · ${waited}s` : '…'}</div>
          {/if}
        </div>
      {/if}
    </div>

    {#if last && !last.me && !busy && !last.local && app.online}
      <div class="chips" aria-label="Ask next">
        {#each followUps as [label, style]}
          <button class="chip-btn" onclick={() => send(t(label), style)}>{t(label)}</button>
        {/each}
      </div>
    {/if}

    <ErrorBox {error} />

    <div class="composer-wrap">
      <div class="composer-top">
      <button class="modes-toggle" onclick={() => (showModes = !showModes)} aria-expanded={showModes}>
        {mode ? `${modes.find((x) => x[0] === mode)[1]} ${modes.find((x) => x[0] === mode)[2]}` : '💡 ' + t('How should I help?')} <span class="muted turn" class:up={showModes}><Icon name="down" size={16} /></span>
      </button>
      {#if canListen}
        <button class="lang" onclick={() => pickLang(lang === 'en-KE' ? 'sw-KE' : 'en-KE')} aria-label="{t('I speak in')}: {lang === 'en-KE' ? 'English' : 'Kiswahili'}"><Icon name="mic" size={15} />{lang === 'en-KE' ? 'English' : 'Kiswahili'}</button>
      {/if}
      </div>
      <div class="modes" class:open={showModes} role="group" aria-label="How Mwalimu answers">
        {#each modes as [key, icon, label]}
          <button class="mode" class:on={mode === key} aria-pressed={mode === key} onclick={() => { mode = mode === key ? null : key; showModes = false }}>{icon} {t(label)}</button>
        {/each}
      </div>
      {#if photo}
        <div class="photo-chip">
          <img src={photo.preview} alt="Ready to send" />
          <span class="grow small">Photo ready. Add a question, or just send it.</span>
          <button class="tool" onclick={() => (photo = null)} aria-label="Remove photo"><Icon name="close" size={18} /></button>
        </div>
      {/if}
      <div class="composer" class:listening>
        <input bind:this={picker} type="file" accept="image/*" capture="environment" onchange={pickPhoto} hidden />
        <button class="round cam" onclick={() => picker.click()} disabled={busy || !app.online} aria-label="Ask with a photo" title="Ask with a photo"><Icon name="camera" /></button>
        <textarea
          rows="1"
          bind:this={box}
          bind:value={text}
          oninput={grow}
          onkeydown={onkey}
          maxlength="2000"
          placeholder={listening ? 'Listening… speak now' : mode === 'check' ? 'Paste your answer or working…' : t('Ask Mwalimu anything…')}
          aria-label="Your question"
        ></textarea>
        <!-- One button at the end: the mic until there is something to send. -->
        {#if canListen && (listening || (!text.trim() && !photo))}
          <button class="round mic" class:on={listening} onclick={mic} disabled={!app.online || busy} aria-label={listening ? 'Stop listening' : 'Speak your question'}><Icon name={listening ? 'stop' : 'mic'} /></button>
        {:else}
        <button class="round send" onclick={() => send()} disabled={busy || (!text.trim() && !photo)} aria-label="Send"><Icon name="send" /></button>
        {/if}
      </div>
      <div class="composer-foot">
        {#if quota && quota.limit}
          <span class="quota" title="Questions left today"><i style="width: {quotaPercent}%"></i></span>
          <span>{quota.remaining ?? '∞'}/{quota.limit} {t('left today')}</span>
        {/if}
        <span class="grow"></span>
        <span class="hide-sm">Mwalimu can make mistakes. Feeling unsafe? Call Childline Kenya on 116 (free).</span>
        <span class="show-sm">{t('Unsafe? Call 116, free')}</span>
      </div>
    </div>
  </section>

  {#if past?.data?.length}
    <aside class="tutor-side" aria-label="Earlier chats">
      <h3>Earlier chats</h3>
      {#each past.data as c}
        <a class="past" class:on={c.conversation === conversation} href={`#/tutor?conversation=${enc(c.conversation)}`}>
          <span class="grow"><b>{c.topic || 'Chat'}</b><small>{c.messages} {c.messages === 1 ? 'message' : 'messages'} · {ago(c.last)}</small></span>
        </a>
      {/each}
      <p class="small muted" style="margin-top: 14px">Feeling unsafe or upset? Talk to a parent or teacher, or call Childline Kenya on <b>116</b> (free).</p>
    </aside>
  {/if}
</div>

<Modal bind:open={voiceOpen} title={t("Mwalimu's voice")}>
  <div class="stack">
    <label class="row between">
      <b>{t('Read every answer aloud')}</b>
      <input type="checkbox" class="switch" role="switch" checked={readAloud} onchange={toggleRead} />
    </label>
    <VoiceSettings />
    {#if canListen}
      <div class="row between wrap">
        <b>{t('I speak in')}</b>
        <div class="row" style="gap: 6px">
          {#each [['en-KE', 'English'], ['sw-KE', 'Kiswahili']] as [tag, label]}
            <button class="tab" class:on={lang === tag} aria-pressed={lang === tag} onclick={() => pickLang(tag)}>{label}</button>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</Modal>
