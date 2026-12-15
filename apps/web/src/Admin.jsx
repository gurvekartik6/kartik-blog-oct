import BrandLogo from './components/BrandLogo.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, Check, ChevronDown, CircleAlert, FileText, Image as ImageIcon,
  LayoutDashboard, LogOut, Mail, MessageSquare, Moon, Plus, Save, Search, Settings,
  ShieldCheck, Sun, Trash2, Users, X, ExternalLink, Eye, Pencil, UploadCloud
} from 'lucide-react';
import { apiRequest } from './lib/api.js';
import { useTheme } from './theme/ThemeProvider.jsx';
import OperationsPanel from './components/OperationsPanel.jsx';
import NewsletterPanel from './components/NewsletterPanel.jsx';
import {SeriesWorkspace,HealthWorkspace,InboxWorkspace,VisualSettings} from './components/AdminWorkspaces.jsx';
import {Notice,Login} from './features/admin/AdminShared.jsx';
import {Overview} from './features/admin/Overview.jsx';
import {Posts,PostEditor} from './features/admin/Posts.jsx';
import {Comments,Subscribers} from './features/admin/Readers.jsx';
import {Pages,Media} from './features/admin/Content.jsx';

const navItems = [
  ['overview','Overview',LayoutDashboard],['posts','Posts',FileText],['series','Article series',FileText],['comments','Comments',MessageSquare],
  ['subscribers','Subscribers',Users],['pages','Pages & sections',Settings],['media','Media library',ImageIcon],
  ['newsletter','Newsletter',Mail],['messages','Contact messages',Mail],['settings','Site settings',Activity],['operations','Security & operations',ShieldCheck],['health','Health & SEO',Activity]
];

export default function Admin() {
  const {theme,toggleTheme}=useTheme();
  const [user,setUser]=useState(null);const [checking,setChecking]=useState(true);const [section,setSection]=useState('overview');
  const [notice,setNotice]=useState(null);const [dashboard,setDashboard]=useState(null);const [editingPost,setEditingPost]=useState(undefined);const [refreshKey,setRefreshKey]=useState(0);const [mobileNav,setMobileNav]=useState(false);
  const notify=(message,type='success')=>{setNotice({message,type});window.setTimeout(()=>setNotice(null),5000)};
  const refresh=()=>setRefreshKey(k=>k+1);
  useEffect(()=>{apiRequest('/api/admin/session').then(r=>setUser(r.user)).catch(()=>setUser(null)).finally(()=>setChecking(false))},[]);
  useEffect(()=>{if(user)apiRequest('/api/admin/dashboard').then(setDashboard).catch(e=>notify(e.message,'error'))},[user,refreshKey]);
  async function login(email,password,otp){const r=await apiRequest('/api/admin/login',{method:'POST',body:JSON.stringify({email,password,...(otp?{otp}:{})})});setUser(r.user);setSection('overview')}
  async function logout(){try{await apiRequest('/api/admin/logout',{method:'POST',body:JSON.stringify({})});setUser(null);setEditingPost(undefined);setDashboard(null)}catch(e){notify(e.message,'error')}}
  function go(key,sub){setSection(key);setMobileNav(false);if(key==='posts'&&sub==='new')setEditingPost(null)}
  const title=navItems.find(n=>n[0]===section)?.[1]||'Overview';
  useEffect(()=>{const close=e=>{if(e.key==='Escape')setMobileNav(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[]);
  if(checking)return <div className="admin-loading full-page">Preparing secure workspace…</div>;
  if(!user)return <Login onLogin={login}/>;
  return <div className="admin-shell">
    {mobileNav&&<button className="admin-overlay-dismiss" aria-label="Close navigation" onClick={()=>setMobileNav(false)}/>}
    <aside id="admin-navigation" className={`admin-sidebar ${mobileNav?'mobile-open':''}`}><Link to="/" className="admin-brand"><BrandLogo className="brand-mark"/><span>Developer Blog<small>ADMIN WORKSPACE</small></span></Link><nav aria-label="Admin navigation">{[['Workspace',['overview','posts','series','pages','media']],['Readers',['newsletter','subscribers','comments','messages']],['Settings',['settings','health','operations']]].map(([group,keys])=><div className="admin-nav-group" key={group}><div className="admin-side-label">{group}</div>{keys.map(key=>{const [,label,Icon]=navItems.find(n=>n[0]===key);return <button key={key} aria-current={section===key?'page':undefined} className={section===key?'active':''} onClick={()=>go(key)}><Icon size={17}/><span>{label}</span>{key==='comments'&&dashboard?.stats?.pendingComments>0&&<i>{dashboard.stats.pendingComments}</i>}</button>})}</div>)}</nav><div className="admin-sidebar-bottom"><div className="admin-user"><BrandLogo className="admin-avatar"/><span><b>{user.email}</b><small>Administrator</small></span></div><button onClick={logout}><LogOut size={16}/> Sign out</button></div></aside>
    <div className="admin-main"><header className="admin-topbar"><button className="admin-mobile-toggle" aria-label="Toggle administrator navigation" aria-expanded={mobileNav} aria-controls="admin-navigation" onClick={()=>setMobileNav(!mobileNav)}><ChevronDown size={18}/></button><div><span className="eyebrow">DEVELOPER BLOG / {title.toUpperCase()}</span></div><div className="admin-top-actions"><a href="/" target="_blank" rel="noreferrer"><ExternalLink size={15}/> View site</a><button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button></div></header><Notice notice={notice} clear={()=>setNotice(null)}/>
      {section==='overview'&&<Overview data={dashboard} go={go}/>}
      {section==='posts'&&<Posts key={refreshKey} notify={notify} editPost={setEditingPost}/>}
      {section==='comments'&&<Comments notify={notify}/>}
      {section==='subscribers'&&<Subscribers notify={notify}/>}
      {section==='pages'&&<Pages notify={notify}/>}
      {section==='media'&&<Media notify={notify}/>}
      {section==='newsletter'&&<NewsletterPanel notify={notify}/>}
      {section==='messages'&&<InboxWorkspace notify={notify} refresh={refresh}/>}
      {section==='settings'&&<VisualSettings notify={notify}/>}
      {section==='series'&&<SeriesWorkspace notify={notify}/>}
      {section==='health'&&<HealthWorkspace/>}
      {section==='operations'&&<OperationsPanel notify={notify} onSignOut={()=>setUser(null)}/>}
    </div>
    {editingPost!==undefined&&<PostEditor key={editingPost?._id||'new'} userId={user.id} post={editingPost} close={()=>setEditingPost(undefined)} notify={notify} refresh={refresh}/>}
  </div>;
}
