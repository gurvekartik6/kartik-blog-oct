const API_BASE = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : 'https://kartik-blog-oct.onrender.com')).replace(/\/+$/, '');
const cache = new Map();
const CACHE_TTL = 30000;
export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const cacheable = method === 'GET' && /^\/api\/(site$|pages\/|posts\?|categories$)/.test(path);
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
        headers:{...(options.body && !isFormData ? {'Content-Type':'application/json'} : {}),...(options.headers || {})}
      });
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) { const error = new Error(data?.error || 'Request failed ('+response.status+')');error.status=response.status;throw error; }
      if (response.status !== 204 && data === null) throw new Error('Server returned an invalid response.');
      if (cacheable) { if(cache.size >= 100) cache.delete(cache.keys().next().value); cache.set(path,{data,expires:Date.now()+CACHE_TTL}); }
      if (method !== 'GET') cache.clear();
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
