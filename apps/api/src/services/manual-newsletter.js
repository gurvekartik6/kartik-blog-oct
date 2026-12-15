import rateLimit from 'express-rate-limit';
import {randomUUID} from 'node:crypto';
import {recoveryFilter} from './email-policy.js';
import {env} from '../config/env.js';
import {Post,Subscriber,NewsletterCampaign,NewsletterDelivery} from '../models/index.js';
import {sendEmail,escapeHtml,getEmailTransport,EmailDeliveryError} from './email.js';
import {unsubscribeTokenForEmail} from './tokens.js';

const limitAudience=1000;
const limiter=rateLimit({windowMs:60000,limit:80,standardHeaders:true,legacyHeaders:false});
const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const published=()=>({status:'published',publishedAt:{$lte:new Date()}});
const ready=()=>getEmailTransport().configured;
const join=(base,tail)=>base.endsWith('/')?base.slice(0,-1)+tail:base+tail;
function deadline(promise,ms){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Provider acceptance unconfirmed')),ms)})]).finally(()=>clearTimeout(timer));
}
async function summarize(id){
 const rows=await NewsletterDelivery.aggregate([{$match:{campaign:id}},{$group:{_id:'$status',count:{$sum:1}}}]);
 const counts=Object.fromEntries(rows.map(row=>[row._id,row.count]));
 const pending=(counts.queued||0)+(counts.sending||0);
 const failed=(counts.failed||0)+(counts.uncertain||0)+(counts.rejected||0);
 const campaign=await NewsletterCampaign.findOneAndUpdate({_id:id,mode:'manual'},{$set:{sentCount:counts.sent||0,failedCount:failed,status:pending?'processing':failed?'failed':'completed',...(pending?{}:{completedAt:new Date()})}},{new:true}).lean();
 return {campaign,counts,pending};
}
export function registerManualNewsletter(app,requireAdmin,audit){
 app.get('/api/admin/newsletter/compose',requireAdmin,async(req,res,next)=>{
  try{
   const page=Math.min(1000,Math.max(1,Math.trunc(Number(req.query.page)||1))),limit=25;
   const [items,total,confirmed]=await Promise.all([Post.find(published()).sort({publishedAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).select('title slug excerpt publishedAt').lean(),Post.countDocuments(published()),Subscriber.countDocuments({status:'confirmed'})]);
   const existing=await NewsletterCampaign.find({post:{$in:items.map(p=>p._id)}}).select('post').lean();
   const used=new Set(existing.map(c=>String(c.post)));
   res.json({items:items.map(p=>({...p,hasCampaign:used.has(String(p._id))})),confirmed,ready:ready(),transport:getEmailTransport(),page,hasMore:page*limit<total,maxAudience:limitAudience});
  }catch(e){next(e)}
 });
 app.post('/api/admin/newsletter/broadcast',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!ready())return res.status(503).json({error:'Configure the email provider first.'});
   const {postId,confirm,expectedRecipients,subject,body,scheduledAt,requestId}=req.body||{};
   const custom=!postId;
   const scheduled=scheduledAt?new Date(scheduledAt):null;
   if(scheduled&&(!Number.isFinite(scheduled.getTime())||scheduled.getTime()<Date.now()+30000||scheduled.getTime()>Date.now()+90*86400000))return res.status(400).json({error:'Choose a future time within 90 days.'});
   if((!custom&&!validId(postId))||confirm!==true||!Number.isInteger(expectedRecipients))return res.status(400).json({error:'Select an article and confirm the audience.'});
   const post=custom?null:await Post.findOne({_id:postId,...published()}).select('title slug excerpt').lean();
   if(!custom&&!post)return res.status(404).json({error:'Article is not published.'});
   if(post&&await NewsletterCampaign.exists({post:post._id}))return res.status(409).json({error:'This article already has a campaign. Check history.'});
   if(custom&&(typeof subject!=='string'||!subject.trim()||subject.length>180||typeof body!=='string'||!body.trim()||body.length>10000||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId)))return res.status(400).json({error:'Enter a subject and message (up to 10,000 characters).'});
   const subscribers=await Subscriber.find({status:'confirmed'}).select('email').sort({_id:1}).limit(limitAudience+1).lean();
   if(!subscribers.length||subscribers.length>limitAudience||subscribers.length!==expectedRecipients)return res.status(409).json({error:'Audience changed, is empty, or exceeds the limit. Refresh first.'});
   const c=await NewsletterCampaign.create({...(post?{post:post._id}:{}),mode:'manual',idempotencyKey:post?'manual-post:'+post._id:'manual-custom:'+requestId,status:'queued',subject:post?post.title:subject.trim(),excerpt:post?post.excerpt||'':body.trim(),articleSlug:post?.slug||'',scheduledAt:scheduled||undefined,recipientCount:subscribers.length});
   try{
    await NewsletterDelivery.insertMany(subscribers.map(s=>({campaign:c._id,subscriber:s._id,email:s.email,status:'queued'})));
    await NewsletterCampaign.updateOne({_id:c._id},{$set:{snapshotReady:true}});
   }catch(e){await NewsletterCampaign.updateOne({_id:c._id},{$set:{status:'failed',completedAt:new Date()}}).catch(()=>{});throw e}
   await audit(req,'newsletter.broadcast.create','NewsletterCampaign',c._id,{recipients:subscribers.length});
   res.status(201).json({campaignId:String(c._id),pending:subscribers.length,scheduledAt:c.scheduledAt});
  }catch(e){if(e.code===11000)return res.status(409).json({error:'A broadcast already exists. Open campaign history.'});next(e)}
 });
 app.post('/api/admin/newsletter/test',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!ready())return res.status(503).json({error:'Email provider not configured.'});
   const subject=String(req.body?.subject||'Newsletter test').trim().slice(0,180);
   const text=String(req.body?.body||'Test message from your blog admin workspace.').slice(0,10000);
   const result=await deadline(sendEmail({to:req.session.user.email,subject:'[TEST] '+subject.replaceAll(String.fromCharCode(10),' ').replaceAll(String.fromCharCode(13),' '),html:'<p>'+escapeHtml(text).split(String.fromCharCode(10)).join('<br>')+'</p><p>Test only. No subscribers contacted.</p>',text}),12000);
   if(!result?.id||result.local)return res.status(503).json({error:'Provider acceptance unconfirmed.'});
   await audit(req,'newsletter.test','NewsletterCampaign','');
   res.json({accepted:true,provider:result.provider||'unknown'});
  }catch(e){if(e instanceof EmailDeliveryError)return res.status(503).json({error:e.code+' — '+e.message,code:e.code,provider:e.provider,outcome:e.outcome});next(e)}
 });
 app.get('/api/admin/newsletter/reports/:id',requireAdmin,async(req,res,next)=>{
  try{
   if(!validId(req.params.id))return res.status(400).json({error:'Invalid campaign.'});
   const c=await NewsletterCampaign.findById(req.params.id).lean();
   if(!c)return res.status(404).json({error:'Campaign not found.'});
   const rows=await NewsletterDelivery.aggregate([{$match:{campaign:c._id}},{$group:{_id:{status:'$status',event:'$providerEvent',provider:'$provider',errorCode:'$errorCode',upstreamStatus:'$upstreamStatus'},count:{$sum:1}}}]);
   const recoverable=c.mode==='manual'&&c.snapshotReady&&c.status==='failed'?await NewsletterDelivery.countDocuments({$or:[recoveryFilter(c._id),{campaign:c._id,status:'queued',recoveryQueued:true}]}):0;
   res.json({rows,recoverable,canRefresh:Boolean(env.RESEND_API_KEY)});
  }catch(e){next(e)}
 });
 app.post('/api/admin/newsletter/reports/:id/refresh',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!validId(req.params.id)||!env.RESEND_API_KEY)return res.status(400).json({error:'A Resend API key and valid campaign are required.'});
   const c=await NewsletterCampaign.findById(req.params.id).select('_id').lean();
   if(!c)return res.status(404).json({error:'Campaign not found.'});
   const rows=await NewsletterDelivery.find({campaign:c._id,provider:'resend',status:'sent',providerMessageId:{$exists:true},$or:[{providerCheckedAt:{$exists:false}},{providerCheckedAt:{$lt:new Date(Date.now()-60000)}}]}).sort({providerCheckedAt:1,_id:1}).limit(10).lean();
   let checked=0;
   for(const row of rows){
    const response=await fetch('https://api.resend.com/emails/'+encodeURIComponent(row.providerMessageId),{headers:{Authorization:'Bearer '+env.RESEND_API_KEY},signal:AbortSignal.timeout(4000)});
    if(!response.ok){if(response.status===429||response.status===403||response.status===401)break;continue;}
    const data=await response.json();
    const event=typeof data.last_event==='string'?data.last_event.slice(0,50):'unknown';
    await NewsletterDelivery.updateOne({_id:row._id},{$set:{providerEvent:event,providerCheckedAt:new Date()}});
    checked++;
    await new Promise(resolve=>setTimeout(resolve,600));
   }
   res.json({checked,attempted:rows.length});
  }catch(e){next(e)}
 });
 app.post('/api/admin/newsletter/broadcast/:id/cancel',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!validId(req.params.id))return res.status(400).json({error:'Invalid campaign.'});
   const c=await NewsletterCampaign.findOneAndUpdate({_id:req.params.id,mode:'manual',status:'queued',snapshotReady:true,scheduledAt:{$gt:new Date()}},{$set:{status:'cancelled',completedAt:new Date()}},{new:true}).lean();
   if(!c)return res.status(409).json({error:'Only future broadcasts that have not started can be cancelled.'});
   await NewsletterDelivery.updateMany({campaign:c._id,status:'queued'},{$set:{status:'suppressed',lastError:'Campaign cancelled by administrator.'}});
   await audit(req,'newsletter.cancel','NewsletterCampaign',c._id);res.json({campaign:c});
  }catch(e){next(e)}
 });
 // Requeue only explicit pre-acceptance rejections; never resend automatically.
 app.post('/api/admin/newsletter/broadcast/:id/recover',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!validId(req.params.id)||req.body?.confirm!==true)return res.status(400).json({error:'Confirm recovery of rejected deliveries.'});
   if(!ready())return res.status(503).json({error:'Email transport is not configured.'});
   const c=await NewsletterCampaign.findOne({_id:req.params.id,mode:'manual',snapshotReady:true,status:'failed',$or:[{processingLeaseUntil:{$exists:false}},{processingLeaseUntil:{$lte:new Date()}}]}).lean();
   if(!c)return res.status(409).json({error:'Only a finished manual campaign without an active batch can be recovered.'});
   if(c.post&&!await Post.exists({_id:c.post,...published()}))return res.status(409).json({error:'The article is no longer published.'});
   await NewsletterDelivery.updateMany(recoveryFilter(c._id),{$set:{status:'queued',recoveryQueued:true,retryable:false},$unset:{claimedAt:1}});
   const queued=await NewsletterDelivery.countDocuments({campaign:c._id,status:'queued',recoveryQueued:true});
   if(!queued)return res.status(409).json({error:'No eligible rejected messages. Uncertain or accepted messages cannot be recovered.'});
   const updated=await NewsletterCampaign.updateOne({_id:c._id,status:'failed'},{$set:{status:'processing'},$unset:{completedAt:1,scheduledAt:1}});
   if(!updated.modifiedCount)return res.status(409).json({error:'Campaign state changed. Refresh history.'});
   await audit(req,'newsletter.recovery.queued','NewsletterCampaign',c._id,{queued});
   res.json({queued,campaignId:String(c._id)});
  }catch(e){next(e)}
 });
 app.post('/api/admin/newsletter/broadcast/:id/process',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!validId(req.params.id))return res.status(400).json({error:'Invalid campaign.'});
   if(!ready())return res.status(503).json({error:'Email provider not configured.'});
   const c=await NewsletterCampaign.findOne({_id:req.params.id,mode:'manual',snapshotReady:true}).lean();
   if(!c)return res.status(404).json({error:'Broadcast or complete audience snapshot not available.'});
   res.json(await processBatch(c));

  }catch(e){next(e)}
 });
}

