import { useEffect, useState } from 'react';
export default function ArticleTools({post}) {
  const [headings,setHeadings] = useState([]);
  const [progress,setProgress] = useState(0);
  const [message,setMessage] = useState('');
  useEffect(() => {
    const article = document.querySelector('.article-content');
    if (!article) return;
    const items = Array.from(article.querySelectorAll('h2,h3')).map((node,i) => {
      const id = 'section-' + (i+1);
      node.id = id;
      return {id,title:node.textContent};
    });
    setHeadings(items);
    const frames=[];
    for(const pre of article.querySelectorAll('pre')){
      if(pre.parentElement?.classList.contains('code-frame'))continue;
      const code=pre.querySelector('code');const frame=document.createElement('div');frame.className='code-frame';const bar=document.createElement('div');bar.className='code-frame-bar';const label=document.createElement('span');label.textContent=(code?.className||'').match(/(?:^|\s)language-([a-z0-9_+-]+)/i)?.[1]||'Code example';const button=document.createElement('button');button.type='button';button.textContent='Copy code';button.setAttribute('aria-label','Copy code example');const copy=async()=>{try{await navigator.clipboard.writeText(code?.textContent||pre.textContent||'');button.textContent='Copied';}catch{button.textContent='Copy unavailable';}};button.addEventListener('click',copy);bar.append(label,button);pre.before(frame);frame.append(bar,pre);frames.push({frame,pre,button,copy});
    }
    let pending=0;
    function update() {
      if(pending)return;
      pending=requestAnimationFrame(()=>{
      pending=0;
      const rect = article.getBoundingClientRect();
      const length = Math.max(1, rect.height);
      setProgress(Math.max(0,Math.min(100,(window.innerHeight-rect.top)/length*100)));
      });
    }
    update();
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    return () => {if(pending)cancelAnimationFrame(pending);window.removeEventListener('scroll',update);window.removeEventListener('resize',update);for(const {frame,pre,button,copy} of frames){button.removeEventListener('click',copy);if(frame.isConnected)frame.replaceWith(pre);}};
  },[post.content]);
  async function share() {
    try {
      const url = 'https://www.kartik-gurve.blog/blog/' + encodeURIComponent(post.slug);
      if (navigator.share) await navigator.share({title:post.title,url});
      else { await navigator.clipboard.writeText(url); setMessage('Article link copied.'); }
    } catch(error) { if(error.name !== 'AbortError') setMessage('Could not share. Copy the address from your browser.'); }
  }
  return <div className="article-tools"><div aria-hidden="true" className="reading-progress" style={{width:progress+'%'}}/><button className="button button-quiet" onClick={share}>Share article</button><span role="status">{message}</span>{headings.length>0 && <details className="article-toc" open><summary>On this page</summary><nav aria-label="Article contents">{headings.map(item=><a key={item.id} href={'#'+item.id}>{item.title}</a>)}</nav></details>}</div>;
}
