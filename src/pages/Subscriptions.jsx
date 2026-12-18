import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Button, Card, KV, Modal, StatusHero } from '../ui'

function Upcoming() {
  return (
    <Card title="Upcoming bills">
      <p className="caption muted">Check upcoming charges against your projected balance.</p>
      <Button variant="secondary" to="/payday" icon="calendar">Open Payday Planner</Button>
    </Card>
  )
}

export function Subscriptions() {
  const { state } = useStore()
  const subs = Object.entries(state.subs)
  const active = subs.filter(([, s]) => s.active)
  const total = active.reduce((a, [, s]) => a + s.amount, 0)
  const next = [...active].sort((a, b) => a[1].day - b[1].day)[0]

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
          <Card title="Your subscriptions">
            <ul className="list-plain stack stack--sm">
              {subs.map(([id, s]) => (
                <li key={id}>
                  <Link to={`/bills/${id}`} className="list-link">
                    <span className="tile-icon"><Icon name={s.category === 'Storage' ? 'download' : 'receipt'} /></span>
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
          </Card>
        </div>
        <Upcoming />
      </div>
    </Page>
  )
}

export function Subscription() {
  const { id } = useParams()
  const { state, set } = useStore()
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
        {s.active ? (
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
          <Card className="stack">
            <StatusHero eyebrow="Completed" title="Future charges blocked" />
            <KV rows={[[s.name, ''], ['Source', 'VAloBank'], ['Status', 'Stopped', 'strong']]} />
            <div className="row row--wrap">
              <Button to="/bills">Back to subscriptions</Button>
              <Button variant="secondary" onClick={() => setActive(true)}>Allow payments again</Button>
            </div>
          </Card>
        )}
        <Upcoming />
      </div>
      {ask && (
        <Modal title="Stop paying from VAloBank?" onClose={() => setAsk(false)}>
          <div className="card card--rose">
            <p className="strong">Payment source only</p>
            <p className="caption">This blocks future charges to VAloBank. Your subscription with {s.name} stays active.</p>
          </div>
          <div className="row row--end">
            <Button variant="secondary" onClick={() => setAsk(false)}>Keep payments</Button>
            <Button variant="danger" onClick={() => (setActive(false), setAsk(false))}>Confirm stop payments</Button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
