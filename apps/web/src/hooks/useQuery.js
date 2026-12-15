import {useEffect,useState,useCallback} from 'react';
import {apiRequest} from '../lib/api.js';
export default function useQuery(path,{enabled=true}={}){
 const [state,setState]=useState({path:null,data:null,error:'',loading:true});
 const [version,setVersion]=useState(0);
 const refresh=useCallback(()=>setVersion(v=>v+1),[]);
 useEffect(()=>{
  if(!enabled||!path)return;
  const controller=new AbortController();
  setState({path,data:null,error:'',loading:true});
  apiRequest(path,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setState({path,data,error:'',loading:false})}).catch(e=>{if(!controller.signal.aborted)setState({path,data:null,error:e.message,loading:false})});
  return()=>controller.abort();
 },[path,enabled,version]);
 return {...(enabled&&state.path===path?state:{data:null,error:'',loading:enabled}),refresh};
}
