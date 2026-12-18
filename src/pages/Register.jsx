import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Icon, Logo } from '../icons'
import { SESSION_KEY, hashSecret, nikMatchesDob, seed, useStore } from '../store'
import { Button, PinInput, useToast } from '../ui'

// Sign-up modelled on Indonesian mobile banking (BCA mobile, BNI, Livin'):
// account type -> phone + email -> SMS OTP -> identity -> e-KYC (new accounts) -> User ID + password -> PIN.
const FLOW = {
  new: ['contact', 'otp', 'identity', 'ekyc', 'credentials', 'pin'],
  existing: ['contact', 'otp', 'identity', 'credentials', 'pin'],
}
const TITLES = {
  contact: 'Your phone and email',
  otp: 'Verify your phone',
  identity: 'Your identity',
  ekyc: 'Photo of your e-KTP and a selfie',
  credentials: 'Create your User ID and password',
  pin: 'Create your transaction PIN',
}
const RESEND_SECONDS = 30
const OTP_TRIES = 3

const digits = (s) => s.replace(/\D/g, '')
const fmtPhone = (s) => digits(s).replace(/^(\d{4})(\d{4})(\d+)$/, '$1 $2 $3')
const maskPhone = (s) => digits(s).replace(/^(\d{4})\d+(\d{4})$/, '$1 •••• $2')
const newCode = () => String(Math.floor(100000 + Math.random() * 900000))
const age = (dob) => {
  const b = new Date(dob)
  const n = new Date()
  return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
}
const initialsOf = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
// Banks refuse PINs that are easy to guess: one digit repeated, a straight run, or the birth date.
function weakPin(pin, dob) {
  if (/^(\d)\1{5}$/.test(pin)) return 'Use different digits, not one repeated.'
  if ('0123456789'.includes(pin) || '9876543210'.includes(pin)) return 'Avoid number sequences like 123456.'
  if (dob) {
    const [y, m, d] = dob.split('-')
    if (pin === d + m + y.slice(2) || pin === y.slice(2) + m + d) return "Don't use your date of birth."
  }
  return ''
}
const PW_RULES = [
  ['8 characters or more', (p) => p.length >= 8],
  ['An uppercase letter', (p) => /[A-Z]/.test(p)],
  ['A lowercase letter', (p) => /[a-z]/.test(p)],
  ['A number', (p) => /\d/.test(p)],
]

function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={id + '-err'} className="field-error">{error}</p> : hint && <p className="caption muted">{hint}</p>}
    </div>
  )
}

function PhotoPick({ id, label, capture, file, onPick, icon }) {
  return (
    <label className={'photo-pick' + (file ? ' photo-pick--done' : '')} htmlFor={id}>
      <input id={id} type="file" accept="image/*" capture={capture} className="sr-only"
        onChange={(e) => e.target.files[0] && onPick(URL.createObjectURL(e.target.files[0]))} />
      {file ? <img src={file} alt="" /> : <span className="tile-icon"><Icon name={icon} /></span>}
      <span>
        <span className="strong block">{label}</span>
        <span className="caption muted">{file ? 'Tap to retake' : capture === 'user' ? 'Opens the front camera' : 'Take a photo or upload one'}</span>
      </span>
      {file && <Icon name="check" className="pos" />}
    </label>
  )
}

