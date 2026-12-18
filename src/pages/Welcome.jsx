import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Icon, Logo } from '../icons'
import { useStore } from '../store'
import { Button, Modal, useToast } from '../ui'

// `to` is where the user lands after logging in; SOS Lock has none because it works logged out.
const FEATURES = [
  { icon: 'smartphone', label: 'E-Wallet', to: '/topup', text: 'Top up GoPay, OVO and DANA straight from your main account.' },
  { icon: 'qr-code', label: 'QRIS', to: '/qr', text: 'Scan any QRIS code to pay a merchant, from your account or a pocket.' },
  { icon: 'receipt', label: 'Split Bill', to: '/history', text: 'Open a payment in your history and send payment requests to friends.' },
  { icon: 'shield-check', label: 'SOS Lock' },
]

// Mobile start screen (Figma "102 Welcome" and "103 Help & Support").
export default function Welcome() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [help, setHelp] = useState(false)
  const [feature, setFeature] = useState(null)

  useEffect(() => {
    document.title = 'Welcome · VAloBank'
  }, [])

  if (state.auth) return <Navigate to="/" replace />

  const lock = () => {
    set((s) => ({ locked: true, card: { ...s.card, frozen: true } }))
    setHelp(false)
    toast('Account locked. Cards are frozen and transfers are blocked.')
  }

  return (
    <div className="welcome">
      <section className="welcome__hero">
        <header className="row row--between">
          <Logo />
          <button type="button" className="pill-btn" onClick={() => setHelp(true)}>
            <Icon name="help" size={16} /> Help
          </button>
        </header>
        <h1 className="welcome__title">Your money, wherever you go.</h1>
        <p className="welcome__sub">Send money, pay bills and plan for payday.</p>
        <img className="welcome__img" src="/login-illustration.svg" alt="" width="560" height="380" />
      </section>
      <main className="welcome__main">
        <ul className="welcome__features card" aria-label="What you can do">
          {FEATURES.map((f) => (
            <li key={f.label}>
              <button type="button" className="welcome__feature" onClick={() => (f.to ? setFeature(f) : setHelp(true))}>
                <span className="quick__icon"><Icon name={f.icon} /></span>
                {f.label}
              </button>
            </li>
          ))}
        </ul>
        {state.locked && <p className="banner banner--warning caption" role="status"><Icon name="lock" size={16} /> Account locked. Log in and unlock it with your PIN.</p>}
        <Button className="btn--block btn--lg" to="/login">Log in</Button>
        <Button variant="secondary" className="btn--block btn--lg" to="/register">Create account</Button>
        <p className="caption muted center">Version 1.0.0</p>
      </main>

      {feature && (
        <Modal title={feature.label} onClose={() => setFeature(null)} size="sm">
          <div className="row row--sm">
            <span className="tile-icon"><Icon name={feature.icon} /></span>
            <p className="muted">{feature.text}</p>
          </div>
          <Button className="btn--block" onClick={() => nav('/login', { state: { next: feature.to } })}>Log in to continue</Button>
          <Button variant="secondary" className="btn--block" onClick={() => setFeature(null)}>Not now</Button>
        </Modal>
      )}
      {help && (
        <Modal title="How can we help?" onClose={() => setHelp(false)} size="sm">
          <p className="muted">Both options work before you log in.</p>
          <div className="stack stack--sm">
            <button type="button" className="list-link" onClick={lock}>
              <span className="tile-icon tile-icon--danger"><Icon name="lock" /></span>
              <span className="grow">
                <span className="strong block">Lock my account now</span>
                <span className="caption muted">Freeze cards and block transfers if your phone is lost.</span>
              </span>
            </button>
            <button type="button" className="list-link" onClick={() => nav('/login', { state: { forgot: true } })}>
              <span className="tile-icon"><Icon name="refresh" /></span>
              <span className="grow">
                <span className="strong block">Reset my password</span>
                <span className="caption muted">We text a reset link to your registered number.</span>
              </span>
            </button>
          </div>
          <Button variant="secondary" className="btn--block" onClick={() => setHelp(false)}>Close</Button>
        </Modal>
      )}
    </div>
  )
}
