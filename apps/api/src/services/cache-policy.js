export function cacheGroup(path){
 if(path==='/api/site')return 'site';
 if(/^\/api\/pages\/[a-z0-9-]+$/.test(path))return 'pages';
 if(path==='/api/posts'||path==='/api/categories')return 'articles';
 if(/^\/api\/series(?:\/[a-z0-9-]+)?$/.test(path))return 'series';
 return null;
}
export function affectedCacheGroups(path){
 if(path==='/api/admin/settings')return ['site'];
 if(/^\/api\/admin\/pages\//.test(path))return ['pages'];
 if(/^\/api\/admin\/(?:posts|series)(?:\/|$)/.test(path))return ['articles','series'];
 if(/^\/api\/posts\/[^/]+\/like$/.test(path))return ['articles'];
 return [];
}
