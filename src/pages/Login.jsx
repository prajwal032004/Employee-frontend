import { useState } from 'react'
import { KeyRound, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, Laptop, UserCheck, Shield } from 'lucide-react'
import { apiPost, setToken, setUser } from '../api/client'

export default function Login({ onLoginSuccess }) {
  const [mode, setMode] = useState('employee') // 'employee' or 'admin'
  const [empCode, setEmpCode] = useState('')
  const [email, setEmail] = useState('admin@mpc.com')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (mode === 'employee') {
        if (!empCode.trim()) throw new Error('Please enter your Employee Code.')
        if (!password) throw new Error('Please enter your password.')
        const res = await apiPost(`/auth/emp/${empCode.trim()}/login`, { password })
        setToken(res.token)
        setUser(res.user)
        onLoginSuccess(res.user)
      } else {
        if (!email.trim()) throw new Error('Please enter your Admin email.')
        if (!password) throw new Error('Please enter your password.')
        const res = await apiPost('/auth/login', { email: email.trim(), password })
        setToken(res.token)
        setUser(res.user)
        onLoginSuccess(res.user)
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please verify your login details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', padding: 20 }}>
      <div
        className="card"
        style={{
          maxWidth: 440,
          width: '100%',
          padding: '36px 32px',
          borderRadius: 20,
          background: '#ffffff',
          boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        {/* Top Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', marginBottom: 14, boxShadow: '0 8px 24px rgba(197, 48, 123, 0.3)' }}>
            <Laptop size={32} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: '#0f172a' }}>
            Smart Desk
          </h1>
          <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
            {mode === 'employee' ? 'Employee Assigned Training & Smart Portal' : 'Admin & HR Course Publisher Studio'}
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 24 }}>
          <button
            type="button"
            onClick={() => { setMode('employee'); setError('') }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              background: mode === 'employee' ? '#ffffff' : 'transparent',
              color: mode === 'employee' ? '#c5307b' : '#64748b',
              boxShadow: mode === 'employee' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            Employee Portal
          </button>
          <button
            type="button"
            onClick={() => { setMode('admin'); setError('') }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              background: mode === 'admin' ? '#ffffff' : 'transparent',
              color: mode === 'admin' ? '#7c3aed' : '#64748b',
              boxShadow: mode === 'admin' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            Admin / HR Studio
          </button>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#b91c1c', fontSize: 13, marginBottom: 20 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {mode === 'employee' ? (
            <div>
              <label style={{ fontWeight: 700, fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
                Employee Code
              </label>
              <input
                type="text"
                className="input"
                style={{ height: 44, fontSize: 14 }}
                placeholder="e.g. EMP20260007"
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value)}
                autoFocus
                required
              />
            </div>
          ) : (
            <div>
              <label style={{ fontWeight: 700, fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
                Admin Email Address
              </label>
              <input
                type="email"
                className="input"
                style={{ height: 44, fontSize: 14 }}
                placeholder="admin@mpc.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                required
              />
            </div>
          )}

          <div>
            <label style={{ fontWeight: 700, fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 40, height: 44, fontSize: 14 }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                style={{
                  position: 'absolute', right: 12, top: 12, background: 'none', border: 'none',
                  color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center'
                }}
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{
              justifyContent: 'center',
              height: 46,
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 700,
              marginTop: 6,
              background: mode === 'admin' ? 'linear-gradient(135deg, #7c3aed 0%, #4338ca 100%)' : 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)',
              boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
            }}
            disabled={loading}
          >
            <span>{loading ? 'Signing In...' : mode === 'admin' ? 'Sign In as Admin' : 'Sign In to Smart Desk'}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        {mode === 'admin' && (
          <div style={{ marginTop: 16, background: '#f5f3ff', padding: '10px 14px', borderRadius: 8, fontSize: 12, color: '#6d28d9', textAlign: 'center' }}>
            💡 <strong>Demo Credentials:</strong> admin@mpc.com / admin123
          </div>
        )}

        <div style={{ marginTop: 24, textAlign: 'center', borderTop: '1px solid #e2e8f0', paddingTop: 16, fontSize: 12.5, color: '#64748b' }}>
          Protected Smart Desk Training Environment
        </div>
      </div>
    </div>
  )
}
