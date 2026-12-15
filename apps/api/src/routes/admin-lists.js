import {Subscriber,ContactMessage,NewsletterCampaign} from '../models/index.js';
export function listParams(query){
 const page=Math.min(10000,Math.max(1,Math.trunc(Number(query.page)||1)));
 const limit=Math.min(100,Math.max(1,Math.trunc(Number(query.limit)||25)));
 const q=typeof query.q==='string'?query.q.trim().slice(0,100):'';
 return {page,limit,q,skip:(page-1)*limit};
}
const escape=value=>Array.from(value,ch=>'\\^$.*+?()[]{}|'.includes(ch)?'\\'+ch:ch).join('');
export function registerAdminLists(app,requireAdmin){
 const list=(path,Model,fields,filterFor,populate)=>app.get(path,requireAdmin,async(req,res,next)=>{
  try{
   const {page,limit,q,skip}=listParams(req.query),filter=filterFor(req.query,q);
   let cursor=Model.find(filter).select(fields).sort({createdAt:-1,_id:-1}).skip(skip).limit(limit);
   if(populate)cursor=cursor.populate(populate,'title slug');
   const [items,total]=await Promise.all([cursor.lean(),Model.countDocuments(filter)]);
   res.json({items,total,page,limit,hasMore:page*limit<total});
  }catch(error){next(error)}
 });
 list('/api/admin/subscribers',Subscriber,'email status consentAt confirmedAt unsubscribedAt createdAt',(_query,q)=>q?{email:{$regex:escape(q),$options:'i'}}:{});
 list('/api/admin/contact-messages',ContactMessage,'name email subject message status createdAt',(query,q)=>{
  const filter={};if(['new','read','archived'].includes(query.status))filter.status=query.status;
  if(q)filter.$or=['name','email','subject'].map(key=>({[key]:{$regex:escape(q),$options:'i'}}));
  return filter;
 });
 list('/api/admin/campaigns',NewsletterCampaign,'post mode snapshotReady subject status scheduledAt recipientCount sentCount failedCount createdAt startedAt completedAt',()=>({}),'post');
}
