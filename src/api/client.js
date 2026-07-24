const API_BASE = import.meta.env.VITE_API_URL || '/api'

export function getToken() {
  return localStorage.getItem('smartdesk_token') || ''
}

export function setToken(token) {
  if (token) localStorage.setItem('smartdesk_token', token)
  else localStorage.removeItem('smartdesk_token')
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('smartdesk_user') || 'null')
  } catch (e) {
    return null
  }
}

export function setUser(user) {
  if (user) localStorage.setItem('smartdesk_user', JSON.stringify(user))
  else localStorage.removeItem('smartdesk_user')
}

export function logout() {
  localStorage.removeItem('smartdesk_token')
  localStorage.removeItem('smartdesk_user')
}

export async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`

  let res
  try {
    res = await fetch(url, { ...options, headers })
  } catch (err) {
    throw new Error('Backend API server unreachable (http://localhost:5000). Please verify Flask backend is active.')
  }

  const rawText = await res.text().catch(() => '')
  let json = {}
  try {
    json = rawText ? JSON.parse(rawText) : {}
  } catch (e) {
    json = {}
  }

  if (!res.ok) {
    throw new Error(json.message || json.error || (rawText ? `Server returned status ${res.status}: ${rawText.slice(0, 150)}` : `Request failed with status ${res.status}`))
  }

  return json.data !== undefined ? json.data : json
}

export const apiGet = (path) => apiFetch(path, { method: 'GET' })
export const apiPost = (path, body) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) })
export const apiPut = (path, body) => apiFetch(path, { method: 'PUT', body: JSON.stringify(body) })
export const apiDelete = (path) => apiFetch(path, { method: 'DELETE' })
