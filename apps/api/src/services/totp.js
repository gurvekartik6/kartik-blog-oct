import {createHmac,timingSafeEqual} from 'node:crypto';
function decodeBase32(secret) {
  let bits=0,buffer=0;const out=[];
  for(const c of secret){const n='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);if(n<0)throw new Error('Invalid authenticator secret');buffer=(buffer<<5)|n;bits+=5;if(bits>=8){bits-=8;out.push((buffer>>bits)&255);}}
  return Buffer.from(out);
}
export function totpAt(secret,step) {
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
  const hash=createHmac('sha1',decodeBase32(secret)).update(counter).digest();
  const offset=hash[hash.length-1]&15;
  return String((hash.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');
}
export function verifyTotp(secret,code,now=Date.now()) {
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
  const step=Math.floor(now/30000);
  for(const candidate of [step,step-1,step+1])if(candidate>=0&&timingSafeEqual(Buffer.from(totpAt(secret,candidate)),Buffer.from(code)))return candidate;
  return null;
}
