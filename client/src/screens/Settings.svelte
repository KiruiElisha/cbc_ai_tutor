<script>
  import { onMount } from 'svelte'
  import { app, refreshState, toast } from '../lib/app.svelte.js'
  import { api, get, call, errorText } from '../lib/tauri.js'
  import { go } from '../lib/router.svelte.js'
  import { ago } from '../lib/format.js'
  import TopBar from '../components/TopBar.svelte'
  import Modal from '../components/Modal.svelte'
  import ParentGate from '../components/ParentGate.svelte'
  import { hasPin, clearPin } from '../lib/parentPin.js'
  import VoiceSettings from '../components/VoiceSettings.svelte'
  import { canSpeak } from '../lib/voice.js'
  import { prefs, setPref } from '../lib/prefs.js'
  import { readsQuestions } from '../lib/young.js'
  import { t, tf } from '../lib/i18n.js'

  let role = $derived(app.session?.role || null)
  let adult = $derived(role === 'Parent' || role === 'Teacher')
  let devices = $state(null)
  let pwOpen = $state(false)
  let pw = $state({ old: '', next: '', again: '' })
  let busy = $state(false)

  async function loadDevices() {
    try {
      devices = await get('auth.devices')
    } catch {
      devices = null
    }
  }
  onMount(() => {
    if (adult) loadDevices()
  })

  async function signOutDevice(d) {
    try {
      await api('auth.sign_out_device', { name: d.name })
      await loadDevices()
    } catch (e) {
      toast(errorText(e), 'error')
    }
  }

  async function changePassword(e) {
    e.preventDefault()
    if (pw.next !== pw.again) return toast('The new passwords do not match.', 'error')
    busy = true
    try {
      const r = await api('auth.change_password', { old_password: pw.old, new_password: pw.next })
      pwOpen = false
      pw = { old: '', next: '', again: '' }
      toast(r.message, 'ok')
      loadDevices()
    } catch (err) {
      toast(errorText(err), 'error')
    } finally {
      busy = false
    }
  }

  let gate = $state(false)

  function backToParent() {
    if (hasPin()) gate = true
    else leave()
  }

  async function leave() {
    try {
      await call('back_to_parent')
      await refreshState()
      go('/', { replace: true })
    } catch (e) {
      toast(errorText(e), 'error')
    }
  }

  let display = $state(prefs())
  function pick(name, value) {
    display = setPref(name, value)
    // Words on screen change on the next screen; reload so every one changes at once.
    if (name === 'lang') location.reload()
  }

  async function logout() {
    if (role === 'Learner' && app.pending && !confirm(tf('{n} item(s) have not been sent yet and will be lost. Sign out anyway?', { n: app.pending }))) return
    busy = true
    try {
      await call('logout')
      clearPin() // signing in again is how a forgotten parent PIN is reset
    } catch {}
    await refreshState()
    busy = false
    go('/', { replace: true })
  }

  async function wipe() {
    if (!confirm(t('Remove all accounts, lessons and unsent work from this device?'))) return
    await call('wipe_device')
    await refreshState()
    go('/', { replace: true })
  }
</script>

<TopBar title={t('Settings')} backTo={role ? null : '/'} />
<div class="page" style="max-width: 720px">
  {#if app.session}
    <div class="card">
      <div class="small muted">{t('Signed in as')}</div>
      <b>{app.session.profile?.learner?.name || app.session.profile?.full_name || app.session.user}</b>
      <div class="small muted">{t(role)}{app.session.profile?.learner?.learner_code ? ' · ' + app.session.profile.learner.learner_code : ''}</div>
      <div class="row wrap" style="margin-top: 12px">
        {#if role === 'Learner' && app.parentWaiting}
          <button class="btn sm" onclick={backToParent}>{t('Back to parent')}</button>
        {/if}
        {#if role === 'Learner'}<a class="btn sm ghost" href="#/sync">{tf('Sync ({n} waiting)', { n: app.pending })}</a>{/if}
        {#if adult}<button class="btn sm ghost" onclick={() => (pwOpen = true)}>Change password</button>{/if}
        <button class="btn sm ghost danger" onclick={logout} disabled={busy}>{t('Sign out')}</button>
      </div>
    </div>
  {/if}

  {#if adult && devices}
    <div class="section"><h2>Signed-in devices</h2></div>
    {#each devices as d}
      <div class="card flat row">
        <div class="grow">
          <b>{d.device_name || d.platform || 'Device'}</b>{#if d.current} <span class="pill ok">This device</span>{/if}
          <div class="small muted">{d.role_type}{d.student ? ' (child)' : ''} · last seen {ago(d.last_seen)}</div>
        </div>
        {#if !d.current}<button class="btn sm ghost" onclick={() => signOutDevice(d)}>Sign out</button>{/if}
      </div>
    {/each}
  {/if}

  <div class="section"><h2>{t('Display')}</h2></div>
  <div class="card flat stack">
    <div class="row between wrap">
      <b>{t('Colours')}</b>
      <div class="row wrap" style="gap: 6px">
        {#each [['auto', 'Like the device'], ['light', 'Light'], ['dark', 'Dark']] as [v, label]}
          <button class="tab" class:on={display.theme === v} onclick={() => pick('theme', v)}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row between wrap">
      <b>{t('Text size')}</b>
      <div class="row wrap" style="gap: 6px">
        {#each [['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']] as [v, label]}
          <button class="tab" class:on={display.text === v} onclick={() => pick('text', v)}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row between wrap">
      <b>Language · Lugha</b>
      <div class="row wrap" style="gap: 6px">
        {#each [['en', 'English'], ['sw', 'Kiswahili']] as [v, label]}
          <button class="tab" class:on={display.lang === v} onclick={() => pick('lang', v)}>{label}</button>
        {/each}
      </div>
    </div>
    {#if canSpeak && role === 'Learner'}
      <VoiceSettings />
      <div class="row between">
        <span id="read-questions"><b>{t('Read questions to me')}</b></span>
        <input type="checkbox" class="switch" role="switch" aria-labelledby="read-questions" checked={readsQuestions()} onchange={(e) => pick('readQuestions', e.currentTarget.checked ? 'on' : 'off')} />
      </div>
    {/if}
    <p class="small muted" style="margin: 0">{t("Kiswahili covers the learner's screens. Lessons and questions stay in the language they were written in, and Mwalimu answers in Kiswahili when asked in Kiswahili.")}</p>
  </div>

  <div class="section"><h2>{t('This device')}</h2></div>
  <div class="card flat">
    <div class="row between wrap">
      <div><b>{t('Remove everything from this device')}</b><div class="small muted">{t('For shared or sold devices.')}</div></div>
      <button class="btn sm ghost danger" onclick={wipe}>{t('Remove')}</button>
    </div>
  </div>
</div>

<Modal bind:open={pwOpen} title="Change password">
  <form onsubmit={changePassword}>
    <label class="field"><span>Current password</span><input type="password" bind:value={pw.old} autocomplete="current-password" required /></label>
    <label class="field"><span>New password (8+ characters)</span><input type="password" bind:value={pw.next} minlength="8" autocomplete="new-password" required /></label>
    <label class="field"><span>New password again</span><input type="password" bind:value={pw.again} autocomplete="new-password" required /></label>
    <p class="small muted">Other devices are signed out.</p>
    <button class="btn block" disabled={busy}>Change password</button>
  </form>
</Modal>

<ParentGate bind:open={gate} mode="check" onpass={leave} />
