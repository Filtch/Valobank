import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { AmountInput, Button, Card, Chips, PinModal, useNarrow, useToast } from '../ui'

const THR = 5000000
const plan = (adjusted) => [
  { key: 'Mudik', icon: 'home', amount: adjusted ? 2200000 : 2000000, to: null },
  { key: 'GIFT', icon: 'gift', amount: 1200000, to: '/thr/gift' },
  { key: 'Zakat', icon: 'heart', amount: 500000, to: '/zakat' },
  { key: 'Savings', icon: 'wallet', amount: adjusted ? 1100000 : 1300000, to: null },
]

function HolidayAside() {
  return (
    <section className="card card--navy stack stack--sm">
      <p className="caption">Holiday budget</p>
      <p className="h3">{rp(THR)} received</p>
      <Button variant="light" to="/payday" icon="calendar">Plan your next payday</Button>
    </section>
  )
}

export function Thr() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const items = plan(state.thrAdjusted)
  const narrow = useNarrow()
  if (narrow)
    return (
      <Page title="THR Planner">
        <Card>
          <span className="badge badge--success">THR received</span>
          <p className="display-sm success__big">{rp(THR)}</p>
          <p className="muted">Plan every rupiah across four categories.</p>
          <ul className="list-plain thr-bars">
            {items.map((i) => (
              <li key={i.key}>
                <span className="row row--between">
                  <span className="strong">{i.key === 'GIFT' ? 'Angpao' : i.key}</span>
                  <span className="strong">{rp(i.amount)}</span>
                </span>
                <span className={'progress' + (i.key === 'Savings' ? ' progress--teal' : '')} aria-hidden="true">
                  <span style={{ width: (i.amount / THR) * 100 + '%' }} />
                </span>
              </li>
            ))}
          </ul>
          <Button variant="secondary" onClick={() => set({ thrAdjusted: !state.thrAdjusted })}>
            {state.thrAdjusted ? 'Restore original plan' : `Move ${rp(200000)} to Mudik`}
          </Button>
          <Button to="/thr/gift">Send digital angpao</Button>
        </Card>
      </Page>
    )
  return (
    <Page title="THR Planner" subtitle="Plan every rupiah across four categories.">
      <div className="grid grid--main">
        <Card>
          <p className="caption muted">THR received</p>
          <p className="display-sm">{rp(THR)}</p>
          <div className="stackbar" aria-hidden="true">
            {items.map((i) => <span key={i.key} className={'stackbar--' + i.key.toLowerCase()} style={{ width: (i.amount / THR) * 100 + '%' }} />)}
          </div>
          <ul className="list-plain stack stack--sm">
            {items.map((i) => {
              const body = (
                <>
                  <span className={'tile-icon tile-icon--' + i.key.toLowerCase()}><Icon name={i.icon} /></span>
                  <span className="grow">
                    <span className="strong block">{i.key}</span>
                    <span className="caption muted">{Math.round((i.amount / THR) * 100)}% of THR</span>
                  </span>
                  <span className="strong">{rp(i.amount)}</span>
                  {i.to && <Icon name="arrow-right" size={18} className="muted" />}
                </>
              )
              return (
                <li key={i.key}>
                  {i.to ? (
                    <button type="button" className="list-link" onClick={() => nav(i.to)}>{body}</button>
                  ) : (
                    <div className="list-link list-link--static">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="row row--wrap">
            <Button variant="secondary" icon={state.thrAdjusted ? 'refresh' : 'arrow-right'} onClick={() => set({ thrAdjusted: !state.thrAdjusted })}>
              {state.thrAdjusted ? 'Restore original plan' : `Move ${rp(200000)} to Mudik`}
            </Button>
            <Button to="/thr/gift" icon="gift">Send digital GIFT</Button>
          </div>
        </Card>
        <HolidayAside />
      </div>
    </Page>
  )
}

const DESIGNS = ['Crescent', 'Warm Wishes']
const MSG = 'Eid Mubarak! Wishing you a peaceful and joyful Lebaran.'

export function Gift() {
  const { state, pay } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [amount, setAmount] = useState(150000)
  const [design, setDesign] = useState(DESIGNS[0])
  const [msg, setMsg] = useState(MSG)
  const [view, setView] = useState('edit') // edit | sealed | opened | pin
  const narrow = useNarrow()
  const err = amount < 10000 ? 'Minimum GIFT is Rp 10.000.' : amount > state.balance ? 'Not enough balance.' : ''

  const send = () => {
    pay({ title: 'GIFT to Naya Pratama', kind: 'GIFT', amount: -amount })
    toast(`GIFT of ${rp(amount)} sent to Naya Pratama`)
    nav('/thr')
  }

  const pin = view === 'pin' && (
    <PinModal title="Send GIFT" confirmLabel="Send GIFT" onClose={() => setView('opened')} onSuccess={send}>
      <p className="muted">{rp(amount)} to Naya Pratama with the {design} card.</p>
    </PinModal>
  )

  if (narrow)
    return (
      <Page title={view === 'edit' ? 'Digital Angpao' : 'Recipient View'}>
        {view === 'edit' ? (
          <Card>
            <div>
              <h2 className="h3">Send an angpao</h2>
              <p className="muted">Choose a greeting card and preview the recipient view.</p>
            </div>
            <div className="field">
              <span className="label">Recipient</span>
              <div className="input input--readonly input--affix input--verified">
                <span>Naya Pratama</span>
                <span className="badge badge--success"><Icon name="check" size={14} />Verified</span>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="gamount">Amount</label>
              <AmountInput id="gamount" value={amount} onChange={setAmount} invalid={!!err} />
              {err && <p className="field-error" role="alert">{err}</p>}
            </div>
            <div className="pills">
              <Chips label="Greeting card" options={DESIGNS} value={design} onChange={setDesign} />
            </div>
            <p className="banner banner--success caption">
              <Icon name="check" size={18} />
              <span><span className="strong block">{design}</span>{msg}</span>
            </p>
            <Button onClick={() => setView('sealed')} disabled={!!err}>Preview recipient view</Button>
          </Card>
        ) : view === 'sealed' ? (
          <div className="stack">
            <section className="card card--navy angpao">
              <Icon name="receipt" size={30} />
              <p className="h2">An angpao for you</p>
              <p className="h3">{design} · From {state.user.name}</p>
              <p className="caption">{msg}</p>
            </section>
            <Button onClick={() => setView('opened')}>Open angpao</Button>
          </div>
        ) : (
          <div className="stack">
            <section className="card angpao angpao--open">
              <Icon name="check" size={28} />
              <p className="h2">You received an angpao</p>
              <p className="h3">{rp(amount)}</p>
              <p className="caption">{msg}</p>
            </section>
            <Button to="/thr">Back to THR Planner</Button>
            <Button variant="secondary" onClick={() => setView('pin')}>Send {rp(amount)} to Naya</Button>
          </div>
        )}
        {pin}
      </Page>
    )

  return (
    <Page title="Digital GIFT" subtitle={view === 'edit' ? 'Choose a greeting card and preview the recipient view.' : 'Recipient view'}>
      <div className="grid grid--main">
        {view === 'edit' ? (
          <Card className="stack">
            <h2 className="h3">Send a GIFT</h2>
            <div className="field">
              <span className="label">Recipient</span>
              <div className="input input--readonly input--affix">
                <span className="strong">Naya Pratama</span>
                <span className="badge badge--success"><Icon name="check" size={14} />Verified</span>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="gamount">Amount</label>
              <AmountInput id="gamount" value={amount} onChange={setAmount} invalid={!!err} />
              {err && <p className="field-error" role="alert">{err}</p>}
              <Chips label="Quick amounts" options={[50000, 100000, 150000, 250000]} value={amount} onChange={setAmount} format={rp} />
            </div>
            <fieldset className="field">
              <legend className="label">Greeting card</legend>
              <div className="designs">
                {DESIGNS.map((d) => (
                  <button key={d} type="button" aria-pressed={design === d} className={'gift-card gift-card--sm gift-card--' + d.split(' ')[0].toLowerCase()} onClick={() => setDesign(d)}>
                    <Icon name={d === 'Crescent' ? 'gift' : 'heart'} size={22} />
                    {d}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="field">
              <label className="label" htmlFor="gmsg">Message</label>
              <textarea id="gmsg" className="input" rows={3} maxLength={160} value={msg} onChange={(e) => setMsg(e.target.value)} />
              <p className="caption muted">{msg.length}/160</p>
            </div>
            <Button onClick={() => setView('sealed')} disabled={!!err}>Preview recipient view</Button>
          </Card>
        ) : (
          <Card className="stack">
            <div className={'gift-card gift-card--' + design.split(' ')[0].toLowerCase()}>
              {view === 'sealed' ? (
                <>
                  <Icon name="gift" size={40} />
                  <p className="h2">A GIFT for you</p>
                  <p className="caption">{design} · From {state.user.name}</p>
                  <p>{msg}</p>
                  <Button variant="light" onClick={() => setView('opened')}>Open GIFT</Button>
                </>
              ) : (
                <>
                  <p className="caption">You received a GIFT</p>
                  <p className="display-sm">{rp(amount)}</p>
                  <p>{msg}</p>
                </>
              )}
            </div>
            <p className="caption muted center">This is what Naya sees. Nothing is sent until you confirm.</p>
            <div className="row row--wrap">
              <Button variant="secondary" icon="arrow-left" onClick={() => setView('edit')}>Edit GIFT</Button>
              <Button onClick={() => setView('pin')}>Send {rp(amount)}</Button>
            </div>
          </Card>
        )}
        <HolidayAside />
      </div>
      {pin}
    </Page>
  )
}
