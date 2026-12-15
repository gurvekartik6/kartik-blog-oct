import {createHmac,timingSafeEqual} from 'node:crypto';
export function verifyWebhook({body,id,timestamp,signature,secret,now=Date.now()}){
 if(!Buffer.isBuffer(body)||typeof id!=='string'||id.length>200||!/^[0-9]+$/.test(timestamp||'')||typeof signature!=='string'||signature.length>3000||typeof secret!=='string'||!secret.startsWith('whsec_'))return false;
 const stamp=Number(timestamp);if(!Number.isSafeInteger(stamp)||Math.abs(Math.floor(now/1000)-stamp)>300)return false;
 const key=Buffer.from(secret.slice(6),'base64');if(key.length<16)return false;
 const expected=createHmac('sha256',key).update(id+'.'+timestamp+'.').update(body).digest();
 return signature.split(/\s+/).some(entry=>{const [version,encoded]=entry.split(',');if(version!=='v1'||!encoded)return false;const actual=Buffer.from(encoded,'base64');return actual.length===expected.length&&timingSafeEqual(actual,expected)});
}
