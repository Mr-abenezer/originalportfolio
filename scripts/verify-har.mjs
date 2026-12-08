import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const routes=['/','/project-mediroutes.html','/project-caddibot.html','/project-apple.html','/project-sigillo.html','/project-11me.html','/project-prkd.html','/project-pawpinion.html','/project-quadrant-eye.html','/project-icreon.html','/project-statue-of-liberty.html'];
await fs.mkdir('evidence/clone',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium-browser',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:1000},recordHar:{path:path.resolve('evidence/clone/site.har'),content:'embed',mode:'full'}});
const failures=[];
for(const route of routes){
  const page=await context.newPage();
  page.on('response',r=>{if(r.status()>=400) failures.push({url:r.url(),status:r.status()});});
  await page.goto('http://127.0.0.1:4173'+route,{waitUntil:'networkidle',timeout:90000});
  await page.waitForTimeout(3000);
  const height=await page.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<height;y+=700){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(80);}
  await page.evaluate(()=>scrollTo(0,0)); await page.waitForTimeout(300);
  console.log(`${route}: ${await page.title()} (${height}px)`);
  await page.close();
}
await context.close(); await browser.close();
if(failures.length) throw new Error(JSON.stringify(failures));
console.log('All clone routes returned without HTTP errors.');
