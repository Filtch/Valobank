import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './icons'
import { useStore } from './store'
import { Button, Modal, PinModal, useToast } from './ui'

const FEATURES = [
  { icon: 'smartphone', label: 'E-Wallet', to: '/quick/topup' },
  { icon: 'qr-code', label: 'QRIS', to: '/quick/qr' },
  { icon: 'receipt', label: 'Split Bill', to: '/quick/split' },
  { icon: 'shield-check', label: 'SOS Lock' },
]

export function SosLockPin({ onClose }) {
  const { state, set } = useStore()
  const toast = useToast()
  if (state.locked) {
    return (
      <Modal title="Account locked" onClose={onClose} size="sm">
        <p>Cards are frozen and transfers are blocked. Log in to unlock your account.</p>
        <Button onClick={onClose}>Close</Button>
      </Modal>
    )
  }
  const lock = () => {
    set((s) => ({ locked: true, card: { ...s.card, frozen: true } }))
    onClose()
    toast('Account locked. Cards are frozen and transfers are blocked.')
  }
  return (
    <PinModal title="SOS Lock" confirmLabel="Lock my account" onClose={onClose} onSuccess={lock}>
      <p className="banner banner--rose">
        <Icon name="lock" size={20} />
        <span><strong className="block">Lock your account?</strong>
          This freezes your cards and blocks transfers and payments. Log in to unlock your account.
        </span>
      </p>
    </PinModal>
  )
}

export default function QuickActions() {
  const { state } = useStore()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [sos, setSos] = useState(false)
  return (
    <section className="quick-access" aria-label="Quick access">
      <ul className="welcome__features card">
        {FEATURES.map(({ label, icon, to }) => (
          <li key={label}>
            <button type="button" className="welcome__feature" disabled={!!to && state.locked}
              onClick={() => to ? nav(to, { state: { fromLogin: pathname === '/login' } }) : setSos(true)}>
              <span className="quick__icon"><Icon name={icon} /></span>
              {label}
            </button>
          </li>
        ))}
      </ul>
      {state.locked ? (
        <p className="banner banner--warning caption" role="status">
          <Icon name="lock" size={16} /> Account locked. Log in to unlock your account.
        </p>
      ) : (
        <p className="caption muted center">No login needed. Confirm with your 6-digit PIN.</p>
      )}
      {sos && <SosLockPin onClose={() => setSos(false)} />}
    </section>
  )
}
