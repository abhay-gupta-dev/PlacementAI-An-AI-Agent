import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('placementai_token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('placementai_token')))
  useEffect(() => {
    if (!token) { setLoading(false); setUser(null); return }
    api.get('/auth/me').then(({ data }) => setUser(data)).catch(() => { localStorage.removeItem('placementai_token'); setToken(null); setUser(null) }).finally(() => setLoading(false))
  }, [token])
  const accept = data => { localStorage.setItem('placementai_token', data.access_token); setUser(data.user); setToken(data.access_token); return data }
  const value = useMemo(() => ({ token, user, loading, async refreshUser() { const { data } = await api.get('/auth/me'); setUser(data); return data }, async login(email, password) { const { data } = await api.post('/auth/login', { email, password }); return accept(data) }, async register(name, email, password) { const { data } = await api.post('/auth/register', { name, email, password }); return accept(data) }, logout() { localStorage.removeItem('placementai_token'); setToken(null); setUser(null) } }), [token, user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
