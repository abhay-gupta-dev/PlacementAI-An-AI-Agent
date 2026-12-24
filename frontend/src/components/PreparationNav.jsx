import { NavLink } from 'react-router-dom'

const links = [
  ['Notes', '/notes'],
  ['Coding platforms', '/resources/practice'],
  ['Aptitude & reasoning', '/aptitude'],
  ['Verbal ability', '/aptitude/verbal'],
  ['Resume studio', '/resources/resume'],
  ['Job discovery', '/discover'],
]

export default function PreparationNav() {
  return <nav aria-label="Placement resources" className="mb-6 flex flex-wrap gap-2 border-b border-line pb-4">
    {links.map(([label, path]) => <NavLink key={path} to={path} className="secondary-button">{label}</NavLink>)}
  </nav>
}
