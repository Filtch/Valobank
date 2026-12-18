import { useEffect, useRef, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Icon } from './icons'
import Layout from './Layout'
import { StoreProvider, useStore } from './store'
import { ToastProvider } from './ui'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import { Transfer, Receipt, Impact, Review, Hold, Canceled } from './pages/Transfer'
import History from './pages/History'
import TopUp from './pages/TopUp'
import QrPay from './pages/QrPay'
import { Settings, Locked, Unlocked } from './pages/Settings'
import Arisan from './pages/Arisan'
import Payday from './pages/Payday'
import { Subscriptions, Subscription } from './pages/Subscriptions'
import VirtualCard from './pages/VirtualCard'
import { Thr, Gift } from './pages/Thr'
import { Zakat, Institutions, Certificate } from './pages/Zakat'
import SimpleMode from './pages/SimpleMode'
import SharedPocket from './pages/SharedPocket'
import Services from './pages/Services'
import Pockets from './pages/Pockets'
import SplitBill from './pages/SplitBill'
import Welcome from './pages/Welcome'

function Guard() {
  const { state } = useStore()
  if (!state.auth) return <Navigate to={matchMedia('(max-width: 720px)').matches ? '/welcome' : '/login'} replace />
  if (state.locked) return <Locked />
  return <Layout />
}

function Home() {
  const { state } = useStore()
  return state.settings.simple ? <SimpleMode /> : <Dashboard />
}

// The mobile preview loads this same app in a 390px iframe, so the real mobile CSS applies inside it.
const IN_FRAME = new URLSearchParams(location.search).has('frame')
const VIEW_KEY = 'valobank-view'
if (IN_FRAME) document.documentElement.classList.add('in-frame')

function useWide() {
  const q = '(min-width: 721px)'
  const [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

function DeviceView({ children }) {
  const wide = useWide()
  const frame = useRef(null)
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) ?? 'desktop')
  if (IN_FRAME) return children
  const mobile = wide && view === 'mobile'
  const toggle = () => {
    // Carry the page the user is on across the switch.
    if (mobile) location.hash = frame.current?.contentWindow.location.hash ?? location.hash
    const next = mobile ? 'desktop' : 'mobile'
    localStorage.setItem(VIEW_KEY, next)
    setView(next)
  }
  return (
    <>
      {mobile ? (
        <div className="phone-stage">
          <iframe ref={frame} className="phone" title="VAloBank mobile view" src={`${location.pathname}?frame=1${location.hash}`} />
        </div>
      ) : (
        children
      )}
      {wide && (
        <button type="button" className="view-toggle" onClick={toggle} aria-label={mobile ? 'Switch to desktop view' : 'Switch to mobile view'}>
          <Icon name={mobile ? 'monitor' : 'smartphone'} size={18} />
          <span className="view-toggle__label">{mobile ? 'Desktop view' : 'Mobile view'}</span>
        </button>
      )}
    </>
  )
}

export default function App() {
  return (
    <DeviceView>
    <StoreProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route element={<Guard />}>
              <Route index element={<Home />} />
              <Route path="transfer" element={<Transfer />} />
              <Route path="transfer/impact" element={<Impact />} />
              <Route path="transfer/review" element={<Review />} />
              <Route path="transfer/hold" element={<Hold />} />
              <Route path="transfer/canceled" element={<Canceled />} />
              <Route path="receipt/:id" element={<Receipt />} />
              <Route path="history" element={<History />} />
              <Route path="topup" element={<TopUp />} />
              <Route path="qr" element={<QrPay />} />
              <Route path="bills" element={<Subscriptions />} />
              <Route path="bills/:id" element={<Subscription />} />
              <Route path="settings" element={<Settings />} />
              <Route path="settings/unlocked" element={<Unlocked />} />
              <Route path="arisan" element={<Arisan />} />
              <Route path="payday" element={<Payday />} />
              <Route path="card" element={<VirtualCard />} />
              <Route path="thr" element={<Thr />} />
              <Route path="thr/gift" element={<Gift />} />
              <Route path="zakat" element={<Zakat />} />
              <Route path="zakat/institutions" element={<Institutions />} />
              <Route path="zakat/certificate/:id" element={<Certificate />} />
              <Route path="pockets/family" element={<SharedPocket />} />
              <Route path="services" element={<Services />} />
              <Route path="pockets" element={<Pockets />} />
              <Route path="split/:id" element={<SplitBill />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ToastProvider>
    </StoreProvider>
    </DeviceView>
  )
}
