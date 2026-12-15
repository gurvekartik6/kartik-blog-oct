import {useEffect,useState,useRef,useCallback} from 'react';
import {apiRequest} from '../lib/api.js';
const keyFor=(userId,id)=>'kg-editor-v1:'+String(userId||'admin')+':'+String(id||'new');
const read=key=>{try{const item=JSON.parse(localStorage.getItem(key)||'null');return item&&item.form&&typeof item.form.title==='string'?item:null}catch{return null}};
export function useEditorDraft(userId,postId,form,setForm){
 const key=keyFor(userId,postId);
 const [saved,setSaved]=useState(()=>read(key)),[status,setStatus]=useState('');
 const dirty=useRef(false),latest=useRef(form),pending=useRef(null);
 latest.current=form;
 const flush=useCallback(()=>{
  clearTimeout(pending.current);
  if(!dirty.current)return;
  try{localStorage.setItem(key,JSON.stringify({form:latest.current,savedAt:new Date().toISOString()}));setStatus('Draft saved locally. Not published.')}
  catch{setStatus('Local autosave unavailable. Save your draft manually.')}
 },[key]);
 useEffect(()=>{if(dirty.current)pending.current=setTimeout(flush,700);return()=>clearTimeout(pending.current)},[form,flush]);
 useEffect(()=>{const onHide=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',onHide);return()=>{window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',onHide);if(dirty.current){try{localStorage.setItem(key,JSON.stringify({form:latest.current,savedAt:new Date().toISOString()}))}catch{}}}},[flush,key]);
 function clear(){dirty.current=false;clearTimeout(pending.current);try{localStorage.removeItem(key)}catch{}setSaved(null)}
 return {saved,status,markDirty:()=>{dirty.current=true;setSaved(null)},flush,clear,restore:()=>{if(saved){dirty.current=true;setForm(saved.form);setSaved(null);setStatus('Local draft restored. Review before saving.')}},discard:()=>{clear();setStatus('Saved local draft discarded.')}};
}
const fields=['title','excerpt','content','coverImage','coverAlt','category','tags','readTime','seo','difficulty'];
export function RevisionPicker({post,apply}){
 const [items,setItems]=useState(null),[selected,setSelected]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){setBusy(true);setError('');try{const r=await apiRequest('/api/admin/posts/'+post._id+'/revisions');setItems(r.items||[])}catch(e){setError(e.message)}finally{setBusy(false)}}
 const revision=(items||[]).find(r=>r._id===selected);
 function restore(){if(!revision||!window.confirm('Replace the current editor contents with this revision? Nothing is published until you save.'))return;const snapshot={};for(const k of fields)if(revision.snapshot?.[k]!==undefined)snapshot[k]=revision.snapshot[k];apply(snapshot)}
 return <details className="revision-picker"><summary>Revision history</summary>{items===null?<button type="button" className="button button-quiet" disabled={busy} onClick={load}>{busy?'Loading…':'Load revisions'}</button>:items.length?<><label>Previous version<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a version</option>{items.map(r=><option key={r._id} value={r._id}>{new Date(r.createdAt).toLocaleString()} — {r.snapshot?.title||'Article'}</option>)}</select></label>{revision&&<><p>{revision.snapshot?.excerpt||'No excerpt'}</p><button type="button" className="button button-quiet" onClick={restore}>Restore into editor</button></>}</>:<p>No revisions recorded.</p>}{error&&<p role="alert">{error}</p>}</details>
}
