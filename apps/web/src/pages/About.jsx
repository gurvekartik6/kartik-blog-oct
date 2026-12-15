import BrandLogo from '../components/BrandLogo.jsx';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Braces,BrainCircuit,Code2,Layers,Network} from 'lucide-react';
import usePageMeta from '../hooks/usePageMeta.js';
import usePublicPage from '../hooks/usePublicPage.js';
import {JournalBreadcrumb,JournalPageState,JournalClosing} from '../components/JournalPage.jsx';
const interests=[
 {title:'Software engineering',description:'Implementation choices, architecture and maintainable code.',query:'software engineering',icon:Braces},
 {title:'Full-stack development',description:'The connection between interfaces, APIs and application data.',query:'backend',icon:Layers},
 {title:'Artificial intelligence',description:'Machine learning, AI applications and practical experimentation.',query:'machine learning',icon:BrainCircuit},
 {title:'Computer science',description:'Programming fundamentals, algorithms and problem solving.',query:'java',icon:Network}
];
export default function About(){
 const {page,error,loading,retry}=usePublicPage('about');
 const content=page?.content||{};
 const description=content.description||'The story behind this personal engineering journal.';
 usePageMeta(page?.seo?.title||page?.title||'About me',page?.seo?.description||description,'/about',page?.seo?.canonicalUrl);
 if(loading||error||!page)return <JournalPageState error={error} retry={retry}/>;
 const body=typeof content.body==='string'?content.body:'This journal is a place to document technical ideas and the reasoning behind implementations.';
 const paragraphs=body.split(/\n+/).map(line=>line.trim()).filter(Boolean);
 return <main className="container journal-page journal-about-page">
  <JournalBreadcrumb label="About"/>
  <section className="journal-about-hero">
   <div className="journal-introduction"><span className="journal-overline"><span className="journal-dot"/> {content.eyebrow||'THE PERSON BEHIND THE BLOG'}</span><h1>{content.intro||'About me'}</h1><p>{description}</p><div className="journal-actions"><Link className="button button-dark" to="/blog">Explore my writing <ArrowRight size={17}/></Link><Link className="button button-quiet" to="/journey">My journey <ArrowUpRight size={17}/></Link></div></div>
   <aside className="journal-identity-panel" aria-label="About this journal"><div className="journal-panel-top"><span>THE PERSONAL JOURNAL</span><Code2 size={23} strokeWidth={1.6}/></div><div className="journal-identity-mark" aria-hidden="true"><BrandLogo className="journal-portrait-logo"/><div className="journal-mark-grid"/></div><h2>Code. Curiosity.<br/>Experience.</h2><p>A place for technical ideas, practical work and the process of becoming a better engineer.</p><div className="journal-panel-bottom"><span>SOFTWARE / SYSTEMS / AI</span><span aria-hidden="true">01</span></div></aside>
  </section>
  <section className="journal-about-story"><div className="journal-section-label"><span className="journal-section-number">01</span><span className="journal-overline">MY PERSPECTIVE</span></div><div className="journal-story-copy"><h2>{content.heading||'Why I write'}</h2>{paragraphs.map((paragraph,i)=><p key={i}>{paragraph}</p>)}<Link className="journal-inline-link" to="/journey">More about my experiences <ArrowRight size={17}/></Link></div></section>
  <section className="journal-interests"><div className="journal-section-heading"><div><span className="journal-overline">02 / TECHNICAL INTERESTS</span><h2>What I explore.</h2></div><p>Areas of engineering I’m interested in and write about.</p></div><div className="journal-interests-grid">{interests.map(({title,description,query,icon:Icon})=><Link key={title} to={'/blog?q='+encodeURIComponent(query)} className="journal-interest-card"><span className="journal-interest-icon"><Icon size={23} strokeWidth={1.7}/></span><h3>{title}</h3><p>{description}</p><span className="journal-interest-link">Explore articles <ArrowUpRight size={15}/></span></Link>)}</div></section>
  <JournalClosing eyebrow="03 / KEEP IN TOUCH" title="Have something to discuss?" description="Questions about an article, ideas for a project or a technical conversation are welcome." primary={{to:'/contact',label:'Get in touch'}} secondary={{to:'/blog',label:'Read my writing'}}/>
 </main>;
}
