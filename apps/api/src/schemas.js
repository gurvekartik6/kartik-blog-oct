import { z } from 'zod';

export const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200), otp: z.string().regex(/^\d{6}$/).optional() });
export const postSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(200),
  excerpt: z.string().max(500).optional().default(''),
  content: z.string().max(900_000).optional().default(''),
  coverImage: z.string().max(2000).optional().default(''),
  coverAlt: z.string().max(250).optional().default(''),
  category: z.string().max(80).optional().default('Developer Blog'),
  tags: z.array(z.string().max(40)).max(30).optional().default([]),
  seriesSlug: z.string().max(100).regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/).optional(),
  seriesOrder: z.number().int().min(1).max(100).optional(),
  difficulty: z.enum(['beginner','intermediate','advanced']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional().default('draft'),
  scheduledAt: z.coerce.date().nullable().optional(),
  readTime: z.coerce.number().int().min(1).max(120).optional().default(5),
  seo: z.object({ title: z.string().max(180).optional(), description: z.string().max(300).optional(), canonicalUrl: z.string().url().optional(), ogImage: z.string().url().optional() }).optional().default({})
});
export const commentSchema = z.object({ name: z.string().trim().min(1).max(80), email: z.string().email().max(254), body: z.string().trim().min(2).max(3000) });
export const subscribeSchema = z.object({ email: z.string().email().max(254) });
export const assistantSchema = z.object({ prompt: z.string().trim().min(1).max(4000), postSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(), seriesSlug: z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(), history: z.array(z.object({ role: z.enum(['user','assistant']), text: z.string().max(4000) })).max(8).optional().default([]) });
export const contactSchema = z.object({ name: z.string().trim().min(1).max(100), email: z.string().email().max(254), subject: z.string().max(200).optional().default(''), message: z.string().trim().min(5).max(5000) });
export const pageSchema = z.object({ title: z.string().max(180).optional().default(''), content: z.record(z.string(), z.unknown()), seo: z.record(z.string(), z.unknown()).optional().default({}), published: z.boolean().optional().default(true) });
const textSetting=z.string().max(4000).optional();
const httpUrl=z.string().max(2000).refine(value=>{if(!value)return true;try{return ['https:','http:'].includes(new URL(value).protocol)}catch{return false}},'Invalid URL');
const localPath=z.string().max(300).regex(/^\/(?!\/)[a-zA-Z0-9_/-]*(?:\?[a-zA-Z0-9_=&%.-]+)?$/);
const settingFields=Object.fromEntries(['siteName','tagline','authorName','homeTitle','homeSubtitle','introEyebrow','introText','postsEyebrow','postsHeading','postsLinkText','journeyEyebrow','journeyHeading','journeyDescription','journeyLinkText','newsletterEyebrow','newsletterHeading','newsletterDescription','footerText','heroImageAlt','contactEmail'].map(key=>[key,textSetting]));
export const settingsSchema=z.object({...settingFields,heroImage:z.union([httpUrl,localPath]).optional(),navigation:z.array(z.object({label:z.string().trim().min(1).max(80),href:localPath})).max(20).optional(),socialLinks:z.array(z.object({label:z.string().trim().min(1).max(80),url:z.string().max(2000).url().refine(value=>value.startsWith('https://'))})).max(20).optional(),theme:z.object({accent:z.string().regex(/^#[0-9a-fA-F]{3,8}$/).optional()}).optional()});
export function publicSettings(value){
 if(!value||typeof value!=='object')return {};
 const safe={};
 for(const [key,validator] of Object.entries(settingsSchema.shape)){const result=validator.safeParse(value[key]);if(result.success&&result.data!==undefined)safe[key]=result.data;}
 return safe;
}
