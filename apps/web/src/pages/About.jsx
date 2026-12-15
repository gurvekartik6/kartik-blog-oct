import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {apiRequest} from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import PublicDataStatus from '../components/PublicDataStatus.jsx';
export default function About () {
  const [page, setPage] = useState(null)
  const [pageError, setPageError] = useState('')
  useEffect(() => {
    apiRequest('/api/pages/about')
      .then(r => setPage(r.page))
      .catch(error => setPageError(error.message))
  }, [])
  const content = page?.content || {}
  usePageMeta(
    page?.seo?.title || page?.title || 'About',
    page?.seo?.description ||
      content.description ||
      'The story behind this personal engineering journal.',
    '/about',
    page?.seo?.canonicalUrl
  )
  if (pageError) return <PublicDataStatus error={pageError} />
  if (!page) return <PublicDataStatus />
  const body =
    typeof content.body === 'string'
      ? content.body
      : 'This is my working notebook for technical ideas. I write about the reasoning behind implementations, the trade-offs in system design, and the research concepts I am trying to understand well enough to explain clearly.'
  return (
    <main className='container page-main'>
      <div className='page-intro'>
        <span className='eyebrow'>
          {content.eyebrow || 'ABOUT THIS JOURNAL'}
        </span>
        <h1>{content.intro || 'Curiosity deserves a paper trail.'}</h1>
        <p>
          {content.description ||
            "I'm a computer science engineer documenting what I learn about software, algorithms, systems, and AI — with an emphasis on understanding, not just getting code to run."}
        </p>
      </div>
      <div className='about-layout'>
        <div className='about-art'>
          {content.image ? (
            <img
              className='about-feature-image'
              src={content.image}
              alt={content.imageAlt || ''}
            />
          ) : (
            <div className='about-art-inner'>
              <span>IN PROGRESS</span>
              <b>
                Curiosity
                <br />
                over certainty.
              </b>
              <i>✳</i>
            </div>
          )}
        </div>
        <div className='prose'>
          <h2>{content.heading || 'Why I write things down'}</h2>
          <div>
            {body.split('\n').map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
          <Link to='/contact' className='text-link'>
            Say hello <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </main>
  )
}
