import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {seriesDescription} from '../src/lib/seriesCopy.js';
const ORIGIN='https://www.kartik-gurve.blog';
const API=(process.env.VITE_API_URL||'https://kartik-blog-oct.onrender.com').replace(/\/+$/,'');
export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=value=>String(value??'').replace(/<\/(?:p|h[1-6]|li|pre|blockquote)>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
export function renderArticle(shell,post,slug){
  const fallback=ORIGIN+'/blog/'+encodeURIComponent(slug), url=typeof post.seo?.canonicalUrl==='string'&&/^https:\/\//i.test(post.seo.canonicalUrl)?post.seo.canonicalUrl:fallback, title=post.seo?.title||post.title, description=post.seo?.description||post.excerpt||'Technical article by Kartik Gurve';
  const text=escapeHtml(plain(post.content)).replace(/\n/g,'<br>');
  const json=JSON.stringify([{'@context':'https://schema.org','@type':'BlogPosting',headline:post.title,description,datePublished:post.publishedAt,dateModified:post.updatedAt||post.publishedAt,author:{'@type':'Person',name:'Kartik Gurve',url:ORIGIN+'/about'},mainEntityOfPage:url},{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:ORIGIN},{'@type':'ListItem',position:2,name:'Writing',item:ORIGIN+'/blog'},{'@type':'ListItem',position:3,name:post.title,item:url}]}]).replace(/</g,'\\u003c');
  const image=post.seo?.ogImage||post.coverImage;
  const imageMeta=typeof image==='string'&&/^https:\/\//i.test(image)?'<meta property="og:image" content="'+escapeHtml(image)+'"><meta name="twitter:image" content="'+escapeHtml(image)+'">':'';
  const meta='<link rel="canonical" href="'+escapeHtml(url)+'"><meta property="og:title" content="'+escapeHtml(title)+'"><meta property="og:description" content="'+escapeHtml(description)+'"><meta property="og:type" content="article"><meta property="og:url" content="'+escapeHtml(url)+'"><meta name="twitter:card" content="'+(imageMeta?'summary_large_image':'summary')+'"><meta name="twitter:title" content="'+escapeHtml(title)+'"><meta name="twitter:description" content="'+escapeHtml(description)+'">'+imageMeta+'<script id="server-structured-data" type="application/ld+json">'+json+'</script>';
  return shell.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escapeHtml(title)+' · Developer Blog</title>').replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+escapeHtml(description)+'">').replace('</head>',()=>meta+'</head>').replace('<div id="root"></div>',()=>'<div id="root"><main class="container article-main"><a href="/blog">All writing</a><article><h1>'+escapeHtml(post.title)+'</h1><p>'+escapeHtml(post.excerpt)+'</p><div class="article-content">'+text+'</div></article><a href="/blog">More articles</a></main></div>');
}
export default async function handler(req,res){
  const slug=req.query?.slug, page=req.query?.page, series=req.query?.series;
  const seriesPage=typeof series==='string'&&series.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(series);
  const publicPage=['home','about','blog','journey','contact'].includes(page);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
  if(!publicPage&&!seriesPage&&(typeof slug!=='string'||slug.length>200||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)))return res.status(404).send('Article not found.');
  let shell;
  try{shell=await readFile(path.join(process.cwd(),'dist/index.html'),'utf8');}catch{
    try{const response=await fetch(ORIGIN+'/index.html',{signal:AbortSignal.timeout(4000)});if(response.ok)shell=await response.text();}catch{}
  }
  if(!shell||!shell.includes('<div id="root"></div>'))return res.status(503).send('Website temporarily unavailable.');
  try{
    if(seriesPage){const response=await fetch(API+'/api/series'+(series==='all'?'':'/'+encodeURIComponent(series)),{signal:AbortSignal.timeout(10000)});if(response.status===404)return res.status(404).send('Article series not found.');if(!response.ok)throw Error('Series unavailable');const data=await response.json();res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','public, max-age=0, s-maxage=60');return res.status(200).send(renderSeries(shell,series,data));}
    if(publicPage){const get=async p=>{const response=await fetch(API+p,{signal:AbortSignal.timeout(10000),headers:{accept:'application/json'}});if(!response.ok)throw Error('API unavailable');return response.json();};const [site,data,listing]=await Promise.all([get('/api/site'),page==='home'?Promise.resolve(null):get('/api/pages/'+page),['home','blog'].includes(page)?get('/api/posts?limit=12'):Promise.resolve(null)]);res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','public, max-age=0, s-maxage=60');return res.status(200).send(renderPublicPage(shell,page,site.settings||{},data?.page,listing?.items||[]));}
    const response=await fetch(API+'/api/posts/'+encodeURIComponent(slug),{signal:AbortSignal.timeout(12000),headers:{accept:'application/json'}});
    res.setHeader('Content-Type','text/html; charset=utf-8');
    if(response.status===404){res.setHeader('Cache-Control','no-store');return res.status(404).send(shell.replace('</head>','<meta name="robots" content="noindex"></head>').replace('<div id="root"></div>','<div id="root"><main><h1>Article not found</h1><a href="/blog">Return to writing</a></main></div>'));}
    if(!response.ok)throw new Error('API unavailable');
    const {post}=await response.json();if(!post||typeof post.title!=='string')throw new Error('Invalid API response');
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=60');
    return res.status(200).send(renderArticle(shell,post,slug));
  }catch{res.setHeader('Cache-Control','no-store');res.setHeader('Retry-After','30');return res.status(503).send(shell);}
}

export function renderPublicPage(shell,page,settings,data,posts){
  const url=ORIGIN+(page==='home'?'':'/'+page),content=data?.content||{},title=data?.seo?.title||data?.title||(page==='home'?settings.siteName||'Developer Blog':page),description=data?.seo?.description||content.intro||content.description||settings.homeSubtitle||'Technical writing and engineering notes';
  const schema=JSON.stringify({'@context':'https://schema.org','@type':page==='home'?'WebSite':page==='about'?'AboutPage':page==='contact'?'ContactPage':page==='blog'?'CollectionPage':'WebPage',name:title,description,url}).replace(/</g,'\\u003c');
  const fields=page==='home'?[settings.homeTitle,settings.homeSubtitle,settings.introText]:[content.headline,content.intro,content.description,content.heading,content.body];
  const links=posts.map(post=>'<li><a href="/blog/'+encodeURIComponent(post.slug)+'">'+escapeHtml(post.title)+'</a><p>'+escapeHtml(post.excerpt)+'</p></li>').join('');
  const meta='<link rel="canonical" href="'+escapeHtml(url)+'"><meta property="og:title" content="'+escapeHtml(title)+'"><meta property="og:description" content="'+escapeHtml(description)+'"><meta property="og:type" content="website"><meta property="og:url" content="'+escapeHtml(url)+'"><meta name="twitter:card" content="summary"><script id="server-structured-data" type="application/ld+json">'+schema+'</script>';
  return shell.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escapeHtml(title)+'</title>').replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+escapeHtml(description)+'">').replace('</head>',()=>meta+'</head>').replace('<div id="root"></div>',()=>'<div id="root"><main class="container page-main"><nav><a href="/">Home</a> · <a href="/blog">Writing</a> · <a href="/series">Series</a> · <a href="/about">About</a> · <a href="/journey">Journey</a> · <a href="/contact">Contact</a></nav><h1>'+escapeHtml(title)+'</h1>'+fields.filter(v=>typeof v==='string'&&v).map(v=>'<p>'+escapeHtml(plain(v))+'</p>').join('')+(links?'<ul>'+links+'</ul>':'')+'</main></div>');
}

