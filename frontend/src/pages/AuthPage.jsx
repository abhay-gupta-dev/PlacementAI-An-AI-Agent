import { useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import OrbitVisual from '../components/OrbitVisual.jsx'

export default function AuthPage() {
  const { token, login, register } = useAuth()
  const isRegister = useLocation().pathname === '/register'
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (token) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register(name, email, password)
      else await login(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not connect to PlacementAI API. Start the backend and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-scene">
    <section className="auth-showcase">
      <Link to="/login" className="auth-brand">
        <img src="/placementai-icon.png" alt="" />
        <span>Placement<span className="auth-brand-accent">AI</span></span>
      </Link>
      <div className="auth-hero">
        <p className="auth-kicker"><span /> CAREER WORKSPACE</p>
        <h1>Your next opportunity<br /><em>starts here.</em></h1>
        <p className="auth-description">A focused space for coding practice, interviews, resume feedback and your next engineering role.</p>
        <OrbitVisual />
      </div>
      <p className="auth-footnote">PlacementAI · Independent career preparation</p>
    </section>
    <section className="auth-form-area">
      <div className="auth-form-card">
        <div className="auth-tabs">
          <Link className={!isRegister ? 'selected' : ''} to="/login" onClick={() => setError('')}>Sign in</Link>
          <Link className={isRegister ? 'selected' : ''} to="/register" onClick={() => setError('')}>Create account</Link>
        </div>
        <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
        <p className="auth-form-description">{isRegister ? 'Set up your placement workspace.' : 'Sign in to continue your preparation.'}</p>
        <form onSubmit={submit} className="auth-fields">
          {isRegister && <label>Full name<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></label>}
          <label>Email address<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label>Password<input required type="password" minLength={isRegister ? 8 : 1} maxLength={128} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} /></label>
          {error && <div role="alert" className="notice notice-error">{error}</div>}
          <button disabled={busy} className="auth-submit">{busy ? <LoaderCircle size={17} className="animate-spin" /> : null}{isRegister ? 'Create account' : 'Sign in'}{!busy && <ArrowRight size={17} />}</button>
        </form>
        <Link to="/guest" className="guest-entry">Explore as a guest <ArrowRight size={15} /></Link>
        <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to PlacementAI?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
      </div>
    </section>
  </main>
}
