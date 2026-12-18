import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Notifications, Page } from '../Layout'
import { Icon } from '../icons'
import { newRef, nowIso, rp, useStore } from '../store'
import { AmountInput, Avatar, Button, Card, Chips, Modal, useNarrow, useToast } from '../ui'
import { TxnGroups, TxnTable } from './History'
import { DayDetail, ForecastChart, PaydayCalendar } from './Payday'

const greeting = () => {
  const h = new Date().getHours()
  return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : h < 19 ? 'Good evening' : 'Good night'
}

const QUICK = [
  { to: '/transfer', icon: 'send', label: 'Transfer' },
  { to: '/qr', icon: 'qr-code', label: 'QR Pay' },
  { to: '/topup', icon: 'smartphone', label: 'Top Up' },
  { to: '/bills', icon: 'receipt', label: 'Bills' },
]

const SERVICES = [
  { to: '/arisan', icon: 'users', title: 'Arisan', text: "Track your group's contributions and rotation." },
  { to: '/bills', icon: 'receipt', title: 'Subscriptions', text: 'Manage recurring payments.' },
  { to: '/services', icon: 'grid', title: 'More services', text: 'THR Planner, Virtual Card, Zakat and Shared Pocket.' },
]

export function ListLink({ to, icon, title, text }) {
  return (
    <Link to={to} className="list-link">
      <span className="tile-icon">
        <Icon name={icon} />
      </span>
      <span className="grow">
        <span className="strong block">{title}</span>
        <span className="caption muted">{text}</span>
      </span>
      <Icon name="arrow-right" size={18} className="muted" />
    </Link>
  )
}

export function NewPocket({ onClose }) {
  const { state, set } = useStore()
  const nav = useNavigate()
  const [step, setStep] = useState('type')
  const [name, setName] = useState('')
  const [target, setTarget] = useState(0)
  const [err, setErr] = useState('')
  const narrow = useNarrow()

  if (step === 'type')
    return (
      <Modal title="New pocket" onClose={onClose}>
        <div className="stack stack--sm">
          <button type="button" className="list-link" onClick={() => nav('/pockets/family')}>
            <span className="tile-icon"><Icon name={narrow ? 'user' : 'users'} /></span>
            <span className="grow">
              <span className="strong block">Shared pocket</span>
              <span className="caption muted">Save as a group and approve large withdrawals.</span>
            </span>
            <Icon name="arrow-right" size={18} />
          </button>
          <button type="button" className="list-link" onClick={() => setStep('personal')}>
            <span className="tile-icon"><Icon name={narrow ? 'receipt' : 'wallet'} /></span>
            <span className="grow">
              <span className="strong block">Personal pocket</span>
              <span className="caption muted">{narrow ? 'Return to your existing personal pockets.' : 'Set a goal and track it in My Pockets.'}</span>
            </span>
            <Icon name="arrow-right" size={18} />
          </button>
        </div>
      </Modal>
    )

  const save = (e) => {
    e.preventDefault()
    if (!name.trim()) return setErr('Give your pocket a name.')
    if (state.pockets.personal.some((p) => p.name.toLowerCase() === name.trim().toLowerCase()))
      return setErr('You already have a pocket with this name.')
    if (target < 10000) return setErr('Set a target of at least Rp 10.000.')
    set((s) => ({ pockets: { ...s.pockets, personal: [...s.pockets.personal, { name: name.trim(), balance: 0, target }] } }))
    onClose()
  }
  return (
    <Modal title="Personal pocket" onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <div className="field">
          <label className="label" htmlFor="pname">Pocket name</label>
          <input id="pname" className="input" value={name} placeholder="e.g. Holiday" onChange={(e) => (setName(e.target.value), setErr(''))} />
        </div>
        <div className="field">
          <label className="label" htmlFor="ptarget">Target</label>
          <AmountInput id="ptarget" value={target} onChange={(v) => (setTarget(v), setErr(''))} />
        </div>
        {err && <p className="field-error" role="alert">{err}</p>}
        <div className="row row--end">
          <Button variant="secondary" onClick={() => setStep('type')}>Back</Button>
          <Button type="submit">Create pocket</Button>
        </div>
      </form>
    </Modal>
  )
}

