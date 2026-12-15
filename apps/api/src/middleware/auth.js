import { User } from '../models/index.js';
export async function requireAdmin(req,res,next) {
  const user=req.session?.user;
  if(user?.role!=='admin'||!user.id)return res.status(401).json({error:'Administrator authentication required.'});
  try {
    if(!await User.exists({_id:user.id,role:'admin',active:true})){
      return req.session.destroy(()=>res.status(401).json({error:'Administrator session is no longer valid.'}));
    }
    next();
  } catch(error){next(error);}
}
