import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,BookOpen,Clock,Search} from 'lucide-react';
import usePageMeta from '../hooks/usePageMeta.js';
import {seriesDescription} from '../lib/seriesCopy.js';
import ArticleAssistant from './ArticleAssistant.jsx';
import PublicDataStatus from './PublicDataStatus.jsx';
import {SeriesCard,TopicIcon} from './PublicationCards.jsx';
import useQuery from '../hooks/useQuery.js';
const useSeries=useQuery;
export function SeriesDirectory(){
 const {data,error}=useSeries('/api/series'),[query,setQuery]=useState('');
 usePageMeta('Article series','Technical writing grouped by topic, with related articles and implementation notes.','/series');
 const items=(data?.items||[]).filter(item=>item.publishedArticles>0&&(item.title+' '+seriesDescription(item)).toLowerCase().includes(query.trim().toLowerCase()));
 return <main className="container page-main publication-index"><div className="page-intro"><span className="eyebrow"><BookOpen size={15}/> ARTICLE COLLECTIONS</span><h1>Writing by topic.</h1><p>Related technical articles, implementation notes and explorations organized into series for easy reading.</p></div>{error?<div className="publication-state" role="alert">{error}</div>:!data?<div className="publication-state" role="status"><span className="publication-spinner"/> Loading article series…</div>:<><div className="series-directory-tools"><label className="search-field"><Search size={19}/><input aria-label="Search article series" placeholder="Search a technology or topic…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>{items.length?<div className="series-grid publication-series-grid">{items.map(item=><SeriesCard key={item.slug} item={item}/>)}</div>:<div className="publication-state"><p>{query?'No article series match your search.':'No article collections are available yet.'}</p>{query&&<button className="button button-quiet" onClick={()=>setQuery('')}>Clear search</button>}<Link to="/blog" className="text-link">Browse all articles <ArrowRight size={16}/></Link></div>}</>}</main>;
}
export function SeriesDetail(){
 const {slug}=useParams(),{data,error}=useSeries('/api/series/'+encodeURIComponent(slug));usePageMeta(data?.series?.title||'Article series',data?.series?seriesDescription(data.series):'Related technical articles.','/series/'+slug);
 if(error)return <PublicDataStatus error={error}/>;if(!data)return <PublicDataStatus/>;
 const {series,posts}=data;
 return <main className="container page-main publication-series-detail"><Link className="back-link" to="/series"><ArrowLeft size={15}/> All article series</Link><section className="series-detail-hero journal-series-hero"><TopicIcon slug={series.slug}/><span className="eyebrow">TECHNICAL WRITING SERIES</span><h1>{series.title}</h1><p>{seriesDescription(series)}</p><span className="journal-article-count">{posts.length} {posts.length===1?'article':'articles'}</span></section><section className="journal-series-articles"><div className="section-heading"><div><span className="eyebrow">THE ARCHIVE</span><h2>Articles in this series</h2></div></div>{posts.length?<ol className="series-lessons curriculum-list journal-article-list">{posts.map(post=><li key={post.slug} className="available"><span className="lesson-number">{String(post.seriesOrder||'').padStart(2,'0')}</span><div><Link to={'/blog/'+post.slug}><strong>{post.title}</strong></Link><p>{post.excerpt}</p><small><Clock size={13}/> {post.readTime||5} min read · {post.difficulty||'Technical article'}</small></div><Link className="lesson-open" aria-label={'Read '+post.title} to={'/blog/'+post.slug}><ArrowRight size={19}/></Link></li>)}</ol>:<div className="publication-state"><p>No articles have been published in this series yet.</p><Link className="text-link" to="/blog">Read other articles <ArrowRight size={16}/></Link></div>}</section>{posts.length>0&&<ArticleAssistant seriesSlug={slug}/>}</main>;
}
export function SeriesNavigation({context,post}){if(!context?.series)return null;const {series,previous,next}=context;return <nav className="series-navigation" aria-label="Article series navigation"><Link to={'/series/'+series.slug}><BookOpen size={16}/> {series.title}{post.seriesOrder?' · Part '+post.seriesOrder:''}</Link>{(previous||next)&&<div>{previous?<Link to={'/blog/'+previous.slug}><small>PREVIOUS ARTICLE</small>{previous.title}</Link>:<span/>}{next?<Link to={'/blog/'+next.slug}><small>NEXT ARTICLE</small>{next.title} <ArrowRight size={15}/></Link>:<span/>}</div>}</nav>}
