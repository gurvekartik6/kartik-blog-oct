import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,BookOpen,Braces,BrainCircuit,Cloud,Code2,Cpu,Database,Layers,Network,Server,Terminal} from 'lucide-react';
import {responsiveImage} from '../lib/images.js';
const topics={
 'react-javascript':{label:'Frontend',mark:'JS',icon:Code2,tone:'amber'},
 'core-java':{label:'Java',mark:'JV',icon:Braces,tone:'coral'},
 'spring-boot':{label:'Backend',mark:'SB',icon:Server,tone:'green'},
 'go-backend':{label:'Backend',mark:'GO',icon:Terminal,tone:'sky'},
 'machine-learning':{label:'AI / ML',mark:'ML',icon:BrainCircuit,tone:'violet'},
 'deep-learning':{label:'AI / ML',mark:'DL',icon:Cpu,tone:'violet'},
 'nlp':{label:'AI / ML',mark:'NL',icon:BrainCircuit,tone:'sky'},
 'langchain':{label:'Agentic AI',mark:'LC',icon:Layers,tone:'green'},
 'langgraph':{label:'Agentic AI',mark:'LG',icon:Network,tone:'violet'},
 'langgraph4j':{label:'Agentic AI',mark:'L4',icon:Network,tone:'coral'},
 'devops':{label:'Infrastructure',mark:'DO',icon:Cloud,tone:'sky'},
 'system-design':{label:'Architecture',mark:'SD',icon:Database,tone:'green'}
};
const fallback={label:'Engineering',mark:'KG',icon:BookOpen,tone:'green'};
export const topicFor=slug=>topics[slug]||fallback;
export function TopicIcon({slug}){const t=topicFor(slug),Icon=t.icon;return <span className={'topic-icon tone-'+t.tone} aria-hidden="true"><Icon size={24} strokeWidth={1.7}/></span>}
export function SectionHeading({eyebrow,title,link,to='/blog',description}){return <div className="section-heading publication-section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{description&&<p>{description}</p>}</div>{link&&<Link className="text-link" to={to}>{link}<ArrowUpRight size={17}/></Link>}</div>}
export function PostCard({post}){const t=topicFor(post.seriesSlug);return <article className="post-card publication-post">
 {post.coverImage?<Link className="publication-cover" to={'/blog/'+post.slug} aria-label={'Read '+post.title}><img {...responsiveImage(post.coverImage)} alt={post.coverAlt||''} loading="lazy" decoding="async"/></Link>:<div className={'publication-post-art tone-'+t.tone}><TopicIcon slug={post.seriesSlug}/><span>{t.mark}<small>{post.seriesOrder?'LESSON '+String(post.seriesOrder).padStart(2,'0'):'ARTICLE'}</small></span><span className="post-art-pattern" aria-hidden="true">+</span></div>}
 <div className="post-card-copy"><div className="post-meta"><span>{post.category||t.label}</span><span>{post.readTime||5} min read</span></div><h3><Link to={'/blog/'+post.slug}>{post.title}</Link></h3><p>{post.excerpt||''}</p><div className="publication-card-bottom"><span className="level-label">{post.difficulty||'Article'}</span><Link className="read-link" to={'/blog/'+post.slug} aria-label={'Read '+post.title}>Read article <ArrowUpRight size={16}/></Link></div></div></article>}
export function SeriesCard({item}){const t=topicFor(item.slug),count=Number(item.publishedArticles)||0,total=Math.max(1,Number(item.plannedArticles)||1);return <Link className="series-card publication-series-card" to={'/series/'+item.slug}><div className="series-card-top"><TopicIcon slug={item.slug}/><span className="series-category">{t.label}</span><ArrowUpRight size={19} className="series-arrow"/></div><h3>{item.title}</h3><p>{item.description}</p><div className="series-progress"><span>{count} of {total} lessons</span><span>{count===total?'Complete':count?'In progress':'Planned'}</span></div><progress value={Math.min(count,total)} max={total} aria-label="Published lessons"/><span className="series-card-action">{count?'Explore lessons':'View curriculum'}<ArrowRight size={15}/></span></Link>}
