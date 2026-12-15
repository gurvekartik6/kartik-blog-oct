import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
const require=createRequire(path.join(process.env.BROWSER_TOOL_DIR,'package.json'));
const {chromium}=require('playwright');
const {AxeBuilder}=require('@axe-core/playwright');
const web='http://127.0.0.1:5173',api='http://127.0.0.1:4000';
if(process.env.MONGODB_URI!=='mongodb://127.0.0.1:27017/blog_ci'||process.env.NODE_ENV!=='test')throw Error('Refusing to run against a non-isolated database.');
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900}});
await context.addInitScript(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true})});
const page=await context.newPage(),problems=[],metrics=[];
page.on('pageerror',error=>problems.push('Browser error: '+error.message));
async function goto(route){await page.goto(web+route,{waitUntil:'domcontentloaded'});await page.locator('h1').first().waitFor({state:'visible',timeout:20000})}
async function overflow(label){
 const result=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
 if(result.scroll>result.viewport+2)problems.push(label+' horizontal overflow: '+result.scroll+' > '+result.viewport);
}
async function accessibility(label){
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 for(const v of result.violations.filter(v=>['critical','serious'].includes(v.impact)))problems.push(label+' accessibility: '+v.id+' ('+v.nodes.length+' nodes)');
}
try{
 const unauthorized=await context.request.get(api+'/api/admin/dashboard');
 assert.equal(unauthorized.status(),401,'anonymous access must be denied');
 await goto('/admin');
 await page.getByLabel('Email address').fill(process.env.ADMIN_EMAIL);
 await page.getByLabel('Password',{exact:true}).fill(process.env.ADMIN_PASSWORD);
 await page.getByRole('button',{name:/Sign in securely/}).click();
 await page.getByRole('heading',{name:'Overview',exact:true}).waitFor({timeout:20000});
 const session=await context.request.get(api+'/api/admin/session');assert.equal(session.status(),200);
 const headers={'X-Blog-Request':'1'};
 const created=await context.request.post(api+'/api/admin/posts',{headers,data:{title:'Isolated CI article',slug:'isolated-ci-article',excerpt:'Test article for responsive checks.',content:'<h2>Example</h2><p>Technical writing in a test database.</p><pre><code>const result = "example";</code></pre>',status:'published',category:'Engineering',readTime:2}});
 assert.equal(created.status(),201);
 const article=await context.request.get(api+'/api/posts/isolated-ci-article');assert.equal(article.status(),200);
 const publicData=await article.json();assert.equal(publicData.post.title,'Isolated CI article');assert.ok(!('createdBy' in publicData.post));assert.ok(!('embeddingLeaseUntil' in publicData.post));
 const badSettings=await context.request.put(api+'/api/admin/settings',{headers,data:{navigation:[{label:'Invalid',href:'//untrusted.example'}]}});
 assert.equal(badSettings.status(),400);
 await page.getByRole('button',{name:'Posts',exact:true}).click();
 await page.getByRole('button',{name:'New post'}).click();
 await page.getByRole('dialog',{name:'Article editor'}).waitFor();
 await page.getByLabel('Article title').fill('Recoverable local draft');
 await page.keyboard.press('Escape');
 await page.getByRole('dialog',{name:'Article editor'}).waitFor({state:'hidden'});
 await page.getByRole('button',{name:'New post'}).click();
 await page.getByRole('button',{name:'Restore draft'}).click();
 assert.equal(await page.getByLabel('Article title').inputValue(),'Recoverable local draft');
 await page.keyboard.press('Escape');
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Toggle administrator navigation'}).click();
 assert.equal(await page.getByRole('button',{name:'Toggle administrator navigation'}).getAttribute('aria-expanded'),'true');
 await page.keyboard.press('Escape');
 await overflow('Admin mobile');
 await page.setViewportSize({width:1440,height:900});
 await accessibility('Admin posts');
 for(const route of ['/','/blog','/blog/isolated-ci-article','/series','/about','/journey','/contact']){
  await page.setViewportSize({width:1440,height:900});
  await goto(route);
  await page.locator('main h1').first().waitFor({state:'visible',timeout:20000});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2500))]));
  const load=await page.evaluate(()=>{const p=performance.getEntriesByType('navigation')[0];return {ttfbMs:Math.round(p?.responseStart||0),domContentLoadedMs:Math.round(p?.domContentLoadedEventEnd||0)}});
  metrics.push({route,...load});
  for(const theme of ['light','dark']){
   const active=await page.locator('html').getAttribute('data-theme');
   if(active!==theme)await page.getByRole('button',{name:theme==='dark'?'Switch to dark mode':'Switch to light mode'}).click();
   for(const width of [320,390,560,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await overflow(route+' '+theme+' '+width);
    if(route==='/'){
     const footer=await page.locator('.publication-footer').evaluate(el=>{
      const box=el.getBoundingClientRect(),input=el.querySelector('#subscriber-email'),button=el.querySelector('.subscribe-row button');
      const a=input.getBoundingClientRect(),b=button.getBoundingClientRect(),logo=el.querySelector('.site-logo');
      return {footerFits:el.scrollWidth<=el.clientWidth+2,formFits:a.left>=box.left&&b.right<=box.right+2,stacked:b.top>=a.bottom-1,fullWidth:Math.abs(a.width-b.width)<=2,touchSize:b.height>=44,logoLoaded:logo?.complete&&logo.naturalWidth>0};
     });
     assert.ok(footer.footerFits&&footer.formFits,'Footer overflow at '+theme+' '+width);
     assert.ok(footer.touchSize,'Newsletter button touch target at '+theme+' '+width);
     if(width<=640)assert.ok(footer.stacked&&footer.fullWidth,'Mobile newsletter form must stack at '+width);
    }
   }
  }
  if(route==='/'||route==='/contact')await accessibility(route);
 }
 await page.goto(web+'/admin',{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'Overview',exact:true}).waitFor({timeout:20000});
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByRole('button',{name:/Sign in securely/}).waitFor();
 assert.equal((await context.request.get(api+'/api/admin/dashboard')).status(),401);
 console.log(JSON.stringify({metrics,problems},null,2));
 assert.deepEqual(problems,[],'Browser layout and accessibility findings');
}finally{await browser.close()}
