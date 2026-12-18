import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { Logo } from '../icons'
import { useStore } from '../store'
import { Button } from '../ui'

// Figma "Mobile / 0 Splash": first screen before Welcome.
export default function Splash() {
  const { state } = useStore()
  useEffect(() => {
    document.title = 'VAloBank'
  }, [])
  if (state.auth) return <Navigate to="/" replace />
  return (
    <main className="splash">
      <Logo />
      <h1 className="splash__title">Your money,<br />wherever you go.</h1>
      <p className="splash__sub">Send money, pay bills and plan for payday.</p>
      <img className="splash__img" src="/login-illustration.svg" alt="" width="560" height="380" />
      <Button className="btn--block btn--lg" to="/welcome">Get started</Button>
      <p className="caption splash__help">Need help? Contact support 24/7</p>
    </main>
  )
}
