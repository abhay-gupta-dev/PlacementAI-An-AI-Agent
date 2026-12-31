import { useRef } from 'react'
import { ArrowUpRight, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import './dashboard-hero.css'

export default function DashboardHero({ name, role, location }) {
  const stage = useRef(null)
  function move(event) {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    stage.current?.style.setProperty('--shift-x', ((event.clientX - rect.left) / rect.width - .5) * 12 + 'px')
    stage.current?.style.setProperty('--shift-y', ((event.clientY - rect.top) / rect.height - .5) * 10 + 'px')
  }
  function reset() {
    stage.current?.style.setProperty('--shift-x', '0px')
    stage.current?.style.setProperty('--shift-y', '0px')
  }
  return <section className="dashboard-hero" onPointerMove={move} onPointerLeave={reset}>
    <div className="dashboard-hero-copy">
      <p className="dashboard-hero-kicker"><span/> PLACEMENT WORKSPACE</p>
      <h1>Welcome back, {name || 'there'}.</h1>
      <p className="dashboard-hero-description">{role || 'Choose a target role'} · {location || 'Choose a location'}</p>
      <div className="dashboard-hero-actions">
        <Link to="/assistant" className="dashboard-hero-primary">Ask PlacementAI <ArrowUpRight size={16}/></Link>
        <Link to="/study" className="dashboard-hero-secondary"><BookOpen size={16}/> Study library</Link>
      </div>
    </div>
    <div className="dashboard-hero-stage" ref={stage} aria-hidden="true">
      <svg viewBox="0 0 460 250" fill="none" className="dashboard-hero-art">
        <defs>
          <radialGradient id="hero-sphere" cx="30%" cy="22%" r="80%">
            <stop stopColor="#e7e5ff"/><stop offset=".19" stopColor="#a8a0ff"/>
            <stop offset=".48" stopColor="#6653d9"/><stop offset=".75" stopColor="#30286f"/><stop offset="1" stopColor="#151534"/>
          </radialGradient>
          <linearGradient id="hero-ring" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#aaa5ff" stopOpacity=".08"/><stop offset=".4" stopColor="#b3a8ff"/>
            <stop offset=".72" stopColor="#6b73d8" stopOpacity=".5"/><stop offset="1" stopColor="#a5f5f3" stopOpacity=".1"/>
          </linearGradient>
          <linearGradient id="hero-cube" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#c5c0ff"/><stop offset="1" stopColor="#6554c8"/>
          </linearGradient>
          <radialGradient id="hero-glow"><stop stopColor="#7565fa" stopOpacity=".42"/><stop offset="1" stopColor="#7565fa" stopOpacity="0"/></radialGradient>
        </defs>
        <ellipse cx="242" cy="128" rx="173" ry="111" fill="url(#hero-glow)"/>
        <g className="hero-stars" fill="#bdbbff">
          <circle cx="66" cy="62" r="1.6"/><circle cx="111" cy="34" r="1.2"/><circle cx="387" cy="55" r="1.7"/>
          <circle cx="420" cy="141" r="1.3"/><circle cx="355" cy="214" r="1.4"/><circle cx="84" cy="188" r="1.2"/>
          <path d="M136 79h8m-4-4v8M391 176h9m-4.5-4.5v9" stroke="#c4c1ff" strokeWidth="1.4"/>
        </g>
        <g stroke="url(#hero-ring)" strokeWidth="1.2">
          <ellipse cx="241" cy="125" rx="162" ry="50" transform="rotate(-19 241 125)"/>
          <ellipse cx="241" cy="125" rx="142" ry="65" transform="rotate(24 241 125)" opacity=".7"/>
          <ellipse cx="241" cy="125" rx="103" ry="85" transform="rotate(-34 241 125)" opacity=".45"/>
        </g>
        <g className="hero-planet">
          <circle cx="241" cy="122" r="54" fill="url(#hero-sphere)" stroke="#c0b9ff" strokeOpacity=".65"/>
          <path d="M201 100c15-25 44-33 67-22" stroke="#f5efff" strokeOpacity=".36" strokeWidth="2" strokeLinecap="round"/>
        </g>
        <path d="M88 172c34 25 116 21 201-7 62-20 108-49 119-71" stroke="url(#hero-ring)" strokeWidth="2" strokeLinecap="round"/>
        <g className="hero-cube hero-cube-one">
          <path d="m112 115 16-9 16 9-16 9z" fill="#c1baff"/>
          <path d="m112 115 16 9v18l-16-9z" fill="#7664d5"/>
          <path d="m128 124 16-9v18l-16 9z" fill="url(#hero-cube)"/>
        </g>
        <g className="hero-cube hero-cube-two">
          <path d="m337 64 12-7 12 7-12 7z" fill="#b6f3f0"/>
          <path d="m337 64 12 7v14l-12-7z" fill="#4e9cac"/>
          <path d="m349 71 12-7v14l-12 7z" fill="#73cbd0"/>
        </g>
        <circle className="hero-moon" cx="307" cy="191" r="9" fill="url(#hero-sphere)" stroke="#b3aaff" strokeOpacity=".7"/>
      </svg>
    </div>
  </section>
}
