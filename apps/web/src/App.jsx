import {lazy,Suspense,useEffect} from 'react';
import {Link,Route,Routes,useLocation} from 'react-router-dom';
import {Header,Footer} from './components/PublicationShell.jsx';
import PublicAnalytics from './components/PublicAnalytics.jsx';
import PublicDataStatus from './components/PublicDataStatus.jsx';
import {SeriesDirectory,SeriesDetail} from './components/LearningSeries.jsx';
import useSiteData from './hooks/useSiteData.js';
import Home from './pages/Home.jsx';
import Blog from './pages/Blog.jsx';
import Article from './pages/Article.jsx';
import About from './pages/About.jsx';
import Journey from './pages/Journey.jsx';
import Contact from './pages/Contact.jsx';
const Admin=lazy(()=>import('./Admin.jsx'));
export default function App(){
 const {posts,settings,error}=useSiteData(),location=useLocation(),isAdmin=location.pathname.startsWith('/admin');
 useEffect(()=>{if(!location.hash)window.scrollTo({top:0,behavior:'instant'})},[location.pathname,location.hash]);
 return <div className={isAdmin?'app-shell admin-route':'app-shell publication'}>{!isAdmin&&<><PublicAnalytics/><a className="skip-link" href="#main-content">Skip to content</a><Header settings={settings}/></>}
 {!isAdmin&&error&&<p className="container site-notice" role="status">{error} <button onClick={()=>window.location.reload()}>Retry</button></p>}
 <div id="main-content" tabIndex={-1}><Routes>
 <Route path="/" element={<Home posts={posts} settings={settings}/>}/>
 <Route path="/blog" element={<Blog posts={posts}/>}/>
 <Route path="/blog/:slug" element={<Article key={location.pathname} posts={posts}/>}/>
 <Route path="/series" element={<SeriesDirectory/>}/>
 <Route path="/series/:slug" element={<SeriesDetail key={location.pathname}/>}/>
 <Route path="/about" element={<About/>}/><Route path="/journey" element={<Journey/>}/><Route path="/contact" element={<Contact settings={settings}/>}/>
 <Route path="/admin/*" element={<Suspense fallback={<PublicDataStatus/>}><Admin/></Suspense>}/>
 <Route path="*" element={<main className="container page-main"><div className="publication-state"><h1>Page not found.</h1><p>This address may have moved.</p><Link className="button button-dark" to="/">Return home</Link></div></main>}/>
 </Routes></div>{!isAdmin&&<Footer settings={settings}/>}</div>
}
