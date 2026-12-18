import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import QuickActions from '../QuickActions'
import { Icon, Logo } from '../icons'
import { SESSION_KEY, hashSecret, useStore } from '../store'
import { Button, Modal } from '../ui'

export default function Login() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const [userId, setUserId] = useState(state.user.name)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [signing, setSigning] = useState(false)
  const { state: navState } = useLocation()
  const [forgot, setForgot] = useState(navState?.forgot ? 'form' : null) // null | 'form' | 'sent'
  const [face, setFace] = useState(null) // null | 'ready' | 'scanning'

  useEffect(() => {
    document.title = 'Log in · VAloBank'
  }, [])

  useEffect(() => {
    if (!signing) return
    const t = setTimeout(() => {
      sessionStorage.setItem(SESSION_KEY, '1')
      set({ auth: true, remember })
      nav(navState?.next ?? '/', { replace: true })
    }, 1400)
    return () => clearTimeout(t)
  }, [signing]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state.auth && !signing) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    const err = {}
    if (!userId.trim()) err.userId = 'Enter your User ID.'
    if (password.length < 6) err.password = 'Password must be at least 6 characters.'
    // The seeded demo account has no password; a registered one must match what was set at sign-up.
    const { pwHash, name } = state.user
    if (!Object.keys(err).length && pwHash) {
      const ok = userId.trim().toLowerCase() === name.toLowerCase() && (await hashSecret(password)) === pwHash
      if (!ok) err.password = 'User ID or password is incorrect.'
    }
    setErrors(err)
    if (!Object.keys(err).length) setSigning(true)
  }

  return (
    <div className="login">
      <section className="login__art" aria-label="VAloBank">
        <Link to="/welcome" className="login__back only-narrow" aria-label="Back to welcome">
          <Icon name="arrow-left" />
        </Link>
        <Logo />
        <div className="login__copy">
          <p className="login__headline">
            Your money,
            <br />
            wherever you go.
          </p>
          <p className="login__sub">Send money, pay bills and plan for payday.</p>
        </div>
        <img
          className="login__img"
          src="/login-illustration.svg"
          alt=""
          width="560"
          height="380"
          fetchPriority="high"
        />
      </section>

      <main className="login__panel">
        <QuickActions />
        <form className="card login__card" onSubmit={submit} noValidate>
          <h1 className="h2">Welcome back</h1>
          <p className="caption muted">Log in to your VAloBank account.</p>

          <div className="field">
            <label htmlFor="uid" className="label">
              User ID
            </label>
            <input
              id="uid"
              className="input"
              value={userId}
              autoComplete="username"
              aria-invalid={!!errors.userId || undefined}
              aria-describedby={errors.userId ? 'uid-err' : undefined}
              onChange={(e) => setUserId(e.target.value)}
            />
            {errors.userId && (
              <p id="uid-err" className="field-error">
                {errors.userId}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="pw" className="label">
              Password
            </label>
            <div className={'input input--affix' + (errors.password ? ' input--invalid' : '')}>
              <input
                id="pw"
                type={show ? 'text' : 'password'}
                value={password}
                autoComplete="current-password"
                aria-invalid={!!errors.password || undefined}
                aria-describedby={errors.password ? 'pw-err' : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn icon-btn--ghost"
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
                onClick={() => setShow(!show)}
              >
                <Icon name={show ? 'eye-off' : 'eye'} size={18} />
              </button>
            </div>
            {errors.password && (
              <p id="pw-err" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="row row--between">
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button type="button" className="link" onClick={() => setForgot('form')}>
              Forgot password?
            </button>
          </div>

          <div className="row row--sm">
            <Button type="submit" className="btn--block grow" disabled={signing}>
              Log in
            </Button>
            <button type="button" className="icon-btn login__face only-narrow" aria-label="Log in with face" onClick={() => setFace('ready')}>
              <Icon name="face" />
            </button>
          </div>
          <p className="caption shield">
            <Icon name="shield-check" size={16} /> Protected by VAloShield
          </p>
        </form>
        <p className="caption muted center">
          New to VAloBank? <Link to="/register" className="link">Create account</Link>
        </p>
        <p className="caption muted center">Need help? Contact support 24/7</p>
      </main>

      {signing && (
        <div className="overlay" role="alert" aria-busy="true">
          <div className="overlay__card">
            <Logo light={false} />
            <span className="spinner" aria-hidden="true" />
            <p className="h3">Signing you in</p>
            <p className="caption muted">VAloShield is checking this browser.</p>
          </div>
        </div>
      )}

      {face && (
        <Modal title="Log in with face" onClose={() => face === 'ready' && setFace(null)} dismissable={face === 'ready'} size="sm">
          <div className={'face' + (face === 'scanning' ? ' face--scan' : '')} aria-hidden="true">
            <Icon name="face" size={72} />
          </div>
          <p className="strong center">Demo identity check</p>
          <p className="caption muted center" aria-live="polite">{face === 'scanning' ? 'Checking…' : 'Center your face in the frame.'}</p>
          <Button className="btn--block" disabled={face === 'scanning'}
            onClick={() => (setFace('scanning'), setTimeout(() => (setFace(null), setSigning(true)), 1400))}>
            Verify my face
          </Button>
        </Modal>
      )}

      {forgot === 'form' && (
        <Modal title="Reset your password" onClose={() => setForgot(null)}>
          <p className="muted">We will text a reset link to the phone number registered to your VAloBank account.</p>
          <div className="field">
            <span className="label">Registered phone number</span>
            <p className="input input--readonly">0812 •••• 7890</p>
          </div>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setForgot(null)}>
              Cancel
            </Button>
            <Button onClick={() => setForgot('sent')}>Send reset link</Button>
          </div>
        </Modal>
      )}
      {forgot === 'sent' && (
        <Modal title="Check your messages" onClose={() => setForgot(null)}>
          <p className="muted">
            We sent a reset link to 0812 •••• 7890. It works for 15 minutes. Open it on your phone to set a new password.
          </p>
          <Button className="btn--block" onClick={() => setForgot(null)}>
            Back to log in
          </Button>
        </Modal>
      )}
    </div>
  )
}
