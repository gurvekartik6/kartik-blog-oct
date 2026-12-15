import BrandLogo from './BrandLogo.jsx';
import {useEffect,useState,useRef} from 'react';
import {Link,NavLink,useLocation} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,BookOpen,Menu,Moon,Search,Sun,X} from 'lucide-react';
import {useTheme} from '../theme/ThemeProvider.jsx';
import {apiRequest} from '../lib/api.js';
const defaults=[{label:'Home',href:'/'}, {label:'Writing',href:'/blog'},{label:'Series',href:'/series'},{label:'About',href:'/about'},{label:'Journey',href:'/journey'},{label:'Contact',href:'/contact'}];
export function Header({settings}){
 const {theme,toggleTheme}=useTheme(),[open,setOpen]=useState(false),location=useLocation();
 const menuRef=useRef(null);
 const extra=(Array.isArray(settings.navigation)?settings.navigation:[]).filter(item=>item&&typeof item.label==='string'&&typeof item.href==='string'&&/^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)?$/.test(item.href)&&!['/','/blog','/series','/about','/journey','/contact'].includes(item.href)&&!item.href.startsWith('/admin'));
 const navigation=[...defaults,...extra].slice(0,8);
 useEffect(()=>{setOpen(false)},[location.pathname,location.search]);
 useEffect(()=>{const close=e=>{if(e.key==='Escape'&&open){setOpen(false);menuRef.current?.focus()}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[open]);
 return <header className="site-header publication-header"><div className="header-inner">
 <Link className="brand publication-brand" to="/" aria-label="Kartik Gurve home" onClick={()=>setOpen(false)}><BrandLogo className="publication-monogram"/><span><strong>{settings.siteName||'Kartik Gurve'}</strong><small>PERSONAL ENGINEERING JOURNAL</small></span></Link>
 <nav id="site-navigation" aria-label="Main navigation" className={'nav publication-nav'+(open?' nav-open':'')}>{navigation.map(item=><NavLink key={item.href} to={item.href} onClick={()=>setOpen(false)}>{item.label}</NavLink>)}</nav>
 <div className="publication-header-actions"><Link className="icon-button publication-search" to="/blog?focus=search" aria-label="Search articles" title="Search articles"><Search size={19}/></Link><button type="button" className="icon-button theme-toggle" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title="Change theme">{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button><button type="button" ref={menuRef} className="icon-button mobile-menu" aria-label="Toggle navigation" aria-expanded={open} aria-controls="site-navigation" onClick={()=>setOpen(v=>!v)}>{open?<X size={20}/>:<Menu size={20}/>}</button></div>
 </div></header>;
}
export function Footer({settings}){
 const [email,setEmail]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 const social=(Array.isArray(settings.socialLinks)?settings.socialLinks:[]).filter(item=>item&&typeof item.label==='string'&&typeof item.url==='string'&&/^https?:\/\//i.test(item.url));
 async function subscribe(e){e.preventDefault();if(busy)return;setBusy(true);setStatus('');setFailed(false);try{const result=await apiRequest('/api/newsletter/subscribe',{method:'POST',body:JSON.stringify({email})});setStatus(result.message||'Check your inbox to confirm your subscription.');setEmail('')}catch(error){setFailed(true);setStatus(error.message)}finally{setBusy(false)}}
 return <footer className="footer publication-footer"><div className="publication-footer-grid"><div className="footer-identity"><Link to="/" className="brand publication-brand"><BrandLogo className="publication-monogram"/><span><strong>{settings.siteName||'Kartik Gurve'}</strong><small>PERSONAL ENGINEERING JOURNAL</small></span></Link><p>My personal space for technical writing, engineering projects and reflections on software development.</p><div className="publication-social">{social.map(item=><a href={item.url} key={item.url} target="_blank" rel="noreferrer">{item.label} <ArrowUpRight size={13}/></a>)}</div></div>
 <nav className="footer-links" aria-label="Footer navigation"><h3>Explore</h3><div className="footer-link-grid"><Link to="/blog">All articles</Link><Link to="/series">Article series</Link><Link to="/about">About the author</Link><Link to="/contact">Get in touch</Link></div></nav>
 <section className="footer-newsletter"><span className="eyebrow"><BookOpen size={15}/> THE NEWSLETTER</span><h2>{settings.newsletterHeading||'Notes from my desk.'}</h2><p>{settings.newsletterDescription||'New technical articles and personal engineering notes, delivered to your inbox.'}</p><form onSubmit={subscribe} className="subscribe-form" aria-busy={busy}><label htmlFor="subscriber-email">Email address</label><div className="subscribe-row"><input id="subscriber-email" type="email" inputMode="email" autoComplete="email" aria-describedby="footer-subscribe-status" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" disabled={busy}/><button className="button button-dark" disabled={busy}>{busy?'Joining…':'Subscribe'}<ArrowRight size={16}/></button></div><small id="footer-subscribe-status" role={failed?'alert':'status'}>{status||'Unsubscribe any time.'}</small></form></section></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.siteName||'Kartik Gurve'}</span><span className="footer-credit">Independent technical writing · Personal engineering journal</span><Link to="/blog">Browse writing <ArrowRight size={13} aria-hidden="true"/></Link></div></footer>
}
