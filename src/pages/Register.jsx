import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Icon, Logo } from '../icons'
import { SESSION_KEY, useStore } from '../store'
import { Button, useToast } from '../ui'

function deriveInitials(fullName, userId) {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  const source = words[0] || userId.trim() || 'VB'
  return source.slice(0, 2).toUpperCase()
}

export default function Register() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [fullName, setFullName] = useState('')
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    document.title = 'Create account · VAloBank'
  }, [])

  useEffect(() => {
    if (!creating) return
    const t = setTimeout(() => {
      const cleanName = fullName.trim()
      const cleanId = userId.trim()
      const initials = deriveInitials(cleanName, cleanId)
      sessionStorage.setItem(SESSION_KEY, '1')
      set((s) => ({
        auth: true,
        remember: true,
        locked: false,
        user: {
          ...s.user,
          name: cleanId,
          fullName: cleanName,
          initials,
        },
      }))
      toast(`Welcome to VAloBank, ${cleanId}!`)
      nav('/', { replace: true })
    }, 1400)
    return () => clearTimeout(t)
  }, [creating]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state.auth && !creating) return <Navigate to="/" replace />

  const submit = (e) => {
    e.preventDefault()
    const err = {}
    if (fullName.trim().length < 2) err.fullName = 'Enter your full name.'
    if (userId.trim().length < 3) err.userId = 'User ID must be at least 3 characters.'
    if (password.length < 6) err.password = 'Password must be at least 6 characters.'
    setErrors(err)
    if (!Object.keys(err).length) setCreating(true)
  }

  return (
    <div className="login">
      <section className="login__art" aria-label="VAloBank">
        <Link to="/login" className="login__back only-narrow" aria-label="Back to log in">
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
        <form className="card login__card" onSubmit={submit} noValidate>
          <h1 className="h2">Create account</h1>
          <p className="caption muted">Enter your details to join VAloBank.</p>

          <div className="field">
            <label htmlFor="reg-fullname" className="label">
              Full name
            </label>
            <input
              id="reg-fullname"
              className="input"
              placeholder="Cihuyyy Pratama"
              value={fullName}
              autoComplete="name"
              aria-invalid={!!errors.fullName || undefined}
              aria-describedby={errors.fullName ? 'reg-fullname-err' : undefined}
              onChange={(e) => setFullName(e.target.value)}
            />
            {errors.fullName && (
              <p id="reg-fullname-err" className="field-error">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="reg-uid" className="label">
              User ID
            </label>
            <input
              id="reg-uid"
              className="input"
              placeholder="Cihuyyy"
              value={userId}
              autoComplete="username"
              aria-invalid={!!errors.userId || undefined}
              aria-describedby={errors.userId ? 'reg-uid-err' : undefined}
              onChange={(e) => setUserId(e.target.value)}
            />
            {errors.userId && (
              <p id="reg-uid-err" className="field-error">
                {errors.userId}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="reg-pw" className="label">
              Password
            </label>
            <div className={'input input--affix' + (errors.password ? ' input--invalid' : '')}>
              <input
                id="reg-pw"
                type={show ? 'text' : 'password'}
                placeholder="Min. 6 characters"
                value={password}
                autoComplete="new-password"
                aria-invalid={!!errors.password || undefined}
                aria-describedby={errors.password ? 'reg-pw-err' : undefined}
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
              <p id="reg-pw-err" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <Button type="submit" className="btn--block" disabled={creating}>
            Create account
          </Button>
          <p className="caption shield">
            <Icon name="shield-check" size={16} /> Protected by VAloShield
          </p>
        </form>
        <p className="caption muted center">
          Already have an account?{' '}
          <Link to="/login" className="link">
            Log in
          </Link>
        </p>
        <p className="caption muted center">Need help? Contact support 24/7</p>
      </main>

      {creating && (
        <div className="overlay" role="alert" aria-busy="true">
          <div className="overlay__card">
            <Logo light={false} />
            <span className="spinner" aria-hidden="true" />
            <p className="h3">Creating your account</p>
            <p className="caption muted">VAloShield is setting up your VAloBank profile.</p>
          </div>
        </div>
      )}
    </div>
  )
}
