import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, Check, ChevronDown, CircleAlert, FileText, Image as ImageIcon,
  LayoutDashboard, LogOut, Mail, MessageSquare, Moon, Plus, Save, Search, Settings,
  ShieldCheck, Sun, Trash2, Users, X, ExternalLink, Eye, Pencil, UploadCloud
} from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useTheme } from '../../theme/ThemeProvider.jsx';
import RichTextEditor from '../../components/RichTextEditor.jsx';
import {Stat,Empty} from './AdminShared.jsx';

export function Overview({ data, go }) {
  const [analytics,setAnalytics]=useState(null);
  const [analyticsError,setAnalyticsError]=useState('');
  const [days,setDays]=useState(30);
  useEffect(()=>{let live=true;setAnalytics(null);setAnalyticsError('');apiRequest('/api/admin/analytics?days='+days).then(data=>{if(live)setAnalytics(data)}).catch(error=>{if(live)setAnalyticsError(error.message)});return()=>{live=false}},[days]);
  function exportAnalytics(){if(!analytics)return;const rows=[['day','metric','count','sum'],...analytics.rows.map(r=>[r._id.day,r._id.metric,r.count,r.sum])];const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='blog-analytics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const totals=(analytics?.rows||[]).reduce((acc,row)=>{const key=row._id.metric;const previous=acc[key]||{count:0,sum:0};acc[key]={count:previous.count+row.count,sum:previous.sum+row.sum};return acc;},{});
  const avg=key=>totals[key]?.count?(totals[key].sum/totals[key].count).toFixed(key==='cls'?3:0):'—';
  const stats = data?.stats || {};
  return <div className="admin-content">
    <div className="admin-page-title"><div><span className="eyebrow">YOUR CONTROL ROOM</span><h1>Overview</h1><p>Manage your writing and reader activity.</p></div><button className="button button-dark" onClick={()=>go('posts','new')}><Plus size={16}/> Write a post</button></div>
    <div className="admin-stats-grid">
      <Stat label="Published posts" value={stats.posts} icon={FileText}/>
      <Stat label="Drafts" value={stats.drafts} icon={Pencil} tone="gold"/>
      <Stat label="Pending comments" value={stats.pendingComments} icon={MessageSquare} tone="rose"/>
      <Stat label="Confirmed subscribers" value={stats.subscribers} icon={Users} tone="green"/>
      <Stat label="Total appreciations" value={stats.likes} icon={Activity}/>
      <Stat label="New messages" value={stats.messages} icon={Mail} tone="gold"/>
    </div>
    <details className="admin-panel admin-analytics"><summary>Reader analytics · {days} days</summary><label>Date range <select value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option></select></label> <button disabled={!analytics} onClick={exportAnalytics}>Export CSV</button><p>Anonymous aggregated page views and performance samples. No visitor identities are stored. Counts may include bots.</p>{analyticsError?<p role="alert">{analyticsError}</p>:!analytics?<p role="status">Loading analytics…</p>:<><div className="admin-stats-grid"><Stat label="Page views" value={totals.pageview?.count||0} icon={Activity}/><Stat label="Mean LCP (ms)" value={avg('lcp')} icon={Activity}/><Stat label="Mean CLS" value={avg('cls')} icon={Activity}/><Stat label="Mean TTFB (ms)" value={avg('ttfb')} icon={Activity}/></div><h3>Core Web Vitals — sampled p75</h3><ul>{(analytics.samples||[]).map(r=><li key={r._id}>{r._id.toUpperCase()}: {r.p75?.[0]?.toFixed(r._id==='cls'?3:0)??'—'} ({r.count} samples)</li>)}</ul><h3>Traffic sources</h3><ul>{(analytics.referrals||[]).map(r=><li key={r._id}>{r._id}: {r.count}</li>)}</ul><h3>Article engagement</h3><ul>{(analytics.engagement||[]).filter(r=>r._id.metric==='read').map(r=><li key={r._id.path}>{r._id.path}: {r.count} deep scrolls</li>)}</ul><h3>AI usage</h3><ul>{(analytics.ai||[]).map(r=><li key={r._id}>{r._id}: {r.requests} requests, {r.inputTokens} input and {r.outputTokens} output tokens, {Math.round(r.meanMs||0)} ms average</li>)}</ul><h3>Popular pages</h3>{analytics.top.length?<ul>{analytics.top.map(row=><li key={row._id}><Link to={row._id}>{row._id}</Link> — {row.count} views</li>)}</ul>:<p>No page views recorded yet.</p>}</>}</details>
    <div className="admin-panel-grid">
      <section className="admin-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks, one click away.</p></div></div><div className="quick-actions">
        <button onClick={()=>go('posts','new')}><Plus/><span><b>Create a post</b><small>Start a new story</small></span></button>
        <button onClick={()=>go('comments')}><MessageSquare/><span><b>Review comments</b><small>Moderate reader responses</small></span></button>
        <button onClick={()=>go('pages')}><Settings/><span><b>Edit homepage</b><small>Change your public content</small></span></button>
        <button onClick={()=>go('newsletter')}><Mail/><span><b>Send newsletter</b><small>Preview and broadcast an article</small></span></button>
      </div></section>
      <section className="admin-panel"><div className="panel-heading"><div><h2>Publishing checklist</h2><p>Before you announce a new story.</p></div></div><ul className="admin-checklist"><li><Check/> Preview your article and cover image</li><li><Check/> Add a clear excerpt and category</li><li><Check/> Check the article slug and SEO description</li><li><Check/> Send a newsletter only when you are ready</li></ul></section>
    </div>
  </div>;
}
