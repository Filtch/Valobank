import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { BILLS_7_DAYS, FEE, PROTECTED_FLOOR, fmtDate, fmtTime, newRef, nowIso, rp, saferAmount, useStore } from '../store'
import { AmountInput, Avatar, Button, Card, Chips, KV, PinModal, StatusHero, download, useNarrow, useToast } from '../ui'
import { HistoryCard } from './History'
import ShareReceipt from './ShareReceipt'

export const BANKS = ['Bank Central Asia (BCA)', 'Bank Mandiri', 'Bank Rakyat Indonesia (BRI)', 'Bank Negara Indonesia (BNI)', 'Bank Syariah Indonesia (BSI)', 'CIMB Niaga']
const short = (bank) => bank.match(/\((\w+)\)/)?.[1] ?? bank.replace('Bank ', '')
const RECIPIENTS = [
  { initials: 'AP', name: 'Andi Pratama', first: 'Andi', bank: BANKS[0], acct: '8830 4412 7765' },
  { initials: 'SW', name: 'Sari', first: 'Sari', bank: BANKS[1], acct: '1370 0921 4456' },
  { initials: 'BH', name: 'Budi', first: 'Budi', bank: BANKS[2], acct: '0451 0100 8823 501' },
  { initials: 'DK', name: 'Dewi', first: 'Dewi', bank: BANKS[3], acct: '0298 7741 30' },
  { initials: 'RM', name: 'Rudi', first: 'Rudi', bank: BANKS[0], acct: '5021 3398 1044' },
  { initials: 'BR', name: 'Brilliansya Rama Joseph', first: 'Brill', bank: BANKS[0], acct: '0882 1934 5521' },
]
// Mobile Figma "3 Transfer" saves four people, with Brill first on account 8830 4412 7765.
const BRILL_M = { ...RECIPIENTS[5], acct: '8830 4412 7765' }
const M_RECIPIENTS = [BRILL_M, RECIPIENTS[1], RECIPIENTS[2], RECIPIENTS[3]]
// "Send again" picks from the mobile Figma (3 Transfer).
const SEND_AGAIN = [
  { r: BRILL_M, amount: 500000, text: `${rp(500000)} · last sent 3 days ago` },
  { r: RECIPIENTS[0], amount: 1250000, text: `Rent ${rp(1250000)} · every 21st`, due: 'Due in 2 days' },
]
const AMOUNTS = [50000, 100000, 250000, 500000, 1000000]
const PER_TXN = 50000000
const DAILY = 100000000

export function Limits({ perTxn = PER_TXN, daily = DAILY, feeLabel = 'Admin fee (BI-FAST)' }) {
  return (
    <Card title="Transfer limits">
      <KV rows={[['Per transaction', rp(perTxn), 'strong'], ['Daily limit', rp(daily), 'strong'], [feeLabel, rp(FEE), 'strong']]} />
    </Card>
  )
}

export function StaySafe({ children }) {
  return (
    <section className="card card--rose">
      <p className="row row--sm strong text-primary">
        <Icon name="shield-check" size={18} /> Stay safe
      </p>
      <p className="caption">{children}</p>
    </section>
  )
}

export function Processing({ title, lines }) {
  const narrow = useNarrow()
  return (
    <div className="overlay" role="alert" aria-busy="true">
      <div className="overlay__card">
        <span className="spinner" aria-hidden="true" />
        <p className="h3">{title}</p>
        <p className="caption muted">{narrow ? 'Keep this screen open' : 'Keep this window open'}</p>
        {lines && <KV rows={lines} />}
        <p className="caption muted">{narrow ? 'Processing transfer. This usually takes a few seconds.' : 'Processing. This usually takes a few seconds.'}</p>
      </div>
    </div>
  )
}

