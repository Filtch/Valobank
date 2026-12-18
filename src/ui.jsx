import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon } from './icons'
import { DEMO_PIN, hashSecret, useStore } from './store'

// Same 720px breakpoint as the CSS, so a page can render its Figma "Mobile – 390" variant.
export function useNarrow() {
  const q = '(max-width: 720px)'
  const [narrow, setNarrow] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return narrow
}

// Only return to a public entry screen, even for a direct link to /quick/*.
export function useQuickHome() {
  const { pathname, state } = useLocation()
  if (!pathname.startsWith('/quick/')) return null
  return state?.fromLogin ? '/login' : '/welcome'
}

export function Button({ to, variant = 'primary', icon, children, className = '', ...rest }) {
  const cls = `btn btn--${variant} ${className}`
  const inner = (
    <>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </>
  )
  return to ? (
    <Link to={to} className={cls} {...rest}>
      {inner}
    </Link>
  ) : (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  )
}

export function Card({ title, action, children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={'card ' + className} {...rest}>
      {(title || action) && (
        <div className="card__head">
          {title && <h2 className="h3">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </Tag>
  )
}

// Native <dialog>: focus trap, Escape and backdrop come from the browser.
export function Modal({ title, onClose, children, size = 'md', dismissable = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    const opener = document.activeElement
    d.showModal()
    d.querySelector('.pin__input')?.focus()
    return () => opener?.focus?.()
  }, [])
  return (
    <dialog
      ref={ref}
      className={`modal modal--${size}`}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault()
        if (dismissable) onClose?.()
      }}
      onClick={(e) => dismissable && e.target === ref.current && onClose?.()}
    >
      <div className="modal__body">
        <div className="modal__head">
          <h2 id="modal-title" className="h3">
            {title}
          </h2>
          {dismissable && (
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
              <Icon name="x" />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function PinInput({ value, onChange, invalid, id = 'pin', reveal = false, label }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <label className={'pin' + (invalid ? ' pin--invalid' : '')} htmlFor={id}>
      <input
        ref={ref}
        id={id}
        className="pin__input"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        aria-invalid={invalid || undefined}
        aria-label={label}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      />
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className={'pin__box' + (i === value.length ? ' pin__box--active' : '')} aria-hidden="true">
          {value[i] ? (reveal ? value[i] : '•') : ''}
        </span>
      ))}
    </label>
  )
}

// Shared PIN step: 3 wrong attempts pause transactions for 1 hour (Figma "Incorrect PIN").
export function PinModal({ title, children, confirmLabel = 'Confirm', onClose, onSuccess, note }) {
  const { state, set } = useStore()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)
  const paused = state.pinPausedUntil > now
  useEffect(() => {
    if (!paused) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, state.pinPausedUntil - Date.now()))
    return () => clearTimeout(timer)
  }, [paused, state.pinPausedUntil])

  const checking = useRef(false)
  const own = state.user.pinHash // set when the user registered and chose a PIN
  const submit = async (e) => {
    e.preventDefault()
    if (paused || checking.current) return
    if (pin.length < 6) return setError('Enter all 6 digits of your PIN.')
    checking.current = true
    const form = e.currentTarget
    const valid = own ? (await hashSecret(pin)) === own : pin === DEMO_PIN
    if (!form.isConnected) return
    if (!valid) {
      checking.current = false
      const fails = state.pinFails + 1
      setPin('')
      if (fails >= 3) {
        set({ pinFails: 0, pinPausedUntil: Date.now() + 3600000 })
        return setError('Transactions are paused for 1 hour to protect your account.')
      }
      set({ pinFails: fails })
      return setError(`Incorrect PIN. ${3 - fails} attempt${3 - fails === 1 ? '' : 's'} left.`)
    }
    set({ pinFails: 0 })
    onSuccess()
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        {children}
        <div className="stack stack--sm">
          <span className="label" id="pin-label">
            Enter your 6-digit PIN
          </span>
          <PinInput label="Enter your 6-digit PIN" value={pin} onChange={(v) => (setPin(v), setError(''))} invalid={!!error} />
          {paused ? (
            <p className="field-error" role="alert">
              Too many wrong attempts. Try again after{' '}
              {new Date(state.pinPausedUntil).toTimeString().slice(0, 5)}.
            </p>
          ) : error ? (
            <div role="alert">
              <p className="field-error">{error}</p>
              <p className="caption muted">After 3 wrong attempts, PIN confirmations pause for 1 hour.</p>
            </div>
          ) : (
            <p className="caption muted">{own ? 'Use the PIN you created when you signed up.' : 'Demo PIN: 123456'}</p>
          )}
        </div>
        {note && <p className="note">{note}</p>}
        <div className="row row--end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={paused}>
            {error && !paused ? 'Try again' : confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function Toggle({ checked, onChange, label, description, icon, disabled }) {
  return (
    <div className="toggle-row">
      {icon && (
        <span className="tile-icon">
          <Icon name={icon} />
        </span>
      )}
      <div className="toggle-row__text">
        <span className="strong">{label}</span>
        {description && <span className="caption muted">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className="switch"
        onClick={() => onChange(!checked)}
      >
        <span className="switch__thumb" />
      </button>
    </div>
  )
}

export function Chips({ options, value, onChange, format = (v) => v, label }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o}
          className={'chip' + (o === value ? ' chip--active' : '')}
          aria-pressed={o === value}
          onClick={() => onChange(o)}
        >
          {format(o)}
        </button>
      ))}
    </div>
  )
}

export const parseAmount = (s) => Number(String(s).replace(/\D/g, '')) || 0

export function AmountInput({ id, value, onChange, invalid, describedBy }) {
  return (
    <div className={'input input--amount' + (invalid ? ' input--invalid' : '')}>
      <span className="input__prefix">Rp</span>
      <input
        id={id}
        inputMode="numeric"
        value={value ? value.toLocaleString('id-ID') : ''}
        placeholder="0"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(parseAmount(e.target.value))}
      />
    </div>
  )
}

export function Avatar({ initials, size = 'md', tone = 'rose', active }) {
  return (
    <span className={`avatar avatar--${size} avatar--${tone}` + (active ? ' avatar--active' : '')} aria-hidden="true">
      {initials}
    </span>
  )
}

export function KV({ rows }) {
  return (
    <dl className="kv">
      {rows.filter(Boolean).map(([k, v, cls]) => (
        <div key={k} className="kv__row">
          <dt>{k}</dt>
          <dd className={cls}>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function StatusHero({ tone = 'success', icon = 'check', eyebrow, title, amount, children }) {
  return (
    <div className={`status-hero status-hero--${tone}`}>
      <span className="status-hero__icon">
        <Icon name={icon} size={28} />
      </span>
      {eyebrow && <span className={`badge badge--${tone}`}>{eyebrow}</span>}
      <h2 className="h2">{title}</h2>
      {amount && <p className="display-sm">{amount}</p>}
      {children}
    </div>
  )
}

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const timer = useRef()
  const show = (m) => {
    clearTimeout(timer.current)
    setMsg(m)
    timer.current = setTimeout(() => setMsg(null), 3200)
  }
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {msg && (
          <div className="toast">
            <Icon name="check" size={18} />
            {msg}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

export function download(filename, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}
