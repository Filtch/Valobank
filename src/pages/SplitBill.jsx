import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { fmtDate, newRef, nowIso, rp, useStore } from '../store'
import { AmountInput, Avatar, Button, Card, KV, PinModal, useNarrow, useQuickHome, useToast } from '../ui'

const FRIENDS = [
  { initials: 'AP', first: 'Andi', name: 'Andi Pratama' },
  { initials: 'DW', first: 'Dewi', name: 'Dewi Lestari' },
  { initials: 'RA', first: 'Rama', name: 'Rama Joseph' },
  { initials: 'SN', first: 'Sinta', name: 'Sinta Maharani' },
  { initials: 'BU', first: 'Budi', name: 'Budi Santoso' },
]

// "By item" (mobile Figma 10 Split Bill): each friend pays for what they ordered.
const MENU = [
  ['Ayam bakar', 75000],
  ['Nasi goreng', 45000],
  ['Sate ayam', 60000],
  ['Mie goreng', 40000],
  ['Es teh', 15000],
]
const DEFAULT_ITEM = { AP: 'Ayam bakar', DW: 'Nasi goreng', RA: 'Sate ayam', SN: 'Mie goreng', BU: 'Es teh' }
const price = (item) => MENU.find(([n]) => n === item)[1]

export default function SplitBill() {
  const { id } = useParams()
  const { state, set } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const quickHome = useQuickHome()
  const quick = !!quickHome
  const [confirming, setConfirming] = useState(false)
  const [bill, setBill] = useState(500000)
  const [today] = useState(nowIso)
  // Before login there is no payment to pick, so the user types the bill total (any bill, paid anywhere).
  const t = quick ? { id: 'quick', kind: 'Bill', date: today, amount: -bill, title: 'Shared bill' } : state.txns.find((x) => x.id === id)
  const meta = !quick && state.lastTransfer?.id === id ? state.lastTransfer : null
  const [picked, setPicked] = useState(['AP', 'DW', 'RA'])
  const [mode, setMode] = useState('equal') // equal | custom | item
  const [custom, setCustom] = useState({})
  const [items, setItems] = useState(DEFAULT_ITEM)
  const narrow = useNarrow()
  const [note, setNote] = useState('Dinner on Friday, thanks guys!')

  if (!quick && (!t || t.amount >= 0))
    return (
      <Page title="Split bill">
        <Card>
          <div className="empty">
            <p className="strong">Pick a payment to split</p>
            <p className="caption muted">Open a receipt for money you sent or spent, then choose Split bill.</p>
            <Button to="/history">Open history</Button>
          </div>
        </Card>
      </Page>
    )

  const total = meta ? meta.amount : -t.amount
  const people = FRIENDS.filter((f) => picked.includes(f.initials))
  const each = Math.round(total / (people.length + 1))
  const share = (f) => (mode === 'equal' ? each : mode === 'item' ? price(items[f.initials]) : custom[f.initials] ?? each)
  const others = people.reduce((a, f) => a + share(f), 0)
  const mine = total - others
  const err =
    quick && !Number.isSafeInteger(total) ? 'Enter a valid bill total.'
    : quick && total < 10000 ? 'Enter a bill total of at least Rp 10.000.'
    : !people.length ? 'Choose at least one friend.'
    : quick && people.some((f) => share(f) <= 0) ? 'Enter a positive amount for each friend.'
    : mine < 0 ? `Shares add up to more than ${rp(total)}.`
    : ''
  const togglePick = (k) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))

  const send = () => {
    if (err) return
    // A request is not a debit. Keep it separate from the payment ledger.
    const request = {
      id: newRef('SB'), date: nowIso(), note: note.trim(), total: others,
      shares: people.map((f) => ({ name: f.name, amount: share(f) })),
    }
    set((s) => ({ splitRequests: [request, ...s.splitRequests] }))
    toast(`${people.length} payment request${people.length > 1 ? 's' : ''} sent`)
    nav(quick ? quickHome : '/receipt/' + t.id, { replace: quick })
  }

  return (
    <Page
      title="Split bill"
      subtitle={`From your ${t.kind.toLowerCase()} · ${fmtDate(t.date)}`}
      footer={
        <>
          <div>
            <p className="caption muted">{mode === 'equal' ? 'Each friend pays' : 'Your share'}</p>
            <p className="h3">{rp(mode === 'equal' ? each : mine)}</p>
          </div>
          <Button onClick={quick ? () => setConfirming(true) : send} disabled={!!err}>
            {quick ? 'Review split' : `Send ${people.length} payment request${people.length === 1 ? '' : 's'}`}
          </Button>
        </>
      }
    >
      <div className="grid grid--main">
        <div className="stack">
          <Card>
            {quick ? (
              <div className="field">
                <label className="label" htmlFor="bill">Bill total</label>
                <AmountInput id="bill" value={bill} onChange={setBill} invalid={total < 10000} />
              </div>
            ) : (
              <>
                <p className="caption muted">From your {t.kind.toLowerCase()} · {fmtDate(t.date)}</p>
                <p className="display-sm">{rp(total)}</p>
              </>
            )}
            <p className="caption">{quick ? 'Works for any bill, even one you paid somewhere else.' : `${narrow ? 'Dinner with friends' : note || 'Shared payment'} · paid to ${meta?.to ?? t.title}`}</p>
          </Card>

          <Card title="Split with" action={<span className="caption muted">{people.length} selected</span>} className={narrow ? 'card--bare' : ''}>
            <div className="recipients">
              {FRIENDS.map((f) => (
                <button key={f.initials} type="button" className="recipient" aria-pressed={picked.includes(f.initials)} onClick={() => togglePick(f.initials)}>
                  <Avatar initials={f.initials} active={picked.includes(f.initials)} />
                  {f.first}
                </button>
              ))}
            </div>
            <div className="chips" role="group" aria-label="How to split">
              <button type="button" className={'chip' + (mode === 'equal' ? ' chip--active' : '')} aria-pressed={mode === 'equal'} onClick={() => setMode('equal')}>Split equally</button>
              <button type="button" className={'chip' + (mode === 'custom' ? ' chip--active' : '')} aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}>Custom amount</button>
              {narrow && <button type="button" className={'chip' + (mode === 'item' ? ' chip--active' : '')} aria-pressed={mode === 'item'} onClick={() => setMode('item')}>By item</button>}
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card title="Who pays what">
            <ul className="list-plain">
              <li className="txn">
                <Avatar initials="YO" />
                <span className="grow">
                  <span className="strong block">You</span>
                  <span className="caption pos">Your share · already paid</span>
                </span>
                <span className="strong nowrap">{rp(Math.max(0, mine))}</span>
              </li>
              {people.map((f) => (
                <li key={f.initials} className="txn">
                  <Avatar initials={f.initials} />
                  <span className="grow min0">
                    <span className="strong block">{f.name}</span>
                    <span className="caption muted">Request will be sent{mode === 'item' && ` · ${rp(share(f))}`}</span>
                  </span>
                  {mode === 'equal' ? (
                    <span className="strong nowrap">{rp(each)}</span>
                  ) : mode === 'item' ? (
                    <span className="split-input">
                      <label className="sr-only" htmlFor={'i-' + f.initials}>Item for {f.name}</label>
                      <span className="select">
                        <select id={'i-' + f.initials} value={items[f.initials]} onChange={(e) => setItems({ ...items, [f.initials]: e.target.value })}>
                          {MENU.map(([n]) => <option key={n}>{n}</option>)}
                        </select>
                        <Icon name="chevron-down" size={16} />
                      </span>
                    </span>
                  ) : (
                    <span className="split-input">
                      <label className="sr-only" htmlFor={'s-' + f.initials}>Share for {f.name}</label>
                      <AmountInput id={'s-' + f.initials} value={share(f)} onChange={(v) => setCustom({ ...custom, [f.initials]: v })} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {err && <p className="field-error" role="alert">{err}</p>}
          </Card>
          <Card className={narrow ? 'card--bare' : ''}>
            <label className="label" htmlFor="snote">Note for friends</label>
            <input id="snote" className="input" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
          </Card>
        </div>
      </div>
      {confirming && (
        <PinModal title="Confirm split bill" confirmLabel="Send requests" onClose={() => setConfirming(false)} onSuccess={send}>
          <KV rows={[
            ['Bill total', rp(total)],
            ...people.map((f) => [f.name, rp(share(f))]),
            ['Total requested', rp(others), 'strong'],
          ]} />
          <p className="caption muted">This sends payment requests. No money leaves your account.</p>
        </PinModal>
      )}
    </Page>
  )
}
