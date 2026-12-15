import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {apiRequest} from '../lib/api.js';
import ArticleAssistant from './ArticleAssistant.jsx';
function useSeries(path){const [data,setData]=useState(null),[error,setError]=useState('');useEffect(()=>{const controller=new AbortController();setData(null);setError('');apiRequest(path,{signal:controller.signal}).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.message)});return()=>controller.abort();},[path]);return {data,error};}
function useTitle(title){useEffect(()=>{document.title=title+' · Developer Blog';},[title]);}
export function SeriesDirectory(){
  const {data,error}=useSeries('/api/series');useTitle('Learning series');
  return <main className="container page-main"><div className="page-intro"><span className="eyebrow">LEARN STEP BY STEP</span><h1>Learning series</h1><p>Structured technical articles, ordered from foundations to practical engineering. Published lessons are available immediately; planned lessons are clearly marked.</p></div>{error?<p role="alert">{error}</p>:!data?<p role="status">Loading learning series…</p>:<div className="series-grid">{data.items.map(item=><Link className="series-card" to={'/series/'+item.slug} key={item.slug}><span className="eyebrow">SERIES {String(item.order).padStart(2,'0')}</span><h2>{item.title}</h2><p>{item.description}</p><progress max={item.plannedArticles} value={item.publishedArticles} aria-label="Published lessons"/><small>{item.publishedArticles} of {item.plannedArticles} lessons published</small></Link>)}</div>}</main>;
}
export function SeriesDetail(){
  const {slug}=useParams();const {data,error}=useSeries('/api/series/'+encodeURIComponent(slug));useTitle(data?.series?.title||'Learning series');
  if(error)return <main className="container page-main"><p role="alert">{error}</p><Link to="/series">All series</Link></main>;
  if(!data)return <main className="container page-main"><p role="status">Loading lessons…</p></main>;
  const {series,posts}=data,byOrder=new Map(posts.map(post=>[post.seriesOrder,post]));
  return <main className="container page-main"><Link className="back-link" to="/series">← All learning series</Link><div className="page-intro"><span className="eyebrow">LEARNING SERIES</span><h1>{series.title}</h1><p>{series.description}</p><p>{posts.length} of {series.plannedArticles} lessons published</p></div><ol className="series-lessons">{series.curriculum.map(lesson=>{const post=byOrder.get(lesson.order);return <li key={lesson.order}><span>{String(lesson.order).padStart(2,'0')}</span><div>{post?<><Link to={'/blog/'+post.slug}><strong>{post.title}</strong></Link><p>{post.excerpt}</p><small>{post.difficulty} · {post.readTime} min read</small></>:<><strong>{lesson.title}</strong><p>Planned — not yet published</p></>}</div></li>})}</ol>{posts.length>0&&<ArticleAssistant seriesSlug={slug}/>}</main>;
}
export function SeriesNavigation({context,post}){if(!context?.series)return null;const {series,previous,next}=context;return <nav className="series-navigation" aria-label="Learning series navigation"><Link to={'/series/'+series.slug}>{series.title} · Part {post.seriesOrder} of {series.plannedArticles}</Link><div>{previous?<Link to={'/blog/'+previous.slug}>← {previous.title}</Link>:<span/>}{next?<Link to={'/blog/'+next.slug}>{next.title} →</Link>:<span>More lessons planned</span>}</div></nav>;}
