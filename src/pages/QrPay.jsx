import { useState } from 'react'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { AmountInput, Button, Card, KV, Modal, PinModal, StatusHero, useNarrow, useQuickHome } from '../ui'

// Demo merchant from the Figma QR flow; the camera is simulated.
const MERCHANT = { name: 'Kopi Senja', id: 'QRS-3815', city: 'Jakarta', amount: 85000 }
const CASHBACK_RATE = 0.05

function Aside() {
  return (
    <section className="card card--rose">
      <p className="row row--sm strong text-primary"><Icon name="shield-check" size={18} /> Before you pay</p>
      <p className="caption">Check the merchant name, amount and funding source before you confirm.</p>
    </section>
  )
}

export default function QrPay() {
  const { state, pay } = useStore()
  const [step, setStep] = useState('scan') // scan | scanning | amount | pin | done
  const [source, setSource] = useState('main')
  const [picker, setPicker] = useState(false)
  const [amount, setAmount] = useState(MERCHANT.amount)
  const [receipt, setReceipt] = useState(null)
  const narrow = useNarrow()
  const quickHome = useQuickHome()
  const quick = !!quickHome
  const home = quick ? quickHome : '/'
  const [insufficient, setInsufficient] = useState(false)

  const sources = {
    main: { name: quick ? 'Main Account' : `Main Account •••• ${state.user.account}`, available: state.balance },
    food: { name: 'Food & Dining Pocket', available: state.pockets.food.balance },
  }
  const src = sources[source]
  const cashback = Math.round(amount * CASHBACK_RATE)
  const err = !Number.isSafeInteger(amount) ? 'Enter a valid amount.' : amount < 1000 ? 'Enter at least Rp 1.000.' : !quick && amount > src.available ? `Not enough funds in ${src.name}.` : ''

  const scan = () => {
    setStep('scanning')
    setTimeout(() => setStep('amount'), 1200)
  }
  const confirm = () => {
    if (amount > src.available) {
      setInsufficient(true)
      setStep('amount')
      return
    }
    const t = pay({ title: MERCHANT.name, kind: 'QR Pay', amount: -amount, from: source, prefix: 'QR' })
    pay({ title: `Cashback ${MERCHANT.name}`, kind: 'Cashback', amount: cashback })
    setReceipt(t)
    setStep('done')
  }

  if (step === 'done')
    return (
      <Page title={narrow ? 'QR Pay Success' : 'QR Pay'} subtitle="Payment completed">
        <div className="grid grid--main">
          <Card className="stack success">
            <div className="success__body">
              <StatusHero title="Payment successful" amount={rp(amount)} eyebrow={narrow && 'Completed'} />
              <KV rows={[['Merchant', MERCHANT.name], ['Reference', receipt.id], !narrow && ['Paid from', src.name], ['Cashback', rp(cashback), 'pos strong']]} />
            </div>
            <Button to={home} replace={quick}>{quick ? 'Done' : 'Back to Home'}</Button>
          </Card>
          {!narrow && <Aside />}
        </div>
      </Page>
    )

  return (
    <Page title="QR Pay" subtitle={step === 'amount' || step === 'pin' ? 'Check the merchant and amount' : 'Scan QRIS'}>
      <div className="grid grid--main">
        {step === 'scan' || step === 'scanning' ? (
          <Card className="stack success qr-scan">
            <div className="success__body">
            <div>
              <h2 className="h3">Scan QRIS</h2>
              <p className="caption muted">Position the merchant QR inside the frame.</p>
            </div>
            <div className={'scanner' + (step === 'scanning' ? ' scanner--busy' : '')} aria-hidden="true">
              <span className="scanner__frame" />
              <Icon name="qr-code" size={64} />
              {!narrow && <span className="caption">Camera preview · Demo mode</span>}
            </div>
            {narrow && <span className="caption">Camera preview · Demo mode</span>}
            </div>
            <Button icon={narrow ? undefined : 'scan'} onClick={scan} disabled={step === 'scanning'}>
              {step === 'scanning' ? 'Reading QR…' : 'Simulate scan'}
            </Button>
          </Card>
        ) : (
          <Card className="stack">
            <div className="row row--sm">
              {!narrow && <span className="tile-icon"><Icon name="landmark" /></span>}
              <div>
                <p className="h3">{MERCHANT.name}</p>
                <p className="caption muted">Merchant ID {MERCHANT.id} · {MERCHANT.city}</p>
              </div>
            </div>
            {narrow ? (
              <p className="banner banner--success caption">
                <Icon name="check" size={18} />
                <span><span className="strong block">VAloShield · Verified merchant</span>Check the displayed name before paying.</span>
              </p>
            ) : (
              <p className="banner banner--success caption"><Icon name="shield-check" size={16} /> VAloShield · Verified merchant. Check the displayed name before paying.</p>
            )}
            <div className="field">
              <label className="label" htmlFor="qamount">Amount</label>
              <AmountInput id="qamount" value={amount} onChange={(v) => { setAmount(v); setInsufficient(false) }} invalid={!!err} />
              {insufficient && <p className="field-error" role="alert">Not enough funds. Change the amount or source.</p>}
              {err && <p className="field-error" role="alert">{err}</p>}
            </div>
            <div className="field">
              <span className="label">Source of funds</span>
              <button type="button" className="select-btn" onClick={() => setPicker(true)} aria-haspopup="dialog">
                <span>
                  <span className="strong block">{src.name}</span>
                  {!narrow && !quick && <span className="caption muted">Available {rp(src.available)}</span>}
                </span>
                <Icon name="chevron-down" size={18} />
              </button>
            </div>
            {narrow ? (
              <p className="banner banner--rose caption">
                <Icon name="info" size={18} />
                <span><span className="strong block">Cashback {rp(cashback)}</span>Example reward on this demo payment.</span>
              </p>
            ) : (
              <p className="caption pos strong">Cashback {rp(cashback)} · example reward on this demo payment.</p>
            )}
            <Button onClick={() => !err && setStep('pin')} disabled={!!err}>Review payment</Button>
          </Card>
        )}
        {!narrow && (
          <div className="stack">
            <Aside />
            <Button variant="secondary" to={home} replace={quick} icon="arrow-left">{quick ? 'Back' : 'Return to Dashboard'}</Button>
          </div>
        )}
      </div>

      {picker && (
        <Modal title="Choose source of funds" onClose={() => setPicker(false)} size="sm">
          <div className="stack stack--sm" role="radiogroup" aria-label="Source of funds">
            {Object.entries(sources).map(([k, s]) => (
              <button key={k} type="button" role="radio" aria-checked={source === k} className="option" onClick={() => (setSource(k), setInsufficient(false), setPicker(false))}>
                {narrow && <span className="tile-icon"><Icon name={k === 'main' ? 'landmark' : 'receipt'} /></span>}
                <span className="grow">
                  <span className="strong block">{s.name.replace(` •••• ${state.user.account}`, '')}</span>
                  {!quick && <span className="caption muted">Available {rp(s.available)}</span>}
                </span>
                {narrow ? <Icon name="arrow-right" size={18} /> : source === k && <Icon name="check" />}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {step === 'pin' && (
        <PinModal title="Confirm QR payment" confirmLabel="Confirm payment" onClose={() => setStep('amount')} onSuccess={confirm}>
          {narrow ? (
            <>
              <KV rows={[['Merchant', MERCHANT.name], ['Total', rp(amount), 'strong']]} />
              <p className="caption muted">{src.name}</p>
            </>
          ) : (
            <KV rows={[['Merchant', MERCHANT.name], ['Paid from', src.name], ['Total', rp(amount), 'strong']]} />
          )}
        </PinModal>
      )}
    </Page>
  )
}
