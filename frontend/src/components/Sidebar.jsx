import { NavLink, useLocation } from 'react-router-dom'
import { BarChart3, BookOpen, BriefcaseBusiness, Code2, FilePenLine, FileUser, LayoutDashboard, LogOut, Map, MessagesSquare, PanelLeftClose, PanelLeftOpen, Settings2, UserRound, Languages, Link2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import PlacementLogo from './PlacementLogo.jsx'

function AssistantLogo() { return <PlacementLogo className="sidebar-assistant-logo" /> }

const items = [
  ['Overview', '/', LayoutDashboard],
  ['Assistant', '/assistant', AssistantLogo],
  ['Notes', '/notes', BookOpen],
  ['Coding platforms', '/resources/practice', Code2],
  ['Coding workspace', '/practice', Code2],
  ['Quantitative aptitude', '/aptitude', BookOpen],
  ['Logical reasoning', '/aptitude/reasoning', BookOpen],
  ['Verbal ability', '/aptitude/verbal', Languages],
  ['AI resume analyzer', '/resume', FileUser],
  ['ATS checker', '/resume/ats', FileUser],
  ['Resume studio', '/resources/resume', FilePenLine],
  ['Find jobs', '/jobs', BriefcaseBusiness],
  ['Job discovery', '/discover', BriefcaseBusiness],
  ['Mock interview', '/interview', MessagesSquare],
  ['Learning roadmap', '/roadmap', Map],
  ['Progress', '/progress', BarChart3],
  ['Profile', '/profile', UserRound],
  ['My platform profiles', '/profiles', Link2],
  ['Settings', '/settings', Settings2],
]

export default function Sidebar({ mobileOpen, collapsed, onToggle, onNavigate, onLogout }) {
  const { user } = useAuth()
  const location = useLocation()
  return <>
    {mobileOpen && <button className="fixed inset-0 z-30 bg-black/60 lg:hidden" aria-label="Close sidebar" onClick={onToggle} />}
    <aside className="workspace-sidebar fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line"
      data-collapsed={collapsed} data-mobile-open={mobileOpen}>
      <div className="sidebar-toolbar">
        <NavLink to="/" className="sidebar-brand-icon" aria-label="PlacementAI overview" onClick={onNavigate}>
          <PlacementLogo />
        </NavLink>
        <div className="sidebar-content"><p className="text-[15px] font-semibold">PlacementAI</p><p className="text-[10px] text-zinc-500">CAREER WORKSPACE</p></div>
      </div>
      <button type="button" className="sidebar-toggle sidebar-edge-toggle" onClick={onToggle} aria-label="Toggle sidebar" title="Show or hide sidebar">
        <span className="sidebar-close-icon"><PanelLeftClose size={17} /></span>
        <span className="sidebar-open-icon"><PanelLeftOpen size={17} /></span>
      </button>
      <div className="sidebar-content sidebar-details">
        <div className="rounded-xl border border-line bg-panel px-3 py-3">
          <p className="truncate text-sm font-semibold">{user?.name || 'Student workspace'}</p>
          <p className="mt-1 truncate text-xs text-zinc-500">{user?.target_role || 'Set a target role'}</p>
        </div>
        <p className="mb-2 mt-5 px-3 text-[10px] font-semibold tracking-[.16em] text-zinc-500">WORKSPACE</p>
        <nav aria-label="Workspace navigation" className="space-y-1">
          {items.map(([label, path, Icon]) => <NavLink key={path} to={path} state={path === '/assistant' ? { returnTo: location.pathname + location.search } : undefined} end={true} onClick={onNavigate}
            className={({ isActive }) => `sidebar-link flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] ${isActive ? 'sidebar-active' : ''}`}>
            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>)}
        </nav>
        <div className="mt-5 border-t border-line py-3">
          <button onClick={onLogout} className="sidebar-link flex items-center gap-3 rounded-lg px-3 py-2 text-[13px]"><LogOut size={16} /> Sign out</button>
        </div>
      </div>
    </aside>
  </>
}
