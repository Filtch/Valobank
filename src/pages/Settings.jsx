import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon, Logo } from '../icons'
import { useStore } from '../store'
import { Button, Card, Modal, PinModal, StatusHero, Toggle } from '../ui'

function SosConfirm({ onClose }) {
  const { set } = useStore()
  const nav = useNavigate()
  const [v, setV] = useState(0)
  const lock = () => {
    set((s) => ({ locked: true, card: { ...s.card, frozen: true } }))
    nav('/settings')
  }
  return (
    <Modal title="Lock your account?" onClose={onClose}>
      <p className="muted">Use SOS Lock when your device or account may be at risk.</p>
      <div className="card card--rose stack stack--sm">
        <p className="row row--sm strong text-primary"><Icon name="lock" size={18} /> Emergency lock</p>
        <p className="caption">Cards freeze, transfers stop, and all devices sign out.</p>
      </div>
      <div className="slide">
        <label htmlFor="slide" className="slide__label">{v < 100 ? 'Slide to lock' : 'Locking…'}</label>
        <input
          id="slide"
          type="range"
          min="0"
          max="100"
          value={v}
          aria-valuetext={`${v}%`}
          onChange={(e) => setV(+e.target.value)}
          onPointerUp={() => (v >= 95 ? lock() : setV(0))}
          onKeyUp={(e) => (e.key === 'Enter' || v >= 100) && lock()}
          style={{ '--p': v + '%' }}
        />
      </div>
      <p className="caption muted center only-wide">Drag the handle to the end, or focus it and press Enter.</p>
      <Button variant="secondary" className="btn--block" onClick={onClose}>Cancel</Button>
    </Modal>
  )
}

export function Settings() {
  const { state, set, reset } = useStore()
  const nav = useNavigate()
  const [sos, setSos] = useState(false)
  const [logout, setLogout] = useState(false)
  const [resetAsk, setResetAsk] = useState(false)
  const s = state.settings
  const toggle = (k) => (v) => set((st) => ({ settings: { ...st.settings, [k]: v } }))

  return (
    <Page title="Settings" subtitle="Security, privacy and accessibility">
      <div className="grid grid--main">
        <div className="stack">
          <Card title="Security & privacy">
            <div className="sos">
              <div className="sos__info">
                <span className="tile-icon tile-icon--danger"><Icon name="lock" /></span>
                <div className="grow">
                  <p className="strong">SOS Lock</p>
                  <p className="caption muted">Freeze your cards, block transfers and sign out all devices.</p>
                </div>
              </div>
              <Button variant="danger" onClick={() => setSos(true)}>Open SOS Lock</Button>
            </div>
            <Toggle icon="users" label="Trusted contact can lock for me" description="Dina · •••• 9841" checked={s.trusted} onChange={toggle('trusted')} />
            <Toggle icon="eye-off" label="Privacy Mode" description="Hide account balances on the dashboard." checked={s.privacy} onChange={toggle('privacy')} />
          </Card>
          <Card title="Accessibility & bills">
            <Toggle icon="zap" label="Simple Mode" description="Larger text and four main actions." checked={s.simple}
              onChange={(v) => (toggle('simple')(v), v && nav('/'))} />
            <Link to="/bills" className="list-link list-link--flat settings-subs">
              <span className="tile-icon"><Icon name="receipt" /></span>
              <span className="grow">
                <span className="strong block">Subscriptions</span>
                <span className="caption muted">Track recurring payments.</span>
              </span>
              <Icon name="arrow-right" size={18} className="muted" />
            </Link>
          </Card>
          <Button variant="secondary" className="btn--block only-narrow" onClick={() => setLogout(true)}>Log out</Button>
        </div>
        <div className="stack only-wide">
          <Card title="Card security">
            <p className="caption muted">To pause just your virtual card, use Freeze in the card controls.</p>
            <Button variant="secondary" to="/card" icon="card">Manage Virtual Card</Button>
          </Card>
          <Card title="Session">
            <div className="stack stack--sm">
              <Button variant="secondary" icon="logout" onClick={() => setLogout(true)}>Log out</Button>
              <Button variant="ghost" icon="refresh" onClick={() => setResetAsk(true)}>Reset demo data</Button>
            </div>
          </Card>
        </div>
      </div>

      {sos && <SosConfirm onClose={() => setSos(false)} />}
      {logout && (
        <Modal title="Log out of VAloBank?" onClose={() => setLogout(false)} size="sm">
          <p className="muted only-wide">You will need your password to log in again in this browser.</p>
          <p className="muted only-narrow">You will need your password or face verification to log in again on this phone.</p>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setLogout(false)}>Stay logged in</Button>
            <Button onClick={() => set({ auth: false })}>Log out</Button>
          </div>
        </Modal>
      )}
      {resetAsk && (
        <Modal title="Reset demo data?" onClose={() => setResetAsk(false)} size="sm">
          <p className="muted">Balances, transactions and settings in this browser go back to the original demo values.</p>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setResetAsk(false)}>Keep my data</Button>
            <Button variant="danger" onClick={() => (reset(), setResetAsk(false), nav('/'))}>Reset</Button>
          </div>
        </Modal>
      )}
    </Page>
  )
}

