import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Button, Modal, PinModal, StatusHero, Toggle, useNarrow } from '../ui'

const PLN = { number: '•••• 8421', due: 320000 }

export default function SimpleMode() {
  const { state, set, pay } = useStore()
  const [modal, setModal] = useState(null) // balance | pln | pln-review | pln-pin | pln-done | help
  const paid = state.txns.some((t) => t.title === 'PLN Electricity · Simple Mode')
  const short = PLN.due > state.balance
  const narrow = useNarrow()
  const exit = () => set((s) => ({ settings: { ...s.settings, simple: false } }))

  return (
    <Page title="Simple Mode" subtitle="Four quick actions for everyday banking.">
      {narrow ? (
        <div className="stack simple-page">
          <Link to="/settings" className="simple-gear" aria-label="Settings"><Icon name="settings" size={20} /></Link>
          <section className="card">
            <h2 className="simple__q">What would you like to do?</h2>
            <p className="muted">Four quick actions for everyday banking.</p>
            <Button className="btn--lg" onClick={() => setModal('balance')}>Check Balance</Button>
            <Button className="btn--lg" to="/transfer">Transfer</Button>
            <Button className="btn--lg" onClick={() => setModal('pln')}>Pay Electricity</Button>
            <Button className="btn--lg" onClick={() => setModal('help')}>Help</Button>
          </section>
          <div className="card">
            <Toggle label="Simple Mode" description="Return to the standard dashboard." checked onChange={exit} />
          </div>
        </div>
      ) : (
      <>
      <h2 className="simple__q">What would you like to do?</h2>
      <div className="simple">
        <button type="button" className="simple__tile" onClick={() => setModal('balance')}>
          <Icon name="wallet" size={36} />Check Balance
        </button>
        <Link to="/transfer" className="simple__tile">
          <Icon name="send" size={36} />Transfer
        </Link>
        <button type="button" className="simple__tile" onClick={() => setModal('pln')}>
          <Icon name="zap" size={36} />Pay Electricity
        </button>
        <button type="button" className="simple__tile" onClick={() => setModal('help')}>
          <Icon name="help" size={36} />Help
        </button>
      </div>
      <div className="card simple__exit">
        <Toggle label="Simple Mode" description="Turn off to return to the standard dashboard." checked onChange={exit} />
      </div>
      </>
      )}

      {modal === 'balance' && (
        <Modal title="Your balance" onClose={() => setModal(null)} size="sm">
          <p className="display center">{rp(state.balance)}</p>
          <Button className="btn--block btn--lg" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
      {modal === 'pln' && (
        <Modal title="Pay Electricity" onClose={() => setModal(null)} size="sm">
          <div className="field">
            <span className="label">Customer number</span>
            <div className={'input input--readonly input--affix' + (narrow ? ' input--verified' : '')}>
              <span className={narrow ? '' : 'strong'}>PLN {PLN.number}</span>
              <span className="badge badge--success"><Icon name="check" size={14} />Verified</span>
            </div>
          </div>
          {paid ? (
            <p className="banner banner--success">This month's bill is already paid.</p>
          ) : short ? (
            <p className="field-error" role="alert">Not enough balance to pay {rp(PLN.due)}.</p>
          ) : (
            <p className="row row--between"><span className={narrow ? 'strong' : ''}>Amount due</span><span className={narrow ? 'strong' : 'h3'}>{rp(PLN.due)}</span></p>
          )}
          <Button className="btn--block btn--lg" disabled={paid || short} onClick={() => setModal('pln-review')}>Review bill</Button>
        </Modal>
      )}
      {modal === 'pln-review' && (
        <Modal title="Review electricity bill" onClose={() => setModal(null)} size="sm">
          <p className="muted">PLN · {PLN.number}</p>
          <p className="display-sm">{rp(PLN.due)}</p>
          <Button className="btn--block btn--lg" onClick={() => setModal('pln-pin')}>{narrow ? 'Confirm demo payment' : 'Confirm payment'}</Button>
        </Modal>
      )}
      {modal === 'pln-pin' && (
        <PinModal title="Pay electricity" confirmLabel="Pay now" onClose={() => setModal(null)}
          onSuccess={() => (pay({ title: 'PLN Electricity · Simple Mode', kind: 'Bills', amount: -PLN.due }), setModal('pln-done'))}>
          <p className="muted">PLN {PLN.number} · {rp(PLN.due)}</p>
        </PinModal>
      )}
      {modal === 'pln-done' && (
        <Modal title={narrow ? 'Demo payment complete' : 'Payment complete'} onClose={() => setModal(null)} size="sm">
          {narrow ? (
            <div className="result-box">
              <span className="row row--sm strong"><Icon name="check" size={18} /> Paid</span>
              <span className="caption">PLN · {rp(PLN.due)}</span>
            </div>
          ) : (
            <StatusHero eyebrow="Paid" title={`PLN · ${rp(PLN.due)}`} />
          )}
          <Button className="btn--block btn--lg" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
      {modal === 'help' && (
        <Modal title="Help" onClose={() => setModal(null)} size="sm">
          <p>Need to protect your account? Open SOS Lock in Settings.</p>
          <Button className="btn--block btn--lg" to="/settings">Open Settings</Button>
        </Modal>
      )}
    </Page>
  )
}
