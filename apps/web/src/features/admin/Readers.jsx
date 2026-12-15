import Pagination from '../../components/Pagination.jsx';
import useQuery from '../../hooks/useQuery.js';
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

export function Comments({ notify }) {
  const [items,setItems]=useState([]);const [filter,setFilter]=useState('pending');const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{setLoading(true);try{const r=await apiRequest(`/api/admin/comments${filter==='all'?'':`?status=${filter}`}`);setItems(r.items||[])}catch(e){notify(e.message,'error')}finally{setLoading(false)}},[filter]);
  useEffect(()=>{load()},[load]);
  async function moderate(item,status){try{await apiRequest(`/api/admin/comments/${item._id}`,{method:'PATCH',body:JSON.stringify({status})});notify(`Comment ${status}.`);load()}catch(e){notify(e.message,'error')}}
  return <div className="admin-content"><div className="admin-page-title"><div><span className="eyebrow">COMMUNITY</span><h1>Reader comments</h1><p>Keep the conversation thoughtful and welcoming.</p></div></div><div className="admin-tabs">{['pending','approved','rejected','spam','all'].map(s=><button key={s} className={filter===s?'active':''} onClick={()=>setFilter(s)}>{s[0].toUpperCase()+s.slice(1)}</button>)}</div>{loading?<div className="admin-loading">Loading comments…</div>:!items.length?<Empty title="No comments here" detail="Comments matching this filter will appear here."/>:<div className="comment-admin-list">{items.map(c=><article className="comment-admin-card" key={c._id}><div className="comment-admin-top"><div><b>{c.name}</b><small>{c.post?.title||'Post'} · {new Date(c.createdAt).toLocaleString()}</small></div><span className={`status-pill ${c.status}`}>{c.status}</span></div><p>{c.body}</p><div className="comment-admin-actions">{c.status!=='approved'&&<button onClick={()=>moderate(c,'approved')}><Check size={14}/> Approve</button>}{c.status!=='rejected'&&<button onClick={()=>moderate(c,'rejected')}><X size={14}/> Reject</button>}{c.status!=='spam'&&<button onClick={()=>moderate(c,'spam')}><ShieldCheck size={14}/> Mark spam</button>}</div></article>)}</div>}</div>;
}

export function Subscribers({ notify }) {
  const [query,setQuery]=useState(''),[page,setPage]=useState(1);
  const {data,error,loading}=useQuery('/api/admin/subscribers?'+new URLSearchParams({q:query,page:String(page)}));
  const filtered=data?.items||[];
  function exportCsv(){const rows=[['email','status','consentAt','confirmedAt'],...filtered.map(s=>[s.email,s.status,s.consentAt||'',s.confirmedAt||''])];const csv=rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='newsletter-subscribers.csv';a.click();URL.revokeObjectURL(url)}
  return <div className="admin-content"><div className="admin-page-title"><div><span className="eyebrow">YOUR READERS</span><h1>Subscribers</h1><p>Manage newsletter audience and consent records. Keep this information private.</p></div><button className="button button-dark" onClick={exportCsv} disabled={loading||!filtered.length}>Export this page</button></div><label className="admin-search"><Search size={16}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} aria-label="Search subscriber email" placeholder="Search email"/></label>{error?<p role="alert">{error}</p>:loading?<div className="admin-loading">Loading subscribers…</div>:<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Email</th><th>Status</th><th>Consent</th><th>Confirmed</th></tr></thead><tbody>{filtered.map(s=><tr key={s._id}><td>{s.email}</td><td><span className={`status-pill ${s.status}`}>{s.status}</span></td><td>{s.consentAt?new Date(s.consentAt).toLocaleDateString():'—'}</td><td>{s.confirmedAt?new Date(s.confirmedAt).toLocaleDateString():'—'}</td></tr>)}</tbody></table></div>}<Pagination page={page} total={data?.total} hasMore={data?.hasMore} loading={loading} onChange={setPage}/></div>;
}
