import {RefreshCw} from 'lucide-react';
export default function PublicDataStatus({error}){
 return <main className="container page-main"><section className="publication-state" role={error?'alert':'status'}>{error?<><h2>Content is temporarily unavailable.</h2><p>{error}</p><button className="button button-quiet" onClick={()=>window.location.reload()}><RefreshCw size={16}/> Try again</button></>:<><span className="publication-spinner"/><p>Loading content…</p></>}</section></main>;
}
