import { useState, useEffect } from 'react'
import Login from './pages/Login'
import SmartDesk from './pages/SmartDesk'
import { getUser, getToken } from './api/client'

export default function App() {
  const [user, setUserState] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = getToken()
    const u = getUser()
    if (token && u) {
      setUserState(u)
    }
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

  return <SmartDesk user={user} onLogout={() => setUserState(null)} />
}
