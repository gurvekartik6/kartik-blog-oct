import express from 'express';
import rateLimit from 'express-rate-limit';
import {env} from '../config/env.js';
import {NewsletterDelivery,Subscriber} from '../models/index.js';
import {verifyWebhook} from '../services/webhook-signature.js';
const acceptedEvents=new Set(['email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.suppressed','email.failed']);
const terminal=['bounced','complained','suppressed'];
export function registerResendWebhook(app){
 app.post('/api/webhooks/resend',rateLimit({windowMs:60000,limit:120,standardHeaders:true,legacyHeaders:false}),express.raw({type:'application/json',limit:'128kb'}),async(req,res,next)=>{
  if(!env.RESEND_WEBHOOK_SECRET)return res.sendStatus(503);
  if(!verifyWebhook({body:req.body,id:req.get('svix-id'),timestamp:req.get('svix-timestamp'),signature:req.get('svix-signature'),secret:env.RESEND_WEBHOOK_SECRET}))return res.sendStatus(400);
  let event;try{event=JSON.parse(req.body.toString('utf8'))}catch{return res.sendStatus(400)}
  if(!acceptedEvents.has(event?.type))return res.sendStatus(204);
  const emailId=event.data?.email_id,eventAt=new Date(event.created_at),kind=event.type.slice(6);
  if(typeof emailId!=='string'||emailId.length>200||!Number.isFinite(eventAt.getTime()))return res.sendStatus(400);
  try{
   const row=await NewsletterDelivery.findOne({provider:'resend',providerMessageId:emailId}).select('subscriber email providerEvent providerEventAt sentAt').lean();
   if(!row)return res.sendStatus(204);
   const recipientMatches=Array.isArray(event.data?.to)&&event.data.to.some(value=>typeof value==='string'&&value.toLowerCase()===row.email);
   if(!recipientMatches)return res.sendStatus(204);
   const suppress=terminal.includes(kind);
   const filter={_id:row._id,$and:[{$or:[{providerEventAt:{$exists:false}},{providerEventAt:{$lte:eventAt}}]},...(suppress?[]:[{providerEvent:{$nin:terminal}}])]};
   await NewsletterDelivery.updateOne(filter,{$set:{providerEvent:kind,providerEventAt:eventAt,providerCheckedAt:new Date()}});
   if(suppress)await Subscriber.updateOne({_id:row.subscriber,email:row.email,status:'confirmed',confirmedAt:{$lte:row.sentAt||eventAt}},{$set:{status:'suppressed'}});
   return res.sendStatus(204);
  }catch(e){next(e)}
 });
}
