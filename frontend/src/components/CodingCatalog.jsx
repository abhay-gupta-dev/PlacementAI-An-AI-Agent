import { Link } from 'react-router-dom'
import { usePracticeHistory } from '../services/usePracticeHistory.js'

export default function CodingCatalog() {
  const { records } = usePracticeHistory()
  return <section className="card mt-5 p-5">
    <h2 className="text-xl font-semibold">Coding question library</h2>
    <p className="mt-2 text-sm text-zinc-500">Browse linked LeetCode and Codeforces problems alongside original questions. You have marked {records.length} completed.</p>
    <div className="mt-4 flex flex-wrap gap-3"><Link className="primary-button" to="/practice">Browse questions</Link><Link className="secondary-button" to="/practice?tab=history">View history</Link></div>
  </section>
}
