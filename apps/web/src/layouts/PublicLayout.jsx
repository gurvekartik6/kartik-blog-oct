import {lazy,Suspense} from 'react';
import {Link,Routes,Route,useLocation} from 'react-router-dom';
import {Header,Footer} from '../components/PublicationShell.jsx';
import PublicAnalytics from '../components/PublicAnalytics.jsx';
import PublicDataStatus from '../components/PublicDataStatus.jsx';
import useSiteData from '../hooks/useSiteData.js';
const Home=lazy(()=>import('../pages/Home.jsx'));
const Blog=lazy(()=>import('../pages/Blog.jsx'));
const Article=lazy(()=>import('../pages/Article.jsx'));
const About=lazy(()=>import('../pages/About.jsx'));
const Journey=lazy(()=>import('../pages/Journey.jsx'));
const Contact=lazy(()=>import('../pages/Contact.jsx'));
const SeriesDirectory=lazy(()=>import('../components/LearningSeries.jsx').then(m=>({default:m.SeriesDirectory})));
const SeriesDetail=lazy(()=>import('../components/LearningSeries.jsx').then(m=>({default:m.SeriesDetail})));
export default function PublicLayout(){
 const location=useLocation();
 const {posts,settings,error,retry}=useSiteData(location.pathname==='/');
 return <div className="app-shell publication"><PublicAnalytics/><a className="skip-link" href="#main-content">Skip to content</a><Header settings={settings}/>
 {error&&<p className="container site-notice" role="status">{error} <button onClick={retry}>Retry</button></p>}
 <div id="main-content" tabIndex={-1}><Suspense fallback={<PublicDataStatus/>}><Routes>
 <Route path="/" element={<Home posts={posts} settings={settings}/>}/>
 <Route path="/blog" element={<Blog posts={[]}/>}/>
 <Route path="/blog/:slug" element={<Article key={location.pathname} posts={[]}/>}/>
 <Route path="/series" element={<SeriesDirectory/>}/>
 <Route path="/series/:slug" element={<SeriesDetail key={location.pathname}/>}/>
 <Route path="/about" element={<About/>}/><Route path="/journey" element={<Journey/>}/><Route path="/contact" element={<Contact settings={settings}/>}/>
 <Route path="*" element={<main className="container page-main"><div className="publication-state"><h1>Page not found.</h1><p>This address may have moved.</p><Link className="button button-dark" to="/">Return home</Link></div></main>}/>
 </Routes></Suspense></div><Footer settings={settings}/></div>
}
