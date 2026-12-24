import { Link, NavLink } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

export default function DiscoveryHeader() {
  const { token } = useAuth()
  if (token) return <header className="guest-header">
    <Link to="/" className="guest-back"><ArrowLeft size={16} /> Back to overview</Link>
  </header>
  return <header className="guest-header">
    <Link to="/guest" className="guest-back"><ArrowLeft size={16} /> Back to overview</Link>
    <nav aria-label="Preparation navigation" className="flex flex-wrap gap-2">
      <NavLink to="/resources/practice" className="guest-back">Coding practice</NavLink>
      <NavLink to="/aptitude" className="guest-back">Aptitude</NavLink>
      <NavLink to="/resources/resume" className="guest-back">Resume studio</NavLink>
      <Link to="/study" className="guest-back">Study library</Link>
      <Link to="/discover" className="guest-back">Job discovery</Link>
      <Link to="/" className="guest-back"><Sparkles size={14} /> Dashboard</Link>
    </nav>
  </header>
}
