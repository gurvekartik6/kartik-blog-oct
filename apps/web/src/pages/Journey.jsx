import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {apiRequest} from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import PublicDataStatus from '../components/PublicDataStatus.jsx';
export default function Journey () {
  const [page, setPage] = useState(null)
  const [pageError, setPageError] = useState('')
  useEffect(() => {
    apiRequest('/api/pages/journey')
      .then(r => setPage(r.page))
      .catch(error => setPageError(error.message))
  }, [])
  usePageMeta(
    page?.seo?.title || page?.title || 'Journey',
    page?.seo?.description ||
      page?.content?.intro ||
      'Education, internships, teaching and milestones along the way.',
    '/journey',
    page?.seo?.canonicalUrl
  )
  if (pageError) return <PublicDataStatus error={pageError} />
  if (!page) return <PublicDataStatus />
  const stored = page?.content?.entries
  const steps =
    Array.isArray(stored) && stored.length
      ? stored.map((s, i) => [
          s.number || String(i + 1).padStart(2, '0'),
          s.title || 'Experience',
          s.description || ''
        ])
      : []
  return (
    <main className='container page-main'>
      <div className='page-intro'>
        <span className='eyebrow'>
          {page?.content?.eyebrow || 'CHAPTERS SO FAR'}
        </span>
        <h1>{page?.content?.headline || 'A path, not a straight line.'}</h1>
        <p>
          {page?.content?.intro ||
            'Every experience leaves behind a different tool, question, or way of seeing things.'}
        </p>
      </div>
      {page?.content?.image && (
        <img
          className='page-feature-image'
          src={page.content.image}
          alt={page.content.imageAlt || ''}
        />
      )}
      <div className='timeline'>
        {steps.map((s, i) => (
          <div className='timeline-item' key={`${s[0]}-${i}`}>
            <span className='timeline-number'>{s[0]}</span>
            <div>
              <h2>{s[1]}</h2>
              <p>{s[2]}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
