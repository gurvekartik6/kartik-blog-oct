import Pagination from './Pagination.jsx';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Mail,RefreshCw,Search,Send,ExternalLink,CheckCircle2,CalendarClock} from 'lucide-react';
import {apiRequest} from '../lib/api.js';

export default function NewsletterPanel({notify}){
 const [compose,setCompose]=useState(null),[history,setHistory]=useState([]),[query,setQuery]=useState(''),[page,setPage]=useState(1),[selected,setSelected]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState(null),[confirm,setConfirm]=useState(false),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
 const [mode,setMode]=useState('article'),[subject,setSubject]=useState(''),[body,setBody]=useState(''),[schedule,setSchedule]=useState(''),[report,setReport]=useState(null),[reportId,setReportId]=useState('');
 const guard=useRef(false),mounted=useRef(true),requestId=useRef(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 const [historyPage,setHistoryPage]=useState(1),[historyMeta,setHistoryMeta]=useState(null);
 const loadHistory=useCallback(async()=>{const data=await apiRequest('/api/admin/campaigns?page='+historyPage);if(mounted.current){setHistory(data.items||[]);setHistoryMeta(data)}},[historyPage]);
 useEffect(()=>{loadHistory().catch(e=>{if(mounted.current)setError(e.message)})},[loadHistory,revision]);
 useEffect(()=>{const controller=new AbortController();setLoading(true);apiRequest('/api/admin/newsletter/compose?'+new URLSearchParams({page:String(page),q:query}),{signal:controller.signal}).then(data=>{if(!controller.signal.aborted){setCompose(data);setLoading(false)}}).catch(e=>{if(!controller.signal.aborted){setError(e.message);setLoading(false)}});return()=>controller.abort()},[page,query,revision]);
 const message=mode==='article'?{subject:selected?.title||'',body:selected?.excerpt||''}:{subject:subject.trim(),body:body.trim()};
 const valid=mode==='article'?Boolean(selected):Boolean(message.subject&&message.body);
 async function run(id){
  let previous=-1,stalled=0;
  while(mounted.current){
   const data=await apiRequest('/api/admin/newsletter/broadcast/'+id+'/process',{method:'POST',body:'{}',timeoutMs:55000});
   if(!mounted.current)return;
   setProgress(data);await loadHistory();
   if(data.scheduled){notify('Broadcast is scheduled.');break}
   if(!data.pending){notify(data.campaign?.failedCount?'Broadcast completed with unconfirmed attempts. Review the report.':'Broadcast processing completed.');break}
   stalled=data.pending===previous?stalled+1:0;previous=data.pending;
   if(stalled>=2){setError('Some deliveries are still being processed. Refresh or resume later.');break}
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
 }
 async function perform(task){
  if(guard.current)return;
  guard.current=true;setBusy(true);setError('');
  try{await task()}catch(e){if(mounted.current)setError(e.message)}finally{guard.current=false;if(mounted.current)setBusy(false)}
 }
 function start(){
  if(!valid||!confirm||!compose?.ready||!compose.confirmed||compose.confirmed>compose.maxAudience)return;
  return perform(async()=>{
   setProgress(null);
   const date=schedule?new Date(schedule):null;
   if(date&&(!Number.isFinite(date.getTime())||date.getTime()<Date.now()+30000))throw Error('Choose a time at least 30 seconds in the future.');
   if(mode==='custom'&&!requestId.current)requestId.current=crypto.randomUUID();
   const payload={...(mode==='article'?{postId:selected._id}:{subject:message.subject,body:message.body,requestId:requestId.current}),confirm:true,expectedRecipients:compose.confirmed,...(date?{scheduledAt:date.toISOString()}:{})};
   const data=await apiRequest('/api/admin/newsletter/broadcast',{method:'POST',body:JSON.stringify(payload),timeoutMs:30000});
   if(!mounted.current)return;
   setConfirm(false);setSelected(null);setSubject('');setBody('');setSchedule('');requestId.current=null;
   if(data.scheduledAt){notify('Broadcast scheduled for '+new Date(data.scheduledAt).toLocaleString());await loadHistory()}
   else await run(data.campaignId);
   setRevision(v=>v+1);
  });
 }
 function test(){
  if(!valid||!compose?.ready||!window.confirm('Send a single test message to the email address used for your administrator account?'))return;
  return perform(async()=>{await apiRequest('/api/admin/newsletter/test',{method:'POST',body:JSON.stringify(message),timeoutMs:20000});notify('Test accepted by the provider. Check your inbox.')});
 }
 function recover(id){if(!window.confirm('Requeue only confirmed, retryable rejections? Accepted and uncertain attempts will not be resent. Test the email provider first.'))return;return perform(async()=>{const result=await apiRequest('/api/admin/newsletter/broadcast/'+id+'/recover',{method:'POST',body:JSON.stringify({confirm:true})});notify(result.queued+' rejected messages requeued. Click Resume to send.');setReport(null);await loadHistory();setRevision(v=>v+1)})}
 function resume(id){return perform(async()=>{setProgress(null);await run(id);setRevision(v=>v+1)})}
 function cancel(id){if(!window.confirm('Cancel this future broadcast?'))return;return perform(async()=>{await apiRequest('/api/admin/newsletter/broadcast/'+id+'/cancel',{method:'POST',body:'{}'});notify('Broadcast cancelled.');await loadHistory();setRevision(v=>v+1)})}
 async function openReport(id,refresh=false){
  return perform(async()=>{if(refresh){const r=await apiRequest('/api/admin/newsletter/reports/'+id+'/refresh',{method:'POST',body:'{}',timeoutMs:65000});notify(r.checked+' provider records refreshed out of '+r.attempted+' eligible records.')}const data=await apiRequest('/api/admin/newsletter/reports/'+id);setReportId(id);setReport(data)});
 }
 const audience=compose?.confirmed;
 const visible=compose?.items||[];
 function changeMode(next){setMode(next);setConfirm(false);setProgress(null)}
 return <div className="admin-content newsletter-workspace">
  <div className="admin-page-title"><div><h1>Newsletter</h1><p>Compose, preview and send messages to confirmed readers.</p></div><button className="button button-quiet" disabled={busy} onClick={()=>{setConfirm(false);setSelected(null);setRevision(v=>v+1)}}><RefreshCw size={16}/> Refresh</button></div>
  <div className="newsletter-summary"><div><span>Confirmed subscribers</span><strong>{audience??'—'}</strong></div><div><span>Email provider</span><strong>{compose?compose.ready?(compose.transport?.selected?.toUpperCase()||'Configured'):'Not configured':'—'}</strong></div><div><span>Campaigns</span><strong>{historyMeta?.total??'—'}</strong></div></div>
  {error&&<p className="admin-inline-error" role="alert">{error}</p>}
  <section className="admin-panel newsletter-compose"><div className="panel-heading"><div><h2>New broadcast</h2><p>Choose an article or write your own announcement.</p></div><Mail size={22}/></div>
  <div className="admin-tabs"><button type="button" disabled={busy} className={mode==='article'?'active':''} onClick={()=>changeMode('article')}>Published article</button><button type="button" disabled={busy} className={mode==='custom'?'active':''} onClick={()=>changeMode('custom')}>Custom message</button></div>
  <div className="newsletter-grid">{mode==='article'?<div><label className="admin-search"><Search size={16}/><input value={query} disabled={busy} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Search all published articles" aria-label="Search all published articles"/></label><div className="newsletter-choices">{loading?<p role="status">Loading articles…</p>:!visible.length?<p>No matching published articles.</p>:visible.map(post=><button type="button" key={post._id} disabled={busy||post.hasCampaign} className={selected?._id===post._id?'selected':''} onClick={()=>{setSelected(post);setConfirm(false)}}><span><b>{post.title}</b><small>{post.hasCampaign?'Campaign already exists':new Date(post.publishedAt).toLocaleDateString()}</small></span>{selected?._id===post._id&&<CheckCircle2 size={18}/>}</button>)}</div><div className="newsletter-pagination"><button disabled={busy||page===1} onClick={()=>{setPage(v=>v-1)}}>Previous</button><span>Page {page}</span><button disabled={busy||!compose?.hasMore} onClick={()=>{setPage(v=>v+1)}}>Next</button></div></div>:<div className="workspace-form"><label>Subject<input disabled={busy} maxLength={180} value={subject} onChange={e=>{setSubject(e.target.value);setConfirm(false)}} placeholder="A note from my desk"/></label><label>Message<textarea disabled={busy} maxLength={10000} rows={10} value={body} onChange={e=>{setBody(e.target.value);setConfirm(false)}} placeholder="Write your announcement…"/></label><small>{body.length}/10000 characters</small><p>Plain text with paragraph breaks. Your site link and unsubscribe link are added automatically.</p></div>}
  <div className="newsletter-preview"><span className="eyebrow">EMAIL PREVIEW</span>{valid?<><p>Subject: <strong>{message.subject}</strong></p><div className="newsletter-email"><small>KARTIK GURVE · TECHNICAL WRITING</small><h3>{message.subject}</h3><p className="newsletter-body-preview">{message.body}</p><a href={mode==='article'?'/blog/'+selected.slug:'/blog'} target="_blank" rel="noreferrer">Read my writing <ExternalLink size={14}/></a><hr/><small>Confirmed subscription · Unsubscribe link included.</small></div><button type="button" className="button button-quiet newsletter-test" disabled={busy||!compose?.ready} onClick={test}><Mail size={16}/> Send test to my admin email</button><label className="newsletter-schedule">Schedule (optional)<input type="datetime-local" disabled={busy} value={schedule} onChange={e=>{setSchedule(e.target.value);setConfirm(false)}}/><small>Local browser time. Leave empty to send now.</small></label><label className="newsletter-confirm"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/> {schedule?'Schedule':'Send'} to {audience??0} confirmed subscribers.</label><button className="button button-dark" disabled={busy||loading||!confirm||!audience||!compose?.ready||audience>compose.maxAudience} onClick={start}>{schedule?<CalendarClock size={16}/>:<Send size={16}/>} {busy?'Working…':schedule?'Schedule broadcast':'Send broadcast'}</button></>:<p>{mode==='article'?'Select an article to preview the email.':'Enter a subject and message to preview.'}</p>}</div></div>
  <p className="newsletter-help">Immediate broadcasts use small batches while this page is open. Scheduled broadcasts run when the backend is awake; free hosting can delay them. Maximum 1,000 confirmed recipients. Delivery acceptance does not guarantee inbox delivery.</p>
  {busy&&<p role="status" className="newsletter-help">Processing operation…</p>}{progress&&<div className="newsletter-progress" role="status"><strong>{progress.campaign?.sentCount||0} accepted · {progress.pending||0} pending · {progress.campaign?.failedCount||0} unconfirmed · {progress.counts?.suppressed||0} skipped</strong><progress max={Math.max(1,progress.campaign?.recipientCount||1)} value={Math.max(0,(progress.campaign?.recipientCount||0)-(progress.pending||0))}/></div>}
  </section>
  <section className="admin-panel"><div className="panel-heading"><div><h2>Campaign history</h2><p>View scheduled, accepted and unconfirmed broadcasts.</p></div></div>{!history.length?<p>No campaigns yet.</p>:<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Subject</th><th>Status</th><th>Schedule</th><th>Audience</th><th>Accepted</th><th>Failed / uncertain</th><th>Actions</th></tr></thead><tbody>{history.map(c=>{const future=c.scheduledAt&&new Date(c.scheduledAt)>new Date();return <tr key={c._id}><td>{c.subject||c.post?.title||'Article'}</td><td><span className={'status-pill '+c.status}>{future&&c.status==='queued'?'scheduled':c.status}</span></td><td>{c.scheduledAt?new Date(c.scheduledAt).toLocaleString():'—'}</td><td>{c.recipientCount||0}</td><td>{c.sentCount||0}</td><td>{c.failedCount||0}</td><td><div className="workspace-actions"><button disabled={busy} className="comment-admin-action" onClick={()=>openReport(c._id)}>Report</button>{c.mode==='manual'&&c.snapshotReady&&['queued','processing'].includes(c.status)&&(!future?<button disabled={busy} className="comment-admin-action" onClick={()=>resume(c._id)}>Resume</button>:<button disabled={busy||c.status!=='queued'} className="comment-admin-action" onClick={()=>cancel(c._id)}>Cancel</button>)}</div></td></tr>})}</tbody></table></div>}<Pagination page={historyPage} total={historyMeta?.total} hasMore={historyMeta?.hasMore} loading={busy} onChange={setHistoryPage}/></section>
  {report&&<section className="admin-panel"><div className="panel-heading"><div><h2>Delivery report</h2><p>Resend reports the latest event when available. SMTP acceptance alone cannot establish inbox delivery or bounces.</p></div><button className="button button-quiet" disabled={busy||!report.canRefresh} onClick={()=>openReport(reportId,true)}><RefreshCw size={16}/> Refresh provider events</button></div>{report.rows.length?<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>App status</th><th>Provider</th><th>Latest event</th><th>Error code</th><th>Count</th></tr></thead><tbody>{report.rows.map((r,i)=><tr key={i}><td>{r._id.status}</td><td>{r._id.provider||'Unknown'}</td><td>{r._id.event||'Not checked / unavailable'}</td><td>{r._id.errorCode||'—'}{r._id.upstreamStatus?' ('+r._id.upstreamStatus+')':''}</td><td>{r.count}</td></tr>)}</tbody></table></div>:<p>No delivery records.</p>}<p>Refresh checks up to 10 eligible Resend records at a time. Read access to the provider API is required.</p><p>{report.recoverable||0} confirmed rejections eligible for recovery. Uncertain attempts, including older campaigns without rejection evidence, cannot be retried here.</p>{report.recoverable>0&&<button className="button button-quiet" disabled={busy} onClick={()=>recover(reportId)}>Requeue rejected messages</button>}</section>}
 </div>
}
