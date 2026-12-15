import {useState} from 'react';
function safeUrl(value){try{const url=new URL(value,'https://www.kartik-gurve.blog');return ['https:','http:'].includes(url.protocol)?url.href:null}catch{return null}}
function inline(text){
 const pattern=/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^\s)]+\)|https?:\/\/[^\s<]+)/g;
 return text.split(pattern).map((part,i)=>{if(part.startsWith('\x60')&&part.endsWith('\x60'))return <code key={i}>{part.slice(1,-1)}</code>;if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>;const match=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);const target=match?.[2]||(/^https?:\/\//.test(part)?part:null);const href=target&&safeUrl(target);return href?<a key={i} href={href} target="_blank" rel="noopener noreferrer">{match?.[1]||part}</a>:part});
}
function Code({text,language}){const [copied,setCopied]=useState(false);return <div className="assistant-code"><div><span>{language||'Code'}</span><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(text);setCopied(true)}catch{setCopied(false)}}}>{copied?'Copied':'Copy'}</button></div><pre><code>{text}</code></pre></div>}
export default function AssistantMessage({text,references}){
 const lines=String(text||'').split('\n'),blocks=[];let code=null,language='',list=[];
 const flush=()=>{if(list.length){blocks.push(<ul key={blocks.length}>{list.map((line,i)=><li key={i}>{inline(line)}</li>)}</ul>);list=[]}};
 for(const line of lines){
  if(line.startsWith('\x60\x60\x60')){if(code!==null){blocks.push(<Code key={blocks.length} text={code.join('\n')} language={language}/>);code=null}else{flush();code=[];language=line.slice(3).trim().slice(0,30)}continue}
  if(code!==null){code.push(line);continue}
  if(/^[-*]\s+/.test(line)){list.push(line.replace(/^[-*]\s+/,''));continue}flush();
  if(!line.trim())continue;
  const heading=line.match(/^#{1,6}\s+(.+)$/);
  blocks.push(heading?<h3 key={blocks.length}>{inline(heading[1])}</h3>:<p key={blocks.length}>{inline(line)}</p>);
 }
 flush();if(code!==null)blocks.push(<Code key={blocks.length} text={code.join('\n')} language={language}/>);
 return <div className="assistant-formatted">{references&&<p className="assistant-reference-note">Article references — AI generation unavailable</p>}{blocks}</div>;
}