// Moves money between your own accounts: no fee, and it doesn't count as spending.
export function AddMoney({ pocket, onClose }) {
  const { state, set } = useStore()
  const toast = useToast()
  const [amount, setAmount] = useState(100000)
  const p = pocket === 'food' ? state.pockets.food : state.pockets.personal[pocket]
  const err = amount < 10000 ? 'Move at least Rp 10.000.' : amount > state.balance ? `Not enough balance. Available: ${rp(state.balance)}.` : ''
  const move = (e) => {
    e.preventDefault()
    if (err) return
    const txn = { id: newRef(), date: nowIso(), title: `Moved to ${p.name}`, kind: 'Pocket', amount: -amount }
    set((s) => {
      const add = (x) => ({ ...x, balance: x.balance + amount })
      const pockets = pocket === 'food'
        ? { ...s.pockets, food: add(s.pockets.food) }
        : { ...s.pockets, personal: s.pockets.personal.map((x, i) => (i === pocket ? add(x) : x)) }
      return { balance: s.balance - amount, pockets, txns: [txn, ...s.txns] }
    })
    toast(`${rp(amount)} moved to ${p.name}`)
    onClose()
  }
  return (
    <Modal title={`Add money to ${p.name}`} onClose={onClose} size="sm">
      <form className="stack" onSubmit={move} noValidate>
        <p className="caption muted">From Main Account · Available {rp(state.balance)}</p>
        <div className="field">
          <label className="label" htmlFor="pamount">Amount</label>
          <AmountInput id="pamount" value={amount} onChange={setAmount} invalid={!!err} />
          {err && <p className="field-error" role="alert">{err}</p>}
          <Chips label="Quick amounts" options={[50000, 100000, 250000, 500000]} value={amount} onChange={setAmount} format={rp} />
        </div>
        <p className="caption muted">Pocket balance after: {rp(p.balance + (err ? 0 : amount))} of {rp(p.target)}</p>
        <div className="row row--end">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!!err}>Add money</Button>
        </div>
      </form>
    </Modal>
  )
}

