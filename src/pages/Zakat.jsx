import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { fmtDate, rp, useStore } from '../store'
import { AmountInput, Button, Card, Chips, KV, Modal, PinModal, StatusHero, download, useNarrow } from '../ui'

const RATE = 0.025
const INSTITUTIONS = [
  { name: 'BAZNAS', text: 'National Zakat Agency · Example recipient', icon: 'landmark' },
  { name: 'Dompet Dhuafa', text: 'Zakat and charity · Example recipient', icon: 'shield-check' },
]
const LABEL = { income: 'Zakat (income)', mal: 'Zakat Mal', donation: 'Sedekah' }

function GivingAside() {
  return (
    <section className="card card--navy stack stack--sm">
      <p className="row row--sm strong"><Icon name="heart" size={18} /> Giving</p>
      <p className="caption">Keep a copy of the certificate after you confirm the payment.</p>
      <Button variant="light" to="/thr">View THR allocation</Button>
    </section>
  )
}

export function Zakat() {
  const nav = useNavigate()
  const { search } = useLocation()
  const donate = search.includes('donate')
  const [type, setType] = useState('income')
  const [main, setMain] = useState({ income: 10000000, mal: 100000000 })
  const [ded, setDed] = useState({ income: 0, mal: 0 })
  const [gift, setGift] = useState(100000)
  const base = Math.max(0, main[type] - ded[type])
  const estimate = Math.round(base * RATE)
  const narrow = useNarrow()

  if (donate)
    return (
      <Page title="Sedekah Donation" subtitle="Zakat & Giving">
        <div className="grid grid--main">
          <Card className="stack">
            <h2 className="h3">Give a donation</h2>
            <p className="caption muted">{narrow ? 'Select an amount for this demo.' : 'Select an amount.'}</p>
            <div className="field">
              <label className="label" htmlFor="damount">Amount</label>
              <AmountInput id="damount" value={gift} onChange={setGift} invalid={gift < 10000} />
              {gift < 10000 && <p className="field-error">Minimum donation is Rp 10.000.</p>}
              {!narrow && <Chips label="Quick amounts" options={[50000, 100000, 250000, 500000]} value={gift} onChange={setGift} format={rp} />}
            </div>
            <Button disabled={gift < 10000} onClick={() => nav('/zakat/institutions', { state: { type: 'donation', amount: gift } })}>Choose an institution</Button>
            {!narrow && <Button variant="secondary" to="/zakat" icon="arrow-left">Back to zakat calculator</Button>}
          </Card>
          {!narrow && <GivingAside />}
        </div>
      </Page>
    )

  return (
    <Page title="Zakat & Giving" subtitle="Illustrative estimate · Review your eligibility with the selected institution.">
      <div className="grid grid--main">
        <Card className="stack">
          <div>
            <h2 className="h3">Estimate your zakat</h2>
            {narrow && <p className="muted">Illustrative estimate · Review your eligibility with the selected institution.</p>}
          </div>
          <div className="segmented" role="group" aria-label="Zakat type">
            <button type="button" className="segmented__item" aria-pressed={type === 'income'} onClick={() => setType('income')}>Income</button>
            <button type="button" className="segmented__item" aria-pressed={type === 'mal'} onClick={() => setType('mal')}>Mal (wealth)</button>
          </div>
          <div className="field">
            <label className="label" htmlFor="zmain">{type === 'income' ? 'Monthly income' : 'Qualifying assets'}</label>
            <AmountInput id="zmain" value={main[type]} onChange={(v) => setMain({ ...main, [type]: v })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="zded">{type === 'income' ? 'Approved deductions' : 'Eligible deductions'}</label>
            <AmountInput id="zded" value={ded[type]} onChange={(v) => setDed({ ...ded, [type]: v })} />
          </div>
          <div className="estimate">
            <div>
              <p className="strong">Estimated contribution</p>
              <p className="caption muted">Demo example at 2.5%</p>
            </div>
            <p className="display-sm">{rp(estimate)}</p>
          </div>
          <div className={narrow ? 'stack stack--sm' : 'row row--wrap'}>
            <Button disabled={estimate < 1000} onClick={() => nav('/zakat/institutions', { state: { type, amount: estimate } })}>Choose an institution</Button>
            <Button variant="secondary" to="/zakat?donate" icon={narrow ? undefined : 'heart'}>Give a donation</Button>
          </div>
        </Card>
        {!narrow && <GivingAside />}
      </div>
    </Page>
  )
}

export function Institutions() {
  const { state: nav0 } = useLocation()
  const nav = useNavigate()
  const { state, set, pay } = useStore()
  const [pick, setPick] = useState(null)
  const narrow = useNarrow()
  if (!nav0)
    return (
      <Page title="Choose an institution">
        <Card>
          <div className="empty">
            <p className="strong">Start with an amount</p>
            <p className="caption muted">Estimate your zakat or pick a donation amount first.</p>
            <Button to="/zakat">Open Zakat & Giving</Button>
          </div>
        </Card>
      </Page>
    )
  const { type, amount } = nav0
  const short = amount > state.balance

  const confirm = () => {
    const t = pay({ title: `${LABEL[type]} · ${pick}`, kind: 'Giving', amount: -amount, prefix: 'VB-GIVE' })
    set((s) => ({ certificates: [...s.certificates, { id: t.id, type, amount, institution: pick, date: t.date }] }))
    nav('/zakat/certificate/' + t.id, { replace: true })
  }

  return (
    <Page title={type === 'donation' ? 'Giving Institutions' : 'Zakat Institutions'} subtitle="Confirm the recipient and contribution before authorizing.">
      <div className="grid grid--main">
        <Card title="Choose an institution">
          <p className="caption muted">{narrow ? 'Confirm the recipient and contribution before authorizing.' : `${LABEL[type]} · ${rp(amount)}`}</p>
          {short && <p className="field-error" role="alert">Not enough balance for {rp(amount)}. Available: {rp(state.balance)}.</p>}
          <ul className="list-plain stack stack--sm">
            {INSTITUTIONS.map((i) => (
              <li key={i.name}>
                <button type="button" className="list-link" onClick={() => setPick(i.name)} disabled={short}>
                  <span className="tile-icon"><Icon name={narrow ? i.icon : 'landmark'} /></span>
                  <span className="grow">
                    <span className="strong block">{i.name}</span>
                    <span className="caption muted">{i.text}</span>
                  </span>
                  <Icon name="arrow-right" size={18} className="muted" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {!narrow && <GivingAside />}
      </div>
      {pick && (
        <PinModal title="Confirm contribution" confirmLabel="Confirm contribution" onClose={() => setPick(null)} onSuccess={confirm}>
          {narrow ? (
            <div className="row row--between">
              <span><span className="strong block">{type === 'donation' ? 'Sedekah' : 'Zakat'}</span><span className="caption muted">{pick}</span></span>
              <span className="strong">{rp(amount)}</span>
            </div>
          ) : (
            <KV rows={[[type === 'donation' ? 'Sedekah' : 'Zakat', pick], ['Amount', rp(amount), 'strong']]} />
          )}
        </PinModal>
      )}
    </Page>
  )
}

export function Certificate() {
  const { id } = useParams()
  const { state } = useStore()
  const [modal, setModal] = useState(null)
  const narrow = useNarrow()
  const c = state.certificates.find((x) => x.id === id)
  if (!c)
    return (
      <Page title="Giving Certificate">
        <Card>
          <div className="empty">
            <p className="strong">Certificate not found</p>
            <Button to="/zakat">Back to Zakat & Giving</Button>
          </div>
        </Card>
      </Page>
    )
  const text = `VAloBank Giving Certificate\n\n${LABEL[c.type]}: ${rp(c.amount)}\nInstitution: ${c.institution}\nReference: ${c.id}\nDate: ${fmtDate(c.date)}`
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Giving certificate', text })
        return
      } catch {
        /* user closed the share sheet */
      }
    }
    await navigator.clipboard?.writeText(text)
    setModal('share')
  }

  const save = () => (download(`certificate-${c.id}.txt`, text), setModal('download'))
  const title = `${c.type === 'donation' ? 'Donation' : 'Zakat'} certificate`

  return (
    <Page title="Giving Certificate" subtitle={fmtDate(c.date)}>
      {narrow ? (
        <div className="stack">
          <Card className="success">
            <div className="success__body">
              <StatusHero eyebrow="Completed" title={title} amount={rp(c.amount)} />
              <KV rows={[['Institution', c.institution], ['Reference', c.id]]} />
            </div>
            <Button to="/zakat">Back to Zakat & Giving</Button>
          </Card>
          <Card>
            <Button variant="secondary" onClick={save}>Download certificate</Button>
            <Button variant="secondary" onClick={share}>Share certificate</Button>
          </Card>
        </div>
      ) : (
      <div className="grid grid--main">
        <Card className="stack">
          <StatusHero eyebrow="Completed" icon="heart" title={title} amount={rp(c.amount)} />
          <KV rows={[['Institution', c.institution], ['Reference', c.id]]} />
          <div className="row row--wrap">
            <Button variant="secondary" icon="download" onClick={save}>Download certificate</Button>
            <Button variant="secondary" icon="share" onClick={share}>Share certificate</Button>
          </div>
          <Button to="/zakat">Back to Zakat & Giving</Button>
        </Card>
        <GivingAside />
      </div>
      )}
      {modal === 'download' && (
        <Modal title="Certificate ready" onClose={() => setModal(null)} size="sm">
          <p className="muted">The certificate was saved to your downloads.</p>
          <Button className="btn--block" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
      {modal === 'share' && (
        <Modal title="Share your certificate" onClose={() => setModal(null)} size="sm">
          <p className="muted">Certificate details were copied. Paste them into any chat or email.</p>
          <Button className="btn--block" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
    </Page>
  )
}
