import { AlertCircle, LoaderCircle } from 'lucide-react'

export function PageHeading({ eyebrow, title, description, children }) {
  return <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold tracking-[.18em] text-lime-300">{eyebrow}</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>{description&&<p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-500">{description}</p>}</div>{children}</header>
}
export function ErrorNotice({ error }) { if(!error)return null; return <div className="notice notice-error"><AlertCircle size={15}/><span>{error}</span></div> }
export function Loading({ label='Loading…' }) { return <div className="flex items-center gap-2 py-8 text-sm text-zinc-500"><LoaderCircle size={16} className="animate-spin"/>{label}</div> }
export function EmptyState({ title, description, action }) { return <div className="rounded-xl border border-dashed border-line bg-panel/50 px-6 py-10 text-center"><p className="text-sm font-medium text-zinc-300">{title}</p><p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-500">{description}</p>{action}</div> }
export function Panel({ title, description, children, className='' }) { return <section className={`card p-5 sm:p-6 ${className}`}><div className="mb-4"><h2 className="text-sm font-semibold">{title}</h2>{description&&<p className="mt-1 text-xs text-zinc-500">{description}</p>}</div>{children}</section> }