export function Pocket({ to, onClick, icon, name, balance, sub, pct, masked }) {
  const body = (
    <>
      <div className="row row--between">
        <span className="row row--sm">
          <span className="tile-icon tile-icon--sm"><Icon name={icon} size={16} /></span>
          <span className="strong">{name}</span>
        </span>
        {to && <Icon name="arrow-right" size={16} className="muted" />}
        {onClick && <Icon name="plus" size={16} className="muted" label="Add money" />}
      </div>
      <p className="h3">{masked ? 'Rp •••••' : rp(balance)}</p>
      {pct != null && (
        <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${name} progress`}>
          <span style={{ width: Math.min(100, pct) + '%' }} />
        </div>
      )}
      <p className="caption muted">{sub}</p>
    </>
  )
  if (to) return <Link to={to} className="pocket">{body}</Link>
  return (
    <button type="button" className="pocket" onClick={onClick}>
      {body}
    </button>
  )
}

// "Spent this week" card from the mobile Figma (2 Dashboard). Demo numbers, not computed from transactions.
const WEEK = [
  { d: 'M', v: 0.45 }, { d: 'T', v: 0.7 }, { d: 'W', v: 0.35 }, { d: 'T', v: 0.85, today: true },
  { d: 'F', v: 0 }, { d: 'S', v: 0 }, { d: 'S', v: 0 },
]
function SpentThisWeek({ masked }) {
  return (
    <Card className="only-narrow dash-spent">
      <div className="row row--between row--top">
        <div>
          <p className="caption muted">Spent this week</p>
          <p className="h2">{masked ? 'Rp •••••' : rp(1240000)}</p>
        </div>
        <span className="badge badge--success"><Icon name="arrow-down-left" size={14} />18% less</span>
      </div>
      <div className="week" role="img" aria-label="Spending Monday to Thursday, highest today">
        {WEEK.map((b, i) => (
          <span key={i} className={'week__col' + (b.today ? ' is-today' : '')}>
            <span className="week__bar" style={{ height: Math.max(4, b.v * 64) + 'px' }} />
            <span className="caption">{b.d}</span>
          </span>
        ))}
      </div>
      <div className="row row--wrap row--sm">
        <span className="tag"><i className="dot-sm dot-sm--primary" />Food 42%</span>
        <span className="tag"><i className="dot-sm" />Transport 23%</span>
        <span className="tag"><i className="dot-sm" />Shopping 18%</span>
      </div>
      <p className="caption">Tip: you usually top up GoPay on Fridays. Move {rp(200000)} into Food & Dining to stay on budget.</p>
      <Button variant="secondary" to="/payday" className="btn--block">See plan</Button>
    </Card>
  )
}

export default function Dashboard() {
  const { state, set } = useStore()
  const [day, setDay] = useState(null)
  const [newPocket, setNewPocket] = useState(false)
  const [fund, setFund] = useState(null) // 'food' | personal pocket index
  const masked = state.settings.privacy
  const togglePrivacy = () => set((s) => ({ settings: { ...s.settings, privacy: !s.settings.privacy } }))
  const food = state.pockets.food
  const family = state.pockets.family.members.reduce((a, m) => a + m.amount, 0)
  const hide = (
    <button type="button" className="pill-btn" aria-pressed={masked} onClick={togglePrivacy}>
      <Icon name={masked ? 'eye' : 'eye-off'} size={16} />
      {masked ? 'Show' : 'Hide'}
    </button>
  )

  return (
    <Page
      home
      title={`${greeting()}, ${state.user.name}`}
      subtitle={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
    >
      <section className="m-hero only-narrow" aria-label="Total balance">
        <div className="row row--between">
          <Link to="/settings" className="m-hero__me">
            <Avatar initials={state.user.initials} tone="primary" />
            <span>
              <span className="caption block">{greeting()},</span>
              <span className="strong">{state.user.name}</span>
            </span>
          </Link>
          <Notifications />
        </div>
        <div className="m-hero__card">
          <div className="row row--between">
            <span className="balance__label">Total balance</span>
            {hide}
          </div>
          <p className="display">{masked ? 'Rp ••••••••' : rp(state.balance)}</p>
          <p className="balance__acct">Main Account · •••• {state.user.account}</p>
          {masked && <p className="caption m-hero__privacy"><Icon name="eye-off" size={14} /> Privacy mode on · all amounts hidden</p>}
        </div>
      </section>

      {state.banner && (
        <div className="banner banner--success" role="status">
          <Icon name="check" />
          <div className="grow">
            <p className="strong">{state.banner.title}</p>
            <p className="caption">{state.banner.text}</p>
          </div>
          <button type="button" className="icon-btn icon-btn--ghost" aria-label="Dismiss" onClick={() => set({ banner: null })}>
            <Icon name="x" size={18} />
          </button>
        </div>
      )}

      <div className="grid grid--dash">
        <div className="stack dash-quick">
          <section className="balance only-wide" aria-label="Total balance">
            <div className="row row--between">
              <span className="balance__label">Total balance</span>
              {hide}
            </div>
            <p className="display">{masked ? 'Rp ••••••••' : rp(state.balance)}</p>
            <p className="balance__acct">Main Account · •••• {state.user.account}</p>
            {masked && <p className="caption balance__acct">Privacy Mode is on.</p>}
            <div className="balance__stats">
              <div>
                <span className="caption">Income this month</span>
                <span className="strong">{masked ? '••••••' : rp(state.income, true)}</span>
              </div>
              <div>
                <span className="caption">Spending this month</span>
                <span className="strong">{masked ? '••••••' : rp(-state.spending)}</span>
              </div>
            </div>
          </section>

          <nav className="card quick" aria-label="Quick actions">
            {QUICK.map((q) => (
              <Link key={q.label} to={q.to} className="quick__item">
                <span className="quick__icon"><Icon name={q.icon} /></span>
                {q.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="stack stack--sm only-narrow dash-links">
          <ListLink to="/arisan" icon="users" title="Arisan" text="Check contributions and the next draw." />
          <ListLink to="/services" icon="landmark" title="More services" text="Virtual Card, THR Planner, Zakat and Shared Pocket." />
        </div>

        <Card title="Recent Transactions" action={<Link to="/history" className="link">See all</Link>} className="recent">
          {state.txns.length ? (
            <TxnGroups txns={state.txns.slice(0, 5)} masked={masked} />
          ) : (
            <div className="empty">
              <p className="strong">No transactions yet</p>
              <p className="caption muted">Your first transfer or top up will appear here.</p>
            </div>
          )}
        </Card>

        <Card title="Banking services" className="only-wide">
          <div className="stack stack--sm">
            {SERVICES.map((s) => (
              <ListLink key={s.title} {...s} />
            ))}
          </div>
        </Card>

        <Card title="Weekly Insight" action={<Link to="/payday" className="link">See plan</Link>} className="only-wide">
          <p className="caption muted">Bills and paydays visible at a glance.</p>
          <ForecastChart compact />
        </Card>
        <SpentThisWeek masked={masked} />

        <Card
          title="My Pockets"
          className="dash-pockets"
          action={
            <>
              <button type="button" className="link only-wide" onClick={() => setNewPocket(true)}>+ New</button>
              <Link to="/pockets" className="link only-narrow">Manage</Link>
            </>
          }
        >
          <p className="caption muted only-wide">Manage personal and shared goals.</p>
          <div className="pockets">
            <Pocket onClick={() => setFund('food')} icon="receipt" name={food.name} balance={food.balance} pct={(food.balance / food.target) * 100}
              sub={`${Math.round((food.balance / food.target) * 100)}% of ${rp(food.target)}`} masked={masked} />
            {state.pockets.personal.map((p, i) => (
              <Pocket key={p.name} onClick={() => setFund(i)} icon={p.icon ?? 'wallet'} name={p.name} balance={p.balance} pct={(p.balance / p.target) * 100}
                sub={p.note ?? `${Math.round((p.balance / p.target) * 100)}% of ${rp(p.target)}`} masked={masked} />
            ))}
            <Pocket to="/pockets/family" icon="users" name="Family Pocket" balance={family} sub="Saving together" masked={masked} />
            <button type="button" className="pocket pocket--new only-narrow" onClick={() => setNewPocket(true)}>
              <Icon name="plus" /> New pocket
            </button>
          </div>
        </Card>

        <Card className="only-wide">
          <PaydayCalendar onPick={setDay} />
        </Card>

        <Card title="Transaction history" action={<Link to="/history" className="link">See all</Link>} className="span-2 only-wide">
          <TxnTable txns={state.txns.slice(0, 3)} masked={masked} />
        </Card>
      </div>

      {day && <DayDetail day={day} onClose={() => setDay(null)} />}
      {newPocket && <NewPocket onClose={() => setNewPocket(false)} />}
      {fund != null && <AddMoney pocket={fund} onClose={() => setFund(null)} />}
    </Page>
  )
}
