<script>
  import AuthShell from '../../components/AuthShell.svelte'
  import { onMount } from 'svelte'
  import { openUrl } from '@tauri-apps/plugin-opener'
  import { refreshState, toast } from '../../lib/app.svelte.js'
  import { api, call, errorText } from '../../lib/tauri.js'
  import { go } from '../../lib/router.svelte.js'

  let { params } = $props()
  const role = params.role === 'teacher' ? 'Teacher' : 'Parent'

  let login = $state('')
  let password = $state('')
  let busy = $state(false)
  let error = $state('')
  let resetOpen = $state(false)
  let showPassword = $state(false)

  let google = $state(false)
  let codeOpen = $state(false)
  let email = $state('')
  let code = $state('')
  let codeSent = $state(false)
  let needsProfile = $state(false)
  let fullName = $state('')
  let phone = $state('')

  onMount(async () => {
    try {
      const options = await api('signin.options', {}, { method: 'GET', guest: true })
      google = !!options?.google
    } catch {
      google = false
    }
  })

  async function submit(e) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      await call('login', { login, password, role })
      await refreshState()
      go('/', { replace: true })
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }

  async function reset() {
    if (!login.includes('@')) {
      error = 'Type your email address above first.'
      return
    }
    busy = true
    try {
      const res = await api('auth.request_password_reset', { email: login }, { guest: true })
      toast(res.message, 'ok')
      resetOpen = false
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }

  async function sendCode(e) {
    e?.preventDefault()
    busy = true
    error = ''
    try {
      const res = await call('request_email_code', { email, role })
      codeSent = true
      toast(res.message || 'Check your email for the code.', 'ok')
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }

  async function confirmCode(e) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      const res = await call('confirm_email_code', {
        email,
        code,
        role,
        fullName: needsProfile ? fullName : null,
        phone: needsProfile ? phone : null,
      })
      if (res?.needs_profile) {
        needsProfile = true
        return
      }
      await refreshState()
      go('/', { replace: true })
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }

  async function googleSignIn() {
    busy = true
    error = ''
    try {
      const res = await call('google_signin_url', { role })
      await openUrl(res.url)
      toast('Finish in the browser, then come back to the app.', 'info')
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }
</script>

<AuthShell>
  <div class="auth card login">
    <button type="button" class="link small" onclick={() => go('/')}>← Back</button>
    <h1 class="login-title">{role === 'Teacher' ? 'Teacher sign in' : 'Parent sign in'}</h1>
    <p class="muted small login-lead">
      {role === 'Teacher' ? 'Set assignments and record CBC assessments.' : "Follow your children's lessons and progress."}
    </p>

    <form onsubmit={submit}>
      <label class="field">
        <span>Email or phone number</span>
        <input bind:value={login} autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@example.com or 0712 345 678" required />
      </label>
      <div class="field">
        <div class="row between field-head">
          <label for="login-password">Password</label>
          <button type="button" class="link small" onclick={() => (resetOpen = !resetOpen)}>Forgot password?</button>
        </div>
        <div class="pw">
          <input id="login-password" type={showPassword ? 'text' : 'password'} bind:value={password} autocomplete="current-password" required />
          <button type="button" class="pw-toggle" onclick={() => (showPassword = !showPassword)} aria-pressed={showPassword}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      {#if resetOpen}
        <div class="banner info">
          <div class="grow small">We'll email you a link to set a new password. Type your email address above first.</div>
          <button type="button" class="btn sm" onclick={reset} disabled={busy}>Send link</button>
        </div>
      {/if}
      {#if error && !codeOpen}<div class="banner bad" role="alert">{error}</div>{/if}
      <button class="btn block" disabled={busy}>{busy && !codeOpen ? 'Signing in…' : 'Sign in'}</button>
    </form>

    <div class="divider"><span>or sign in without a password</span></div>

    {#if google}
      <button type="button" class="btn ghost block google" disabled={busy} onclick={googleSignIn}>
        <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
        </svg>
        Continue with Google
      </button>
    {/if}

    {#if !codeOpen}
      <button type="button" class="btn ghost block" disabled={busy} onclick={() => (codeOpen = true)}>
        ✉️ Email me a sign-in code
      </button>
    {:else}
      <form class="code-box" onsubmit={codeSent ? confirmCode : sendCode}>
        <label class="field">
          <span>Email address</span>
          <input type="email" bind:value={email} autocomplete="email" autocapitalize="off" required disabled={codeSent} />
        </label>
        {#if codeSent}
          <label class="field">
            <span>6-digit code from your email</span>
            <input class="pin-input" bind:value={code} inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
          </label>
        {/if}
        {#if needsProfile}
          <p class="small">This email is new. Add your name and the M-Pesa number you will pay with.</p>
          <label class="field">
            <span>Your name</span>
            <input bind:value={fullName} autocomplete="name" required />
          </label>
          <label class="field">
            <span>M-Pesa phone number</span>
            <input bind:value={phone} inputmode="tel" autocomplete="tel" placeholder="0712 345 678" required />
          </label>
        {/if}
        {#if error}<div class="banner bad" role="alert">{error}</div>{/if}
        <button class="btn block" disabled={busy}>
          {busy ? 'Please wait…' : codeSent ? 'Continue' : 'Send code'}
        </button>
        <div class="row between small code-actions">
          <button type="button" class="link" disabled={busy} onclick={() => { codeOpen = false; codeSent = false; code = ''; error = '' }}>Cancel</button>
          {#if codeSent}<button type="button" class="link" disabled={busy} onclick={sendCode}>Send a new code</button>{/if}
        </div>
      </form>
    {/if}
  </div>

  {#if role === 'Parent'}
    <p class="auth center login-foot">New to CBC Tutor? <a href="#/signup">Create a free account</a></p>
  {:else}
    <p class="auth center small muted login-foot">Teacher accounts are created by the school. Ask your administrator if you don't have one.</p>
  {/if}
</AuthShell>
