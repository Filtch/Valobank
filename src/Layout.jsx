import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Icon, Logo } from './icons'
import { rp, useStore } from './store'
import { Avatar, useQuickHome } from './ui'
import { useHoldRelease } from './pages/Transfer'

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/transfer', label: 'Transfer', icon: 'send' },
  { to: '/bills', label: 'Bills', icon: 'receipt' },
  { to: '/history', label: 'History', icon: 'clock' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
  { to: '/services', label: 'Services', icon: 'grid', desktopOnly: true },
]

export function Notifications() {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const items = []
  const next = Object.entries(state.subs).filter(([, s]) => s.active).sort((a, b) => a[1].day - b[1].day)[0]
  if (next) items.push({ to: `/bills/${next[0]}`, text: `${next[1].name} charges ${rp(next[1].amount)} on ${next[1].day} Dec.` })
  const req = state.pockets.family.request
  if (req.status === 'pending')
    items.push({ to: '/pockets/family', text: `${req.by} asked to withdraw ${rp(req.amount)} from Family Pocket.` })
  if (state.hold) items.push({ to: '/transfer/hold', text: `Transfer to ${state.hold.name} is on Safety Hold.` })

  useEffect(() => {
    if (!open) return
    const close = (e) => (e.key === 'Escape' || !ref.current?.contains(e.target)) && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div className="popover-wrap" ref={ref}>
      <button
        type="button"
        className="icon-btn icon-btn--soft"
        aria-label={`Notifications, ${items.length} new`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" />
        {items.length > 0 && <span className="dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="popover" role="region" aria-label="Notifications">
          <p className="caption-strong muted">Notifications</p>
          {items.length === 0 ? (
            <p className="muted">You're all caught up.</p>
          ) : (
            <ul className="list-plain">
              {items.map((i) => (
                <li key={i.text}>
                  <Link to={i.to} className="popover__item" onClick={() => setOpen(false)}>
                    {i.text}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export function Header({ title, subtitle, home }) {
  const { state } = useStore()
  const nav = useNavigate()
  const quickHome = useQuickHome()
  const quick = !!quickHome
  if (quick) {
    return (
      <header className="topbar">
        <Link to={quickHome} replace className="topbar__back icon-btn" aria-label="Back">
          <Icon name="arrow-left" />
        </Link>
        <div className="topbar__title">
          <h1 className="h2">{title}</h1>
          {subtitle && <p className="caption muted">{subtitle}</p>}
        </div>
      </header>
    )
  }
  // react-router keeps the history index in state; with nothing to go back to, Back goes home.
  const back = () => (window.history.state?.idx > 0 ? nav(-1) : nav('/'))
  return (
    <header className={'topbar' + (home ? ' topbar--home' : '')}>
      {!home && (
        <button type="button" className="topbar__back" aria-label="Back" onClick={back}>
          <Icon name="arrow-left" />
        </button>
      )}
      <div className="topbar__title">
        <Link to="/" className="topbar__logo" aria-label="VAloBank home">
          <Logo light={false} />
        </Link>
        <h1 className="h2">{title}</h1>
        {subtitle && <p className="caption muted">{subtitle}</p>}
      </div>
      <div className="row row--sm">
        <Notifications />
        <Link to="/settings" aria-label="Account settings" className="avatar-link">
          <Avatar initials={state.user.initials} tone="navy" />
        </Link>
      </div>
    </header>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useHoldRelease()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="app">
      <aside className="sidebar" aria-label="Main">
        <Link to="/" className="sidebar__logo" aria-label="VAloBank home">
          <Logo />
        </Link>
        <nav className="sidebar__nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="side-item" title={n.label}>
              <Icon name={n.icon} />
              <span className="side-item__label">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__foot">
          <Icon name="lock" size={16} />
          <span className="side-item__label">Secure session</span>
        </div>
      </aside>
      <div className="main">
        <Outlet />
      </div>
      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => !n.desktopOnly).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="tab-item">
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function Page({ title, subtitle, children, footer, home }) {
  useEffect(() => {
    document.title = `${title} · VAloBank`
  }, [title])
  return (
    <>
      <Header title={title} subtitle={subtitle} home={home} />
      <main className="content" id="main">
        {children}
      </main>
      {footer && <div className="bottombar">{footer}</div>}
    </>
  )
}
