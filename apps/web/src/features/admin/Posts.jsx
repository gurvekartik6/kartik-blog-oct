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
import {useEditorDraft,RevisionPicker} from '../../components/EditorRecovery.jsx';
import {useModalFocus} from '../../hooks/useModalFocus.js';

export function Posts({ notify, editPost }) {
  const [items,setItems] = useState([]);
  const [filter,setFilter] = useState('all');
  const [query,setQuery] = useState('');
  const [loading,setLoading] = useState(true);
  const [page,setPage]=useState(1);
  const [hasMore,setHasMore]=useState(false);
  const [total,setTotal]=useState(0);
  const [loadError,setLoadError]=useState('');
  const load = useCallback(async(signal)=>{setLoading(true);setLoadError('');try{const params=new URLSearchParams({page:String(page),limit:'25',q:query});if(filter!=='all')params.set('status',filter);const r=await apiRequest('/api/admin/posts?'+params,{signal});if(signal?.aborted)return;setItems(r.items||[]);setHasMore(Boolean(r.hasMore));setTotal(r.total||0);}catch(e){if(!signal?.aborted)setLoadError(e.message)}finally{if(!signal?.aborted)setLoading(false)}},[filter,page,query]);
  useEffect(()=>{const controller=new AbortController();const timer=setTimeout(()=>load(controller.signal),200);return()=>{clearTimeout(timer);controller.abort();}},[load]);
  const filtered=items;
  async function remove(post) {
    if (!window.confirm(`Delete "${post.title}"? This also deletes its comments and likes.`)) return;
    try { await apiRequest(`/api/admin/posts/${post._id}`,{method:'DELETE'}); notify('Post deleted.'); load(); }
    catch(e){notify(e.message,'error')}
  }
  return <div className="admin-content">
    <div className="admin-page-title"><div><span className="eyebrow">CONTENT STUDIO</span><h1>Your writing</h1><p>Create, edit, preview, publish, and manage articles.</p></div><button className="button button-dark" onClick={()=>editPost(null)}><Plus size={16}/> New post</button></div>
    <div className="admin-toolbar"><div className="admin-tabs">{['all','published','draft','archived'].map(s=><button key={s} className={filter===s?'active':''} onClick={()=>{setFilter(s);setPage(1)}}>{s==='all'?'All posts':s[0].toUpperCase()+s.slice(1)}</button>)}</div><label className="admin-search"><Search size={16}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} aria-label="Search posts" placeholder="Search posts"/></label></div>
    {loadError?<p role="alert">{loadError} <button onClick={()=>load()}>Retry</button></p>:loading?<div className="admin-loading">Loading posts…</div>:filtered.length===0?<Empty title="No posts found" detail="Create a post or try another filter."/>:
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Article</th><th>Status</th><th>Updated</th><th>Likes</th><th>Actions</th></tr></thead><tbody>{filtered.map(p=><tr key={p._id}><td><div className="table-article">{p.coverImage?<img src={p.coverImage} alt=""/>:<div className="table-placeholder"><FileText size={17}/></div>}<div><b>{p.title}</b><small>/{p.slug}</small></div></div></td><td><span className={`status-pill ${p.status}`}>{p.status}</span></td><td>{new Date(p.updatedAt).toLocaleDateString()}</td><td>{p.likeCount||0}</td><td><div className="table-actions"><button title="Edit" onClick={()=>editPost(p)}><Pencil size={15}/></button><a title="View" href={`/blog/${p.slug}`} target="_blank" rel="noreferrer"><Eye size={15}/></a><button title="Delete" onClick={()=>remove(p)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>}
    <div className="pagination"><button className="button button-quiet" disabled={loading||page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} · {total} posts</span><button className="button button-quiet" disabled={loading||!hasMore} onClick={()=>setPage(p=>p+1)}>Next</button></div>
  </div>;
}

export function PostEditor({ post, close, notify, refresh, userId }) {
  const initial = post || { title:'',slug:'',excerpt:'',content:'<p></p>',coverImage:'',coverAlt:'',category:'Developer Blog',tags:[],status:'draft',scheduledAt:'',readTime:5,seo:{title:'',description:''} };
  const [form,setForm] = useState(initial);
  const [saving,setSaving] = useState(false);
  const [tab,setTab] = useState('content');
  const recovery=useEditorDraft(userId,post?._id,form,setForm);
  const update=(key,value)=>{recovery.markDirty();setForm(f=>({...f,[key]:value}))};
  const closeEditor=()=>{if(saving)return;recovery.flush();close()};
  const modalRef=useModalFocus(closeEditor);
  function makeSlug(value){return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  async function save(status=form.status) {
    if(!form.title.trim()) return notify('A title is required.','error');
    const payload={...form,scheduledAt:form.scheduledAt||null,status,slug:form.slug||makeSlug(form.title),tags:Array.isArray(form.tags)?form.tags:String(form.tags||'').split(',').map(x=>x.trim()).filter(Boolean),readTime:Number(form.readTime)||5};
    if(saving)return;
    setSaving(true);
    try {
      const r=await apiRequest(post?`/api/admin/posts/${post._id}`:'/api/admin/posts',{method:post?'PUT':'POST',body:JSON.stringify(payload)});
      recovery.clear(); setForm(r.post); notify(status==='published' ? (r.newsletterQueued === false ? 'Post published, but newsletter queueing failed. Check Redis and retry the campaign.' : r.newsletterQueued === true ? 'Post published successfully; newsletter announcement queued.' : post ? 'Post updated.' : 'Post published successfully.') : 'Draft saved successfully.'); refresh(); close();
    }catch(e){notify(e.message,'error')}finally{setSaving(false)}
  }
  async function uploadCover(e) {
    const file=e.target.files?.[0]; if(!file)return;
    const data=new FormData();data.append('file',file);
    try{const result=await apiRequest('/api/admin/media',{method:'POST',body:data});update('coverImage',result.media.url);notify('Cover image uploaded.')}
    catch(err){notify(err.message,'error')}
    e.target.value='';
  }
  return <div className="editor-overlay"><div ref={modalRef} className="post-editor-modal" role="dialog" aria-modal="true" aria-label="Article editor" tabIndex={-1}>
    <div className="post-editor-top"><div><span className="eyebrow">{post?'EDIT STORY':'NEW STORY'}</span><h2>{post?'Refine your story':'A new page begins.'}</h2></div><button className="icon-button" onClick={closeEditor} aria-label="Close editor"><X/></button></div>
    <div className="editor-modal-body">{recovery.saved&&<div className="draft-recovery"><span>Unsaved local draft available.</span><button onClick={recovery.restore}>Restore draft</button><button onClick={recovery.discard}>Discard</button></div>}<p className="editor-autosave" role="status">{recovery.status||'Unsaved edits are saved on this browser, not on the server.'}</p>{post&&<RevisionPicker post={post} apply={snapshot=>{recovery.markDirty();setForm(current=>({...current,...snapshot}))}}/>}<div className="editor-tabs"><button className={tab==='content'?'active':''} onClick={()=>setTab('content')}>Content</button><button className={tab==='details'?'active':''} onClick={()=>setTab('details')}>Details & SEO</button></div>
    {tab==='content'?<div className="editor-fields">
      <label>Article title<input value={form.title} onChange={e=>{update('title',e.target.value);if(!post)update('slug',makeSlug(e.target.value))}} maxLength={180} placeholder="Give this story a title"/></label>
      <label>Short excerpt<textarea rows="2" value={form.excerpt} onChange={e=>update('excerpt',e.target.value)} maxLength={500} placeholder="A concise introduction to the story"/></label>
      <label>Article content<RichTextEditor value={form.content||''} onChange={v=>update('content',v)}/></label>
      <label>Cover image<div className="upload-line"><input value={form.coverImage||''} onChange={e=>update('coverImage',e.target.value)} placeholder="Image URL or upload below"/><label className="upload-button"><UploadCloud size={16}/> Upload<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={uploadCover}/></label></div></label>
      {form.coverImage&&<img className="cover-preview" src={form.coverImage} alt={form.coverAlt||'Cover preview'}/>}
      <label>Cover image alt text<input value={form.coverAlt||''} onChange={e=>update('coverAlt',e.target.value)} maxLength={250}/></label>
    </div>:<div className="editor-fields">
      <label>URL slug<input value={form.slug||''} onChange={e=>update('slug',makeSlug(e.target.value))} required/><small>Used in the article URL; use lowercase words separated by hyphens.</small></label>
      <div className="form-two"><label>Category<input value={form.category||''} onChange={e=>update('category',e.target.value)} maxLength={80}/></label><label>Reading time (minutes)<input type="number" min="1" max="120" value={form.readTime||5} onChange={e=>update('readTime',e.target.value)}/></label></div>
      <label>Tags (comma-separated)<input value={Array.isArray(form.tags)?form.tags.join(', '):form.tags||''} onChange={e=>update('tags',e.target.value)} placeholder="engineering, learning, internship"/></label>
      <label>SEO title<input value={form.seo?.title||''} onChange={e=>update('seo',{...form.seo,title:e.target.value})} maxLength={180}/></label>
      <label>SEO description<textarea rows="3" value={form.seo?.description||''} onChange={e=>update('seo',{...form.seo,description:e.target.value})} maxLength={300}/></label><aside className="admin-panel"><h3>SEO suggestions</h3><ul>{[(form.seo?.title||form.title||'').length>60?'Consider a shorter search title.':null,(form.seo?.description||form.excerpt||'').length<80?'Add a descriptive search summary.':null,!form.coverAlt&&form.coverImage?'Add descriptive cover image alt text.':null,!/<h2[ >]/i.test(form.content||'')?'Use descriptive section headings where appropriate.':null,!/href=["'][^"']*\/blog\//i.test(form.content||'')?'Link to relevant published articles.':null].filter(Boolean).map(t=><li key={t}>{t}</li>)}</ul><p>Suggestions are editorial checks, not search ranking guarantees.</p></aside>
      <label className="editor-checkbox"><input type="checkbox" checked={form.status==='published'} onChange={e=>update('status',e.target.checked?'published':'draft')}/> Published</label>
      <label>Schedule publication<input type="datetime-local" value={form.scheduledAt ? String(form.scheduledAt).slice(0, 16) : ''} onChange={e=>update('scheduledAt', e.target.value || null)} /><small>Leave empty to publish immediately or keep as a draft.</small></label>
    </div>}
    </div><div className="post-editor-bottom"><button className="button button-quiet" onClick={closeEditor}>Close editor</button><div><button className="button button-quiet" disabled={saving} onClick={()=>save('draft')}><Save size={15}/> Save draft</button><button className="button button-dark" disabled={saving} onClick={()=>save('published')}>{saving?'Saving…':'Publish'} <ArrowLeft className="publish-arrow" size={15}/></button></div></div>
  </div></div>;
}