export function Transfer() {
  const { state, set, pay } = useStore()
  const nav = useNavigate()
  const narrow = useNarrow()
  const saved = narrow ? M_RECIPIENTS : RECIPIENTS
  const [rec, setRec] = useState(saved[0])
  const [bank, setBank] = useState(saved[0].bank)
  const [acct, setAcct] = useState(saved[0].acct)
  const [verify, setVerify] = useState('ok') // idle | checking | ok
  const [amount, setAmount] = useState(500000)
  const [step, setStep] = useState('form') // form | pin | processing
  const [touched, setTouched] = useState(false)

  const digits = acct.replace(/\D/g, '')
  useEffect(() => {
    if (rec) return setVerify('ok')
    if (digits.length < 10) return setVerify('idle')
    setVerify('checking')
    const t = setTimeout(() => setVerify('ok'), 700)
    return () => clearTimeout(t)
  }, [digits, bank, rec])

  const name = rec ? rec.name : `Account •••• ${digits.slice(-4)}`
  const total = amount + FEE
  const err =
    amount < 10000 ? 'Minimum transfer is Rp 10.000.'
    : amount > PER_TXN ? `Per-transaction limit is ${rp(PER_TXN)}.`
    : total > state.balance ? `Not enough balance. Available: ${rp(state.balance)}.`
    : ''
  const belowFloor = !err && state.balance - total - BILLS_7_DAYS < PROTECTED_FLOOR

  const pick = (r) => {
    setRec(r)
    if (r) {
      setBank(r.bank)
      setAcct(r.acct)
    } else {
      setAcct('')
      setTimeout(() => document.getElementById('acct')?.focus())
    }
  }

  const proceed = () => {
    setTouched(true)
    if (err || verify !== 'ok') return
    setStep('pin')
  }

  const send = () => {
    setStep('processing')
    setTimeout(() => {
      const t = pay({ title: name, kind: 'Transfer', amount: -total })
      set({
        lastTransfer: { id: t.id, to: name, bank: short(bank), acct, amount, fee: FEE, date: t.date },
        banner: { title: 'Transfer successful', text: `You sent ${rp(amount)} to ${name}.` },
      })
      nav('/receipt/' + t.id)
    }, 1800)
  }

  const summary = [
    ['To', `${name} · ${short(bank)} ${acct}`],
    ['Transfer amount', rp(amount)],
    ['Admin fee', rp(FEE)],
    ['Total', rp(total), 'strong'],
  ]

  return (
    <Page
      title="Transfer"
      subtitle="Step 1 of 2 · Recipient & amount"
      footer={
        <>
          <div>
            <p className="caption muted">Total incl. admin fee</p>
            <p className="h3">{rp(total)}</p>
          </div>
          <Button onClick={proceed} disabled={touched && (!!err || verify !== 'ok')}>Continue</Button>
        </>
      }
    >
      <div className="grid grid--main">
        <Card>
          <div className="stack">
            <div className="from-box">
              <Icon name="landmark" />
              <div>
                <p className="strong">From · Main Account •••• {state.user.account}</p>
                <p className="caption muted">{narrow ? 'Available' : 'Available balance'} {rp(state.balance)}</p>
              </div>
            </div>

            <section className="send-again only-narrow" aria-label="Send again">
              <p className="strong">Send again</p>
              <p className="caption muted">Smart picks from your transfer habits</p>
              <ul className="list-plain">
                {SEND_AGAIN.map(({ r, amount: a, text, due }) => (
                  <li key={r.initials} className="txn">
                    <Avatar initials={r.initials} size="sm" />
                    <span className="grow min0">
                      <span className="strong block ellipsis">{r.name}</span>
                      <span className="caption muted block">{text}</span>
                      {due && <span className="badge badge--danger">{due}</span>}
                    </span>
                    <Button className="btn--sm" onClick={() => (pick(r), setAmount(a))} aria-label={`Send ${rp(a)} to ${r.name}`}>Send</Button>
                  </li>
                ))}
              </ul>
            </section>

            <fieldset className="field">
              <legend className="h3">Saved Recipients</legend>
              <div className="recipients">
                <button type="button" className="recipient" aria-pressed={!rec} onClick={() => pick(null)}>
                  <span className="avatar avatar--md avatar--dashed" aria-hidden="true"><Icon name="plus" /></span>
                  New
                </button>
                {saved.map((r) => (
                  <button key={r.initials} type="button" className="recipient" aria-pressed={rec === r} onClick={() => pick(r)}>
                    <Avatar initials={r.initials} active={rec === r} />
                    {r.first}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label className="label" htmlFor="bank">Destination bank</label>
              <div className="select">
                <select id="bank" value={bank} onChange={(e) => (setBank(e.target.value), setRec(null))}>
                  {BANKS.map((b) => <option key={b}>{b}</option>)}
                </select>
                <Icon name="chevron-down" size={18} />
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="acct">Account number</label>
              <div className={'input input--affix' + (verify === 'ok' ? ' input--ok' : '')}>
                <input id="acct" inputMode="numeric" value={acct} placeholder="Enter account number" aria-describedby="acct-status"
                  onChange={(e) => (setAcct(e.target.value.replace(/[^\d ]/g, '')), setRec(null))} />
                {verify === 'ok' && <span className="badge badge--success"><Icon name="check" size={14} />Verified</span>}
              </div>
              <p id="acct-status" className="caption" aria-live="polite">
                {verify === 'ok' && <span className="pos strong">{name} · Account verified</span>}
                {verify === 'checking' && <span className="muted">Checking account…</span>}
                {verify === 'idle' && <span className={touched ? 'text-danger' : 'muted'}>Enter at least 10 digits to verify the account.</span>}
              </p>
            </div>

            <div className="field">
              <label className="label" htmlFor="amount">Amount</label>
              <AmountInput id="amount" value={amount} onChange={setAmount} invalid={touched && !!err} describedBy="amount-err" />
              {(touched || amount > state.balance) && err && <p id="amount-err" className="field-error" role="alert">{err}</p>}
              <Chips label="Quick amounts" options={AMOUNTS} value={amount} onChange={setAmount} format={rp} />
            </div>
          </div>
        </Card>

        <div className="stack">
          {!narrow && <Limits />}
          {belowFloor && (
            <section className="card card--alert">
              <p className="row row--sm strong"><Icon name="alert" size={18} /> Check this transfer</p>
              <p className="caption">After this transfer and bills due in 7 days, your balance drops below your protected balance of {rp(PROTECTED_FLOOR)}.</p>
              <Button variant="secondary" to="/transfer/impact" state={{ name, bank: short(bank), acct, amount }}>
                Preview transfer impact
              </Button>
            </section>
          )}
          {!narrow && <StaySafe>Always double-check the recipient name before confirming. VAloBank will never ask for your PIN by phone or chat.</StaySafe>}
        </div>
      </div>

      {step === 'pin' && (
        <PinModal title="Confirm transfer" confirmLabel="Confirm transfer" onClose={() => setStep('form')} onSuccess={send}
          note={narrow ? 'Transfers can’t be reversed. Check the recipient first.' : "Transfers can't be reversed. Check the recipient before you confirm."}>
          <p className="caption muted">{narrow ? 'Review and enter your PIN' : 'Step 2 of 2 · Review and enter your PIN'}</p>
          <div className="row row--sm">
            <Avatar initials={rec?.initials ?? 'NA'} />
            <div>
              <p className="strong">{name}</p>
              <p className="caption muted">{bank.split(' (')[0]} · {acct}</p>
            </div>
          </div>
          <KV rows={summary.slice(1)} />
          {narrow && rec && (
            <div className="shield-check">
              <p className="row row--between"><span className="row row--sm strong pos"><Icon name="shield-check" size={16} /> VAloShield check passed</span><span className="caption muted">Just now</span></p>
              <ul className="list-plain caption">
                <li><Icon name="check" size={14} /> Name matches {short(bank)} account holder</li>
                <li><Icon name="check" size={14} /> No fraud reports on this account</li>
                <li className="text-warning"><Icon name="info" size={14} /> First transfer to this account. Make sure you know them</li>
              </ul>
            </div>
          )}
        </PinModal>
      )}
      {step === 'processing' && <Processing title="Sending your transfer" lines={summary} />}
    </Page>
  )
}

export function Receipt() {
  const { id } = useParams()
  const { state } = useStore()
  const toast = useToast()
  const t = state.txns.find((x) => x.id === id)
  const meta = state.lastTransfer?.id === id ? state.lastTransfer : null

  const [sharing, setSharing] = useState(false)
  const narrow = useNarrow()
  if (!t)
    return (
      <Page title="Receipt">
        <Card>
          <div className="empty">
            <p className="strong">We couldn't find this receipt</p>
            <p className="caption muted">It may belong to another browser. Your full history is still available.</p>
            <Button to="/history">Open history</Button>
          </div>
        </Card>
      </Page>
    )

  const inbound = t.amount > 0
  const mine = t.from ? state.pockets[t.from]?.name ?? 'Pocket' : `Main Account •••• ${state.user.account}`
  const topUp = t.kind === 'Top Up'
  const heading = inbound ? 'Money received' : t.kind === 'Transfer' ? 'Transfer successful' : topUp ? 'Top up successful' : `${t.kind} successful`
  const rows = [
    ['Reference ID', t.id],
    !(narrow && meta) && ['Type', t.kind],
    ['To', inbound ? mine : meta?.to ?? t.title],
    meta && [topUp ? 'E-wallet' : 'Bank', `${meta.bank} · ${meta.acct}`],
    !(narrow && meta) && ['From', inbound ? t.title : mine],
    meta && ['Admin fee', rp(meta.fee)],
    ['Total', rp(Math.abs(t.amount)), 'strong'],
  ]
  const save = () => {
    download(`VAloBank-receipt-${t.id}.txt`, `VAloBank receipt\n\n${fmtDate(t.date)} ${fmtTime(t.date)} WIB\n` + rows.filter(Boolean).map(([k, v]) => `${k}: ${v}`).join('\n'))
    toast('Receipt downloaded')
  }

  return (
    <Page title={narrow ? 'Receipt' : 'Receipt & History'} subtitle={`${t.kind} · ${fmtDate(t.date)}`}>
      <div className="grid grid--receipt">
        <Card className="receipt">
          <StatusHero title={heading} amount={rp(meta ? meta.amount : Math.abs(t.amount))}>
            <p className="caption muted">{fmtDate(t.date)} · {fmtTime(t.date)} WIB</p>
          </StatusHero>
          <KV rows={rows} />
          <div className="row row--wrap">
            <Button icon="download" onClick={save}>Download Receipt</Button>
            {!inbound && <Button variant="secondary" icon="share" onClick={() => setSharing(true)}>Share</Button>}
            {!inbound && !topUp && <Button variant="secondary" icon="split" to={'/split/' + t.id}>Split bill</Button>}
            <Button variant="ghost" to="/" className="only-wide">Back to Home</Button>
          </div>
          {sharing && <ShareReceipt t={t} meta={meta} onClose={() => setSharing(false)} />}
        </Card>
        <HistoryCard />
      </div>
    </Page>
  )
}

const DEFAULT_IMPACT = { name: 'Naya Pratama', bank: 'BCA', acct: '•••• 1286', amount: 18650000, isNew: true }

export function Impact() {
  const { state } = useStore()
  const { state: navState } = useLocation()
  const t = navState ?? DEFAULT_IMPACT
  const total = t.amount + FEE
  const projected = state.balance - total - BILLS_7_DAYS
  const below = projected < PROTECTED_FLOOR
  const safer = saferAmount(state.balance)
  const pct = Math.max(0, Math.min(100, (projected / (PROTECTED_FLOOR * 2)) * 100))

  return (
    <Page title="Transfer Impact" subtitle="Preview what this transfer leaves for the next 7 days.">
      <div className="grid grid--main">
        <Card>
          <div className="stack">
            <div className="row row--sm">
              <Avatar initials={t.name.split(' ').map((w) => w[0]).join('').slice(0, 2)} />
              <div>
                <p className="strong">Send to {t.name}</p>
                <p className="caption muted">{t.bank} {t.acct}{t.isNew ? ' · New recipient' : ''}</p>
              </div>
              <p className="h3 push">{rp(t.amount)}</p>
            </div>
            <h2 className="h3">7-day breakdown</h2>
            <p className="caption muted">Your planned bills and transfer, including the fee.</p>
            <KV rows={[
              ['Available balance', rp(state.balance)],
              ['Transfer + fee', rp(-total)],
              ['Bills due in 7 days', rp(-BILLS_7_DAYS)],
              ['Estimated balance', rp(projected), 'strong'],
            ]} />
          </div>
        </Card>
        <div className="stack">
          <Card title="Projected balance">
            <p className="caption muted">7-day estimate · after transfer and upcoming bills</p>
            <p className={'display-sm ' + (below ? 'text-danger' : 'pos')}>{rp(projected)}</p>
            <div className="floor-bar" aria-hidden="true">
              <span style={{ width: pct + '%' }} className={below ? 'is-low' : ''} />
              <i />
            </div>
            <p className="caption">
              Protected balance <strong>{rp(PROTECTED_FLOOR)}</strong>
              {below ? ` · ${rp(PROTECTED_FLOOR - projected)} below your floor` : ' · you stay above your floor'}
            </p>
          </Card>
          {below ? (
            <section className="card card--rose stack stack--sm">
              <p className="strong">A safer amount is {rp(safer)}</p>
              <p className="caption">You keep about {rp(state.balance - safer - FEE - BILLS_7_DAYS - PROTECTED_FLOOR)} above your protected balance after bills. Estimates use bills you have added.</p>
              <Button to="/transfer/review" state={{ ...t, amount: safer }} disabled={safer <= 0}>Use {rp(safer)}</Button>
              <Button variant="secondary" to="/transfer">Back to transfer</Button>
            </section>
          ) : (
            <section className="card stack stack--sm">
              <p className="strong">This transfer keeps you above your protected balance.</p>
              <Button to="/transfer/review" state={t}>Continue with {rp(t.amount)}</Button>
              <Button variant="secondary" to="/transfer">Back to transfer</Button>
            </section>
          )}
        </div>
      </div>
    </Page>
  )
}

export function Review() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const { state: navState } = useLocation()
  const t = navState ?? { ...DEFAULT_IMPACT, amount: saferAmount(state.balance) }
  const [pin, setPin] = useState(false)
  const total = t.amount + FEE
  const enough = total <= state.balance

  const start = () => {
    set((s) => ({
      balance: s.balance - total,
      hold: { ...t, fee: FEE, total, releaseAt: Date.now() + 10 * 60 * 1000 },
    }))
    nav('/transfer/hold')
  }

  return (
    <Page title="Review & PIN" subtitle="Authorize the safer amount and choose when it can be sent.">
      <div className="grid grid--main">
        <Card title="Transfer details">
          <KV rows={[
            ['Recipient', `${t.name} · ${t.bank} ${t.acct}`],
            ['Amount', rp(t.amount)],
            ['Transfer fee', rp(FEE)],
            ['Total', rp(total), 'strong'],
          ]} />
          {!enough && <p className="field-error" role="alert">Not enough balance. Available: {rp(state.balance)}.</p>}
        </Card>
        <div className="stack">
          <section className="card card--navy stack stack--sm">
            <p className="row row--sm strong"><Icon name="clock" size={18} /> 10-minute Safety Hold</p>
            <p className="caption">You can cancel after confirming your PIN and before release.</p>
            <p className="caption">We recheck your protected balance before the transfer is sent.</p>
            <p className="caption">Estimated balance after bills: {rp(state.balance - total - BILLS_7_DAYS)}</p>
          </section>
          <Button onClick={() => setPin(true)} disabled={!enough || !!state.hold}>Confirm and start hold</Button>
          {state.hold && <p className="caption muted">You already have a transfer on hold. <Link className="link" to="/transfer/hold">Open it</Link></p>}
          <Button variant="secondary" to="/transfer/impact" state={t} icon="arrow-left">Back to Transfer Impact</Button>
        </div>
      </div>
      {pin && (
        <PinModal title="Confirm your PIN" confirmLabel="Confirm and start hold" onClose={() => setPin(false)} onSuccess={start}
          note="Release starts after authorization.">
          <p className="caption muted">Use your 6-digit transaction PIN.</p>
        </PinModal>
      )}
    </Page>
  )
}

// Runs in the app shell so a hold is released on time whichever page is open (or right after the app reopens).
export function useHoldRelease() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const h = state.hold
  useEffect(() => {
    if (!h) return
    const release = () => {
      // Money already left the balance when the hold started, so only the record is added.
      const id = newRef()
      set((s) => ({
        hold: null,
        spending: s.spending + h.total,
        txns: [{ id, date: nowIso(), title: h.name, kind: 'Transfer', amount: -h.total }, ...s.txns],
        lastTransfer: { id, to: h.name, bank: h.bank, acct: h.acct, amount: h.amount, fee: h.fee },
        banner: { title: 'Transfer released', text: `${rp(h.amount)} was sent to ${h.name} after the Safety Hold.` },
      }))
      if (pathname === '/transfer/hold') nav('/receipt/' + id, { replace: true })
    }
    const t = setTimeout(release, Math.max(0, h.releaseAt - Date.now()))
    return () => clearTimeout(t)
  }, [h, pathname]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function Hold() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const [now, setNow] = useState(Date.now())
  const h = state.hold

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(i)
  }, [])

  if (!h)
    return (
      <Page title="Safety Hold">
        <Card>
          <div className="empty">
            <Icon name="clock" size={28} />
            <p className="strong">No transfer is on hold</p>
            <p className="caption muted">Large transfers can wait 10 minutes before release so you can still cancel them.</p>
            <Button to="/transfer/impact">Preview a transfer</Button>
          </div>
        </Card>
      </Page>
    )

  const left = Math.max(0, h.releaseAt - now)
  const mm = String(Math.floor(left / 60000)).padStart(2, '0')
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0')
  const cancel = () => {
    set((s) => ({ balance: s.balance + h.total, hold: null }))
    nav('/transfer/canceled', { state: h, replace: true })
  }

  return (
    <Page title="Safety Hold" subtitle="Your transfer is authorized. You can still cancel it before release.">
      <div className="grid grid--main">
        <Card className="stack">
          <div className="hold">
            <span className="badge badge--warning">ON HOLD</span>
            <p className="display" aria-live="off">{mm}:{ss}</p>
            <p className="caption muted">remaining · Scheduled release today at {new Date(h.releaseAt).toTimeString().slice(0, 5)} WIB</p>
          </div>
          <h2 className="h3">Transfer details</h2>
          <KV rows={[
            ['Recipient', `${h.name} · ${h.bank} ${h.acct}`],
            ['Amount', rp(h.amount)],
            ['Transfer fee', rp(h.fee)],
            ['Total held', rp(h.total), 'strong'],
          ]} />
        </Card>
        <div className="stack">
          <Card title="What happens next">
            <ol className="steps">
              <li><strong>PIN confirmed</strong><span className="caption muted">The transfer is authorized and held.</span></li>
              <li><strong>10-minute cancellation window</strong><span className="caption muted">Cancel before the release time to stop the transfer.</span></li>
              <li><strong>Automatic check before sending</strong><span className="caption muted">If the estimate falls below your protected balance, VAloBank asks you to review it again.</span></li>
            </ol>
          </Card>
          <section className="card card--rose stack stack--sm">
            <p className="strong">Changed your mind?</p>
            <p className="caption">Cancel while the transfer is still on hold.</p>
            <Button variant="danger" onClick={cancel}>Cancel transfer</Button>
          </section>
        </div>
      </div>
    </Page>
  )
}

export function Canceled() {
  const { state: h } = useLocation()
  return (
    <Page title="Transfer canceled" subtitle="Your Safety Hold stopped before the scheduled release.">
      <Card className="narrow stack">
        <StatusHero tone="neutral" icon="x" title="No money was sent">
          {h && <p className="muted">{rp(h.total)} is available in your balance again, including the fee.</p>}
        </StatusHero>
        {h && <KV rows={[['Recipient', `${h.name} · ${h.bank} ${h.acct}`], ['Amount released back', rp(h.total)], ['Status', 'Canceled before release']]} />}
        <Button to="/transfer">Return to Transfer</Button>
      </Card>
    </Page>
  )
}
