import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const widths = [375,768,1024,1280,1440,1920,2560];
const height = 1000;
const browser = await chromium.launch({executablePath:'/usr/bin/chromium-browser',headless:true,args:['--no-sandbox']});
for (const [label,base] of [['original','https://www.leandropuca.it'],['clone','http://127.0.0.1:4173']]) {
  const dir = path.resolve(`evidence/${label}/viewports`); await fs.mkdir(dir,{recursive:true});
  for (const width of widths) {
    const context = await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},deviceScaleFactor:1});
    const page = await context.newPage();
    await page.goto(base,{waitUntil:'networkidle',timeout:90000}); await page.waitForTimeout(3000);
    const documentHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
    for(let y=0;y<documentHeight;y+=700){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(80);}
    await page.evaluate(()=>scrollTo(0,0)); await page.waitForTimeout(300);
    await page.screenshot({path:path.join(dir,`${width}.png`),fullPage:true,animations:'disabled'});
    await context.close(); console.log(`${label} ${width}px captured`);
  }
}
await browser.close();
