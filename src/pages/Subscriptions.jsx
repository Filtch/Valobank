import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Button, Card, KV, Modal, StatusHero, useNarrow } from '../ui'

function Upcoming() {
  return (
    <Card title="Upcoming bills">
      <p className="caption muted">Check upcoming charges against your projected balance.</p>
      <Button variant="secondary" to="/payday" icon="calendar">Open Payday Planner</Button>
    </Card>
  )
}

// "Bills in 3 days" in the Figma; counts real days while the demo month (Dec 2026) is current.
function billsIn(day) {
  const now = new Date()
  const d = now.getFullYear() === 2026 && now.getMonth() === 11 ? day - now.getDate() : 3
  return d > 1 ? `Bills in ${d} days` : d === 1 ? 'Bills due tomorrow' : 'Bills due today'
}

export function Subscriptions() {
  const { state } = useStore()
  const narrow = useNarrow()
  const subs = Object.entries(state.subs)
  const active = subs.filter(([, s]) => s.active)
  const total = active.reduce((a, [, s]) => a + s.amount, 0)
  const next = [...active].sort((a, b) => a[1].day - b[1].day)[0]
  const list = (
    <ul className="list-plain stack stack--sm">
      {subs.map(([id, s]) => (
        <li key={id}>
          <Link to={`/bills/${id}`} className="list-link">
            <span className="tile-icon"><Icon name={narrow ? 'receipt' : s.category === 'Storage' ? 'download' : 'receipt'} /></span>
            <span className="grow">
              <span className="strong block">{s.name}</span>
              <span className="caption muted">{s.category} · {rp(s.amount)} · {s.day} Dec</span>
            </span>
            {!s.active && <span className="badge badge--neutral">Stopped</span>}
            <Icon name="arrow-right" size={18} className="muted" />
          </Link>
        </li>
      ))}
    </ul>
  )

  if (narrow)
    return (
      <Page title="Subscriptions">
        <Card>
          <div>
            <h2 className="h3">Monthly total</h2>
            <p className="muted">{active.length} detected recurring payment{active.length === 1 ? '' : 's'}.</p>
          </div>
          <p className="display-sm success__big">{rp(total)}</p>
          {next && (
            <p className="banner banner--rose" role="status">
              <Icon name="info" size={18} />
              <span><span className="strong block">{billsIn(next[1].day)}</span>{next[1].name} is scheduled to charge {rp(next[1].amount)} on {next[1].day} December.</span>
            </p>
          )}
          {list}
        </Card>
      </Page>
    )

  return (
    <Page title="Subscriptions" subtitle="Bills and recurring payments">
      <div className="grid grid--main">
        <div className="stack">
          <section className="card card--navy">
            <p className="caption">Monthly total</p>
            <p className="display-sm">{rp(total)}</p>
            <p className="caption">{active.length} active recurring payment{active.length === 1 ? '' : 's'} detected.</p>
          </section>
          {next && (
            <div className="banner banner--warning" role="status">
              <Icon name="bell" />
              <div>
                <p className="strong">Next bill on {next[1].day} December</p>
                <p className="caption">{next[1].name} is scheduled to charge {rp(next[1].amount)}.</p>
              </div>
            </div>
          )}
          <Card title="Your subscriptions">{list}</Card>
        </div>
        <Upcoming />
      </div>
    </Page>
  )
}

export function Subscription() {
  const { id } = useParams()
  const { state, set } = useStore()
  const narrow = useNarrow()
  const [ask, setAsk] = useState(false)
  const s = state.subs[id]
  if (!s)
    return (
      <Page title="Subscription details">
        <Card>
          <div className="empty">
            <p className="strong">Subscription not found</p>
            <Button to="/bills">Back to subscriptions</Button>
          </div>
        </Card>
      </Page>
    )

  const setActive = (active) => set((st) => ({ subs: { ...st.subs, [id]: { ...st.subs[id], active } } }))

  return (
    <Page title={s.active ? 'Subscription details' : 'Payment source blocked'} subtitle={s.name}>
      <div className="grid grid--main">
        {s.active && narrow ? (
          <Card>
            <div>
              <h2 className="h3">{s.name}</h2>
              <p className="muted">Recurring billing source · Main Account</p>
            </div>
            <div className="row row--between">
              <span><span className="strong block">Next charge</span><span className="caption muted">{s.day} December</span></span>
              <span className="strong">{rp(s.amount)}</span>
            </div>
            <h3 className="h3">Payment history</h3>
            <div className="txn">
              <span className="txn__icon"><Icon name="arrow-up-right" size={18} /></span>
              <span className="grow">
                <span className="strong block">{s.name}</span>
                <span className="caption muted">Last month · Recurring payment</span>
              </span>
              <span className="strong">{rp(-s.amount)}</span>
            </div>
            <Button onClick={() => setAsk(true)}>Stop paying from VAloBank</Button>
          </Card>
        ) : s.active ? (
          <div className="stack">
            <Card>
              <div className="row row--sm">
                <span className="tile-icon"><Icon name="receipt" /></span>
                <div>
                  <p className="h3">{s.name}</p>
                  <p className="caption muted">Recurring billing source · Main Account</p>
                </div>
              </div>
              <KV rows={[['Next charge', `${s.day} December`], ['Amount', rp(s.amount), 'strong']]} />
            </Card>
            <Card title="Payment history">
              <ul className="list-plain">
                <li className="txn">
                  <span className="txn__icon"><Icon name="arrow-up-right" size={18} /></span>
                  <span className="grow">
                    <span className="strong block">{s.name}</span>
                    <span className="caption muted">Last month · Recurring payment</span>
                  </span>
                  <span className="strong">{rp(-s.amount)}</span>
                </li>
              </ul>
            </Card>
            <Button variant="danger" onClick={() => setAsk(true)}>Stop paying from VAloBank</Button>
          </div>
        ) : (
          <Card className="stack success">
            <div className="success__body">
              <StatusHero eyebrow="Completed" title="Future charges blocked" />
              <KV rows={[[s.name, ''], ['Source', 'VAloBank'], ['Status', 'Stopped', 'strong']]} />
            </div>
            <div className="row row--wrap">
              <Button to="/bills" className={narrow ? 'btn--block' : ''}>Back to subscriptions</Button>
              {!narrow && <Button variant="secondary" onClick={() => setActive(true)}>Allow payments again</Button>}
            </div>
          </Card>
        )}
        {!narrow && <Upcoming />}
      </div>
      {ask && (
        <Modal title="Stop paying from VAloBank?" onClose={() => setAsk(false)}>
          {narrow ? (
            <p className="banner banner--rose">
              <Icon name="shield-check" size={18} />
              <span><span className="strong block">Payment source only</span>This blocks future charges to VAloBank. Your subscription with {s.name} stays active.</span>
            </p>
          ) : (
            <div className="card card--rose">
              <p className="strong">Payment source only</p>
              <p className="caption">This blocks future charges to VAloBank. Your subscription with {s.name} stays active.</p>
            </div>
          )}
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setAsk(false)}>Keep payments</Button>
            <Button variant={narrow ? 'primary' : 'danger'} onClick={() => (setActive(false), setAsk(false))}>Confirm stop payments</Button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
