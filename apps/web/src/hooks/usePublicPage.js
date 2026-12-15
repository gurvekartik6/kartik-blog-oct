import useQuery from './useQuery.js';
export default function usePublicPage(key){
 const q=useQuery('/api/pages/'+encodeURIComponent(key));
 return {page:q.data?.page||null,error:q.error||(!q.loading&&!q.data?.page?'This page is not available.':''),loading:q.loading,retry:q.refresh};
}
