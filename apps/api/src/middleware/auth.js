import {User} from '../models/index.js';
export async function requireAdmin(req,res,next){
  const session=req.session?.user;
  if(session?.role!=='admin'||!session.id)return res.status(401).json({error:'Administrator authentication required.'});
  try{
    const user=await User.findOne({_id:session.id,role:'admin',active:true}).select('+sessionVersion').lean();
    if(!user||(user.sessionVersion||0)!==(session.sessionVersion||0))return req.session.destroy(()=>res.status(401).json({error:'Administrator session is no longer valid.'}));
    next();
  }catch(error){next(error);}
}
