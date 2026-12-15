import Pagination from '../../components/Pagination.jsx';
import {useEffect,useState,useCallback} from 'react';
import {Link} from 'react-router-dom';
import {Plus,Save,RefreshCw,Archive,Mail,ExternalLink} from 'lucide-react';
import {apiRequest} from '../../lib/api.js';

import {useLoad,Head,ErrorLine} from './WorkspaceShared.jsx';
export function InboxWorkspace({notify,refresh}){
 const [filter,setFilter]=useState('new'),[query,setQuery]=useState(''),[busy,setBusy]=useState(''),[page,setPage]=useState(1);
 const {data,error,loading,refresh:reload}=useLoad('/api/admin/contact-messages?'+new URLSearchParams({status:filter,q:query,page:String(page)}));
 const [mutationError,setMutationError]=useState('');
 const items=data?.items||[];
 async function status(m,value){if(busy)return;setBusy(m._id);setMutationError('');try{await apiRequest('/api/admin/contact-messages/'+m._id,{method:'PATCH',body:JSON.stringify({status:value})});notify('Message updated.');reload();refresh()}catch(e){setMutationError(e.message)}finally{setBusy('')}}
 return <div className="admin-content"><Head title="Contact inbox" description="Read, reply to and organize messages from your blog."/><div className="admin-toolbar"><div className="admin-tabs">{['new','read','archived','all'].map(s=><button key={s} className={filter===s?'active':''} onClick={()=>{setFilter(s);setPage(1)}}>{s}</button>)}</div><label className="admin-search"><input aria-label="Search messages" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Search messages"/></label></div><ErrorLine error={error||mutationError}/>{!data&&!error?<p>Loading inbox…</p>:data&&items.length===0?<p>No matching messages.</p>:<div className="comment-admin-list">{items.map(m=><article className="comment-admin-card" key={m._id}><div className="comment-admin-top"><div><b>{m.subject||'No subject'}</b><small>{m.name} · {m.email} · {new Date(m.createdAt).toLocaleString()}</small></div><span className={'status-pill '+m.status}>{m.status}</span></div><p className="inbox-message">{m.message}</p><div className="workspace-actions"><a className="button button-quiet" href={'mailto:'+encodeURIComponent(m.email)+'?subject='+encodeURIComponent('Re: '+(m.subject||'your message'))}><Mail size={15}/> Reply</a>{m.status==='new'&&<button className="button button-quiet" disabled={!!busy} onClick={()=>status(m,'read')}>Mark read</button>}{m.status!=='archived'?<button className="button button-quiet" disabled={!!busy} onClick={()=>status(m,'archived')}><Archive size={15}/> Archive</button>:<button className="button button-quiet" disabled={!!busy} onClick={()=>status(m,'read')}>Restore to inbox</button>}</div></article>)}</div>}<Pagination page={page} total={data?.total} hasMore={data?.hasMore} loading={loading} onChange={setPage}/></div>
}