function renderSeries(shell,slug,data){
  const title=data.series?.title||'Article series',description=data.series?seriesDescription(data.series):'Related technical articles and personal engineering notes grouped by topic.',url=ORIGIN+'/series'+(slug==='all'?'':'/'+slug);
  const items=slug==='all'?(data.items||[]).filter(item=>item.publishedArticles>0).map(item=>({href:'/series/'+encodeURIComponent(item.slug),title:item.title,description:seriesDescription(item)})):(data.posts||[]).map(post=>({href:'/blog/'+encodeURIComponent(post.slug),title:post.title,description:post.excerpt}));
  const structured=JSON.stringify({'@context':'https://schema.org','@type':'CollectionPage',name:title,description,url,mainEntity:{'@type':'ItemList',itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,url:ORIGIN+item.href,name:item.title}))}}).replace(/</g,'\\u003c');
  const meta='<link rel="canonical" href="'+escapeHtml(url)+'"><meta property="og:title" content="'+escapeHtml(title)+'"><meta property="og:description" content="'+escapeHtml(description)+'"><script type="application/ld+json" id="server-structured-data">'+structured+'</script>';
  return shell.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escapeHtml(title)+'</title>').replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+escapeHtml(description)+'">').replace('</head>',()=>meta+'</head>').replace('<div id="root"></div>',()=>'<div id="root"><main class="container page-main"><a href="/series">All series</a><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(description)+'</p><ol>'+items.map(item=>'<li><a href="'+escapeHtml(item.href)+'">'+escapeHtml(item.title)+'</a><p>'+escapeHtml(item.description)+'</p></li>').join('')+'</ol></main></div>');
}
