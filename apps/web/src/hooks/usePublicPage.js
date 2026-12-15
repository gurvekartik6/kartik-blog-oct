import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api.js';

export default function usePublicPage(key){
 const [state,setState]=useState({page:null,error:'',loading:true});
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setState({page:null,error:'',loading:true});
  apiRequest('/api/pages/'+encodeURIComponent(key),{signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted)setState({page:result.page||null,error:result.page?'':'This page is not available.',loading:false})})
   .catch(error=>{if(!controller.signal.aborted)setState({page:null,error:error.message,loading:false})});
  return ()=>controller.abort();
 },[key,attempt]);
 return {...state,retry:()=>setAttempt(n=>n+1)};
}
