import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import puppeteer from 'puppeteer-core';
import { Launcher } from 'chrome-launcher';
import { AxePuppeteer } from '@axe-core/puppeteer';
const require = createRequire(process.cwd() + '/package.json');
const urlArg=process.argv.indexOf('--url');
const base=urlArg<0?'http://127.0.0.1:3240':process.argv[urlArg+1]?.replace(/\/$/,'');
assert(base && /^https?:\/\//.test(base),'Use --url with a complete website URL.');
let server;
if(urlArg<0){
 server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3240'],{stdio:'ignore'});
 let ready=false;
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw new Error('Local server stopped before the interaction audit.');
  try{if((await fetch(base+'/robots.txt')).ok){ready=true;break;}}catch{}
  await delay(200);
 }
 if(!ready){server.kill('SIGTERM');throw new Error('Local server did not start.');}
}
const browser=await puppeteer.launch({executablePath:Launcher.getInstallations()[0],headless:true,args:['--no-first-run']});
const report={base,checks:[],errors:[]};
try {
 const page=await browser.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.setViewport({width:390,height:844});
 await page.goto(base,{waitUntil:'networkidle0'});
 await page.click('button[aria-controls="mobile-navigation"]');
 assert(await page.$('#mobile-navigation'));
 await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('#mobile-navigation a[href="/research"]')]);
 assert.equal(await page.$('#mobile-navigation'),null);
 report.checks.push('Mobile navigation closes on route change');
 await page.setViewport({width:1440,height:900});
 await page.click('button[aria-controls="cv-menu"]');
 assert(await page.$('#cv-menu'));
 await page.keyboard.press('Escape');
 assert.equal(await page.$('#cv-menu'),null);
 report.checks.push('CV dropdown closes with Escape');
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();
 const paths=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>new URL(match[1]).pathname);
 assert(paths.length>0,'Sitemap must list public pages.');
 for(const path of paths){
  await page.goto(base+path,{waitUntil:'networkidle0'});
  for(const width of [320,390,768,1024,1440]){
   await page.setViewport({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflows at '+width);
  }
  await page.setViewport({width:390,height:900});
  const accessibility=await new AxePuppeteer(page).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  assert.deepEqual(accessibility.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),[],path+' accessibility violations');
 }
 report.checks.push(paths.length+' public pages fit five viewport widths and have zero automated WCAG A/AA violations');
 for(const scenario of ['invalid','failure','network','success','timeout','honeypot']){
  const tab=await browser.newPage();
  tab.on('pageerror',e=>report.errors.push(e.message));
  if(scenario==='timeout')await tab.evaluateOnNewDocument(()=>{const original=window.setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,ms===20000?100:ms,...args);});
  await tab.setRequestInterception(true);
  let sent=0;let pending;
  tab.on('request',r=>{
   if(r.url().startsWith('https://formspree.io/')){
    sent++;
    if(scenario==='timeout')return;
    if(scenario==='success'){pending=r;return;}
    if(scenario==='network')return void r.abort('failed');
    return void r.respond({status:500,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":"test"}'});
   }
   if(r.method()==='POST')return void r.abort('blockedbyclient');
   void r.continue();
  });
  await tab.goto(base+'/contact',{waitUntil:'networkidle0'});
  const name='#contact-page-name',email='#contact-page-email',message='#contact-page-message';
  if(scenario!=='invalid'){
   await tab.type(name,'Website Verification');await tab.type(email,'test@example.com');await tab.type(message,'This request is intercepted locally and sends no real email.');
  }
  if(scenario==='honeypot')await tab.$eval('#contact-page-gotcha',e=>e.value='spam');
  await tab.click('form button[type="submit"]');
  if(scenario==='success'){
   await tab.waitForFunction(()=>document.querySelector('form').getAttribute('aria-busy')==='true');
   assert(await tab.$eval('form button',e=>e.disabled));
   await tab.$eval('form',e=>{e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
   assert.equal(sent,1,'Duplicate request');
   await pending.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"ok":true}'});
  }
  if(['failure','network','timeout'].includes(scenario)){
   await tab.waitForSelector('form [role="alert"]');
   assert((await tab.$eval(message,e=>e.value)).includes('intercepted locally'));
   assert(await tab.$('form a[href="mailto:ahmad@salehiyan.com"]'));
   assert.equal(await tab.$eval('form button',e=>e.disabled),false);
   if(scenario==='timeout')assert((await tab.$eval('[role="alert"]',e=>e.textContent)).includes('taking longer'));
  }else if(scenario!=='invalid'){
   await tab.waitForFunction(()=>document.querySelector('form [role="status"]').textContent.includes('Thank you'));
   assert.equal(await tab.$eval(message,e=>e.value),'');
  }
  assert.equal(sent,['invalid','honeypot'].includes(scenario)?0:1);
  report.checks.push('Contact form: '+scenario);
  if(scenario==='failure')await tab.screenshot({path:'.next/contact-error-review.png'});
  await tab.close();
 }
 await page.goto(base,{waitUntil:'networkidle0'});
 for(const width of [390,1440]){
  await page.setViewport({width,height:900});
  await page.screenshot({path:'.next/review-home-'+width+'.png'});
 }
 assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify(report,null,2));
 await writeFile('.next/interaction-review.json',JSON.stringify(report,null,2));
}finally{await browser.close();server?.kill('SIGTERM');}
