import {createHash} from 'node:crypto';
import {env} from '../config/env.js';
export const versionOf=post=>createHash('sha256').update(JSON.stringify([post.title,post.excerpt||'',post.content||''])).digest('hex');
import {Post,PostEmbedding} from '../models/index.js';
export const chunkText=(text,max=2500)=>{const clean=String(text||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();const parts=[];for(let start=0;start<clean.length&&parts.length<32;start+=max-200)parts.push(clean.slice(start,start+max));return parts;};
export function cosine(a,b){if(!Array.isArray(a)||a.length!==b.length||!a.length)return -1;let dot=0,x=0,y=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i];}return x&&y?dot/Math.sqrt(x*y):-1;}
const model=()=>env.GEMINI_EMBEDDING_MODEL.replace(/^models\//,'');
const enabled=()=>env.AI_VECTOR_ENABLED&&!!env.GEMINI_API_KEY;
async function embed(texts,taskType,signal=AbortSignal.timeout(12000)){
  const name='models/'+model();
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/'+name+':batchEmbedContents',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({requests:texts.map(text=>({model:name,content:{parts:[{text}]},taskType,outputDimensionality:768}))}),signal});
  if(!response.ok)throw new Error('Embedding provider unavailable');
  const data=await response.json(),vectors=(data.embeddings||[]).map(item=>item.values);
  if(vectors.length!==texts.length||vectors.some(vector=>!Array.isArray(vector)||vector.length!==768||vector.some(v=>!Number.isFinite(v))))throw new Error('Invalid embedding response');
  return vectors;
}
export async function indexPublishedPost(post){
  if(!enabled()||post.status!=='published'||!post.publishedAt||new Date(post.publishedAt)>new Date())return 0;
  const version=versionOf(post);const parts=chunkText(post.title+' '+(post.excerpt||'')+' '+(post.content||''));
  if(!parts.length)return 0;
  for(let i=0;i<parts.length;i+=8){const batch=parts.slice(i,i+8);const vectors=await embed(batch,'RETRIEVAL_DOCUMENT');await PostEmbedding.bulkWrite(batch.map((text,j)=>({updateOne:{filter:{post:post._id,version,model:model(),index:i+j},update:{$set:{text,vector:vectors[j]}},upsert:true}})));}
  await PostEmbedding.deleteMany({post:post._id,version:{$ne:version}});
  return parts.length;
}
export async function searchPublishedChunks(prompt,{timeoutMs=2500}={}){
  if(!enabled())return [];
  const deadline=AbortSignal.timeout(timeoutMs);
  const operation=async()=>{
  const [query]=await embed([prompt],'RETRIEVAL_QUERY',deadline);
  if(deadline.aborted)return [];
  const rows=await PostEmbedding.find({model:model()}).sort({updatedAt:-1}).limit(400).select('post version vector text').maxTimeMS(1000).lean();
  if(deadline.aborted)return [];
  const ranked=rows.map(row=>({...row,score:cosine(query,row.vector)})).filter(row=>row.score>0.2).sort((a,b)=>b.score-a.score).slice(0,20);
  const posts=await Post.find({_id:{$in:ranked.map(row=>row.post)},status:'published',publishedAt:{$lte:new Date()}}).select('title slug excerpt content').maxTimeMS(800).lean();
  const byId=new Map(posts.map(post=>[String(post._id),post]));
  return ranked.filter(row=>{const post=byId.get(String(row.post));return post&&versionOf(post)===row.version;}).slice(0,5).map(row=>{const post=byId.get(String(row.post));return {title:post.title,slug:post.slug,text:row.text};});
  };
  let timer;try{return await Promise.race([operation(),new Promise(resolve=>{timer=setTimeout(()=>resolve([]),timeoutMs);})]);}finally{clearTimeout(timer);}
}
