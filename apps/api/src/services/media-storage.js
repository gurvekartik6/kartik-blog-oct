import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {env} from '../config/env.js';
export const cloudinaryEnabled=()=>Boolean(env.CLOUDINARY_CLOUD_NAME&&env.CLOUDINARY_API_KEY&&env.CLOUDINARY_API_SECRET);
async function request(action,params,file){
  if(!cloudinaryEnabled())throw new Error('Persistent media storage is not configured');
  const signed={...params,timestamp:String(Math.floor(Date.now()/1000))};const source=Object.keys(signed).sort().map(key=>key+'='+signed[key]).join('&');
  const signature=createHash('sha256').update(source+env.CLOUDINARY_API_SECRET).digest('hex');
  const data=new FormData();for(const [key,value] of Object.entries(signed))data.append(key,value);data.append('api_key',env.CLOUDINARY_API_KEY);data.append('signature',signature);if(file)data.append('file',file.blob,file.name);
  const response=await fetch('https://api.cloudinary.com/v1_1/'+env.CLOUDINARY_CLOUD_NAME+'/image/'+action,{method:'POST',body:data,signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error('Image storage provider unavailable');return response.json();
}
export async function uploadImage(file){const blob=new Blob([await readFile(file.path)],{type:file.mimetype});const result=await request('upload',{folder:'kartik-blog',overwrite:'false'},{blob,name:file.filename});if(!result.public_id||!/^https:\/\/res\.cloudinary\.com\//.test(result.secure_url||''))throw new Error('Invalid media provider response');return {url:result.secure_url,publicId:result.public_id};}
export async function destroyImage(publicId){if(typeof publicId!=='string'||!publicId.startsWith('kartik-blog/'))throw new Error('Invalid remote media identifier');const result=await request('destroy',{public_id:publicId,invalidate:'true'});if(!['ok','not found'].includes(result.result))throw new Error('Remote media removal failed');}
