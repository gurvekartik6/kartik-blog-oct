import {NewsletterCampaign} from '../models/index.js';
import {getEmailTransport} from './email.js';
import {processBatch} from './manual-newsletter.js';
const ready=()=>getEmailTransport().configured;
// Only explicitly scheduled campaigns run without an open admin page.
export function startNewsletterScheduler(){
 let running=false,stopped=false;
 async function tick(){
  if(running||stopped||!ready())return;
  running=true;
  try{
   const c=await NewsletterCampaign.findOne({mode:'manual',snapshotReady:true,status:{$in:['queued','processing']},scheduledAt:{$lte:new Date()},$or:[{processingLeaseUntil:{$exists:false}},{processingLeaseUntil:{$lte:new Date()}}]}).sort({scheduledAt:1}).lean();
   if(c)await processBatch(c);
  }catch(error){console.warn('newsletter.scheduler',{kind:error.name});}finally{running=false;}
 }
 const timer=setInterval(()=>void tick(),20000);timer.unref();
 return ()=>{stopped=true;clearInterval(timer)};
}
