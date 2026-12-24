import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileText } from 'lucide-react'
import api from '../services/api.js'

export default function CommunityNotesWidget() {
  const [notes, setNotes] = useState([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    api.get('/shared-notes').then(({ data }) => setNotes(data.items.slice(0, 4))).catch(() => setFailed(true))
  }, [])
  return <section className="card mt-5 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-semibold">Community notes</h2><p className="mt-1 text-xs text-zinc-500">Latest PDFs shared by members</p></div>
      <Link className="secondary-button" to="/notes/community">Browse or upload <ArrowRight size={15}/></Link>
    </div>
    {failed ? <p className="mt-3 text-xs text-zinc-500">Community notes are currently unavailable.</p> :
      notes.length ? <div className="mt-3 divide-y divide-line">{notes.map(note =>
        <Link key={note.id} to={'/notes/community?subject=' + encodeURIComponent(note.subject)} className="flex items-center gap-3 py-3">
          <FileText size={17} className="text-violet-400"/><span className="flex-1 text-sm">{note.title}</span>
          <span className="text-xs text-zinc-500">{note.subject}</span>
        </Link>)}</div> : <p className="mt-3 text-xs text-zinc-500">No shared PDFs yet. Be the first to upload.</p>}
  </section>
}
