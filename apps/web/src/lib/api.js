const API_BASE = import.meta.env.VITE_API_PROXY === 'true' && typeof window !== 'undefined' && window.location.hostname === 'www.kartik-gurve.blog' ? '/backend' : (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : 'https://kartik-blog-oct.onrender.com')).replace(/\/+$/, '');
const cache = new Map();
const CACHE_TTL = 30000;
let cacheVersion=0;
export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const cacheable = method === 'GET' && /^\/api\/(site$|pages\/|posts\?|categories$|series(?:\/|$))/.test(path);
  const version=cacheVersion;
  const saved = cache.get(path);
  if (cacheable && saved && saved.expires > Date.now() && !options.signal?.aborted) return saved.data;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const timeout = options.timeoutMs || (path === '/api/assistant' ? 45000 : 18000);
  for (let attempt = 0; attempt < (method === 'GET' ? 2 : 1); attempt++) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    options.signal?.addEventListener('abort',cancel,{once:true});
    if(options.signal?.aborted) controller.abort();
    const timer = setTimeout(cancel,timeout);
    try {
      const response = await fetch(API_BASE + path, {
        ...options, signal:controller.signal, credentials:options.credentials || 'include',
        headers:{...(method!=='GET' && path.startsWith('/api/admin')?{'X-Blog-Request':'1'}:{}),...(options.body && !isFormData ? {'Content-Type':'application/json'} : {}),...(options.headers || {})}
      });
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) { const error = new Error(data?.error || 'Request failed ('+response.status+')');error.status=response.status;throw error; }
      if (response.status !== 204 && data === null) throw new Error('Server returned an invalid response.');
      if (cacheable&&version===cacheVersion) { if(cache.size >= 100) cache.delete(cache.keys().next().value); cache.set(path,{data,expires:Date.now()+CACHE_TTL}); }
      if(method!=='GET'&&(/^\/api\/admin\/(?:posts|pages|series|settings)(?:\/|$)/.test(path)||/^\/api\/posts\/[^/]+\/like$/.test(path))){cacheVersion++;cache.clear();}
      return data;
    } catch(error) {
      if (options.signal?.aborted) throw error;
      if (method !== 'GET' || attempt === 1 || (error.status && error.status < 500)) {
        if(controller.signal.aborted) throw new Error('Request timed out. Please try again.');
        throw error;
      }
    } finally {clearTimeout(timer);options.signal?.removeEventListener('abort',cancel);}
    await new Promise(resolve => setTimeout(resolve,350));
  }
}

export async function streamAssistant(payload,onDelta,signal) {
  const controller=new AbortController();const stop=()=>controller.abort();signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();const timeout=setTimeout(stop,75000);
  try{
    const response=await fetch(API_BASE+'/api/assistant',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify(payload),signal:controller.signal});
    if(!response.ok||!response.headers.get('content-type')?.includes('application/x-ndjson')){
      const data=await response.json().catch(()=>null);
      if(!response.ok){const error=new Error(data?.error||'AI request failed');error.status=response.status;error.code=data?.code;error.promptsUsed=data?.promptsUsed;throw error;}
      if(!data?.answer)throw new Error('Invalid AI response');onDelta(data.answer);return data;
    }
    const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='',result;
    const accept=line=>{if(!line.trim())return;const event=JSON.parse(line);if(event.type==='delta')onDelta(event.text);else if(event.type==='done')result=event;else if(event.type==='error'){const error=new Error(event.message);error.promptsUsed=event.promptsUsed;throw error;}};
    try {for(;;){const {value,done}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});const lines=buffer.split('\n');buffer=lines.pop();for(const line of lines)accept(line);if(done)break;}if(buffer.trim())accept(buffer);}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
    if(!result)throw new Error('AI response was interrupted. Please try again.');return result;
  }catch(error){if(signal?.aborted)throw new DOMException('Generation stopped','AbortError');if(controller.signal.aborted)throw new Error('AI request timed out. Please try again.');throw error;}finally{clearTimeout(timeout);signal?.removeEventListener('abort',stop);}
}
