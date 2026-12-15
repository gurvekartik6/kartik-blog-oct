import mongoose from 'mongoose';
import {z} from 'zod';
import {env} from '../config/env.js';
import {getEmailTransport} from './email.js';
import {Post,Series,ContactMessage,AiUsage,AppError} from '../models/index.js';
const id=value=>typeof value==='string'&&/^[a-f0-9]{24}$/i.test(value);
const seriesInput=z.object({slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),title:z.string().trim().min(1).max(180),publicDescription:z.string().trim().max(1000),order:z.number().int().min(1).max(1000)});
export function registerAdminWorkspace(app,requireAdmin,writeLimiter,audit){
 app.patch('/api/admin/contact-messages/:id',requireAdmin,writeLimiter,async(req,res,next)=>{
  try{
   if(!id(req.params.id)||!['new','read','archived'].includes(req.body?.status))return res.status(400).json({error:'Invalid message or status.'});
   const item=await ContactMessage.findByIdAndUpdate(req.params.id,{$set:{status:req.body.status}},{new:true}).lean();
   if(!item)return res.status(404).json({error:'Message not found.'});
   await audit(req,'contact.status','ContactMessage',item._id);res.json({item});
  }catch(e){next(e)}
 });
 app.get('/api/admin/series',requireAdmin,async(req,res,next)=>{
  try{const items=await Series.find().sort({order:1,slug:1}).limit(100).lean();res.json({items});}catch(e){next(e)}
 });
 app.post('/api/admin/series',requireAdmin,writeLimiter,async(req,res,next)=>{
  try{const data=seriesInput.safeParse(req.body);if(!data.success)return res.status(400).json({error:'Enter a valid title, slug, description and order.'});const item=await Series.create({...data.data,description:data.data.publicDescription,plannedArticles:0,curriculum:[]});await audit(req,'series.create','Series',item._id);res.status(201).json({item});}catch(e){if(e.code===11000)return res.status(409).json({error:'Series slug already exists.'});next(e)}
 });
 app.put('/api/admin/series/:id',requireAdmin,writeLimiter,async(req,res,next)=>{
  try{const data=seriesInput.safeParse(req.body);if(!id(req.params.id)||!data.success)return res.status(400).json({error:'Invalid series details.'});const {slug,...changes}=data.data;const item=await Series.findOneAndUpdate({_id:req.params.id,slug},{$set:changes},{new:true,runValidators:true});if(!item)return res.status(409).json({error:'Series not found or its immutable slug changed.'});await audit(req,'series.update','Series',item._id);res.json({item});}catch(e){next(e)}
 });
 app.get('/api/admin/series/:slug/posts',requireAdmin,async(req,res,next)=>{
  try{const series=await Series.findOne({slug:req.params.slug}).select('slug').lean();if(!series)return res.status(404).json({error:'Series not found.'});const items=await Post.find({seriesSlug:series.slug}).sort({seriesOrder:1,_id:1}).limit(100).select('title slug seriesOrder status').lean();res.json({items});}catch(e){next(e)}
 });
 app.patch('/api/admin/series/:slug/posts',requireAdmin,writeLimiter,async(req,res,next)=>{
  try{
   const {postId,order,remove}=req.body||{};
   if(!id(postId)||(!remove&&(!Number.isInteger(order)||order<1||order>100)))return res.status(400).json({error:'Choose an article and order from 1 to 100.'});
   if(!await Series.exists({slug:req.params.slug}))return res.status(404).json({error:'Series not found.'});
   const filter={_id:postId,...(remove?{seriesSlug:req.params.slug}:{})};
   const update=remove?{$set:{seriesSlug:''},$unset:{seriesOrder:1}}:{$set:{seriesSlug:req.params.slug,seriesOrder:order}};
   const item=await Post.findOneAndUpdate(filter,update,{new:true,runValidators:true}).select('title slug seriesSlug seriesOrder').lean();
   if(!item)return res.status(404).json({error:'Article not found.'});await audit(req,'series.article.update','Post',item._id);res.json({item});
  }catch(e){next(e)}
 });
 app.get('/api/admin/seo-health',requireAdmin,async(req,res,next)=>{
  try{
   const filter={status:'published',publishedAt:{$lte:new Date()}};
   const [posts,total]=await Promise.all([Post.find(filter).sort({_id:1}).limit(500).select('title slug excerpt seo coverImage coverAlt content').lean(),Post.countDocuments(filter)]);
   const slugs=new Set(posts.map(p=>p.slug));
   const items=posts.map(p=>{
    const issues=[];if(!p.seo?.title)issues.push('Missing SEO title');if(!p.seo?.description)issues.push('Missing SEO description');if(!p.excerpt)issues.push('Missing excerpt');if(p.coverImage&&!p.coverAlt)issues.push('Missing cover alt text');
    const html=typeof p.content==='string'?p.content:'';
    for(const match of html.matchAll(/href=["']([^"']+)["']/gi)){
     try{const u=new URL(match[1],env.CLIENT_URL),origin=new URL(env.CLIENT_URL);if(u.hostname.replace(/^www\./,'')!==origin.hostname.replace(/^www\./,''))continue;const slug=u.pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1];if(total<=500&&slug&&!slugs.has(slug))issues.push('Missing internal article: '+slug);}catch{}
    }
    return {id:p._id,title:p.title,slug:p.slug,issues:[...new Set(issues)].slice(0,20)};
   }).filter(p=>p.issues.length);
   res.json({scanned:posts.length,total,items,externalLinksChecked:false});
  }catch(e){next(e)}
 });
 app.get('/api/admin/system-health',requireAdmin,async(req,res,next)=>{
  try{
   const started=Date.now();let database='unavailable';
   try{if(mongoose.connection.readyState===1){await mongoose.connection.db.command({ping:1},{timeoutMS:3000});database='connected'}}catch{}
   const [ai,errors]=await Promise.all([AiUsage.aggregate([{$match:{createdAt:{$gte:new Date(Date.now()-7*86400000)}}},{$group:{_id:{model:'$model',status:'$status'},requests:{$sum:1},inputTokens:{$sum:'$inputTokens'},outputTokens:{$sum:'$outputTokens'},meanMs:{$avg:'$elapsedMs'}}}]),AppError.find().sort({createdAt:-1}).limit(20).select('route status kind createdAt').lean()]);
   res.json({api:'responding',database,databaseCheckMs:Date.now()-started,uptimeSeconds:Math.floor(process.uptime()),email:getEmailTransport().configured?getEmailTransport().selected.toUpperCase()+' configured':'Not configured',emailTransport:getEmailTransport(),aiConfigured:Boolean(env.GEMINI_API_KEY),model:env.GEMINI_MODEL,ai,errors});
  }catch(e){next(e)}
 });
}
