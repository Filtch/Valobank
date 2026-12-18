import { useState } from 'react'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { newRef, nowIso, rp, useStore } from '../store'
import { Button, Card, Chips, Toggle, useToast } from '../ui'
import { NewPocket, Pocket } from './Dashboard'

const HOLIDAY = 'Holiday Bali'

export default function Pockets() {
  const { state, set } = useStore()
  const toast = useToast()
  const [newPocket, setNewPocket] = useState(false)
  const { food, personal } = state.pockets
  const rules = state.pocketRules
  // Keys: 'main', 'food', or a personal pocket index as a string (select values are strings).
  const accounts = [
    ['main', 'Main Account', state.balance],
    ['food', food.name, food.balance],
    ...personal.map((p, i) => [String(i), p.name, p.balance]),
  ]
  const [from, setFrom] = useState('main')
  const [to, setTo] = useState(String(Math.max(0, personal.findIndex((p) => p.name === HOLIDAY))))
  const [amount, setAmount] = useState(250000)
  const total = food.balance + personal.reduce((a, p) => a + p.balance, 0)
  const name = (k) => accounts.find((a) => a[0] === k)?.[1]
  const available = accounts.find((a) => a[0] === from)?.[2] ?? 0
  const err =
    from === to ? 'Choose two different pockets.'
    : rules.lockHoliday && name(from) === HOLIDAY ? `${HOLIDAY} is locked until 1 Jun 2027.`
    : amount > available ? `Not enough in ${name(from)}. Available: ${rp(available)}.`
    : ''

  const move = () => {
    if (err) return
    set((s) => {
      const next = { pockets: { ...s.pockets, personal: [...s.pockets.personal] } }
      const shift = (k, d) => {
        if (k === 'main') next.balance = s.balance + d
        else if (k === 'food') next.pockets.food = { ...s.pockets.food, balance: s.pockets.food.balance + d }
        else next.pockets.personal[k] = { ...next.pockets.personal[k], balance: next.pockets.personal[k].balance + d }
      }
      shift(from, -amount)
      shift(to, amount)
      // History lists the Main Account, so only moves in or out of it are recorded there.
      const touchesMain = from === 'main' || to === 'main'
      if (touchesMain) {
        const txn = from === 'main'
          ? { title: `Moved to ${name(to)}`, amount: -amount }
          : { title: `Moved from ${name(from)}`, amount }
        next.txns = [{ id: newRef(), date: nowIso(), kind: 'Pocket', ...txn }, ...s.txns]
      }
      return next
    })
    toast(`${rp(amount)} moved to ${name(to)}`)
  }

  const rule = (k) => (v) => set((s) => ({ pocketRules: { ...s.pocketRules, [k]: v } }))

  return (
    <Page title="Pockets" subtitle="Personal savings goals">
      <div className="grid grid--main">
        <div className="stack">
          <section className="card card--navy stack stack--sm">
            <p className="caption">Total in pockets</p>
            <p className="display-sm">{rp(total)}</p>
            <p className="caption">Main balance {rp(state.balance)} · {personal.length + 1} pockets</p>
            <span className="badge badge--success self-start"><Icon name="arrow-up-right" size={14} />Auto-saved +{rp(750000)} this month</span>
          </section>

          <Card title="Your pockets" action={<button type="button" className="link" onClick={() => setNewPocket(true)}>+ New</button>}>
            <div className="pockets pockets--grid">
              <Pocket onClick={() => setTo('food')} icon="receipt" name={food.name} balance={food.balance} pct={(food.balance / food.target) * 100}
                sub={`${Math.round((food.balance / food.target) * 100)}% of ${rp(food.target)}`} />
              {personal.map((p, i) => (
                <Pocket key={p.name} onClick={() => setTo(String(i))} icon={p.icon ?? 'wallet'} name={p.name} balance={p.balance}
                  pct={(p.balance / p.target) * 100} sub={p.note ?? `${Math.round((p.balance / p.target) * 100)}% of ${rp(p.target)}`} />
              ))}
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card title="Move money">
            <p className="caption muted">Instant and free between your pockets</p>
            <div className="field">
              <label className="label" htmlFor="mfrom">From</label>
              <div className="select">
                <select id="mfrom" value={from} onChange={(e) => setFrom(e.target.value)}>
                  {accounts.map(([k, n, b]) => <option key={k} value={k}>{n} · {rp(b)}</option>)}
                </select>
                <Icon name="chevron-down" size={18} />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="mto">To</label>
              <div className="select">
                <select id="mto" value={to} onChange={(e) => setTo(e.target.value)}>
                  {accounts.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                </select>
                <Icon name="chevron-down" size={18} />
              </div>
            </div>
            <Chips label="Amount" options={[100000, 250000, 500000]} value={amount} onChange={setAmount} format={rp} />
            {err && <p className="field-error" role="alert">{err}</p>}
            <Button onClick={move} disabled={!!err} className="btn--block">Move {rp(amount)}</Button>
          </Card>

          <Card title="Auto-save rules">
            <Toggle icon="refresh" label="Round up every purchase" description={`Spare change goes to ${HOLIDAY}`} checked={rules.roundUp} onChange={rule('roundUp')} />
            <Toggle icon="calendar" label="Save 10% of every salary" description="Into Emergency Fund on payday" checked={rules.salary} onChange={rule('salary')} />
            <Toggle icon="lock" label={`Lock ${HOLIDAY}`} description="No withdrawals until 1 Jun 2027" checked={rules.lockHoliday} onChange={rule('lockHoliday')} />
          </Card>
        </div>
      </div>
      {newPocket && <NewPocket onClose={() => setNewPocket(false)} />}
    </Page>
  )
}
