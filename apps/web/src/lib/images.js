export function responsiveImage(url,wide=false){
  if(typeof url!=='string'||!/^https:\/\/res\.cloudinary\.com\/[a-zA-Z0-9_-]+\/image\/upload\/v\d+\//.test(url))return {src:url};
  const image=width=>url.replace('/image/upload/','/image/upload/f_auto,q_auto,c_limit,w_'+width+'/');
  const widths=[320,640,960,1280];
  return {src:image(wide?1280:640),srcSet:widths.map(w=>image(w)+' '+w+'w').join(', '),sizes:wide?'(max-width: 768px) 100vw, 960px':'(max-width: 768px) 100vw, 420px'};
}
