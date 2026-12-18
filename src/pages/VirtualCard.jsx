import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Card, Chips, Toggle, useNarrow, useToast } from '../ui'

export default function VirtualCard() {
  const { state, set } = useStore()
  const toast = useToast()
  const [reveal, setReveal] = useState(false)
  const c = state.card
  const upd = (patch) => set((s) => ({ card: { ...s.card, ...patch } }))
  const narrow = useNarrow()
  const freeze = (v) => (upd({ frozen: v }), toast(v ? 'Card frozen' : 'Card unfrozen'))
  const single = (v) => (upd({ singleUse: v }), toast(v ? 'Single-use on' : 'Card is now multi-use'))
  const limit = (v) => (upd({ limit: v }), toast(`Limit updated to ${rp(v)}`))

  if (narrow)
    return (
      <Page title="Virtual Card">
        <div className="stack">
          <Card>
            <div>
              <h2 className="h3">Virtual card</h2>
              <p className="muted">Online payments with a separate card number.</p>
            </div>
            <button
              type="button"
              className={'vcard vcard--m' + (c.frozen ? ' vcard--frozen' : '')}
              aria-pressed={reveal}
              aria-label={reveal ? 'Hide card details' : 'Show card details'}
              onClick={() => setReveal(!reveal)}
            >
              <span className="row row--sm strong"><Icon name="shield-check" size={18} /> VAloBank Virtual</span>
              <span className="vcard__num">
                {reveal ? c.number : <>•••• •••• •••• <span className="vcard__last">{c.number.slice(-4)}</span></>}
              </span>
              <span className="caption">{state.user.name.toUpperCase()}</span>
              <span className="caption">{reveal ? `EXP ${c.exp} · CVV shown in the live app` : 'Tap to see card details'}</span>
            </button>
            <span className={'badge ' + (c.frozen ? 'badge--neutral' : 'badge--success')}>{c.frozen ? 'Frozen' : 'Ready'}</span>
            <div>
              <Toggle label="Freeze" description="Pause online card payments." checked={c.frozen} onChange={freeze} />
              <Toggle label="Single-use" description="Rotate card number after the next payment." checked={c.singleUse} onChange={single} />
            </div>
          </Card>
          <Card title="Spending limit">
            <div className="pills">
              <Chips label="Spending limit" options={[1000000, 3000000]} value={c.limit} format={rp} onChange={limit} />
            </div>
            <div className="txn">
              <span className="txn__icon"><Icon name="arrow-up-right" size={18} /></span>
              <span className="grow">
                <span className="strong block">Digital Marketplace</span>
                <span className="caption muted">14 Dec · Online purchase</span>
              </span>
              <span className="strong">{rp(-149000)}</span>
            </div>
          </Card>
        </div>
      </Page>
    )

  return (
    <Page title="Virtual Card" subtitle="Online payments with a separate card number.">
      <div className="grid grid--main">
        <div className="stack">
          <button
            type="button"
            className={'vcard' + (c.frozen ? ' vcard--frozen' : '')}
            aria-pressed={reveal}
            aria-label={reveal ? 'Hide card details' : 'Show card details'}
            onClick={() => setReveal(!reveal)}
          >
            <span className="row row--between">
              <span className="strong">VAloBank Virtual</span>
              <span className={'badge ' + (c.frozen ? 'badge--light' : 'badge--success')}>{c.frozen ? 'Frozen' : 'Ready'}</span>
            </span>
            <span className="vcard__num">{reveal ? c.number : '•••• •••• •••• ' + c.number.slice(-4)}</span>
            <span className="row row--between">
              <span className="caption">{state.user.name.toUpperCase()}</span>
              {reveal ? (
                <span className="caption">EXP {c.exp} · CVV shown in the live app</span>
              ) : (
                <span className="caption">Tap to see card details</span>
              )}
            </span>
          </button>
          <p className="caption muted">Demo card. Details are for this prototype only.</p>

          <Card title="Card controls">
            <Toggle icon="lock" label="Freeze" description="Pause online card payments." checked={c.frozen}
              onChange={(v) => (upd({ frozen: v }), toast(v ? 'Card frozen' : 'Card unfrozen'))} />
            <Toggle icon="refresh" label="Single-use" description="Rotate card number after the next payment." checked={c.singleUse}
              onChange={(v) => (upd({ singleUse: v }), toast(v ? 'Single-use on' : 'Card is now multi-use'))} />
            <div className="field">
              <span className="label" id="limit-label">Spending limit</span>
              <Chips label="Spending limit" options={[1000000, 3000000, 5000000]} value={c.limit} format={rp}
                onChange={(v) => (upd({ limit: v }), toast(`Limit updated to ${rp(v)}`))} />
            </div>
          </Card>
        </div>
        <div className="stack">
          <Card title="Recent card activity">
            <ul className="list-plain">
              <li className="txn">
                <span className="txn__icon"><Icon name="arrow-up-right" size={18} /></span>
                <span className="grow">
                  <span className="strong block">Digital Marketplace</span>
                  <span className="caption muted">14 Dec · Online purchase</span>
                </span>
                <span className="strong">{rp(-149000)}</span>
              </li>
            </ul>
          </Card>
          <Card title="Card security">
            <p className="caption muted">Freeze your card here. Use SOS Lock to secure the entire account.</p>
            <Link to="/settings" className="link">Security settings</Link>
          </Card>
        </div>
      </div>
    </Page>
  )
}
