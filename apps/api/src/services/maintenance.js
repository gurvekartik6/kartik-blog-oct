import {env} from '../config/env.js';
import {Post,PostEmbedding} from '../models/index.js';
import {indexPublishedPost,versionOf} from './vector.js';
export function startMaintenance(){
  let running=false,stopped=false;
  async function tick(){
    if(running||stopped||!env.AI_VECTOR_ENABLED||!env.GEMINI_API_KEY)return;
    running=true;
    try{
      const now=new Date();
      const candidates=await Post.find({status:'published',publishedAt:{$lte:now},$and:[{$or:[{embeddingNextAttempt:{$exists:false}},{embeddingNextAttempt:{$lte:now}}]},{$or:[{embeddingLeaseUntil:{$exists:false}},{embeddingLeaseUntil:{$lte:now}}]}]}).sort({embeddingNextAttempt:1,_id:1}).limit(1).lean();
      for(const candidate of candidates){
        if(stopped)break;
        const version=versionOf(candidate);
        const lease=new Date(Date.now()+180000);
        const row=await Post.findOneAndUpdate({_id:candidate._id,status:'published',updatedAt:candidate.updatedAt,$or:[{embeddingLeaseUntil:{$exists:false}},{embeddingLeaseUntil:{$lte:new Date()}}]},{$set:{embeddingLeaseUntil:lease}},{new:true}).lean();
        if(!row)continue;
        try{
          if(row.embeddingVersion!==version+':'+env.GEMINI_EMBEDDING_MODEL)await indexPublishedPost(row);
          await Post.updateOne({_id:row._id,embeddingLeaseUntil:lease},{$set:{embeddingVersion:version+':'+env.GEMINI_EMBEDDING_MODEL,embeddingAttempts:0,embeddingNextAttempt:new Date(Date.now()+86400000)},$unset:{embeddingLeaseUntil:1}});
        }catch{
          await Post.updateOne({_id:row._id,embeddingLeaseUntil:lease},{$inc:{embeddingAttempts:1},$set:{embeddingNextAttempt:new Date(Date.now()+Math.min(3600000,30000*2**Math.min(row.embeddingAttempts||0,7)))},$unset:{embeddingLeaseUntil:1}}).catch(()=>{});
        }
      }
      const stale=await PostEmbedding.aggregate([{$sort:{updatedAt:1}},{$limit:100},{$lookup:{from:Post.collection.name,localField:'post',foreignField:'_id',as:'article'}},{$match:{'article.0':{$exists:false}}},{$project:{_id:1}}]);
      if(stale.length)await PostEmbedding.deleteMany({_id:{$in:stale.map(x=>x._id)}});
    }catch(error){console.warn('maintenance.failed',{name:error.name});}finally{running=false;}
  }
  const timer=setInterval(()=>void tick(),120000);timer.unref();
  const initial=setTimeout(()=>void tick(),30000);initial.unref();
  return ()=>{stopped=true;clearTimeout(initial);clearInterval(timer);};
}
