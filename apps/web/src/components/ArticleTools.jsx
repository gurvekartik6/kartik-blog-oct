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
    function update() {
      const rect = article.getBoundingClientRect();
      const length = Math.max(1, rect.height);
      setProgress(Math.max(0,Math.min(100,(window.innerHeight-rect.top)/length*100)));
    }
    update();
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    return () => {window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
  },[post.content]);
  async function share() {
    try {
      const url = 'https://www.kartik-gurve.blog/blog/' + encodeURIComponent(post.slug);
      if (navigator.share) await navigator.share({title:post.title,url});
      else { await navigator.clipboard.writeText(url); setMessage('Article link copied.'); }
    } catch(error) { if(error.name !== 'AbortError') setMessage('Could not share. Copy the address from your browser.'); }
  }
  return <div className="article-tools"><div aria-hidden="true" className="reading-progress" style={{width:progress+'%'}}/><button className="button button-quiet" onClick={share}>Share article</button><span role="status">{message}</span>{headings.length>0 && <nav className="article-toc" aria-label="Article contents"><strong>On this page</strong>{headings.map(item=><a key={item.id} href={'#'+item.id}>{item.title}</a>)}</nav>}</div>;
}
