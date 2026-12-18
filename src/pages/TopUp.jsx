import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { FEE, fmtDate, fmtTime, rp, useStore } from '../store'
import { AmountInput, Avatar, Button, Card, Chips, KV, PinModal, StatusHero, useNarrow, useQuickHome } from '../ui'
import { Limits, Processing, StaySafe } from './Transfer'

const WALLETS = [
  { initials: 'GP', name: 'GoPay' },
  { initials: 'OV', name: 'OVO' },
  { initials: 'DA', name: 'DANA' },
  { initials: 'SP', name: 'ShopeePay' },
  { initials: 'LA', name: 'LinkAja' },
]
const PER_TXN = 10000000
// Saved e-wallet contacts from the mobile Figma (6 Top Up).
const CONTACTS = [
  { initials: 'BR', first: 'Brill', name: 'Brilliansya Rama Joseph', phone: '0812 3456 7890' },
  { initials: 'RA', first: 'Rama', name: 'Rama Joseph', phone: '0813 9087 2214' },
]
const digitsOf = (p) => p.replace(/\D/g, '')

export default function TopUp() {
  const { state, set, pay } = useStore()
  const nav = useNavigate()
  const narrow = useNarrow()
  const quickHome = useQuickHome()
  const quick = !!quickHome
  const [insufficient, setInsufficient] = useState(false)
  const [wallet, setWallet] = useState(WALLETS[0])
  const [phone, setPhone] = useState(quick ? '' : state.user.phone)
  const [amount, setAmount] = useState(500000)
  const [step, setStep] = useState('form')
  const [done, setDone] = useState(null)
  const [touched, setTouched] = useState(false)

  const changeAmount = (value) => {
    setAmount(value)
    setInsufficient(false)
  }

  const digits = phone.replace(/\D/g, '')
  const phoneOk = /^08\d{8,11}$/.test(digits)
  const contact = !quick && CONTACTS.find((c) => digitsOf(c.phone) === digits)
  const owner = quick ? wallet.name : narrow ? contact?.name ?? `${wallet.name} •••• ${digits.slice(-4)}` : state.user.name
  const total = amount + FEE
  const err =
    amount < 10000 ? 'Minimum top up is Rp 10.000.'
    : amount > PER_TXN ? `Per-transaction limit is ${rp(PER_TXN)}.`
    : !quick && total > state.balance ? `Not enough balance. Available: ${rp(state.balance)}.`
    : ''

  const topUp = () => pay({ title: `Top Up ${wallet.name}`, kind: 'Top Up', amount: -total })
  const confirm = () => {
    if (total > state.balance) {
      setInsufficient(true)
      setStep('form')
      return
    }
    if (quick) {
      setDone(topUp())
      setStep('done')
      return
    }
    setStep('processing')
    setTimeout(() => {
      const t = topUp()
      if (narrow) {
        // Mobile shows the shared Receipt page with history, as in Figma "7 Top Up Success".
        set({ lastTransfer: { id: t.id, to: owner, bank: wallet.name, acct: phone, amount, fee: FEE, date: t.date } })
        return nav('/receipt/' + t.id)
      }
      setDone(t)
      setStep('done')
    }, 1500)
  }

  if (step === 'done' && done)
    return (
      <Page title="Top Up" subtitle="Top up completed">
        <Card className="narrow stack">
          <StatusHero title="Top up successful" amount={rp(amount)}>
            <p className="caption muted">{fmtDate(done.date)} · {fmtTime(done.date)} WIB</p>
          </StatusHero>
          <KV rows={[
            ['Reference ID', done.id],
            ['E-wallet', `${wallet.name} · ${phone}`],
            ['From', `Main Account •••• ${state.user.account}`],
            ['Admin fee', rp(FEE)],
            ['Total', rp(total), 'strong'],
          ]} />
          <div className="row row--wrap">
            <Button variant="secondary" onClick={() => (setStep('form'), setDone(null))}>Top up again</Button>
            <Button to={quick ? quickHome : '/'} replace={quick}>{quick ? 'Done' : 'Back to Home'}</Button>
          </div>
        </Card>
      </Page>
    )

  return (
    <Page
      title="Top Up"
      subtitle="Step 1 of 2 · E-wallet & amount"
      footer={
        <>
          <div>
            <p className="caption muted">Total incl. admin fee</p>
            <p className="h3">{rp(total)}</p>
          </div>
          <Button onClick={() => (setTouched(true), !err && phoneOk && setStep('pin'))}>Continue</Button>
        </>
      }
    >
      <div className="grid grid--main">
        <Card>
          <div className="stack">
            <div className="from-box">
              <Icon name="landmark" />
              <div>
                {quick ? (
                  <p className="strong">From Main Account</p>
                ) : (
                  <>
                    <p className="strong">From · Main Account •••• {state.user.account}</p>
                    <p className="caption muted">{narrow ? 'Available' : 'Available balance'} {rp(state.balance)}</p>
                  </>
                )}
              </div>
            </div>
            <fieldset className="field">
              <legend className="h3">Choose e-wallet</legend>
              <div className={'recipients' + (narrow ? ' recipients--grid' : '')}>
                {(narrow && !quick ? WALLETS.slice(0, 3) : WALLETS).map((w) => (
                  <button key={w.name} type="button" className="recipient" aria-pressed={wallet === w} onClick={() => setWallet(w)}>
                    <Avatar initials={w.initials} active={wallet === w} />
                    {w.name}
                  </button>
                ))}
                {narrow && !quick && (
                  <>
                    <button type="button" className="recipient recipient--break" onClick={() => (setPhone(''), setTimeout(() => document.getElementById('phone')?.focus()))}>
                      <span className="avatar avatar--md avatar--dashed" aria-hidden="true"><Icon name="plus" /></span>
                      New
                    </button>
                    {CONTACTS.map((c) => (
                      <button key={c.initials} type="button" className="recipient" aria-pressed={contact === c} onClick={() => setPhone(c.phone)}>
                        <Avatar initials={c.initials} />
                        {c.first}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </fieldset>
            <div className="field">
              <label className="label" htmlFor="phone">Phone number</label>
              <div className={'input input--affix' + (phoneOk ? ' input--ok' : touched ? ' input--invalid' : '')}>
                <input id="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(quick ? digitsOf(e.target.value).slice(0, 13) : e.target.value)} aria-describedby="phone-status" />
                {phoneOk && !quick && <span className="badge badge--success"><Icon name="check" size={14} />Verified</span>}
              </div>
              <p id="phone-status" className="caption" aria-live="polite">
                {quick && phoneOk ? <span className="muted">Check the destination number before you continue.</span> : phoneOk
                  ? <span className="pos strong">{owner} · {narrow ? 'Account verified' : `${wallet.name} account verified`}</span>
                  : <span className={touched ? 'text-danger' : 'muted'}>Enter a phone number starting with 08.</span>}
              </p>
            </div>
            <div className="field">
              <label className="label" htmlFor="tamount">Amount</label>
              <AmountInput id="tamount" value={amount} onChange={changeAmount} invalid={touched && !!err} />
              {insufficient && <p className="field-error" role="alert">Not enough funds. Choose a smaller amount.</p>}
              {touched && err && <p className="field-error" role="alert">{err}</p>}
              <Chips label="Quick amounts" options={[50000, 100000, 250000, 500000, 1000000]} value={amount} onChange={changeAmount} format={rp} />
            </div>
          </div>
        </Card>
        {!narrow && (
          <div className="stack">
            <Limits perTxn={PER_TXN} daily={20000000} feeLabel="Admin fee" />
            <StaySafe>Top-ups go to the e-wallet registered to this phone number. Check the account name before you continue.</StaySafe>
          </div>
        )}
      </div>
      {step === 'pin' && (
        <PinModal title="Confirm top up" confirmLabel="Confirm top up" onClose={() => setStep('form')} onSuccess={confirm}>
          <p className="caption muted">Step 2 of 2 · Review and enter your PIN</p>
          <KV rows={[['E-wallet', `${wallet.name} · ${phone}`], ['Amount', rp(amount)], ['Admin fee', rp(FEE)], ['Total', rp(total), 'strong']]} />
        </PinModal>
      )}
      {step === 'processing' && <Processing title="Topping up your e-wallet" />}
    </Page>
  )
}
