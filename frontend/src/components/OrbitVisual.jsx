import { Code2, FileText, MessagesSquare, Sparkles } from 'lucide-react'

export default function OrbitVisual() {
  return <div className="orbit-visual" aria-hidden="true">
    <div className="orbit-halo" />
    <svg className="orbit-lines" viewBox="0 0 480 240" fill="none">
      <ellipse cx="240" cy="120" rx="205" ry="65" transform="rotate(-16 240 120)" />
      <ellipse cx="240" cy="120" rx="174" ry="49" transform="rotate(22 240 120)" />
      <ellipse cx="240" cy="120" rx="120" ry="91" transform="rotate(-32 240 120)" />
    </svg>
    <div className="orbit-core"><Sparkles size={32} strokeWidth={1.4} /></div>
    <div className="orbit-satellite orbit-code"><Code2 size={23} /></div>
    <div className="orbit-satellite orbit-file"><FileText size={21} /></div>
    <div className="orbit-satellite orbit-chat"><MessagesSquare size={21} /></div>
    <i className="orbit-star star-one" /><i className="orbit-star star-two" /><i className="orbit-star star-three" />
  </div>
}
