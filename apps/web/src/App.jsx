import {lazy,Suspense,useEffect} from 'react';
import {Route,Routes,useLocation} from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import PublicDataStatus from './components/PublicDataStatus.jsx';
const Admin=lazy(()=>import('./Admin.jsx'));
const PublicLayout=lazy(()=>import('./layouts/PublicLayout.jsx'));
export default function App(){
 const location=useLocation();
 useEffect(()=>{if(!location.hash)window.scrollTo({top:0,behavior:'auto'})},[location.pathname,location.hash]);
 return <ErrorBoundary resetKey={location.pathname}><Suspense fallback={<PublicDataStatus/>}><Routes>
 <Route path="/admin/*" element={<div className="app-shell admin-route"><Admin/></div>}/>
 <Route path="*" element={<PublicLayout/>}/>
 </Routes></Suspense></ErrorBoundary>;
}
