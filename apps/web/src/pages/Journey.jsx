import {useState} from 'react';
import {ArrowRight,ArrowUpRight,BriefcaseBusiness,GraduationCap,Milestone,Presentation,Users} from 'lucide-react';
import usePageMeta from '../hooks/usePageMeta.js';
import usePublicPage from '../hooks/usePublicPage.js';
import {journeyEntries} from '../lib/journeyEntries.js';
import {JournalBreadcrumb,JournalPageState,JournalClosing} from '../components/JournalPage.jsx';
const categories={
 education:{label:'Education',icon:GraduationCap},
 internship:{label:'Internships',icon:BriefcaseBusiness},
 leadership:{label:'Leadership',icon:Users},
 teaching:{label:'Teaching',icon:Presentation},
 experience:{label:'Experience',icon:Milestone}
};
export default function Journey(){
 const {page,error,loading,retry}=usePublicPage('journey');
 const [filter,setFilter]=useState('all');
 const content=page?.content||{};
 usePageMeta(page?.seo?.title||page?.title||'My journey',page?.seo?.description||content.intro||'Education, experience and milestones along the way.','/journey',page?.seo?.canonicalUrl);
 if(loading||error||!page)return <JournalPageState error={error} retry={retry}/>;
 const entries=journeyEntries(content.entries);
 const available=Object.keys(categories).filter(key=>entries.some(entry=>entry.category===key));
 const visible=filter==='all'?entries:entries.filter(entry=>entry.category===filter);
 return <main className="container journal-page journal-journey-page">
  <JournalBreadcrumb label="Journey"/>
  <section className="journal-journey-hero"><div><span className="journal-overline"><span className="journal-dot"/> {content.eyebrow||'MY PATH IN TECHNOLOGY'}</span><h1>{content.headline||'My journey'}</h1><p>{content.intro||'The experiences, projects and milestones that shape my work.'}</p><a className="journal-inline-link" href="#journey-timeline">Explore the timeline <ArrowRight size={17}/></a></div><div className="journal-journey-index"><span className="journal-overline">THE THREADS OF MY JOURNEY</span>{available.map(key=>{const {label,icon:Icon}=categories[key];return <a key={key} href="#journey-timeline" onClick={()=>setFilter(key)}><span className="journal-interest-icon"><Icon size={20} strokeWidth={1.7}/></span><strong>{label}</strong><ArrowUpRight size={16}/></a>})}{!available.length&&<p>My milestones will appear here.</p>}</div></section>
  <section id="journey-timeline" className="journal-timeline-section"><div className="journal-section-heading"><div><span className="journal-overline">THE TIMELINE</span><h2>Experiences that shaped me.</h2></div><p>Education, practical work and contributions along the way.</p></div>
   {entries.length>0&&<div className="journal-timeline-filters" role="group" aria-label="Filter experiences">{[['all','All experiences'],...available.map(key=>[key,categories[key].label])].map(([key,label])=><button key={key} type="button" aria-pressed={filter===key} className={filter===key?'active':''} onClick={()=>setFilter(key)}>{label}</button>)}</div>}
   {visible.length?<ol className="journal-timeline">{visible.map(entry=>{const {label,icon:Icon}=categories[entry.category];return <li key={entry.id} id={entry.id} className="journal-milestone"><div className="journal-milestone-date"><span className="journal-milestone-number">{entry.number}</span>{entry.date&&<span>{entry.date}</span>}</div><div className="journal-timeline-node" aria-hidden="true"><Icon size={19} strokeWidth={1.7}/></div><article className="journal-milestone-card"><span className={'journal-category category-'+entry.category}>{label==='Internships'?'Internship':label}</span><h3>{entry.title}</h3>{entry.description&&<p>{entry.description}</p>}</article></li>})}</ol>:<div className="publication-state"><p>{entries.length?'No matching experiences.':'No milestones have been published yet.'}</p>{entries.length>0&&<button className="button button-quiet" onClick={()=>setFilter('all')}>Show all experiences</button>}</div>}
  </section>
  <JournalClosing eyebrow="LOOKING AHEAD" title="The journey continues." description="My writing is where I share technical ideas, document the work and reflect on what I discover." primary={{to:'/blog',label:'Read my writing'}} secondary={{to:'/contact',label:'Get in touch'}}/>
 </main>;
}
