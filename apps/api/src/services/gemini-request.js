import {setTimeout as delay} from 'node:timers/promises';

export class GeminiProviderError extends Error {
  constructor(status,code,message,upstreamStatus,providerStatus){
    super(message);this.name='GeminiProviderError';this.status=status;this.code=code;this.upstreamStatus=upstreamStatus;this.providerStatus=providerStatus;
  }
}
export function normalizeGeminiModel(value){
  const model=String(value||'').trim().replace(/^models\//,'');
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(model))throw new GeminiProviderError(503,'AI_MODEL_CONFIG','The AI model is not configured correctly.');
  return model;
}
export function classifyGeminiFailure(status,payload){
  const providerStatus=typeof payload?.error?.status==='string'&&/^[A-Z_]{1,60}$/.test(payload.error.status)?payload.error.status:undefined;
  const reasons=Array.isArray(payload?.error?.details)?payload.error.details.map(item=>item?.reason):[];
  const invalidKey=reasons.some(reason=>['API_KEY_INVALID','API_KEY_SERVICE_BLOCKED','API_KEY_HTTP_REFERRER_BLOCKED','API_KEY_IP_ADDRESS_BLOCKED','API_KEY_EXPIRED'].includes(reason));
  if(invalidKey||status===401||status===403)return new GeminiProviderError(503,'AI_PROVIDER_ACCESS','The AI service is not authorized. Please contact the site administrator.',status,providerStatus);
  if(status===404)return new GeminiProviderError(503,'AI_MODEL_UNAVAILABLE','The configured AI model is unavailable. Please contact the site administrator.',status,providerStatus);
  if(status===429)return new GeminiProviderError(503,'AI_RATE_LIMITED','The AI service has reached its request limit. Please try again later.',status,providerStatus);
  if(status===400)return new GeminiProviderError(502,'AI_PROVIDER_BAD_REQUEST','The AI service rejected the request. Please contact the site administrator.',status,providerStatus);
  if(status===408||status===504)return new GeminiProviderError(504,'AI_PROVIDER_TIMEOUT','The AI service took too long to respond. Please try again.',status,providerStatus);
  if(status>=500)return new GeminiProviderError(503,'AI_PROVIDER_UNAVAILABLE','The AI service is temporarily unavailable. Please try again shortly.',status,providerStatus);
  return new GeminiProviderError(502,'AI_PROVIDER_ERROR','The AI service could not respond. Please try again later.',status,providerStatus);
}
export async function requestGemini({model,apiKey,body,streaming=false,signal,fetchImpl=fetch,retryDelayMs=500}){
  const normalized=normalizeGeminiModel(model);
  const requestBody=normalized==='gemini-3.8-flash'?{...body,generationConfig:{...body.generationConfig,thinkingConfig:{thinkingLevel:'LOW'}}}:body;
  const method=streaming?'streamGenerateContent?alt=sse':'generateContent';
  const url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(normalized)+':'+method;
  const deadline=AbortSignal.timeout(45000);
  const requestSignal=signal?AbortSignal.any([signal,deadline]):deadline;
  for(let attempt=0;attempt<2;attempt++){
    let response;
    try{
      response=await fetchImpl(url,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':apiKey},body:JSON.stringify(requestBody),signal:requestSignal});
    }catch(error){
      if(requestSignal.aborted){
        if(signal?.aborted)throw error;
        throw new GeminiProviderError(504,'AI_PROVIDER_TIMEOUT','The AI service took too long to respond. Please try again.');
      }
      if(attempt===0){await delay(retryDelayMs,undefined,{signal:requestSignal}).catch(()=>{});if(!requestSignal.aborted)continue;throw new GeminiProviderError(504,'AI_PROVIDER_TIMEOUT','The AI service took too long to respond. Please try again.');}
      throw new GeminiProviderError(503,'AI_PROVIDER_NETWORK','The AI service could not be reached. Please try again shortly.');
    }
    if(response.ok)return response;
    const payload=await response.json().catch(()=>null);
    const failure=classifyGeminiFailure(response.status,payload);
    if(attempt===0&&[500,502,503,504].includes(response.status)&&!requestSignal.aborted){
      await delay(retryDelayMs,undefined,{signal:requestSignal}).catch(()=>{});
      if(requestSignal.aborted)throw new GeminiProviderError(504,'AI_PROVIDER_TIMEOUT','The AI service took too long to respond. Please try again.');
      continue;
    }
    throw failure;
  }
}