export default function Register() {
  const { state, set } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [type, setType] = useState(null) // new | existing
  const [step, setStep] = useState('type')
  const [f, setF] = useState({ phone: '', email: '', agree: false, nik: '', fullName: '', dob: '', acct: '', userId: '', pw: '', pw2: '' })
  const [err, setErr] = useState({})
  const [code, setCode] = useState('')
  const [otp, setOtp] = useState('')
  const [tries, setTries] = useState(0)
  const [wait, setWait] = useState(0)
  const [ktp, setKtp] = useState(null)
  const [selfie, setSelfie] = useState(null)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState(null) // null until the first PIN is accepted
  const [busy, setBusy] = useState('')
  const [account, setAccount] = useState('')

  useEffect(() => {
    document.title = 'Create account · VAloBank'
  }, [])
  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  // Photo previews are object URLs; free them when replaced or when leaving.
  useEffect(() => () => ktp && URL.revokeObjectURL(ktp), [ktp])
  useEffect(() => () => selfie && URL.revokeObjectURL(selfie), [selfie])

  if (state.auth && step !== 'done') return <Navigate to="/" replace />

  const steps = type ? FLOW[type] : []
  const at = steps.indexOf(step)
  const upd = (k) => (e) => (setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }), setErr({}))
  const go = (s) => (setErr({}), setStep(s))
  const back = () => {
    if (step === 'pin' && pin2 !== null) return (setPin(''), setPin2(null))
    if (at > 0) return go(steps[at - 1])
    if (step !== 'type') return go('type')
    nav(window.history.state?.idx > 0 ? -1 : '/welcome')
  }
  const fail = (e) => (setErr(e), Object.keys(e).length > 0)
  const later = (ms, fn, label) => (setBusy(label), setTimeout(() => (setBusy(''), fn()), ms))

  const sendCode = () => {
    setCode(newCode())
    setOtp('')
    setTries(0)
    setWait(RESEND_SECONDS)
  }

  const submitContact = () => {
    const e = {}
    if (!/^08\d{8,11}$/.test(digits(f.phone))) e.phone = 'Enter an Indonesian mobile number that starts with 08.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address.'
    if (!f.agree) e.agree = 'You need to agree before continuing.'
    if (fail(e)) return
    sendCode()
    go('otp')
  }

  const submitOtp = () => {
    if (otp.length < 6) return fail({ otp: 'Enter all 6 digits.' })
    if (tries >= OTP_TRIES) return fail({ otp: 'Too many wrong codes. Send a new one.' })
    if (otp !== code) {
      setTries(tries + 1)
      setOtp('')
      return fail({ otp: tries + 1 >= OTP_TRIES ? 'Too many wrong codes. Send a new one.' : `Wrong code. ${OTP_TRIES - tries - 1} attempt${OTP_TRIES - tries - 1 === 1 ? '' : 's'} left.` })
    }
    later(800, () => go('identity'), 'Verifying code…')
  }

  const submitIdentity = () => {
    const e = {}
    if (f.fullName.trim().length < 3 || !/^[A-Za-z .'-]+$/.test(f.fullName.trim())) e.fullName = 'Enter your full name as written on your e-KTP.'
    if (!f.dob) e.dob = 'Enter your date of birth.'
    else if (age(f.dob) < 17) e.dob = 'You need to be 17 or older to open an account.'
    if (type === 'new') {
      if (!/^\d{16}$/.test(f.nik)) e.nik = 'NIK has 16 digits.'
      else if (f.dob && !nikMatchesDob(f.nik, f.dob)) e.nik = "This NIK doesn't match your date of birth."
    } else if (!/^\d{10}$/.test(digits(f.acct))) e.acct = 'Account number has 10 digits.'
    if (fail(e)) return
    later(900, () => go(type === 'new' ? 'ekyc' : 'credentials'), type === 'new' ? 'Checking Dukcapil records…' : 'Finding your account…')
  }

  const submitEkyc = () => {
    if (fail({ ...(!ktp && { ktp: 'Add a photo of your e-KTP.' }), ...(!selfie && { selfie: 'Take a selfie.' }) })) return
    later(1400, () => go('credentials'), 'Matching your face with your e-KTP…')
  }

  const pwOk = PW_RULES.every(([, ok]) => ok(f.pw))
  const submitCredentials = () => {
    const e = {}
    if (!/^[A-Za-z][A-Za-z0-9]{5,15}$/.test(f.userId)) e.userId = 'Use 6-16 letters or numbers, starting with a letter.'
    if (!pwOk) e.pw = 'Your password does not meet every rule below.'
    else if (f.userId && f.pw.toLowerCase().includes(f.userId.toLowerCase())) e.pw = "Don't put your User ID in your password."
    if (f.pw2 !== f.pw) e.pw2 = "Passwords don't match."
    if (fail(e)) return
    go('pin')
  }

  const submitPin = async () => {
    if (pin2 === null) {
      if (pin.length < 6) return fail({ pin: 'Enter 6 digits.' })
      const weak = weakPin(pin, f.dob)
      if (weak) return (setPin(''), fail({ pin: weak }))
      setErr({})
      return setPin2('')
    }
    if (pin2.length < 6) return fail({ pin: 'Enter 6 digits.' })
    if (pin2 !== pin) return (setPin(''), setPin2(null), fail({ pin: "PINs didn't match. Create your PIN again." }))
    setBusy('Setting up your account…')
    const [pwHash, pinHash] = await Promise.all([hashSecret(f.pw), hashSecret(pin)])
    const acct = type === 'new' ? '48' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0') : digits(f.acct)
    const fresh = seed()
    sessionStorage.setItem(SESSION_KEY, '1')
    // A new sign-up starts from the demo balances, not from whatever the previous user changed.
    set({
      ...fresh,
      auth: true,
      remember: true,
      user: {
        ...fresh.user,
        name: f.userId,
        fullName: f.fullName.trim(),
        initials: initialsOf(f.fullName),
        phone: fmtPhone(f.phone),
        email: f.email.trim(),
        account: acct.slice(-4),
        pwHash,
        pinHash,
      },
    })
    setAccount(acct)
    setBusy('')
    setStep('done')
  }

  const actions = { contact: submitContact, otp: submitOtp, identity: submitIdentity, ekyc: submitEkyc, credentials: submitCredentials, pin: submitPin }
  const onSubmit = (e) => {
    e.preventDefault()
    if (!busy) actions[step]?.()
  }
  const inv = (k) => ({ 'aria-invalid': !!err[k] || undefined, 'aria-describedby': err[k] ? k + '-err' : undefined })

  let body
  if (step === 'type')
    body = (
      <>
        <h1 className="h2">Create account</h1>
        <p className="caption muted">How would you like to join VAloBank?</p>
        <div className="stack stack--sm">
          {[
            ['new', 'user', 'Open a new account', 'For new customers. Have your e-KTP ready. Takes about 5 minutes.'],
            ['existing', 'landmark', 'I already have a VAloBank account', 'Activate mobile banking with your account number.'],
          ].map(([k, icon, title, text]) => (
            <button key={k} type="button" className="list-link" onClick={() => (setType(k), go('contact'))}>
              <span className="tile-icon"><Icon name={icon} /></span>
              <span className="grow">
                <span className="strong block">{title}</span>
                <span className="caption muted">{text}</span>
              </span>
              <Icon name="arrow-right" size={18} />
            </button>
          ))}
        </div>
        <p className="caption shield"><Icon name="shield-check" size={16} /> Protected by VAloShield</p>
      </>
    )
  else if (step === 'contact')
    body = (
      <>
        <Field id="r-phone" label="Mobile number" error={err.phone} hint="We send a one-time code to this number.">
          <input id="r-phone" className="input" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" value={f.phone} onChange={upd('phone')} {...inv('phone')} />
        </Field>
        <Field id="r-email" label="Email" error={err.email} hint="For statements and security alerts.">
          <input id="r-email" className="input" type="email" autoComplete="email" placeholder="name@email.com" value={f.email} onChange={upd('email')} {...inv('email')} />
        </Field>
        <div className="field">
          <label className="check check--top">
            <input type="checkbox" checked={f.agree} onChange={upd('agree')} {...inv('agree')} />
            <span className="caption">I agree to the VAloBank Terms and Conditions and allow VAloBank to process my data under the Privacy Policy.</span>
          </label>
          {err.agree && <p id="agree-err" className="field-error">{err.agree}</p>}
        </div>
        <Button type="submit" className="btn--block">Send code</Button>
      </>
    )
  else if (step === 'otp')
    body = (
      <>
        <p className="muted">Enter the 6-digit code we sent by SMS to <strong>{maskPhone(f.phone)}</strong>.</p>
        <p className="banner banner--success caption" role="status">
          <Icon name="message" size={18} />
          <span><span className="strong block">Demo SMS</span>VAloBank code: {code}. Never share this code with anyone, including VAloBank staff.</span>
        </p>
        <div className="field">
          <PinInput id="r-otp" label="One-time code" value={otp} onChange={(v) => (setOtp(v), setErr({}))} invalid={!!err.otp} reveal />
          {err.otp && <p className="field-error" role="alert">{err.otp}</p>}
        </div>
        <Button type="submit" className="btn--block" disabled={tries >= OTP_TRIES}>Verify</Button>
        <p className="caption muted center">
          {wait ? `Resend code in 0:${String(wait).padStart(2, '0')}` : <button type="button" className="link" onClick={sendCode}>Resend code</button>}
          {' · '}
          <button type="button" className="link" onClick={() => go('contact')}>Change number</button>
        </p>
      </>
    )
  else if (step === 'identity')
    body = (
      <>
        {type === 'new' ? (
          <Field id="r-nik" label="NIK (e-KTP number)" error={err.nik} hint="16 digits on the front of your e-KTP.">
            <input id="r-nik" className="input" inputMode="numeric" maxLength={16} placeholder="3171xxxxxxxxxxxx" value={f.nik}
              onChange={(e) => (setF({ ...f, nik: digits(e.target.value).slice(0, 16) }), setErr({}))} {...inv('nik')} />
          </Field>
        ) : (
          <Field id="r-acct" label="Account number" error={err.acct} hint="10 digits, printed in your savings book.">
            <input id="r-acct" className="input" inputMode="numeric" maxLength={13} placeholder="4821 7730 19" value={f.acct}
              onChange={(e) => (setF({ ...f, acct: digits(e.target.value).slice(0, 10).replace(/^(\d{4})(\d{0,4})(\d{0,2})$/, (m, a, b, c) => [a, b, c].filter(Boolean).join(' ')) }), setErr({}))} {...inv('acct')} />
          </Field>
        )}
        <Field id="r-name" label="Full name" error={err.fullName} hint="As written on your e-KTP.">
          <input id="r-name" className="input" autoComplete="name" value={f.fullName} onChange={upd('fullName')} {...inv('fullName')} />
        </Field>
        <Field id="r-dob" label="Date of birth" error={err.dob}>
          <input id="r-dob" className="input" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={f.dob} onChange={upd('dob')} {...inv('dob')} />
        </Field>
        <Button type="submit" className="btn--block">Continue</Button>
      </>
    )
  else if (step === 'ekyc')
    body = (
      <>
        <p className="muted">We compare your selfie with your e-KTP photo to confirm it's really you.</p>
        <div className="field">
          <PhotoPick id="r-ktp" label="Photo of your e-KTP" capture="environment" icon="card" file={ktp} onPick={(u) => (setKtp(u), setErr({}))} />
          {err.ktp && <p className="field-error">{err.ktp}</p>}
        </div>
        <div className="field">
          <PhotoPick id="r-selfie" label="Selfie" capture="user" icon="face" file={selfie} onPick={(u) => (setSelfie(u), setErr({}))} />
          {err.selfie && <p className="field-error">{err.selfie}</p>}
        </div>
        <ul className="list-plain caption muted tips">
          <li><Icon name="check" size={14} /> Good light, no glare on the card</li>
          <li><Icon name="check" size={14} /> Face the camera, no glasses or mask</li>
        </ul>
        <p className="caption muted">Demo: photos stay on this device and are not uploaded.</p>
        <Button type="submit" className="btn--block">Verify my identity</Button>
      </>
    )
  else if (step === 'credentials')
    body = (
      <>
        <Field id="r-uid" label="User ID" error={err.userId} hint="6-16 letters or numbers. You use it to log in.">
          <input id="r-uid" className="input" autoComplete="username" value={f.userId} onChange={upd('userId')} {...inv('userId')} />
        </Field>
        <Field id="r-pw" label="Password" error={err.pw}>
          <input id="r-pw" className="input" type="password" autoComplete="new-password" value={f.pw} onChange={upd('pw')} {...inv('pw')} />
        </Field>
        <ul className="list-plain pw-rules" aria-label="Password rules">
          {PW_RULES.map(([t, ok]) => (
            <li key={t} className={ok(f.pw) ? 'pos' : 'muted'}><Icon name={ok(f.pw) ? 'check' : 'minus'} size={14} /> {t}</li>
          ))}
        </ul>
        <Field id="r-pw2" label="Confirm password" error={err.pw2}>
          <input id="r-pw2" className="input" type="password" autoComplete="new-password" value={f.pw2} onChange={upd('pw2')} {...inv('pw2')} />
        </Field>
        <Button type="submit" className="btn--block">Continue</Button>
      </>
    )
  else if (step === 'pin')
    body = (
      <>
        <p className="muted">
          {pin2 === null ? 'You use this PIN to approve transfers and payments. Never share it.' : 'Enter the same PIN again to confirm.'}
        </p>
        <div className="field">
          {pin2 === null ? (
            <PinInput key="p1" id="r-pin" label="New PIN" value={pin} onChange={(v) => (setPin(v), setErr({}))} invalid={!!err.pin} />
          ) : (
            <PinInput key="p2" id="r-pin2" label="Confirm PIN" value={pin2} onChange={(v) => (setPin2(v), setErr({}))} invalid={!!err.pin} />
          )}
          {err.pin && <p className="field-error" role="alert">{err.pin}</p>}
        </div>
        <p className="caption muted">Avoid repeated digits, sequences like 123456 and your date of birth.</p>
        <Button type="submit" className="btn--block">{pin2 === null ? 'Continue' : 'Create account'}</Button>
      </>
    )
  else
    body = (
      <>
        <span className="status-hero__icon pos"><Icon name="check" size={32} /></span>
        <h1 className="h2">Your account is ready</h1>
        <p className="muted">Welcome, {f.fullName.trim().split(' ')[0]}. Log in next time with User ID <strong>{f.userId}</strong>.</p>
        <div className="acct-box">
          <span className="caption muted">{type === 'new' ? 'Your new account number' : 'Linked account'}</span>
          <span className="h3">{account.replace(/^(\d{4})(\d{4})(\d{2})$/, '$1 $2 $3')}</span>
        </div>
        <Button className="btn--block" onClick={() => (toast(`Welcome to VAloBank, ${f.userId}!`), nav('/', { replace: true }))}>Go to Home</Button>
      </>
    )

  return (
    <div className="login">
      <section className="login__art" aria-label="VAloBank">
        {step !== 'done' && (
          <button type="button" className="login__back only-narrow" aria-label="Back" onClick={back}>
            <Icon name="arrow-left" />
          </button>
        )}
        <Logo />
        <div className="login__copy">
          <p className="login__headline">Open an account<br />from your phone.</p>
          <p className="login__sub">No branch visit. Verify with your e-KTP and a selfie.</p>
        </div>
        <img className="login__img" src="/login-illustration.svg" alt="" width="560" height="380" />
      </section>

      <main className="login__panel">
        <form className="card login__card" onSubmit={onSubmit} noValidate>
          {at >= 0 && (
            <div className="reg-head">
              <div className="row row--between">
                <button type="button" className="link only-wide" onClick={back}><Icon name="arrow-left" size={16} /> Back</button>
                <span className="caption muted">Step {at + 1} of {steps.length}</span>
              </div>
              <div className="progress" role="progressbar" aria-label="Sign-up progress" aria-valuenow={at + 1} aria-valuemin={1} aria-valuemax={steps.length}>
                <span style={{ width: ((at + 1) / steps.length) * 100 + '%' }} />
              </div>
              <h1 className="h2">{TITLES[step]}</h1>
            </div>
          )}
          {body}
        </form>
        {step !== 'done' && (
          <p className="caption muted center">
            Already registered? <Link to="/login" className="link">Log in</Link>
          </p>
        )}
      </main>

      {busy && (
        <div className="overlay" role="alert" aria-busy="true">
          <div className="overlay__card">
            <span className="spinner" aria-hidden="true" />
            <p className="h3">{busy}</p>
            <p className="caption muted">VAloShield keeps this step encrypted.</p>
          </div>
        </div>
      )}
    </div>
  )
}
