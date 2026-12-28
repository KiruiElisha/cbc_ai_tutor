<script>
  import Chapati from '../../components/Chapati.svelte'
  import Icon from '../../components/Icon.svelte'
  import { go } from '../../lib/router.svelte.js'
  import { prefs, setPref } from '../../lib/prefs.js'
  import { t } from '../../lib/i18n.js'

  const swahili = prefs().lang === 'sw'
  function switchLanguage() {
    setPref('lang', swahili ? 'en' : 'sw')
    location.reload()
  }
</script>

<div class="welcome">
  <section class="board">
    <header>
      <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="" width="36" height="36" />
      <b>CBC Tutor</b>
      <button onclick={switchLanguage} lang={swahili ? 'en' : 'sw'}>{swahili ? 'English' : 'Kiswahili'}</button>
    </header>
    <div class="board-body">
      <h1>{t('Karibu! Learn it one piece at a time.')}</h1>
      <Chapati />
    </div>
  </section>

  <main class="start">
    <div class="start-in">
      <h2>{t('Who is signing in?')}</h2>
      <button class="who-learner" onclick={() => go('/learner-login')}>
        <span class="grow"><b>{t('I am a learner')}</b><span>{t('Sign in with your code and PIN')}</span></span>
        <span class="turn"><Icon name="back" /></span>
      </button>
      <div class="adults">
        <button onclick={() => go('/login/parent')}><Icon name="family" size={26} /><b>{t('Parent')}</b><span>{t('Follow progress and manage the plan')}</span></button>
        <button onclick={() => go('/login/teacher')}><Icon name="school" size={26} /><b>{t('Teacher')}</b><span>{t('Set work and record assessments')}</span></button>
      </div>
      <div class="new">
        <p><b>{t('New here?')}</b> {t('A parent opens the account, then adds each child. The trial is free.')}</p>
        <a class="btn soft block" href="#/signup">{t('Create a free parent account')}</a>
      </div>
      <p class="facts">{t('Lessons and quizzes for Grade 1 to 9. Once saved on the phone, they open without internet.')}</p>
    </div>
  </main>
</div>

<style>
  .welcome { min-height: 100vh; min-height: 100dvh; background: var(--bg); color: var(--ink); display: flex; flex-direction: column; }
  .board {
    background: var(--board); color: #fff; padding: calc(14px + var(--safe-top)) 20px 26px; position: relative;
  }
  /* the board's ledge, in the flag's colours */
  .board::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: var(--flag); }
  header { display: flex; align-items: center; gap: 10px; }
  header img { border-radius: 9px; }
  header b { flex: 1; font-size: 1.05rem; }
  header button { background: none; border: 0; color: #fff; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; min-height: 44px; padding: 0 4px; cursor: pointer; }
  .board-body { width: min(440px, 100%); margin: 0 auto; }
  h1 { font: 700 clamp(1.55rem, 7vw, 1.9rem)/1.25 var(--display); margin: 12px 0 18px; text-wrap: balance; }
  .start { flex: 1; padding: 22px 20px calc(28px + var(--safe-bottom)); }
  .start-in { width: min(440px, 100%); margin: 0 auto; }
  h2 { font-size: 1.15rem; margin: 0 0 12px; }
  .who-learner {
    display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; border: 0; border-radius: 18px; cursor: pointer;
    background: var(--btn); color: #fff; padding: 16px 18px; min-height: 76px;
  }
  .who-learner:hover { background: var(--btn-hover); }
  .who-learner b { display: block; font-size: 1.2rem; }
  .turn { transform: scaleX(-1); display: grid; }
  .adults { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
  .adults button {
    display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left; cursor: pointer; padding: 14px; border-radius: 14px;
    background: var(--card); color: var(--ink); border: 1px solid var(--field-line);
  }
  .adults button:hover { border-color: var(--brand); }
  .adults button :global(svg) { color: var(--brand); margin-bottom: 6px; }
  .adults span { font-size: 0.86rem; color: var(--muted); line-height: 1.4; }
  .new { margin-top: 24px; }
  .new p { margin-bottom: 10px; }
  .facts { color: var(--muted); font-size: 0.9rem; margin: 20px 0 0; }
  @media (min-width: 900px) {
    .welcome { flex-direction: row; }
    .board { flex: 1.15; padding: 28px clamp(32px, 5vw, 72px) 48px; display: flex; flex-direction: column; }
    .board-body { width: min(620px, 100%); margin: auto; }
    h1 { font-size: clamp(2.2rem, 3.6vw, 3.2rem); margin-bottom: 36px; }
    .start { display: grid; align-items: center; padding: 40px clamp(28px, 4vw, 64px); }
    h2 { font-size: 1.35rem; }
  }
</style>
