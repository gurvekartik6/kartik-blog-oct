import path from 'node:path';
import {stat} from 'node:fs/promises';
import {connectDatabase,disconnectDatabase} from '../db.js';
import {Media} from '../models/index.js';
import {cloudinaryEnabled,uploadImage,destroyImage} from '../services/media-storage.js';
const apply=process.argv.includes('--apply');
try{
  await connectDatabase();
  if(apply&&!cloudinaryEnabled())throw new Error('Configure Cloudinary before applying migration.');
  for await(const media of Media.find({storage:{$ne:'cloudinary'}}).cursor()){
    const file=path.join(process.cwd(),'uploads',path.basename(media.filename));
    const info=await stat(file).catch(()=>null);
    if(!info?.isFile()){console.log('Missing local file:',media._id.toString());continue;}
    if(!apply){console.log('Eligible:',media._id.toString());continue;}
    const remote=await uploadImage({path:file,mimetype:media.mimeType,filename:media.filename});
    try{const result=await Media.updateOne({_id:media._id,storage:{$ne:'cloudinary'}},{$set:{storage:'cloudinary',url:remote.url,publicId:remote.publicId}});if(!result.modifiedCount)await destroyImage(remote.publicId);}
    catch(error){await destroyImage(remote.publicId).catch(()=>{});throw error;}
    console.log('Migrated:',media._id.toString());
  }
}finally{await disconnectDatabase();}
