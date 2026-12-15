import {useEffect,useRef,useState} from 'react';
import {Bot,Send,Sparkles,Plus,Trash2,RotateCcw,Square} from 'lucide-react';
import {apiRequest,streamAssistant} from '../lib/api.js';
import AssistantMessage from './AssistantMessage.jsx';
const initial=()=>({id:crypto.randomUUID(),name:'New conversation',messages:[]});
function load(key){try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&Array.isArray(stored.chats)&&stored.chats.length&&stored.chats.length<=8&&stored.chats.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.messages)&&c.messages.every(m=>['user','assistant'].includes(m.role)&&typeof m.text==='string')))return stored;}catch{}return null;}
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
    if(busy||abort.current||used>=5||!question.trim())return;
    const id=chat.id;const controller=new AbortController();abort.current=controller;
    const messages=[...history,{role:'user',text:question}].slice(-20);
    update(id,c=>({...c,name:c.name==='New conversation'?question.slice(0,48):c.name,messages}));
    setPrompt('');setBusy(true);setError('');
    let answer='';
    try{
      const result=await streamAssistant({prompt:question,postSlug:slug,seriesSlug,history:history.slice(-8).map(m=>({role:m.role,text:m.text.slice(0,4000)}))},delta=>{answer+=delta;update(id,c=>({...c,messages:[...messages,{role:'assistant',text:answer.slice(0,16000)}]}));},controller.signal);
      if(Number.isInteger(result.promptsUsed))setUsed(result.promptsUsed);
      if(result.mode==='references')update(id,c=>({...c,messages:c.messages.map((m,i)=>i===c.messages.length-1&&m.role==='assistant'?{...m,mode:'references'}:m)}));
    }catch(e){setError(e.name==='AbortError'?'Generation stopped.':e.message);if(Number.isInteger(e.promptsUsed))setUsed(e.promptsUsed);}
    finally{setBusy(false);abort.current=null;apiRequest('/api/assistant/session').then(d=>setUsed(d.promptsUsed||0)).catch(()=>{});}
  }
  const retry=()=>{const i=chat.messages.map(m=>m.role).lastIndexOf('user');if(i>=0)void send(chat.messages[i].text,chat.messages.slice(0,i));};
  return <section className="assistant-box publication-assistant">
    <div className="assistant-heading"><div className="assistant-avatar"><Bot size={23}/></div><div><span className="eyebrow">KIT · BLOG ASSISTANT</span><h2>{seriesSlug?'Ask about this series':'Ask about my writing.'}</h2></div><span className="assistant-counter">{Math.max(0,5-used)} prompts left</span></div>
    <div className="assistant-actions"><select aria-label="Conversation" value={chat.id} disabled={busy} onChange={e=>{setActive(e.target.value);setError('')}}>{chats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button type="button" disabled={busy||chats.length>=8} onClick={create}><Plus size={16}/> New chat</button><button type="button" disabled={busy} onClick={remove} aria-label="Delete conversation"><Trash2 size={16}/></button></div>
    <div className="assistant-messages" aria-live="polite">{!chat.messages.length&&<div className="assistant-empty"><Sparkles size={25}/><h3>What would you like to explore?</h3><p>Ask questions about the published articles, technical concepts and related writing.</p><div className="assistant-suggestions">{['Explain the main concept simply','Give me a practical example','Find related articles'].map(question=><button key={question} disabled={busy||used>=5} onClick={()=>void send(question,chat.messages)}>{question}</button>)}</div></div>}{chat.messages.map((m,i)=><div className={'assistant-message '+m.role} key={i}>{m.role==='assistant'?<AssistantMessage text={m.text} references={m.mode==='references'}/>:m.text}</div>)}{error&&<p className="assistant-error" role="alert">{error}</p>}{busy&&<div className="assistant-generating" role="status"><span className="publication-spinner"/> Generating an answer…</div>}</div>
    <form onSubmit={e=>{e.preventDefault();void send(prompt.trim(),chat.messages)}}><input aria-label="Question" maxLength={4000} value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={busy||used>=5} placeholder="Ask Kit a question…"/><button className="button button-dark" disabled={busy||used>=5||!prompt.trim()}><Send size={17}/> Send</button></form>
    <div className="assistant-footer-actions">{busy?<button type="button" onClick={()=>abort.current?.abort()}><Square size={14}/> Stop</button>:<button type="button" disabled={used>=5||!chat.messages.some(m=>m.role==='user')} onClick={retry}><RotateCcw size={14}/> Regenerate</button>}<details><summary>Conversation settings</summary><label>Conversation name<input maxLength={60} disabled={busy} value={chat.name} onChange={e=>update(chat.id,c=>({...c,name:e.target.value}))}/></label><label><input type="checkbox" checked={persist} onChange={e=>setPersist(e.target.checked)}/> Save chats on this device</label><p>Optional local storage only. Avoid sharing confidential information.</p></details></div>
  </section>
}
