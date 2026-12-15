import useQuery from './useQuery.js';
export default function useSiteData(includePosts=true){
 const site=useQuery('/api/site'),posts=useQuery('/api/posts?limit=6',{enabled:includePosts});
 return {settings:site.data?.settings||{},posts:posts.data?.items||[],loading:site.loading||posts.loading,error:site.error||posts.error?'Some content could not be loaded. Please retry.':'',retry:()=>{site.refresh();if(includePosts)posts.refresh()}};
}
