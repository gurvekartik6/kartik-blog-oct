import {useEffect,useRef} from 'react';
import {useLocation} from 'react-router-dom';
import {apiRequest} from '../lib/api.js';
const allowed=route=>/^\/(?:about|blog(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?|journey|contact)?$/.test(route);
const permitted=()=>navigator.doNotTrack!=='1'&&navigator.globalPrivacyControl!==true;
function report(path,metric,value){if(!permitted()||!allowed(path))return;apiRequest('/api/analytics/event',{method:'POST',credentials:'omit',body:JSON.stringify({path,metric,value}),keepalive:true,timeoutMs:5000}).catch(()=>{});}
export default function PublicAnalytics(){
  const {pathname}=useLocation();const last=useRef(null);
  useEffect(()=>{if(last.current!==pathname){last.current=pathname;report(pathname,'pageview',1);}},[pathname]);
  useEffect(()=>{
    if(!permitted()||!allowed(window.location.pathname)||!window.PerformanceObserver)return;
    const path=window.location.pathname;let lcp=null,cls=0,done=false,windowStart=0,lastShift=0,session=0;const observers=[];
    const observe=(type,callback)=>{try{const observer=new PerformanceObserver(list=>callback(list.getEntries()));observer.observe({type,buffered:true});observers.push({observer,type,callback});}catch{}};
    observe('largest-contentful-paint',entries=>{for(const entry of entries)lcp=entry.startTime;});
    observe('layout-shift',entries=>{for(const entry of entries){if(entry.hadRecentInput)continue;if(entry.startTime-lastShift>1000||entry.startTime-windowStart>5000){session=0;windowStart=entry.startTime;}session+=entry.value;lastShift=entry.startTime;cls=Math.max(cls,session);}});
    const nav=performance.getEntriesByType('navigation')[0];if(nav?.responseStart>0)report(path,'ttfb',Math.min(60000,nav.responseStart));
    const flush=()=>{if(done)return;done=true;for(const {observer,callback} of observers){callback(observer.takeRecords());observer.disconnect();}if(lcp!==null)report(path,'lcp',Math.min(lcp,60000));report(path,'cls',Math.min(cls,10));};
    const hide=()=>{if(document.visibilityState==='hidden')flush();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',flush);
    return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',flush);for(const {observer} of observers)observer.disconnect();};
  },[]);
  return null;
}
