import { Link, NavLink, useLocation } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const links = [
  ['Notes', '/notes'],
  ['Coding platforms', '/resources/practice'],
  ['Aptitude & reasoning', '/aptitude'],
  ['Verbal ability', '/aptitude/verbal'],
  ['Resume studio', '/resources/resume'],
  ['Job discovery', '/discover'],
]

export default function PreparationNav() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const isOverview = pathname === '/'
  const initials = (user?.name || user?.email || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return <nav aria-label="Placement resources" className="sticky top-[52px] z-30 mb-6 flex items-center gap-2 border-b border-line bg-canvas/95 py-2 backdrop-blur lg:top-0">
    <div className="preparation-nav-links flex min-w-0 flex-1 flex-wrap gap-2">
      {links.map(([label, path]) => <NavLink key={path} to={path} className="secondary-button">{label}</NavLink>)}
    </div>
    {isOverview && <Link to="/profile" aria-label="Open account profile" title="Account profile" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-panel text-sm font-semibold text-zinc-200 transition hover:border-violet-400 hover:text-white">
      {initials || <UserRound size={18} />}
    </Link>}
  </nav>
}
