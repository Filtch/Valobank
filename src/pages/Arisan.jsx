import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Avatar, Button, Card, KV, Modal, StatusHero, useNarrow } from '../ui'

const MONTHS = ['November', 'December', 'January', 'February', 'March', 'April', 'May', 'June']
const MEMBERS = ['Cihuyyy', 'Naya Pratama', 'Andi Pratama', 'Dina Putri', 'Rani Utami', 'Putra Wijaya', 'Sari Dewi', 'Budi Santoso']
const ELIGIBLE = ['You', 'Naya Pratama', 'Andi Pratama']
const CONTRIBUTION = 250000

function useDraw(setModal) {
  const { set } = useStore()
  return () => {
    setModal('drawing')
    setTimeout(() => {
      const r = ELIGIBLE[Math.floor(Math.random() * ELIGIBLE.length)]
      set((s) => ({ arisan: { ...s.arisan, recipient: r } }))
      setModal('result')
    }, 1400)
  }
}

const turnNote = (i) => (i === 0 ? 'paid on 18 Nov' : i === 1 ? 'due 18 Dec' : i === 2 ? 'upcoming turn' : 'Upcoming turn')

// Figma "Mobile – 390" frames 16-20: group list -> group -> draw sheets -> deposit receipt page.
function ArisanMobile({ view }) {
  const { state } = useStore()
  const nav = useNavigate()
  const [modal, setModal] = useState(null) // draw | drawing | result
  const draw = useDraw(setModal)
  const paid = state.arisan.paid
  const balance = paid.length * CONTRIBUTION
  const target = MEMBERS.length * CONTRIBUTION
  const bar = (value, max, label, cls = '') => (
    <div className={'progress ' + cls} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span style={{ width: (value / max) * 100 + '%' }} />
    </div>
  )

  if (view === 'receipt')
    return (
      <Page title="Arisan Deposit Receipt">
        <Card className="stack success">
          <div className="success__body">
            <StatusHero eyebrow="Completed" title="Contribution received" amount={rp(CONTRIBUTION)} />
            <KV rows={[['Group', 'Keluarga Nusantara'], ['Paid by', 'Naya Pratama'], ['Reference', 'AR-1812-042']]} />
          </div>
          <Button to="/arisan/group">Back to group</Button>
        </Card>
      </Page>
    )

  if (view !== 'group')
    return (
      <Page title="Arisan">
        <Card title="Your groups">
          <p className="muted">Open a group to check its next contribution and rotation.</p>
          <Link to="/arisan/group" className="list-link">
            <span className="tile-icon"><Icon name="user" /></span>
            <span className="grow">
              <span className="strong block">Keluarga Nusantara</span>
              <span className="caption muted">{MEMBERS.length} members · {rp(CONTRIBUTION)} due 18 Dec</span>
            </span>
            <Icon name="arrow-right" size={18} />
          </Link>
          <div className="row row--between">
            <span>
              <span className="strong block">December cycle</span>
              <span className="caption pos">Contributions received</span>
            </span>
            <span className="strong">{paid.length} of {MEMBERS.length}</span>
          </div>
          {bar(paid.length, MEMBERS.length, 'Contributions received', 'progress--teal')}
        </Card>
      </Page>
    )

  return (
    <Page title="Keluarga Nusantara">
      <div className="stack">
        <Card>
          <div>
            <h2 className="h3">Keluarga Nusantara</h2>
            <p className="muted">Monthly Arisan · Cycle 4 of 8</p>
          </div>
          <div className="arisan-sum">
            <div className="arisan-sum__bal">
              <span className="tile-icon tile-icon--sm"><Icon name="receipt" size={16} /></span>
              <span className="strong">Group balance</span>
              <span className="strong arisan-sum__amt">{rp(balance)}</span>
              {bar(balance, target, 'Group balance')}
              <span className="caption muted">Target {rp(target)}</span>
            </div>
            <div className="arisan-sum__next">
              <span className="caption">Next deposit</span>
              <span className="strong">18 Dec 2026</span>
              <span className="caption muted">{rp(CONTRIBUTION)} per member</span>
              <span className="pill pill--paid">{paid.length} of {MEMBERS.length} paid</span>
            </div>
          </div>
        </Card>

        <Card title="Contribution history">
          <div className="txn">
            <span className="txn__icon txn__icon--in"><Icon name="arrow-down-left" size={18} /></span>
            <span className="grow">
              <span className="strong block">Naya Pratama</span>
              <span className="caption muted">18 Nov · Deposit</span>
            </span>
            <span className="strong pos">{rp(CONTRIBUTION, true)}</span>
          </div>
          {state.arisan.recipient && (
            <p className="caption"><Icon name="gift" size={14} /> Next recipient: <strong>{state.arisan.recipient}</strong> · 18 Dec 2026</p>
          )}
          <Button onClick={() => setModal('draw')}>Draw next recipient</Button>
          <Button variant="secondary" to="/arisan/receipt">View deposit receipt</Button>
        </Card>

        <Card title="Members & rotation">
          <div className="arisan-avatars" aria-hidden="true">
            {[['CH', 'You'], ['NP', 'Naya'], ['AP', 'Andi']].map(([i, n], k) => (
              <span key={i}><Avatar initials={i} size="lg" active={k === 0} />{n}</span>
            ))}
          </div>
          <ol className="list-plain">
            {MEMBERS.map((m, i) => {
              const isPaid = paid.includes(i + 1)
              return (
                <li key={m} className="rotation__row rotation__row--m">
                  <span className="grow">
                    <span className="strong block">{i + 1} · {m}</span>
                    <span className="caption muted">{MONTHS[i]} · {turnNote(i)}</span>
                  </span>
                  <span className={'pill ' + (isPaid ? 'pill--paid' : 'pill--due')}>{isPaid ? 'Paid' : 'Due'}</span>
                </li>
              )
            })}
          </ol>
        </Card>
      </div>

      {(modal === 'draw' || modal === 'drawing') && (
        <Modal title="Draw next recipient" onClose={() => setModal(null)} dismissable={modal === 'draw'}>
          <div>
            <p className="h3">{ELIGIBLE.length} eligible members</p>
            <p className="muted">You, Naya, and Andi are in the draw.</p>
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
          <div className="result-box">
            <Icon name="check" size={22} />
            <p className="h3">{state.arisan.recipient}</p>
            <p className="caption">Next recipient · 18 Dec 2026</p>
          </div>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setModal(null)}>Close</Button>
            <Button onClick={() => nav('/arisan/receipt')}>View deposit receipt</Button>
          </div>
        </Modal>
      )}
    </Page>
  )
}

export default function Arisan() {
  const { view } = useParams()
  const narrow = useNarrow()
  if (narrow) return <ArisanMobile view={view} />
  return view ? <Navigate to="/arisan" replace /> : <ArisanDesktop />
}

function ArisanDesktop() {
  const { state } = useStore()
  const [modal, setModal] = useState(null) // draw | drawing | result | receipt
  const draw = useDraw(setModal)
  const paid = state.arisan.paid
  const balance = paid.length * CONTRIBUTION
  const target = MEMBERS.length * CONTRIBUTION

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
