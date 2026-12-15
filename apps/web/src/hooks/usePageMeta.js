import {useEffect} from 'react';
const SITE_ORIGIN = 'https://www.kartik-gurve.blog'
export default function usePageMeta (title, description, canonicalPath, canonicalUrl, article) {
  useEffect(() => {
    if (title) document.title = `${title} · Developer Blog`
    if (description) {
      let meta = document.querySelector('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = 'description'
        document.head.appendChild(meta)
      }
      meta.content = description
    }
    if (canonicalPath) {
      let canonical = document.querySelector('link[rel="canonical"]')
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.appendChild(canonical)
      }
      canonical.href =
        typeof canonicalUrl === 'string' && /^https:\/\//i.test(canonicalUrl)
          ? canonicalUrl
          : `${SITE_ORIGIN}${canonicalPath}`
    }
    const url = document.querySelector('link[rel="canonical"]')?.href || SITE_ORIGIN
    const tags = {
      'og:title': title || 'Kartik Gurve - Developer Blog',
      'og:description': description || 'Technical articles on software engineering and AI.',
      'og:url': url, 'og:type': article ? 'article' : 'website',
      'og:site_name': 'Kartik Gurve - Developer Blog',
      'twitter:card': article?.seo?.ogImage || article?.coverImage ? 'summary_large_image' : 'summary',
      'twitter:title': title || 'Kartik Gurve - Developer Blog',
      'twitter:description': description || 'Technical articles on software engineering and AI.',
      'og:image': article?.seo?.ogImage || article?.coverImage || '',
      'twitter:image': article?.seo?.ogImage || article?.coverImage || ''
    }
    for (const [key, value] of Object.entries(tags)) {
      const attr = key.startsWith('og:') ? 'property' : 'name'
      let tag = document.head.querySelector('meta[' + attr + '="' + key + '"]')
      if (!value) { tag?.remove(); continue }
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, key); document.head.append(tag) }
      if (key.endsWith(':image')) { try { const imageUrl = new URL(value, SITE_ORIGIN); if(imageUrl.protocol !== 'https:') { tag.remove(); continue } tag.content = imageUrl.href } catch { tag.remove() } } else tag.content = value
    }
    document.getElementById('server-structured-data')?.remove()
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(article ? [
      {'@context':'https://schema.org','@type':'BlogPosting',headline:article.title,description:article.excerpt,datePublished:article.publishedAt,dateModified:article.updatedAt || article.publishedAt,author:{'@type':'Person',name:'Kartik Gurve',url:SITE_ORIGIN+'/about'},mainEntityOfPage:url,...(typeof article.coverImage === 'string' && /^https:\/\//i.test(article.coverImage) ? {image:article.coverImage} : {})},
      {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{ '@type':'ListItem',position:1,name:'Home',item:SITE_ORIGIN+'/'},{ '@type':'ListItem',position:2,name:'Writing',item:SITE_ORIGIN+'/blog'},{ '@type':'ListItem',position:3,name:article.title,item:url}]}
    ] : {'@context':'https://schema.org','@type':'WebSite',name:'Kartik Gurve - Developer Blog',url:SITE_ORIGIN})
    document.head.append(script)
    return () => script.remove()
  }, [title, description, canonicalPath, canonicalUrl, article])
}
