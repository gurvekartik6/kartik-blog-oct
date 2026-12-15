// Pure transport and failure policy. No credentials or provider messages are returned.
export function emailTransport(config){
 const mode=config.EMAIL_PROVIDER||'auto';
 const resend=Boolean(config.RESEND_API_KEY?.trim()&&config.EMAIL_FROM?.trim());
 const smtp=Boolean(config.SMTP_HOST?.trim()&&config.SMTP_USER?.trim()&&config.SMTP_PASS?.trim());
 const selected=mode==='auto'?(resend?'resend':smtp?'smtp':'none'):mode;
 return {mode,selected,configured:selected==='resend'?resend:selected==='smtp'?smtp:false,resendConfigured:resend,smtpConfigured:smtp};
}
const rejection=(code,upstreamStatus,retryable=true)=>({code,outcome:'rejected',upstreamStatus,retryable});
const uncertain=(code,upstreamStatus)=>({code,outcome:'uncertain',upstreamStatus,retryable:false});
export function classifyResend(status){
 switch(status){
  case 400:case 422:return rejection('RESEND_INVALID_REQUEST',status,false);
  case 401:return rejection('RESEND_AUTH_FAILED',status);
  case 403:return rejection('RESEND_FORBIDDEN',status);
  case 429:return rejection('RESEND_RATE_LIMITED',status);
  case 409:return uncertain('RESEND_IDEMPOTENCY_CONFLICT',status);
  default:return uncertain('RESEND_RESPONSE_UNCONFIRMED',Number.isInteger(status)?status:undefined);
 }
}
export function classifySmtp(error){
 const code=error?.code, status=Number.isInteger(error?.responseCode)?error.responseCode:undefined;
 if(code==='EAUTH')return rejection('SMTP_AUTH_FAILED',status);
 if(code==='EENVELOPE'&&status>=400&&status<=599)return rejection('SMTP_ENVELOPE_REJECTED',status,status<500);
 if(code==='ETIMEDOUT')return uncertain('SMTP_TIMEOUT',status);
 if(['ECONNECTION','ECONNREFUSED','ENOTFOUND','EAI_AGAIN','ESOCKET'].includes(code))return uncertain('SMTP_CONNECTION_FAILED',status);
 return uncertain('SMTP_RESPONSE_UNCONFIRMED',status);
}
export function recoveryFilter(campaign){
 return {campaign,status:'rejected',retryable:true,attempts:{$lt:3},$or:[{providerMessageId:{$exists:false}},{providerMessageId:null},{providerMessageId:''}]};
}
