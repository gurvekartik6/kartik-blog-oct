import bcrypt from 'bcryptjs';
import {env} from '../config/env.js';
import {User,AuditLog,DailyMetric,MetricSample,ReferralMetric,AiUsage,AppError} from '../models/index.js';
import {verifyTotp} from './totp.js';
const safeNumber=value=>Number.isFinite(value)?Math.max(0,value):0;
export async function recordUsage(usage,elapsedMs,status){
  await AiUsage.create({model:env.GEMINI_MODEL,inputTokens:safeNumber(usage?.promptTokenCount),outputTokens:safeNumber(usage?.candidatesTokenCount),elapsedMs:safeNumber(elapsedMs),status}).catch(()=>{});
}
export async function recordMetric({day,path,metric,value,source}){
  const expiresAt=new Date(Date.now()+90*86400000);
  if(['lcp','cls','ttfb','inp'].includes(metric))await MetricSample.create({day,path,metric,value,expiresAt});
  if(metric==='pageview'){
    const group=['direct','search','social','internal','other'].includes(source)?source:'other';
    await ReferralMetric.updateOne({day,source:group},{$inc:{count:1},$setOnInsert:{expiresAt}},{upsert:true});
  }
}
export async function analyticsReport(requested){
  const days=Math.max(1,Math.min(90,Math.trunc(Number(requested)||30)));
  const since=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
  const match={day:{$gte:since}};
  const [rows,top,referrals,samples,ai]=await Promise.all([
    DailyMetric.aggregate([{$match:match},{$group:{_id:{day:'$day',metric:'$metric'},count:{$sum:'$count'},sum:{$sum:'$sum'}}},{$sort:{'_id.day':1}}]),
    DailyMetric.aggregate([{$match:{...match,metric:{$in:['pageview','read']}}},{$group:{_id:{path:'$path',metric:'$metric'},count:{$sum:'$count'}}},{$sort:{count:-1}},{$limit:300}]),
    ReferralMetric.aggregate([{$match:match},{$group:{_id:'$source',count:{$sum:'$count'}}},{$sort:{count:-1}}]),
    MetricSample.aggregate([{$match:match},{$group:{_id:'$metric',count:{$sum:1},p75:{$percentile:{input:'$value',p:[0.75],method:'approximate'}}}}]).catch(async()=>{const recent=await MetricSample.find(match).sort({createdAt:-1}).limit(10000).select('metric value').lean();return ['lcp','cls','ttfb','inp'].map(metric=>{const values=recent.filter(x=>x.metric===metric).map(x=>x.value).sort((a,b)=>a-b);return {_id:metric,count:values.length,p75:values.length?[values[Math.ceil(values.length*.75)-1]]:[]};});}),
    AiUsage.aggregate([{$match:{createdAt:{$gte:new Date(since+'T00:00:00Z')}}},{$group:{_id:'$status',requests:{$sum:1},inputTokens:{$sum:'$inputTokens'},outputTokens:{$sum:'$outputTokens'},meanMs:{$avg:'$elapsedMs'}}}])
  ]);
  return {days,rows,top:top.filter(x=>x._id.metric==='pageview').slice(0,20).map(x=>({_id:x._id.path,count:x.count})),engagement:top,referrals,samples,ai};
}
export function registerAdminOperations(app,requireAdmin,writeLimiter,audit){
  app.get('/api/admin/activity',requireAdmin,async(req,res,next)=>{try{const items=await AuditLog.find().sort({createdAt:-1}).limit(100).select('actor action resourceType resourceId createdAt').lean();res.json({items});}catch(e){next(e);}});
  app.get('/api/admin/errors',requireAdmin,async(req,res,next)=>{try{const items=await AppError.find().sort({createdAt:-1}).limit(100).select('method route status kind createdAt').lean();res.json({items});}catch(e){next(e);}});
  app.post('/api/admin/password',requireAdmin,writeLimiter,async(req,res,next)=>{
    try{
      const {currentPassword,newPassword,otp}=req.body||{};
      if(typeof currentPassword!=='string'||currentPassword.length>200||typeof newPassword!=='string'||newPassword.length<12||Buffer.byteLength(newPassword,'utf8')>72||currentPassword===newPassword)return res.status(400).json({error:'Choose a different password of at least 12 characters and at most 72 UTF-8 bytes.'});
      const user=await User.findById(req.session.user.id).select('+passwordHash +sessionVersion');
      if(!user||!await bcrypt.compare(currentPassword,user.passwordHash))return res.status(403).json({error:'Current password is incorrect.'});
      if(env.ADMIN_TOTP_SECRET){
        const step=verifyTotp(env.ADMIN_TOTP_SECRET,otp);
        if(step===null)return res.status(403).json({error:'A valid authenticator code is required.'});
        const accepted=await User.updateOne({_id:user._id,$or:[{lastTotpStep:{$exists:false}},{lastTotpStep:{$lt:step}}]},{$set:{lastTotpStep:step}});
        if(!accepted.modifiedCount)return res.status(403).json({error:'Authenticator code already used.'});
      }
      const updated=await User.updateOne({_id:user._id,passwordHash:user.passwordHash},{$set:{passwordHash:await bcrypt.hash(newPassword,12)},$inc:{sessionVersion:1}});
      if(!updated.modifiedCount)return res.status(409).json({error:'Password changed concurrently. Sign in again.'});
      await audit(req,'admin.password.change','User',user._id);
      req.session.destroy(error=>{if(error)return next(error);res.clearCookie('blog.sid',{httpOnly:true,secure:env.NODE_ENV==='production',sameSite:env.NODE_ENV==='production'?'none':'lax'});res.status(204).end();});
    }catch(e){next(e);}
  });
}
