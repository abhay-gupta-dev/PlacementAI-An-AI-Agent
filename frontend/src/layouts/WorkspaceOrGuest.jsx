import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AppLayout from './AppLayout.jsx'

export default function WorkspaceOrGuest() {
  const { token, loading } = useAuth()
  if (loading) return <p className="p-5 text-sm text-zinc-500">Loading workspace…</p>
  return token ? <AppLayout /> : <Outlet />
}
