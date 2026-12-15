import {useCallback,useEffect,useRef,useState} from 'react';
import {Mail,RefreshCw,Search,Send,ExternalLink,CheckCircle2} from 'lucide-react';
import {apiRequest} from '../lib/api.js';

export default function NewsletterPanel({notify}){
 const [compose,setCompose]=useState(null),[history,setHistory]=useState([]),[query,setQuery]=useState(''),[page,setPage]=useState(1),[selected,setSelected]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState(null),[confirm,setConfirm]=useState(false),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
 const guard=useRef(false),mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 const loadHistory=useCallback(async()=>{const data=await apiRequest('/api/admin/campaigns');if(mounted.current)setHistory(data.items||[])},[]);
 useEffect(()=>{loadHistory().catch(e=>{if(mounted.current)setError(e.message)})},[loadHistory,revision]);
 useEffect(()=>{const controller=new AbortController();setLoading(true);apiRequest('/api/admin/newsletter/compose?page='+page,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted){setCompose(data);setLoading(false)}}).catch(e=>{if(!controller.signal.aborted){setError(e.message);setLoading(false)}});return()=>controller.abort()},[page,revision]);
 async function run(id){
  let previous=-1,stalled=0;
  while(mounted.current){
   const data=await apiRequest('/api/admin/newsletter/broadcast/'+id+'/process',{method:'POST',body:'{}',timeoutMs:55000});
   if(!mounted.current)return;
   setProgress(data);await loadHistory();
   if(!data.pending){notify(data.campaign?.failedCount?'Broadcast finished with unconfirmed deliveries. Review the summary.':'Broadcast processing completed.');break}
   stalled=data.pending===previous?stalled+1:0;previous=data.pending;
   if(stalled>=2){setError('Some deliveries are still being processed. Refresh or resume in a few minutes.');break}
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
 }
 async function start(){
  if(guard.current||!selected||!confirm||!compose?.ready||!compose.confirmed||compose.confirmed>compose.maxAudience)return;
  guard.current=true;setBusy(true);setError('');setProgress(null);
  try{const data=await apiRequest('/api/admin/newsletter/broadcast',{method:'POST',body:JSON.stringify({postId:selected._id,confirm:true,expectedRecipients:compose.confirmed}),timeoutMs:30000});if(!mounted.current)return;setConfirm(false);setSelected(null);await run(data.campaignId)}catch(e){if(mounted.current)setError(e.message)}finally{guard.current=false;if(mounted.current){setBusy(false);setRevision(v=>v+1)}}
 }
 async function resume(id){
  if(guard.current)return;guard.current=true;setBusy(true);setError('');setProgress(null);
  try{await run(id)}catch(e){if(mounted.current)setError(e.message)}finally{guard.current=false;if(mounted.current){setBusy(false);setRevision(v=>v+1)}}
 }
 const audience=compose?.confirmed;
 const visible=(compose?.items||[]).filter(post=>post.title.toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="admin-content newsletter-workspace">
  <div className="admin-page-title"><div><h1>Newsletter</h1><p>Share published writing with readers who confirmed their subscription.</p></div><button className="button button-quiet" disabled={busy} onClick={()=>{setConfirm(false);setSelected(null);setRevision(v=>v+1)}}><RefreshCw size={16}/> Refresh</button></div>
  <div className="newsletter-summary"><div><span>Confirmed subscribers</span><strong>{audience??'—'}</strong></div><div><span>Email provider</span><strong>{compose?compose.ready?'Configured':'Not configured':'—'}</strong></div><div><span>Campaigns listed</span><strong>{history.length}</strong></div></div>
  {error&&<p className="admin-inline-error" role="alert">{error}</p>}
  <section className="admin-panel newsletter-compose"><div className="panel-heading"><div><h2>New broadcast</h2><p>Choose one published article. Publishing alone does not send email.</p></div><Mail size={22}/></div>
  <div className="newsletter-grid"><div><label className="admin-search"><Search size={16}/><input value={query} disabled={busy} onChange={e=>setQuery(e.target.value)} placeholder="Search this page" aria-label="Filter articles on this page"/></label><div className="newsletter-choices">{loading?<p role="status">Loading articles…</p>:!visible.length?<p>No matching articles on this page.</p>:visible.map(post=><button type="button" key={post._id} disabled={busy||post.hasCampaign} className={selected?._id===post._id?'selected':''} onClick={()=>{setSelected(post);setConfirm(false)}}><span><b>{post.title}</b><small>{post.hasCampaign?'Campaign already exists':new Date(post.publishedAt).toLocaleDateString()}</small></span>{selected?._id===post._id&&<CheckCircle2 size={18}/>}</button>)}</div><div className="newsletter-pagination"><button disabled={busy||page===1} onClick={()=>{setPage(v=>v-1);setQuery('')}}>Previous</button><span>Page {page}</span><button disabled={busy||!compose?.hasMore} onClick={()=>{setPage(v=>v+1);setQuery('')}}>Next</button></div></div>
  <div className="newsletter-preview"><span className="eyebrow">EMAIL PREVIEW</span>{selected?<><p>Subject: <strong>{selected.title}</strong></p><div className="newsletter-email"><small>KARTIK GURVE · TECHNICAL WRITING</small><h3>{selected.title}</h3><p>{selected.excerpt||''}</p><a href={'/blog/'+selected.slug} target="_blank" rel="noreferrer">Read article <ExternalLink size={14}/></a><hr/><small>Confirmed subscription · Unsubscribe link included in each email.</small></div><label className="newsletter-confirm"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/> Send to {audience??0} confirmed subscribers.</label><button className="button button-dark" disabled={busy||loading||!confirm||!audience||!compose?.ready||audience>compose.maxAudience} onClick={start}><Send size={16}/>{busy?'Sending…':'Send broadcast'}</button></>:<p>Select an article to preview its email and confirm the audience.</p>}</div></div>
  <p className="newsletter-help">Keep this page open while sending. Resume pending deliveries from campaign history. Provider acceptance is not proof of inbox delivery. Maximum 1,000 confirmed subscribers per broadcast.</p>
  {busy&&<p role="status" className="newsletter-help">Processing broadcast in small batches…</p>}{progress&&<div className="newsletter-progress" role="status"><strong>{progress.campaign?.sentCount||0} accepted · {progress.pending||0} pending · {progress.campaign?.failedCount||0} unconfirmed · {progress.counts?.suppressed||0} skipped</strong><progress max={Math.max(1,progress.campaign?.recipientCount||1)} value={Math.max(0,(progress.campaign?.recipientCount||0)-(progress.pending||0))}/></div>}
  </section>
  <section className="admin-panel"><div className="panel-heading"><div><h2>Campaign history</h2><p>Track accepted and unconfirmed messages. Unconfirmed attempts are not automatically resent.</p></div></div>{!history.length?<p>No campaigns yet.</p>:<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Article</th><th>Status</th><th>Audience</th><th>Accepted</th><th>Unconfirmed / failed</th><th>Action</th></tr></thead><tbody>{history.map(c=><tr key={c._id}><td>{c.post?.title||c.subject||'Article'}</td><td><span className={'status-pill '+c.status}>{c.status}</span></td><td>{c.recipientCount||0}</td><td>{c.sentCount||0}</td><td>{c.failedCount||0}</td><td>{c.mode==='manual'&&c.snapshotReady&&['queued','processing'].includes(c.status)?<button disabled={busy} className="comment-admin-action" onClick={()=>resume(c._id)}>Resume</button>:c.mode!=='manual'&&c.status!=='completed'?'Legacy queue':c.failedCount||c.status==='failed'?'Review required':'—'}</td></tr>)}</tbody></table></div>}</section>
 </div>
}
