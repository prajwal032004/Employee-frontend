import { useState, useEffect } from 'react'
import Login from './pages/Login'
import SmartDesk from './pages/SmartDesk'
import { logout } from './api/client'

export default function App() {
  const [user, setUserState] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Ensure login page opens first at any cost on initial page load
    logout()
    setUserState(null)
    setChecking(false)
  }, [])

  if (checking) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f8fafc', color: '#64748b' }}>
        Loading Smart Desk...
      </div>
    )
  }

  if (!user) {
    return <Login onLoginSuccess={(u) => setUserState(u)} />
  }

  return (
    <SmartDesk
      user={user}
      onLogout={() => {
        logout()
        setUserState(null)
      }}
    />
  )
}
