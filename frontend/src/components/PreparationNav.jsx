import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, UserRound } from 'lucide-react'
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
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)
  const isOverview = pathname === '/'
  const initial = (user?.name?.trim().charAt(0) || user?.email?.trim().charAt(0) || '').toUpperCase()
  useEffect(() => {
    if (!accountOpen) return
    function closeOnOutside(event) { if (!accountRef.current?.contains(event.target)) setAccountOpen(false) }
    function closeOnEscape(event) { if (event.key === 'Escape') setAccountOpen(false) }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('pointerdown', closeOnOutside); document.removeEventListener('keydown', closeOnEscape) }
  }, [accountOpen])
  function signOut() { setAccountOpen(false); logout(); navigate('/login') }
  return <>
    <div className="preparation-nav-spacer" aria-hidden="true" />
    <nav aria-label="Placement resources" className="preparation-nav">
      <div className="preparation-nav-inner">
        <div className="preparation-nav-links">
          {links.map(([label, path]) => <NavLink key={path} to={path} className="secondary-button">{label}</NavLink>)}
        </div>
        {isOverview && <div ref={accountRef} className="preparation-account-wrap">
          <button type="button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={accountOpen} title="Account" onClick={() => setAccountOpen(open => !open)} className="preparation-account-link">
            {user?.profile_photo ? <img className="preparation-account-photo" src={user.profile_photo} alt="" /> : initial || <UserRound size={18} />}
          </button>
          {accountOpen && <div role="menu" aria-label="Account options" className="preparation-account-menu">
            <div className="preparation-account-summary">
              <span className="preparation-account-menu-avatar">{user?.profile_photo ? <img src={user.profile_photo} alt="" /> : initial || <UserRound size={16}/>}</span>
              <span className="min-w-0"><strong className="block truncate text-sm">{user?.name || 'Your account'}</strong><span className="block truncate text-xs text-zinc-500">{user?.email || ''}</span></span>
            </div>
            <Link role="menuitem" to="/profile" onClick={() => setAccountOpen(false)} className="preparation-account-menu-item"><UserRound size={16}/> Profile</Link>
            <button role="menuitem" type="button" onClick={signOut} className="preparation-account-menu-item"><LogOut size={16}/> Sign out</button>
          </div>}
        </div>}
      </div>
    </nav>
  </>
}
