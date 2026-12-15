import {useEffect,useState,useRef} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {ArrowRight,Search} from 'lucide-react';
import {apiRequest} from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import {PostCard} from '../components/PublicationCards.jsx';
export default function Blog ({ posts }) {
  const [difficulty,setDifficulty]=useState('')
  const location=useLocation()
  const [query, setQuery] = useState(()=>new URLSearchParams(location.search).get('q')||'')
  const searchRef=useRef(null)
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(true)
  const [results, setResults] = useState(posts)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [pageInfo, setPageInfo] = useState(null)

  useEffect(()=>{setQuery(new URLSearchParams(location.search).get('q')||'');setPage(1)},[location.search]);
  useEffect(()=>{if(new URLSearchParams(location.search).get('focus')==='search')searchRef.current?.focus()},[location.search,pageInfo])
  useEffect(() => {
    apiRequest('/api/pages/blog')
      .then(r => setPageInfo(r.page))
      .catch(()=>{})
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    setSearching(true)
    setSearchError('')
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: '12', page: String(page), q: query, category, difficulty })
      apiRequest('/api/posts?' + params, { signal: controller.signal })
        .then(r => {
          if (controller.signal.aborted) return
          setResults(r.items || [])
          setHasMore(Boolean(r.hasMore))
        })
        .catch(error => { if (!controller.signal.aborted) setSearchError(error.message) })
        .finally(() => { if (!controller.signal.aborted) setSearching(false) })
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query, page, category, difficulty])
  useEffect(() => {
    apiRequest('/api/categories').then(r => setCategories(r.items || [])).catch(() => {})
  }, [])
  const content = pageInfo?.content || {}
  usePageMeta(
    pageInfo?.seo?.title || pageInfo?.title || 'Writing',
    pageInfo?.seo?.description ||
      content.intro ||
      'Technical articles on computer science, software engineering, systems, and AI.',
    '/blog',
    pageInfo?.seo?.canonicalUrl
  )
  // Article browsing remains usable even when optional CMS page metadata is unavailable.
  const filtered = results
  return (
    <main className='container page-main publication-index'>
      <div className='page-intro'>
        <span className='eyebrow'>
          {content.eyebrow || 'TECHNICAL WRITING'}
        </span>
        <h1>
          My writing.
        </h1>
        <p>
          Technical articles, engineering notes and experiences. Explore my writing by topic or search for a specific concept.
        </p>
      </div>
      {content.image && (
        <img
          className='page-feature-image'
          src={content.image}
          alt={content.imageAlt || ''}
        />
      )}
      <Link className='button button-quiet blog-series-link' to='/series'>Browse article series <ArrowRight size={16}/></Link>
      <div className='blog-toolbar'>
      <div className='search-field'>
        <Search size={19} aria-hidden='true'/>
        <input
          ref={searchRef}
          value={query}
          aria-label='Search articles'
          onChange={e => { setQuery(e.target.value); setPage(1) }}
          placeholder={
            content.searchPlaceholder ||
            'Search algorithms, systems, AI, and more…'
          }
        />
      </div>
      <label className='category-filter'>Difficulty <select value={difficulty} onChange={e=>{setDifficulty(e.target.value);setPage(1)}}><option value=''>All levels</option><option value='beginner'>Beginner</option><option value='intermediate'>Intermediate</option><option value='advanced'>Advanced</option></select></label>
      <label className='category-filter'>Category <select value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}><option value=''>All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <div className='index-result-bar'><span>{searching?'Searching…':filtered.length+' articles on this page'}</span>{(query||category||difficulty)&&<button className='text-button' onClick={()=>{setQuery('');setCategory('');setDifficulty('');setPage(1)}}>Clear filters</button>}</div>
      {searchError && <p role='alert'>{searchError} <button className='button button-quiet' onClick={() => window.location.reload()}>Retry</button></p>}
      {searching ? <div className='publication-state' role='status'><span className='publication-spinner'/> Loading articles…</div> : searchError ? null : filtered.length ? (
        <div className='publication-post-grid'>
          {filtered.map((p, i) => (
            <PostCard key={p._id || p.slug} post={p} index={i} />
          ))}
        </div>
      ) : (
        <div className='empty-state'>
          {content.emptyText || 'No stories match that search yet.'}
        </div>
      )}
      <div className='pagination'>
        <button className='button button-quiet' disabled={searching || page === 1} onClick={() => setPage(current => current - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className='button button-quiet' disabled={searching || !hasMore} onClick={() => setPage(current => current + 1)}>Next</button>
      </div>
    </main>
  )
}
