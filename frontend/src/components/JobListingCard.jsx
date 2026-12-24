import { ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react'

function summary(value) {
  if (!value) return ''
  const doc = new DOMParser().parseFromString(String(value), 'text/html')
  doc.querySelectorAll('script,style,pre,code').forEach(node => node.remove())
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim()
}

export default function JobListingCard({ job, children }) {
  const description = summary(job.description)
  const company = job.company || 'Company'
  const url = job.job_url || job.url
  return <article className="job-listing-card">
    <div className="job-listing-top">
      <span className="job-company-mark" aria-hidden="true">{company.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || <BriefcaseBusiness size={20}/>}</span>
      <div className="min-w-0"><p className="job-company-name">{company}</p><p className="job-source">{job.provider || job.source}</p></div>
    </div>
    <h2 className="job-listing-title">{job.title}</h2>
    <p className="job-location"><MapPin size={15} aria-hidden="true"/>{job.location || 'Location unspecified'}</p>
    {description && <p className="job-summary">{description.slice(0, 300)}{description.length > 300 ? '…' : ''}</p>}
    {job.published_date && <p className="job-source mt-2">Posted {String(job.published_date).slice(0, 10)}</p>}
    <div className="job-card-actions">
      {url && /^https?:\/\//i.test(url) && <a className="primary-button" href={url} target="_blank" rel="noopener noreferrer">Apply on source <ArrowUpRight size={15}/></a>}
      {children}
    </div>
  </article>
}
