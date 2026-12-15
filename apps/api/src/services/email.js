import nodemailer from 'nodemailer';
import {env} from '../config/env.js';
import {emailTransport,classifyResend,classifySmtp} from './email-policy.js';

export const getEmailTransport=()=>emailTransport(env);
export class EmailDeliveryError extends Error{
 constructor(provider,failure){
  super(failure.outcome==='rejected'?'Email provider rejected the request.':'Email acceptance was not confirmed.');
  this.name='EmailDeliveryError';this.status=503;this.code=failure.code;this.provider=provider;this.outcome=failure.outcome;this.retryable=failure.retryable;this.upstreamStatus=failure.upstreamStatus;
 }
}
function fail(provider,failure){
 const error=new EmailDeliveryError(provider,failure);
 console.warn('email.provider_failure',{provider,code:error.code,outcome:error.outcome,upstreamStatus:error.upstreamStatus??null});
 throw error;
}
export async function sendEmail({to,subject,html,text,idempotencyKey}){
 const transport=getEmailTransport(),provider=transport.selected;
 if(!transport.configured){
  if(env.NODE_ENV!=='production'&&provider==='none')return {id:'local-'+Date.now(),local:true};
  return fail(provider,{code:'EMAIL_NOT_CONFIGURED',outcome:'rejected',retryable:true});
 }
 if(provider==='resend'){
  let response;
  try{
   response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+env.RESEND_API_KEY.trim(),'Content-Type':'application/json',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},body:JSON.stringify({from:env.EMAIL_FROM.trim(),to:[to],subject,html,text})});
  }catch(error){return fail(provider,{code:error.name==='TimeoutError'||error.name==='AbortError'?'RESEND_TIMEOUT':'RESEND_NETWORK_ERROR',outcome:'uncertain',retryable:false});}
  if(!response.ok){await response.body?.cancel().catch(()=>{});return fail(provider,classifyResend(response.status));}
  const data=await response.json().catch(()=>null);
  if(typeof data?.id!=='string'||!data.id)return fail(provider,{code:'RESEND_ACCEPTANCE_UNCONFIRMED',outcome:'uncertain',retryable:false});
  return {id:data.id,provider};
 }
 const transporter=nodemailer.createTransport({host:env.SMTP_HOST,port:env.SMTP_PORT,secure:env.SMTP_PORT===465,requireTLS:env.SMTP_PORT!==465,connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS}});
 try{
  const result=await transporter.sendMail({from:env.EMAIL_FROM||env.SMTP_USER,to,subject,html,text});
  if(!result.messageId||!result.accepted?.length)return fail(provider,{code:'SMTP_ACCEPTANCE_UNCONFIRMED',outcome:'uncertain',retryable:false});
  return {id:result.messageId,provider};
 }catch(error){if(error instanceof EmailDeliveryError)throw error;return fail(provider,classifySmtp(error));}
 finally{transporter.close();}
}
export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
