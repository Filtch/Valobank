import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Icon, Logo } from '../icons'
import { useStore } from '../store'
import { Button, Modal } from '../ui'
import QuickActions, { SosLockPin } from '../QuickActions'

// Mobile start screen (Figma "102 Welcome" and "103 Help & Support").
export default function Welcome() {
  const { state } = useStore()
  const nav = useNavigate()
  const [help, setHelp] = useState(false)
  const [sos, setSos] = useState(false)

  useEffect(() => {
    document.title = 'Welcome · VAloBank'
  }, [])

  if (state.auth) return <Navigate to="/" replace />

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
        <QuickActions />
        <Button className="btn--block btn--lg" to="/login">Log in</Button>
        <Button variant="secondary" className="btn--block btn--lg" to="/register">Create account</Button>
        <p className="caption muted center">Version 1.0.0</p>
      </main>

      {sos && <SosLockPin onClose={() => setSos(false)} />}
      {help && (
        <Modal title="How can we help?" onClose={() => setHelp(false)} size="sm">
          <p className="muted">Both options work before you log in.</p>
          <div className="stack stack--sm">
            <button type="button" className="list-link" onClick={() => { setHelp(false); setSos(true) }}>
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
