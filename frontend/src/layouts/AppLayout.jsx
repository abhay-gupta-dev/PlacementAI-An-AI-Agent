import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import PreparationNav from '../components/PreparationNav.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useAppearance } from '../context/AppearanceContext.jsx'

export default function AppLayout() {
  const { token, loading, logout } = useAuth()
  const { sidebarCollapsed, setSidebarCollapsed } = useAppearance()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  if (loading) return <div className="grid min-h-screen place-items-center bg-canvas text-sm text-zinc-500">Loading your workspace…</div>
  if (!token) return <Navigate to="/login" replace />
  function toggleSidebar() {
    if (window.matchMedia('(min-width: 1024px)').matches) setSidebarCollapsed(!sidebarCollapsed)
    else setMobileOpen(!mobileOpen)
  }
  return <div className="min-h-screen bg-canvas text-zinc-100">
    <div className="mobile-workspace-bar">
      <button className="sidebar-toggle" onClick={toggleSidebar} aria-label="Open workspace sidebar"><Menu size={19} /></button>
      <img className="mobile-brand-icon" src="/placementai-icon.png" alt="" />
      <strong>PlacementAI</strong>
    </div>
    <Sidebar mobileOpen={mobileOpen} collapsed={sidebarCollapsed} onToggle={toggleSidebar} onNavigate={() => setMobileOpen(false)} onLogout={() => { logout(); navigate('/login') }} />
    <main className={`workspace-main min-h-screen ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="mx-auto max-w-[1440px] px-5 pb-12 pt-5 sm:px-8 lg:px-10 lg:pt-7">
        <PreparationNav />
        <Outlet />
      </div>
    </main>
  </div>
}