const unlockState = (s) => ({ locked: false, card: { ...s.card, frozen: false } })

export function Locked() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const [mode, setMode] = useState(null) // pin | face
  const [scanning, setScanning] = useState(false)
  const unlock = () => {
    set(unlockState)
    nav('/settings/unlocked')
  }
  const face = () => {
    setScanning(true)
    setTimeout(unlock, 1600)
  }

  return (
    <div className="locked">
      <header className="locked__bar only-narrow"><Icon name="lock" size={20} /> SOS Lock</header>
      <main className="locked__card card">
        <h1 className="sr-only">VAloBank SOS Lock</h1>
        <span className="only-wide"><Logo light={false} /></span>
        <StatusHero tone="danger" icon="lock" eyebrow="SOS Lock" title="Account locked">
          <p className="muted">Your cards, transfers and active sessions are protected.</p>
        </StatusHero>
        <ul className="status-grid">
          <li><span className="caption muted">Cards</span><span className="strong">Frozen</span></li>
          <li><span className="caption muted">Transfers</span><span className="strong">Blocked</span></li>
          <li><span className="caption muted">All devices</span><span className="strong">Signed out</span></li>
        </ul>
        <p className="caption muted only-wide">Emergency lock · Main Account •••• {state.user.account}</p>
        <div className="stack stack--sm">
          <Button icon="lock" onClick={() => setMode('pin')}>Unlock with PIN</Button>
          <Button variant="secondary" icon="face" onClick={() => setMode('face')}>Verify with face</Button>
        </div>
      </main>
      {mode === 'pin' && (
        <PinModal title="Unlock with PIN" confirmLabel="Verify and unlock" onClose={() => setMode(null)} onSuccess={unlock}>
          <p className="muted">Verify your identity to restore account access.</p>
        </PinModal>
      )}
      {mode === 'face' && (
        <Modal title="Verify with face" onClose={() => !scanning && setMode(null)} dismissable={!scanning}>
          <div className={'face' + (scanning ? ' face--scan' : '')} aria-hidden="true">
            <Icon name="face" size={72} />
          </div>
          <p className="strong center">Demo identity check</p>
          <p className="caption muted center" aria-live="polite">{scanning ? 'Checking…' : 'Center your face to continue.'}</p>
          <Button className="btn--block" onClick={face} disabled={scanning}>Verify and unlock</Button>
        </Modal>
      )}
    </div>
  )
}

export function Unlocked() {
  return (
    <Page title="SOS Lock" subtitle="Main Account">
      <Card className="narrow stack success">
        <div className="success__body">
          <StatusHero eyebrow="Completed" title="Account unlocked">
            <p className="muted success__big">Access restored</p>
          </StatusHero>
          <ul className="status-grid">
            <li><span className="caption muted">Cards</span><span className="strong pos">Unfrozen</span></li>
            <li><span className="caption muted">Transfers</span><span className="strong pos">Enabled</span></li>
          </ul>
        </div>
        <Button to="/settings">Return to Settings</Button>
      </Card>
    </Page>
  )
}
