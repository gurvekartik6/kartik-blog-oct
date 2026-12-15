import BrandLogo from '../components/BrandLogo.jsx';
import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowRight,Heart} from 'lucide-react';
import DOMPurify from 'dompurify';
import {apiRequest} from '../lib/api.js';
import {responsiveImage} from '../lib/images.js';
import usePageMeta from '../hooks/usePageMeta.js';
import PublicDataStatus from '../components/PublicDataStatus.jsx';
import ArticleTools from '../components/ArticleTools.jsx';
import ArticleAssistant from '../components/ArticleAssistant.jsx';
import {SeriesNavigation} from '../components/LearningSeries.jsx';
import {PostCard} from '../components/PublicationCards.jsx';
export default function Article ({ posts }) {
  const { slug } = useParams()
  const [seriesContext,setSeriesContext]=useState(null)
  const [post, setPost] = useState(
    () => posts.find(p => p.slug === slug && p.content) || null
  )
  const [notFound, setNotFound] = useState(false)
  const [articleError, setArticleError] = useState('')
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(0)
  const [comments, setComments] = useState([])
  const [related, setRelated] = useState([])
  const [form, setForm] = useState({ name: '', email: '', body: '' })
  const [message, setMessage] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setNotFound(false)
    setArticleError('')
    apiRequest('/api/posts/' + encodeURIComponent(slug), { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return
        setPost(data.post)
        setSeriesContext({series:data.series,previous:data.previous,next:data.next})
        setLikes(data.post.likeCount || 0)
        setComments(data.comments || [])
        setRelated(data.related || [])
        setLiked(Boolean(data.liked))
      })
      .catch(error => {
        if (controller.signal.aborted) return
        if (error.status === 404) { setPost(null); setNotFound(true) }
        else setArticleError(error.message)
      })
    return () => controller.abort()
  }, [slug])
  async function toggleLike () {
    try {
      const data = await apiRequest(`/api/posts/${slug}/like`, {
        method: 'POST',
        body: JSON.stringify({})
      })
      setLiked(data.liked)
      setLikes(data.likeCount)
    } catch (e) {
      setMessage(e.message)
    }
  }
  async function submitComment (e) {
    e.preventDefault()
    try {
      await apiRequest(`/api/posts/${slug}/comments`, {
        method: 'POST',
        body: JSON.stringify(form)
      })
      setMessage('Thanks — your comment is awaiting moderation.')
      setForm({ name: '', email: '', body: '' })
    } catch (err) {
      setMessage(err.message)
    }
  }
  usePageMeta(
    post?.seo?.title || post?.title || 'Story',
    post?.seo?.description || post?.excerpt || '',
    `/blog/${slug}`,
    post?.seo?.canonicalUrl,
    post
  )
  if (!post && articleError) return <PublicDataStatus error={articleError} />
  if (!post && notFound)
    return (
      <main className='container page-main'>
        <h1>Story not found.</h1>
        <p>
          This article may have been unpublished or the link may be incorrect.
        </p>
        <Link to='/blog' className='text-link'>
          Return to writing <ArrowRight size={16} />
        </Link>
      </main>
    )
  if (!post)
    return (
      <main className='container page-main'>
        <p>Loading story…</p>
      </main>
    )
  return (
    <main className='container article-main publication-article'>
      <Link to='/blog' className='back-link'>
        ← All writing
      </Link>
      <div className='article-heading publication-article-heading'>
        <span className='eyebrow'>
          {post.category || 'DEVELOPER BLOG'} · {post.readTime || 5} MIN READ
        </span>
        <h1>{post.title}</h1>
        <p>{post.excerpt}</p><div className='article-byline'><BrandLogo className='author-mark'/><div><strong>Kartik Gurve</strong><small>{post.publishedAt?new Date(post.publishedAt).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}):''} · {post.difficulty||'Technical article'}</small></div></div>
      </div>
      {post.coverImage && (
        <img
          className='article-cover'
          {...responsiveImage(post.coverImage,true)}
          alt={post.coverAlt || ''}
        />
      )}
      <div className='publication-reading-layout'><aside className='reading-sidebar'><ArticleTools post={post} /></aside>
      <article className='article-content'>
        {typeof post.content === 'string' &&
        post.content.trim().startsWith('<') ? (
          <div
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(post.content, {
                USE_PROFILES: { html: true }
              })
            }}
          />
        ) : typeof post.content === 'string' ? (
          <p>{post.content}</p>
        ) : (
          <p>This story is ready for its rich-text content.</p>
        )}
      </article></div>
      <SeriesNavigation context={seriesContext} post={post}/>
      <ArticleAssistant slug={slug} seriesSlug={post.seriesSlug||undefined} />
      {related.length > 0 && <section className='related-posts'><span className='eyebrow'>KEEP READING</span><div className='publication-post-grid'>{related.map((item, index) => <PostCard key={item._id} post={item} index={index} />)}</div></section>}
      <div className='article-engagement'>
        <button
          className={liked ? 'like-button liked' : 'like-button'}
          onClick={toggleLike}
        >
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> {likes}{' '}
          appreciations
        </button>
        <span>Thoughts are welcome below.</span>
      </div>
      <section className='comments-section'>
        <span className='eyebrow'>THE CONVERSATION</span>
        <h2>Leave a thoughtful note</h2>
        <form className='comment-form' onSubmit={submitComment}>
          <div className='form-two'>
            <label>
              Name
              <input
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Email (not displayed)
              <input
                required
                type='email'
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </label>
          </div>
          <label>
            Your comment
            <textarea
              required
              rows='4'
              maxLength='3000'
              value={form.body}
              onChange={e => setForm({ ...form, body: e.target.value })}
            />
          </label>
          <button className='button button-dark'>
            Submit comment <ArrowRight size={16} />
          </button>
          {message && <p className='form-status'>{message}</p>}
        </form>
        <div className='comment-list'>
          {comments.map(c => (
            <div className='comment' key={c._id}>
              <b>{c.name}</b>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