async function processBatch(c){
   if(!['queued','processing'].includes(c.status))return {campaign:c,pending:0};
   if(c.scheduledAt&&c.scheduledAt>new Date())return {campaign:c,pending:c.recipientCount,scheduled:true};
   if(c.post&&!await Post.exists({_id:c.post,...published()})){const error=Error('Article no longer published. Sending paused.');error.status=409;throw error;}
   const lease=randomUUID();
   const locked=await NewsletterCampaign.findOneAndUpdate({_id:c._id,status:{$in:['queued','processing']},$or:[{processingLeaseUntil:{$exists:false}},{processingLeaseUntil:{$lte:new Date()}}]},{$set:{status:'processing',startedAt:c.startedAt||new Date(),processingLeaseId:lease,processingLeaseUntil:new Date(Date.now()+120000)}},{new:true}).lean();
   if(!locked)return {campaign:c,pending:c.recipientCount,busy:true};
   c=locked;
   try{
   await NewsletterDelivery.updateMany({campaign:c._id,status:'sending',claimedAt:{$lt:new Date(Date.now()-300000)}},{$set:{status:'uncertain',lastError:'Delivery outcome unconfirmed. Do not automatically resend.',errorCode:'DELIVERY_CLAIM_EXPIRED',retryable:false}});
   for(let i=0;i<3;i++){
    const d=await NewsletterDelivery.findOneAndUpdate({campaign:c._id,status:'queued'},{$set:{status:'sending',claimedAt:new Date(),recoveryQueued:false},$inc:{attempts:1}},{sort:{_id:1},new:true});
    if(!d)break;
    try{
     const s=await Subscriber.findOne({_id:d.subscriber,status:'confirmed'}).select('email +unsubscribeSecret').lean();
     if(!s||s.email!==d.email){await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:{status:'suppressed'}});continue;}
     const article=join(env.CLIENT_URL,c.articleSlug?'/blog/'+encodeURIComponent(c.articleSlug):'/blog');
     const unsubscribe=join(env.API_URL,'/api/newsletter/unsubscribe?token='+encodeURIComponent(unsubscribeTokenForEmail(s.email,s.unsubscribeSecret||'')));
     const subject=String(c.subject||'New article').split(String.fromCharCode(10)).join(' ').split(String.fromCharCode(13)).join(' ').slice(0,200);
     const html='<main style="font:16px/1.6 system-ui;max-width:600px;margin:auto;padding:24px"><p style="color:#17634b">KARTIK GURVE · TECHNICAL WRITING</p><h1>'+escapeHtml(subject)+'</h1><p>'+escapeHtml(c.excerpt||'').split(String.fromCharCode(10)).join('<br>')+'</p><p><a href="'+escapeHtml(article)+'">Read article</a></p><hr><p>You received this because you confirmed your subscription. <a href="'+escapeHtml(unsubscribe)+'">Unsubscribe</a>.</p></main>';
     const text=[subject,c.excerpt||'','Read: '+article,'Unsubscribe: '+unsubscribe].join(String.fromCharCode(10,10));
     const result=await deadline(sendEmail({to:s.email,subject,html,text,idempotencyKey:'newsletter/'+String(d._id)}),12000);
     if(!result?.id||result.local)throw Error('Provider acceptance unconfirmed');
     await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:{status:'sent',sentAt:new Date(),providerMessageId:result.id,provider:result.provider||'',lastError:'',retryable:false,errorCode:''}});
    }catch(e){
     const known=e instanceof EmailDeliveryError;
     const rejected=known&&e.outcome==='rejected';
     const code=known?e.code:'DELIVERY_ACCEPTANCE_UNCONFIRMED';
     const details={status:rejected?'rejected':'uncertain',retryable:rejected&&e.retryable===true,errorCode:code,provider:known?e.provider:getEmailTransport().selected,lastError:rejected?'Provider rejected the request. Review the error code.':'Acceptance unconfirmed. Do not automatically resend.'};
     if(known&&Number.isInteger(e.upstreamStatus))details.upstreamStatus=e.upstreamStatus;
     await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:details}).catch(()=>{});
     console.warn('newsletter.delivery_failure',{campaign:String(c._id),delivery:String(d._id),code,outcome:details.status,provider:details.provider,upstreamStatus:details.upstreamStatus??null});
    }
    await new Promise(resolve=>setTimeout(resolve,650));
   }
   return await summarize(c._id);
   }finally{await NewsletterCampaign.updateOne({_id:c._id,processingLeaseId:lease},{$unset:{processingLeaseId:1,processingLeaseUntil:1}});}
}

// Only explicitly scheduled campaigns run without an open admin page.
export function startNewsletterScheduler(){
 let running=false,stopped=false;
 async function tick(){
  if(running||stopped||!ready())return;
  running=true;
  try{
   const c=await NewsletterCampaign.findOne({mode:'manual',snapshotReady:true,status:{$in:['queued','processing']},scheduledAt:{$lte:new Date()}}).sort({scheduledAt:1}).lean();
   if(c)await processBatch(c);
  }catch(error){console.warn('newsletter.scheduler',{kind:error.name});}finally{running=false;}
 }
 const timer=setInterval(()=>void tick(),20000);timer.unref();
 return ()=>{stopped=true;clearInterval(timer)};
}
