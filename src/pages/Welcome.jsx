import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Icon, Logo } from '../icons'
import { useStore } from '../store'
import { Button, Modal, useToast } from '../ui'

// Usable before logging in, like the quick actions on BNI and Livin' login screens. Payments still ask for the PIN.
const FEATURES = [
  { icon: 'smartphone', label: 'E-Wallet', to: '/quick/topup' },
  { icon: 'qr-code', label: 'QRIS', to: '/quick/qr' },
  { icon: 'receipt', label: 'Split Bill', to: '/quick/split' },
  { icon: 'shield-check', label: 'SOS Lock' },
]

// Mobile start screen (Figma "102 Welcome" and "103 Help & Support").
export default function Welcome() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [help, setHelp] = useState(false)
  const [sos, setSos] = useState(false)

  useEffect(() => {
    document.title = 'Welcome · VAloBank'
  }, [])

  if (state.auth) return <Navigate to="/" replace />

  const lock = () => {
    set((s) => ({ locked: true, card: { ...s.card, frozen: true } }))
    setHelp(false)
    setSos(false)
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
              <button type="button" className="welcome__feature" onClick={() => (!f.to ? setSos(true) : state.locked ? toast('Your account is locked. Log in and unlock it first.') : nav(f.to))}>
                <span className="quick__icon"><Icon name={f.icon} /></span>
                {f.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="caption muted center">Tap a feature to use it now. No login needed, payments ask for your PIN.</p>
        {state.locked && <p className="banner banner--warning caption" role="status"><Icon name="lock" size={16} /> Account locked. Log in and unlock it with your PIN.</p>}
        <Button className="btn--block btn--lg" to="/login">Log in</Button>
        <Button variant="secondary" className="btn--block btn--lg" to="/register">Create account</Button>
        <p className="caption muted center">Version 1.0.0</p>
      </main>

      {sos && (
        <Modal title={state.locked ? 'Account locked' : 'Lock your account?'} onClose={() => setSos(false)} size="sm">
          {state.locked ? (
            <p className="muted">Cards are frozen and transfers are blocked. Log in and unlock it with your PIN when you're ready.</p>
          ) : (
            <>
              <p className="muted">Use SOS Lock if your phone is lost or someone else may be using your account. It works without logging in.</p>
              <p className="banner banner--rose caption">
                <Icon name="lock" size={18} />
                <span><span className="strong block">Emergency lock</span>Cards freeze, transfers stop, and all devices sign out.</span>
              </p>
              <Button variant="danger" className="btn--block" onClick={lock}>Lock my account now</Button>
            </>
          )}
          <Button variant="secondary" className="btn--block" onClick={() => setSos(false)}>{state.locked ? 'Close' : 'Cancel'}</Button>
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
