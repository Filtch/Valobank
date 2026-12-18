import { useState } from 'react'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Avatar, Button, Card, KV, Modal, StatusHero } from '../ui'

const MONTHS = ['November', 'December', 'January', 'February', 'March', 'April', 'May', 'June']
const MEMBERS = ['Cihuyyy', 'Naya Pratama', 'Andi Pratama', 'Dina Putri', 'Rani Utami', 'Putra Wijaya', 'Sari Dewi', 'Budi Santoso']
const ELIGIBLE = ['You', 'Naya Pratama', 'Andi Pratama']
const CONTRIBUTION = 250000

export default function Arisan() {
  const { state, set } = useStore()
  const [modal, setModal] = useState(null) // draw | drawing | result | receipt
  const paid = state.arisan.paid
  const balance = paid.length * CONTRIBUTION
  const target = MEMBERS.length * CONTRIBUTION

  const draw = () => {
    setModal('drawing')
    setTimeout(() => {
      const r = ELIGIBLE[Math.floor(Math.random() * ELIGIBLE.length)]
      set((s) => ({ arisan: { ...s.arisan, recipient: r } }))
      setModal('result')
    }, 1400)
  }

  return (
    <Page title="Arisan" subtitle="Arisan Digital · Main Account •••• 4821">
      <div className="grid grid--main">
        <div className="stack">
          <section className="card card--navy stack">
            <div className="row row--between row--top">
              <div>
                <h2 className="h2">Keluarga Nusantara</h2>
                <p className="caption">Monthly Arisan · Cycle 4 of 8</p>
              </div>
              <span className="badge badge--light">{paid.length} of {MEMBERS.length} paid</span>
            </div>
            <div className="split">
              <div>
                <p className="caption">Group balance</p>
                <p className="display-sm">{rp(balance)}</p>
                <p className="caption">Target {rp(target)}</p>
              </div>
              <div>
                <p className="caption">Next deposit</p>
                <p className="h3">18 Dec 2026</p>
                <p className="caption">{rp(CONTRIBUTION)} per member</p>
              </div>
            </div>
            <div className="progress progress--light" role="progressbar" aria-label="Contributions received" aria-valuenow={paid.length} aria-valuemin={0} aria-valuemax={MEMBERS.length}>
              <span style={{ width: (balance / target) * 100 + '%' }} />
            </div>
            {state.arisan.recipient && (
              <p className="row row--sm"><Icon name="gift" size={18} /> Next recipient: <strong>{state.arisan.recipient}</strong> · 18 Dec 2026</p>
            )}
            <div className="row row--wrap">
              <Button variant="light" onClick={() => setModal('draw')}>Draw next recipient</Button>
              <Button variant="outline-light" onClick={() => setModal('receipt')}>View deposit receipt</Button>
            </div>
          </section>

          <Card title="Contribution history">
            <ul className="list-plain">
              <li className="txn">
                <span className="txn__icon txn__icon--in"><Icon name="arrow-down-left" size={18} /></span>
                <span className="grow">
                  <span className="strong block">Naya Pratama</span>
                  <span className="caption muted">18 Nov · Monthly contribution</span>
                </span>
                <span className="strong pos">{rp(CONTRIBUTION, true)}</span>
              </li>
            </ul>
          </Card>
        </div>

        <Card title="Members & rotation">
          <div className="row row--sm members-strip" aria-hidden="true">
            <Avatar initials="CH" tone="navy" /><Avatar initials="NP" /><Avatar initials="AP" />
            <span className="caption muted">+5</span>
          </div>
          <ol className="list-plain rotation">
            {MEMBERS.map((m, i) => {
              const isPaid = paid.includes(i + 1)
              return (
                <li key={m} className="rotation__row">
                  <span className="date-chip">{i + 1}</span>
                  <span className="grow">
                    <span className="strong block">{m}{i === 0 && ' (you)'}</span>
                    <span className="caption muted">{MONTHS[i]} · {i === 0 ? 'paid on 18 Nov' : i === 1 ? 'due 18 Dec' : 'upcoming turn'}</span>
                  </span>
                  <span className={'badge ' + (isPaid ? 'badge--success' : 'badge--warning')}>{isPaid ? 'Paid' : 'Due'}</span>
                </li>
              )
            })}
          </ol>
        </Card>
      </div>

      {(modal === 'draw' || modal === 'drawing') && (
        <Modal title="Draw next recipient" onClose={() => setModal(null)} dismissable={modal === 'draw'}>
          <p className="h3">{ELIGIBLE.length} eligible members</p>
          <p className="muted">You, Naya, and Andi are in the draw.</p>
          <div className={'draw' + (modal === 'drawing' ? ' draw--spin' : '')} aria-hidden="true">
            <Avatar initials="CH" tone="navy" /><Avatar initials="NP" /><Avatar initials="AP" />
          </div>
          <p className="sr-only" aria-live="polite">{modal === 'drawing' ? 'Drawing…' : ''}</p>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setModal(null)} disabled={modal === 'drawing'}>Close</Button>
            <Button onClick={draw} disabled={modal === 'drawing'}>{modal === 'drawing' ? 'Drawing…' : 'Draw now'}</Button>
          </div>
        </Modal>
      )}
      {modal === 'result' && (
        <Modal title="Draw next recipient" onClose={() => setModal(null)}>
          <StatusHero icon="gift" title={state.arisan.recipient}>
            <p className="muted">Next recipient · 18 Dec 2026</p>
          </StatusHero>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setModal(null)}>Close</Button>
            <Button onClick={() => setModal('receipt')}>View deposit receipt</Button>
          </div>
        </Modal>
      )}
      {modal === 'receipt' && (
        <Modal title="Arisan Deposit Receipt" onClose={() => setModal(null)}>
          <StatusHero eyebrow="Completed" title="Contribution received" amount={rp(CONTRIBUTION)} />
          <KV rows={[['Group', 'Keluarga Nusantara'], ['Paid by', 'Naya Pratama'], ['Reference', 'AR-1812-042']]} />
          <Button className="btn--block" onClick={() => setModal(null)}>Back to group</Button>
        </Modal>
      )}
    </Page>
  )
}
