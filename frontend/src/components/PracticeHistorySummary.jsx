import { Code2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePracticeHistory } from '../services/usePracticeHistory.js'
import questions from '../data/platformQuestions.json'

export default function PracticeHistorySummary() {
  const { records } = usePracticeHistory()
  return <section className="card my-5 flex flex-wrap items-center justify-between gap-4 p-5">
    <div className="flex items-center gap-3"><span className="rounded-xl bg-lime-500/10 p-3 text-lime-500"><Code2 size={20}/></span>
      <div><h2 className="font-semibold">Coding completion history</h2><p className="mt-1 text-sm text-zinc-500">{records.length} of {questions.length} questions marked completed in this browser</p></div>
    </div>
    <Link className="secondary-button" to="/practice?tab=history">View history</Link>
  </section>
}
