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
  return <>
    <div className="preparation-nav-spacer" aria-hidden="true" />
    <nav aria-label="Placement resources" className="preparation-nav">
      <div className="preparation-nav-inner">
        <div className="preparation-nav-links">
          {links.map(([label, path]) => <NavLink key={path} to={path} className="secondary-button">{label}</NavLink>)}
        </div>
        {isOverview && <Link to="/profile" aria-label="Open account profile" title="Account profile" className="preparation-account-link">
          {user?.profile_photo ? <img className="preparation-account-photo" src={user.profile_photo} alt="" /> : initials || <UserRound size={18} />}
        </Link>}
      </div>
    </nav>
  </>
}
