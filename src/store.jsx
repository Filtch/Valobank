import { createContext, useContext, useEffect, useState } from 'react'

// Demo data copied from the Figma prototype. Everything lives in localStorage.
// shortcut: no backend, one browser = one account; swap `useStore` for API calls when a real backend exists.
export const DEMO_PIN = '123456'
export const FEE = 2500
export const PROTECTED_FLOOR = 4000000
export const BILLS_7_DAYS = 2650000

export const seed = () => ({
  auth: false,
  remember: true,
  user: { name: 'Cihuyyy', initials: 'CH', account: '4821', phone: '0812 3456 7890' },
  balance: 24850000,
  income: 18200000,
  spending: 6420000,
  txns: [
    { id: 'VB-8830-1120', date: '2026-12-15T09:41', title: 'Salary – PT Nusantara', kind: 'Transfer', amount: 12500000 },
    { id: 'VB-8829-4471', date: '2026-12-15T08:15', title: 'Tokopedia Purchase', kind: 'Payment', amount: -489000 },
    { id: 'VB-8812-0907', date: '2026-12-14T19:20', title: 'Andi Pratama', kind: 'Transfer', amount: -500000 },
    { id: 'VB-8788-0931', date: '2026-12-14T14:02', title: 'Cashback GoPay', kind: 'Top Up', amount: 25000 },
    { id: 'VB-8791-2208', date: '2026-12-14T10:30', title: 'PLN Electricity', kind: 'Bills', amount: -412350 },
    { id: 'VB-8760-5512', date: '2026-12-13T20:05', title: 'Netflix Subscription', kind: 'Bills', amount: -186000 },
    { id: 'VB-8742-3306', date: '2026-12-12T16:48', title: 'Refund – Shopee', kind: 'Payment', amount: 129000 },
  ],
  pockets: {
    food: { name: 'Food & Dining', balance: 1200000, target: 2000000 },
    family: {
      name: 'Family Pocket',
      members: [
        { initials: 'RA', name: 'You', amount: 2000000 },
        { initials: 'DA', name: 'Dina', amount: 1600000 },
        { initials: 'NP', name: 'Naya', amount: 750000 },
      ],
      request: { by: 'Dina', amount: 1250000, status: 'pending' },
    },
    // Personal pockets from the mobile Figma (Pockets screen): total in pockets Rp 8.550.000 with Food & Dining.
    personal: [
      { name: 'Holiday Bali', balance: 4500000, target: 10000000, icon: 'send' },
      { name: 'Monthly Bills', balance: 850000, target: 850000, icon: 'home', note: 'Ready for 25 Dec' },
      { name: 'Emergency Fund', balance: 2000000, target: 10000000, icon: 'shield-check' },
    ],
  },
  pocketRules: { roundUp: true, salary: true, lockHoliday: false },
  settings: { privacy: false, simple: false, trusted: false },
  locked: false,
  splitRequests: [],
  pinFails: 0,
  pinPausedUntil: 0,
  card: { frozen: false, singleUse: true, limit: 3000000, number: '4821 7730 1955 8042', exp: '09/29', cvv: '•••' },
  subs: {
    stream: { name: 'Stream+', category: 'Entertainment', amount: 149000, day: 18, active: true },
    music: { name: 'Music', category: 'Entertainment', amount: 59000, day: 21, active: true },
    cloud: { name: 'Cloud Storage', category: 'Storage', amount: 110000, day: 27, active: true },
  },
  thrAdjusted: false,
  arisan: { paid: [1, 3, 4, 6, 8], recipient: null },
  lastTransfer: null,
  banner: null,
  hold: null,
  certificates: [],
})

const KEY = 'valobank-state-v1'
// Set at login; without "Remember me" the login only lasts until this tab's session storage is gone.
export const SESSION_KEY = 'valobank-session'
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.auth && s.remember === false && !sessionStorage.getItem(SESSION_KEY)) s.auth = false
    return s ? { ...seed(), ...s } : seed()
  } catch {
    return seed()
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])
  // Keeps the desktop page and the mobile preview frame (same origin, separate React trees) in step.
  useEffect(() => {
    const sync = (e) => e.key === KEY && e.newValue && setState(JSON.parse(e.newValue))
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const set = (patch) => setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }))

  // Moves money and records it. `from` is 'main' or a pocket key.
  const pay = ({ title, kind, amount, from = 'main', prefix = 'VB' }) => {
    const id = newRef(prefix)
    const txn = { id, date: nowIso(), title, kind, amount, ...(from !== 'main' && { from }) }
    setState((s) => {
      const next = { ...s, txns: [txn, ...s.txns] }
      if (from === 'main') {
        next.balance = s.balance + amount
        if (amount < 0) next.spending = s.spending - amount
        else next.income = s.income + amount
      } else {
        next.pockets = { ...s.pockets, [from]: { ...s.pockets[from], balance: s.pockets[from].balance + amount } }
      }
      return next
    })
    return txn
  }

  // Keeps a registered account; only the demo money, pockets and settings go back to the start.
  const reset = () => setState((s) => ({ ...seed(), auth: true, user: s.user }))

  return <Ctx.Provider value={{ state, set, pay, reset }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// Local wall-clock time ("YYYY-MM-DDTHH:mm"); toISOString alone would be UTC and show the wrong WIB time.
export const nowIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)

// shortcut: hashed in the browser and kept in localStorage, so this is demo auth only; verify on a server once a backend exists.
export const hashSecret = async (value) => {
  if (!crypto.subtle) return 'plain:' + value // WebCrypto only exists on https or localhost
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('valobank:' + value))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// NIK digits 7-12 are the birth date as DDMMYY; women add 40 to the day.
export function nikMatchesDob(nik, dob) {
  if (!/^\d{16}$/.test(nik) || !dob) return false
  const [y, m, d] = dob.split('-')
  const day = +nik.slice(6, 8)
  return (day === +d || day - 40 === +d) && nik.slice(8, 10) === m && nik.slice(10, 12) === y.slice(2)
}

export const newRef = (prefix = 'VB') =>
  `${prefix}-${String(Date.now()).slice(-4)}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`

export const rp = (n, sign = false) => {
  const s = 'Rp ' + Math.abs(Math.round(n)).toLocaleString('id-ID')
  if (n < 0) return '-' + s
  return sign && n > 0 ? '+' + s : s
}

export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const fmtTime = (iso) => new Date(iso).toTimeString().slice(0, 5)

export function dayLabel(iso) {
  const d = new Date(iso)
  const today = new Date()
  const y = new Date(today)
  y.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'TODAY'
  if (d.toDateString() === y.toDateString()) return 'YESTERDAY'
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase()
}

// Rounds down to Rp 50.000 so the transfer leaves at least the protected floor after 7-day bills.
export const saferAmount = (balance) =>
  Math.max(0, Math.floor((balance - BILLS_7_DAYS - PROTECTED_FLOOR - FEE) / 50000) * 50000)

if (import.meta.env.DEV) {
  console.assert(saferAmount(24850000) === 18150000, 'saferAmount matches the Figma example')
  console.assert(+nowIso().slice(11, 13) === new Date().getHours(), 'nowIso uses local time')
  console.assert(rp(-502500) === '-Rp 502.500' && rp(25000, true) === '+Rp 25.000', 'rp formatting')
  console.assert(nikMatchesDob('3171011505990001', '1999-05-15') && nikMatchesDob('3171015505990001', '1999-05-15') && !nikMatchesDob('3171011605990001', '1999-05-15'), 'NIK birth date check')
}
