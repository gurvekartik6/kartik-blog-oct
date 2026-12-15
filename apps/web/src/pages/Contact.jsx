import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {apiRequest} from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import PublicDataStatus from '../components/PublicDataStatus.jsx';
export default function Contact ({ settings }) {
  const [page, setPage] = useState(null)
  const [pageError, setPageError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })
  const [status, setStatus] = useState('')
  useEffect(() => {
    apiRequest('/api/pages/contact')
      .then(r => setPage(r.page))
      .catch(error => setPageError(error.message))
  }, [])
  const content = page?.content || {}
  usePageMeta(
    page?.seo?.title || page?.title || 'Contact',
    page?.seo?.description ||
      content.description ||
      'Get in touch through the Developer Blog contact form.',
    '/contact',
    page?.seo?.canonicalUrl
  )
  if (pageError) return <PublicDataStatus error={pageError} />
  if (!page) return <PublicDataStatus />
  async function submit (e) {
    e.preventDefault()
    try {
      const result = await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form)
      })
      setStatus(result.message || 'Message sent. Thank you.')
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (error) {
      setStatus(error.message)
    }
  }
  return (
    <main className='container page-main contact-layout'>
      <div className='page-intro'>
        <span className='eyebrow'>{content.eyebrow || 'OPEN INBOX'}</span>
        <h1>{content.intro || 'Have a thought? Let’s talk.'}</h1>
        <p>
          {content.description ||
            content.body ||
            'Questions, shared experiences, thoughtful feedback, or just a hello — the form is open.'}
        </p>
      </div>
      {content.image && (
        <img
          className='article-cover'
          src={content.image}
          alt={content.imageAlt || ''}
        />
      )}
      <form className='contact-form' onSubmit={submit}>
        <label>
          Your name
          <input
            required
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          Email address
          <input
            type='email'
            required
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          Subject
          <input
            value={form.subject}
            onChange={e => setForm({ ...form, subject: e.target.value })}
          />
        </label>
        <label>
          Message
          <textarea
            required
            rows='5'
            maxLength='5000'
            value={form.message}
            onChange={e => setForm({ ...form, message: e.target.value })}
          />
        </label>
        <button className='button button-dark'>
          Send message <ArrowRight size={16} />
        </button>
        {status && <p className='form-status'>{status}</p>}
        {settings.contactEmail && (
          <p className='contact-public-email'>
            Or email{' '}
            <a href={`mailto:${settings.contactEmail}`}>
              {settings.contactEmail}
            </a>
            .
          </p>
        )}
      </form>
    </main>
  )
}
