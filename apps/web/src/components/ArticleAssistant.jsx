import {useEffect,useRef,useState} from 'react';
import {Bot,Send,Sparkles} from 'lucide-react';
import {apiRequest,streamAssistant} from '../lib/api.js';
const initial=()=>({id:crypto.randomUUID(),name:'New conversation',messages:[]});
function load(key){try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&Array.isArray(stored.chats)&&stored.chats.length&&stored.chats.length<=8)return stored;}catch{}return null;}
export default function ArticleAssistant({slug,seriesSlug}){
  const key='blog-chat:'+(slug||'series:'+seriesSlug);
  const [saved]=useState(()=>load(key));
  const [persist,setPersist]=useState(Boolean(saved));
  const [chats,setChats]=useState(()=>saved?.chats||[initial()]);
  const [active,setActive]=useState(()=>saved?.active||chats[0].id);
  const [prompt,setPrompt]=useState('');
  const [busy,setBusy]=useState(false);
  const [used,setUsed]=useState(0);
  const [error,setError]=useState('');
  const abort=useRef(null);
  const chat=chats.find(c=>c.id===active)||chats[0];
  useEffect(()=>{apiRequest('/api/assistant/session').then(d=>setUsed(d.promptsUsed||0)).catch(()=>{});return()=>abort.current?.abort();},[]);
  useEffect(()=>{try{if(persist)localStorage.setItem(key,JSON.stringify({chats,active}));else localStorage.removeItem(key);}catch{}},[key,persist,chats,active]);
  const update=(id,fn)=>setChats(all=>all.map(c=>c.id===id?fn(c):c));
  function create(){if(busy||chats.length>=8)return;const next=initial();setChats(all=>[...all,next]);setActive(next.id);setError('');}
  function remove(){if(busy)return;const remaining=chats.filter(c=>c.id!==chat.id);if(!remaining.length)remaining.push(initial());setChats(remaining);setActive(remaining[0].id);setError('');}
  async function send(question,history){
    if(busy||used>=5||!question.trim())return;
    const id=chat.id;const controller=new AbortController();abort.current=controller;
    const messages=[...history,{role:'user',text:question}].slice(-20);
    update(id,c=>({...c,name:c.name==='New conversation'?question.slice(0,48):c.name,messages}));
    setPrompt('');setBusy(true);setError('');
    let answer='';
    try{
      const result=await streamAssistant({prompt:question,postSlug:slug,seriesSlug,history:history.slice(-8).map(m=>({role:m.role,text:m.text.slice(0,4000)}))},delta=>{answer+=delta;update(id,c=>({...c,messages:[...messages,{role:'assistant',text:answer.slice(0,16000)}]}));},controller.signal);
      setUsed(result.promptsUsed);
    }catch(e){setError(e.name==='AbortError'?'Generation stopped.':e.message);if(Number.isInteger(e.promptsUsed))setUsed(e.promptsUsed);}
    finally{setBusy(false);abort.current=null;apiRequest('/api/assistant/session').then(d=>setUsed(d.promptsUsed||0)).catch(()=>{});}
  }
  const retry=()=>{const i=chat.messages.map(m=>m.role).lastIndexOf('user');if(i>=0)void send(chat.messages[i].text,chat.messages.slice(0,i));};
  return <section className="assistant-box"><div className="assistant-heading"><div className="assistant-avatar"><Bot size={19}/></div><div><span className="eyebrow">MEET KIT</span><h2>{seriesSlug?'Ask about this learning series':'Ask about the site'}</h2></div><span className="assistant-counter">{used}/5 prompts</span></div>
    <div className="assistant-actions"><select aria-label="Conversation" value={chat.id} disabled={busy} onChange={e=>{setActive(e.target.value);setError('');}}>{chats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button type="button" disabled={busy||chats.length>=8} onClick={create}>New</button><button type="button" disabled={busy} onClick={remove}>Delete</button></div>
    <label>Conversation name<input maxLength={60} disabled={busy} value={chat.name} onChange={e=>update(chat.id,c=>({...c,name:e.target.value}))}/></label>
    <label><input type="checkbox" checked={persist} onChange={e=>setPersist(e.target.checked)}/> Save chats on this device</label><p className="assistant-intro">Chats are stored locally only if you opt in. Avoid entering personal or confidential information.</p>
    <div className="assistant-messages" aria-live="polite">{!chat.messages.length&&<div className="assistant-welcome"><Sparkles size={16}/> Ask a question about published writing.</div>}{chat.messages.map((m,i)=><div className={'assistant-message '+m.role} key={i}>{m.text}</div>)}{error&&<p role="alert">{error}</p>}{busy&&<div role="status">Generating…</div>}</div>
    <form onSubmit={e=>{e.preventDefault();void send(prompt.trim(),chat.messages);}}><input aria-label="Question" maxLength={4000} value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={busy||used>=5} placeholder="Ask Kit a question…"/><button className="button button-dark" disabled={busy||used>=5||!prompt.trim()}><Send size={16}/> Send</button></form>
    {busy?<button type="button" onClick={()=>abort.current?.abort()}>Stop generating</button>:<button type="button" disabled={used>=5||!chat.messages.some(m=>m.role==='user')} onClick={retry}>Regenerate response</button>}
  </section>;
}
