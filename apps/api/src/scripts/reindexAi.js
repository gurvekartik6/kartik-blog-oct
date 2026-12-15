import {connectDatabase,disconnectDatabase} from '../db.js';
import {Post} from '../models/index.js';
import {env} from '../config/env.js';
import {indexPublishedPost} from '../services/vector.js';
if(!env.AI_VECTOR_ENABLED||!env.GEMINI_API_KEY)throw new Error('Enable vector retrieval and configure the provider before indexing.');
try{await connectDatabase();let total=0;for await(const post of Post.find({status:'published',publishedAt:{$lte:new Date()}}).cursor()){total+=await indexPublishedPost(post);console.log('Indexed article:',post.slug);}console.log('Indexed chunks:',total);}finally{await disconnectDatabase();}
