import {Series,Post,Page,SiteSettings,Comment,Like} from '../models/index.js';
import {visitorHash} from '../services/tokens.js';
import {publicSettings} from '../schemas.js';
import {publicCardFields,publicArticleFields} from '../services/public-projections.js';
export function registerPublicContent(app){
const publishedSeriesFilter=()=>({status:'published',publishedAt:{$lte:new Date()}});
app.get('/api/series',async(req,res,next)=>{
  try{
    const [items,counts]=await Promise.all([Series.find().sort({order:1}).limit(50).select('slug title description publicDescription order').lean(),Post.aggregate([{$match:{...publishedSeriesFilter(),seriesSlug:{$type:'string',$ne:''}}},{$group:{_id:'$seriesSlug',count:{$sum:1}}}])]);
    const bySlug=new Map(counts.map(row=>[row._id,row.count]));
    res.json({items:items.map(item=>({...item,publishedArticles:bySlug.get(item.slug)||0}))});
  }catch(error){next(error);}
});
app.get('/api/series/:slug',async(req,res,next)=>{
  try{
    const series=await Series.findOne({slug:req.params.slug}).select('slug title description publicDescription').lean();
    if(!series)return res.status(404).json({error:'Article series not found.'});
    const posts=await Post.find({...publishedSeriesFilter(),seriesSlug:series.slug}).sort({seriesOrder:1,_id:1}).limit(100).select('title slug excerpt difficulty seriesOrder readTime').lean();
    res.json({series,posts});
  }catch(error){next(error);}
});
app.get('/api/categories', async (req, res, next) => {
  try { const items = await Post.distinct('category', {status:'published', publishedAt:{$lte:new Date()}}); res.json({items:items.filter(Boolean).sort()}); } catch (e) { next(e); }
});
app.get('/api/site', async (req, res, next) => {
  try { const doc = await SiteSettings.findOne({ key: 'global' }).lean(); res.json({ settings: publicSettings(doc?.settings) }); } catch (e) { next(e); }
});
app.get('/api/pages/:key', async (req, res, next) => {
  try {
    const page = await Page.findOne({ key: req.params.key, published: true }).lean();
    if (!page) return res.status(404).json({ error: 'Page not found.' });
    res.json({ page });
  } catch (e) { next(e); }
});
app.get('/api/posts', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Math.trunc(Number(req.query.limit) || 12), 1), 50);
    const page = Math.min(Math.max(Math.trunc(Number(req.query.page) || 1), 1), 1000);
    const filter = { status: 'published', publishedAt: { $lte: new Date() } };
    if (req.query.category) filter.category = String(req.query.category).slice(0, 80);
    if(req.query.difficulty&&['beginner','intermediate','advanced'].includes(req.query.difficulty))filter.difficulty=req.query.difficulty;
    if(req.query.series)filter.seriesSlug=String(req.query.series).slice(0,100);
    if (req.query.q) filter.$text = { $search: String(req.query.q).slice(0, 100) };
    const [items, total] = await Promise.all([
      Post.find(filter).sort({ publishedAt: -1, _id:-1 }).skip((page - 1) * limit).limit(limit).select(publicCardFields).lean(),
      Post.countDocuments(filter)
    ]);
    res.json({ items, total, page, limit, hasMore: page * limit < total });
  } catch (e) { next(e); }
});
app.get('/api/posts/:slug', async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug, status: 'published', publishedAt: { $lte: new Date() } }).select(publicArticleFields).lean();
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const comments = await Comment.find({ post: post._id, status: 'approved' }).select('name body createdAt').sort({ createdAt: 1 }).limit(100).lean();
    const liked = req.cookies?.blog_visitor
      ? Boolean(await Like.exists({ post: post._id, visitorHash: visitorHash(req.cookies.blog_visitor) }))
      : false;
    const related = await Post.find({
      _id: { $ne: post._id },
      status: 'published',
      publishedAt: { $lte: new Date() },
      $or: [{ category: post.category }, ...((post.tags || []).length ? [{ tags: { $in: post.tags } }] : [])]
    }).sort({ publishedAt: -1, _id:-1 }).limit(3).select(publicCardFields).lean();
    const series=post.seriesSlug?await Series.findOne({slug:post.seriesSlug}).select('slug title').lean():null;
    const lessons=series?await Post.find({...publishedSeriesFilter(),seriesSlug:series.slug}).sort({seriesOrder:1,_id:1}).limit(100).select('slug title seriesOrder').lean():[];
    const position=lessons.findIndex(item=>item.slug===post.slug);
    res.json({post,comments,liked,related,series,previous:position>0?lessons[position-1]:null,next:position>=0?lessons[position+1]||null:null});
  } catch (e) { next(e); }
});


}
