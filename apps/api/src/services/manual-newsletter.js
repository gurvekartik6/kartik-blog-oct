import rateLimit from 'express-rate-limit';
import {env} from '../config/env.js';
import {Post,Subscriber,NewsletterCampaign,NewsletterDelivery} from '../models/index.js';
import {sendEmail,escapeHtml} from './email.js';
import {unsubscribeTokenForEmail} from './tokens.js';

const limitAudience=1000;
const limiter=rateLimit({windowMs:60000,limit:80,standardHeaders:true,legacyHeaders:false});
const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const published=()=>({status:'published',publishedAt:{$lte:new Date()}});
const ready=()=>Boolean(env.EMAIL_FROM&&((env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS)||env.RESEND_API_KEY));
const join=(base,tail)=>base.endsWith('/')?base.slice(0,-1)+tail:base+tail;
function deadline(promise,ms){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Provider acceptance unconfirmed')),ms)})]).finally(()=>clearTimeout(timer));
}
async function summarize(id){
 const rows=await NewsletterDelivery.aggregate([{$match:{campaign:id}},{$group:{_id:'$status',count:{$sum:1}}}]);
 const counts=Object.fromEntries(rows.map(row=>[row._id,row.count]));
 const pending=(counts.queued||0)+(counts.sending||0);
 const failed=(counts.failed||0)+(counts.uncertain||0);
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
   res.json({items:items.map(p=>({...p,hasCampaign:used.has(String(p._id))})),confirmed,ready:ready(),page,hasMore:page*limit<total,maxAudience:limitAudience});
  }catch(e){next(e)}
 });
 app.post('/api/admin/newsletter/broadcast',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!ready())return res.status(503).json({error:'Configure the email provider first.'});
   const {postId,confirm,expectedRecipients}=req.body||{};
   if(!validId(postId)||confirm!==true||!Number.isInteger(expectedRecipients))return res.status(400).json({error:'Select an article and confirm the audience.'});
   const post=await Post.findOne({_id:postId,...published()}).select('title slug excerpt').lean();
   if(!post)return res.status(404).json({error:'Article is not published.'});
   if(await NewsletterCampaign.exists({post:post._id}))return res.status(409).json({error:'This article already has a campaign. Check history.'});
   const subscribers=await Subscriber.find({status:'confirmed'}).select('email').sort({_id:1}).limit(limitAudience+1).lean();
   if(!subscribers.length||subscribers.length>limitAudience||subscribers.length!==expectedRecipients)return res.status(409).json({error:'Audience changed, is empty, or exceeds the limit. Refresh first.'});
   const c=await NewsletterCampaign.create({post:post._id,mode:'manual',idempotencyKey:'manual-post:'+post._id,status:'queued',subject:post.title,excerpt:post.excerpt||'',articleSlug:post.slug,recipientCount:subscribers.length});
   try{
    await NewsletterDelivery.insertMany(subscribers.map(s=>({campaign:c._id,subscriber:s._id,email:s.email,status:'queued'})));
    await NewsletterCampaign.updateOne({_id:c._id},{$set:{snapshotReady:true}});
   }catch(e){await NewsletterCampaign.updateOne({_id:c._id},{$set:{status:'failed',completedAt:new Date()}}).catch(()=>{});throw e}
   await audit(req,'newsletter.broadcast.create','NewsletterCampaign',c._id,{recipients:subscribers.length});
   res.status(201).json({campaignId:String(c._id),pending:subscribers.length});
  }catch(e){if(e.code===11000)return res.status(409).json({error:'A broadcast already exists. Open campaign history.'});next(e)}
 });
 app.post('/api/admin/newsletter/broadcast/:id/process',requireAdmin,limiter,async(req,res,next)=>{
  try{
   if(!validId(req.params.id))return res.status(400).json({error:'Invalid campaign.'});
   if(!ready())return res.status(503).json({error:'Email provider not configured.'});
   const c=await NewsletterCampaign.findOne({_id:req.params.id,mode:'manual',snapshotReady:true}).lean();
   if(!c)return res.status(404).json({error:'Broadcast or complete audience snapshot not available.'});
   if(!['queued','processing'].includes(c.status))return res.json(await summarize(c._id));
   if(!await Post.exists({_id:c.post,...published()}))return res.status(409).json({error:'Article no longer published. Sending paused.'});
   await NewsletterCampaign.updateOne({_id:c._id,status:'queued'},{$set:{status:'processing',startedAt:new Date()}});
   await NewsletterDelivery.updateMany({campaign:c._id,status:'sending',claimedAt:{$lt:new Date(Date.now()-300000)}},{$set:{status:'uncertain',lastError:'Delivery outcome unconfirmed. Do not automatically resend.'}});
   for(let i=0;i<3;i++){
    const d=await NewsletterDelivery.findOneAndUpdate({campaign:c._id,status:'queued'},{$set:{status:'sending',claimedAt:new Date()},$inc:{attempts:1}},{sort:{_id:1},new:true});
    if(!d)break;
    try{
     const s=await Subscriber.findOne({_id:d.subscriber,status:'confirmed'}).select('email +unsubscribeSecret').lean();
     if(!s||s.email!==d.email){await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:{status:'suppressed'}});continue;}
     const article=join(env.CLIENT_URL,'/blog/'+encodeURIComponent(c.articleSlug));
     const unsubscribe=join(env.API_URL,'/api/newsletter/unsubscribe?token='+encodeURIComponent(unsubscribeTokenForEmail(s.email,s.unsubscribeSecret||'')));
     const subject=String(c.subject||'New article').split(String.fromCharCode(10)).join(' ').split(String.fromCharCode(13)).join(' ').slice(0,200);
     const html='<main style="font:16px/1.6 system-ui;max-width:600px;margin:auto;padding:24px"><p style="color:#17634b">KARTIK GURVE · TECHNICAL WRITING</p><h1>'+escapeHtml(subject)+'</h1><p>'+escapeHtml(c.excerpt||'')+'</p><p><a href="'+escapeHtml(article)+'">Read article</a></p><hr><p>You received this because you confirmed your subscription. <a href="'+escapeHtml(unsubscribe)+'">Unsubscribe</a>.</p></main>';
     const text=[subject,c.excerpt||'','Read: '+article,'Unsubscribe: '+unsubscribe].join(String.fromCharCode(10,10));
     const result=await deadline(sendEmail({to:s.email,subject,html,text}),12000);
     if(!result?.id||result.local)throw Error('Provider acceptance unconfirmed');
     await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:{status:'sent',sentAt:new Date(),providerMessageId:result.id,lastError:''}});
    }catch(e){await NewsletterDelivery.updateOne({_id:d._id,status:'sending'},{$set:{status:'uncertain',lastError:'Provider acceptance unconfirmed. Do not automatically resend.'}}).catch(()=>{});console.warn('newsletter.delivery_unconfirmed',{campaign:String(c._id),delivery:String(d._id),kind:e.name});}
    await new Promise(resolve=>setTimeout(resolve,650));
   }
   res.json(await summarize(c._id));
  }catch(e){next(e)}
 });
}
