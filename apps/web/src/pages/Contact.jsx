import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Mail,MessageSquare,Send,Code2,CheckCircle2} from 'lucide-react';
import {apiRequest} from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import usePublicPage from '../hooks/usePublicPage.js';
import {JournalBreadcrumb,JournalPageState} from '../components/JournalPage.jsx';

const empty={name:'',email:'',subject:'',message:''};
export default function Contact({settings}){
 const {page,error,loading,retry}=usePublicPage('contact');
 const [form,setForm]=useState(empty),[busy,setBusy]=useState(false),[result,setResult]=useState(null);
 const guard=useRef(false),content=page?.content||{};
 const description=content.description||content.body||'Questions about an article, technical ideas or feedback on the blog are welcome.';
 usePageMeta(page?.seo?.title||page?.title||'Contact',page?.seo?.description||description,'/contact',page?.seo?.canonicalUrl);
 if(loading||error||!page)return <JournalPageState error={error} retry={retry}/>;
 function change(key,value){setForm(old=>({...old,[key]:value}));setResult(null)}
 async function submit(e){
  e.preventDefault();if(guard.current)return;guard.current=true;setBusy(true);setResult(null);
  try{const r=await apiRequest('/api/contact',{method:'POST',body:JSON.stringify(form)});setForm(empty);setResult({ok:true,message:r.message||'Your message has been received. Thank you.'})}
  catch(e){setResult({ok:false,message:e.message})}
  finally{guard.current=false;setBusy(false)}
 }
 const social=(Array.isArray(settings?.socialLinks)?settings.socialLinks:[]).filter(item=>typeof item?.label==='string'&&typeof item?.url==='string'&&/^https?:/i.test(item.url));
 const email=typeof settings?.contactEmail==='string'&&settings.contactEmail.includes('@')?settings.contactEmail:'';
 return <main className="container journal-page journal-contact"><JournalBreadcrumb label="Contact"/>
 <header className="contact-introduction"><span className="journal-overline"><span className="journal-dot"/> {content.eyebrow||'OPEN INBOX'}</span><h1>{content.intro||'Get in touch.'}</h1><p>{description}</p></header>
 <div className="contact-journal-grid"><aside className="contact-journal-side"><section className="contact-note"><div className="journal-interest-icon"><MessageSquare size={23}/></div><h2>Start a conversation.</h2><p>Use the form for article feedback, technical questions or project-related ideas.</p>{email&&<a className="contact-channel" href={'mailto:'+email}><Mail size={17}/><span>{email}</span><ArrowUpRight size={16}/></a>}{social.map(s=><a key={s.url} className="contact-channel" href={s.url} target="_blank" rel="noreferrer"><span>{s.label}</span><ArrowUpRight size={16}/></a>)}</section><section className="contact-note contact-writing"><Code2 size={24}/><h3>Looking for a technical article?</h3><p>Browse the writing archive or find related topics in an article series.</p><Link className="journal-inline-link" to="/blog">Explore my writing <ArrowRight size={16}/></Link></section></aside>
 <form className="contact-form contact-journal-form" onSubmit={submit}><div className="contact-form-heading"><h2>Send a message</h2><p>All required fields are marked.</p></div><div className="contact-form-row"><label>Your name *<input autoComplete="name" required maxLength={100} value={form.name} disabled={busy} onChange={e=>change('name',e.target.value)} placeholder="Your name"/></label><label>Email address *<input autoComplete="email" type="email" required maxLength={254} disabled={busy} value={form.email} onChange={e=>change('email',e.target.value)} placeholder="you@example.com"/></label></div><label>Subject<input maxLength={200} disabled={busy} value={form.subject} onChange={e=>change('subject',e.target.value)} placeholder="What is this about?"/></label><label>Message *<textarea required minLength={5} rows={6} maxLength={5000} disabled={busy} value={form.message} onChange={e=>change('message',e.target.value)} placeholder="Write your message…"/><small className="contact-char-count">{form.message.length}/5000</small></label><div className="contact-submit-row"><p>Your email is used to respond to your message, not to subscribe you to the newsletter.</p><button className="button button-dark" disabled={busy}>{busy?'Sending…':'Send message'} <Send size={16}/></button></div>{result&&<div role={result.ok?'status':'alert'} className={'contact-result '+(result.ok?'ok':'error')}>{result.ok&&<CheckCircle2 size={19}/>}<span>{result.message}</span></div>}</form></div></main>;
}
