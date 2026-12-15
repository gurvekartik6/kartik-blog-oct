export function plainText(value){
 return (typeof value==='string'?value:JSON.stringify(value??'')).replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g,' ').replace(/\s+/g,' ').trim();
}
export function relevantExcerpt(value,question,max=2200){
 const text=plainText(value);
 if(text.length<=max)return text;
 const terms=[...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])].filter(t=>!['the','and','what','how','with','for','this','that','about','please','explain','give','can','you','are'].includes(t)).slice(0,12);
 const chunks=[];
 for(let i=0;i<Math.min(text.length,48000);i+=900){
  const chunk=text.slice(i,i+1200),low=chunk.toLowerCase();
  chunks.push({i,chunk,score:terms.reduce((n,t)=>n+(low.includes(t)?1:0),0)});
 }
 chunks.sort((a,b)=>b.score-a.score||a.i-b.i);
 return chunks.slice(0,2).sort((a,b)=>a.i-b.i).map(c=>c.chunk).join(' … ').slice(0,max);
}
export function buildReferenceFallback(posts,origin,question){
 const list=posts.slice(0,3).map(post=>'- '+post.title+' — '+origin+'/blog/'+encodeURIComponent(post.slug)+'\n  '+relevantExcerpt(post.excerpt||post.content,question,300)).join('\n\n');
 return 'AI generation is temporarily unavailable. The following are published article references, not an AI-generated answer.\n\n'+list;
}
