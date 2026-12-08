import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const browser=await chromium.launch({executablePath:'/usr/bin/chromium-browser',headless:true,args:['--no-sandbox']});
const results=[];
for(const [label,base] of [['original','https://www.leandropuca.it'],['clone','http://127.0.0.1:4173']]){
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:375,height:812}});
 const page=await context.newPage();
 await page.goto(base,{waitUntil:'networkidle',timeout:90000}); await page.waitForTimeout(3000);
 await page.locator('#mtog').click();
 const menuOpened=await page.locator('#mtog').getAttribute('aria-expanded')==='true'&&!await page.locator('#mnav').evaluate(e=>e.hidden);
 await page.keyboard.press('Escape'); await page.waitForTimeout(1400);
 const menuClosed=await page.locator('#mtog').getAttribute('aria-expanded')==='false'&&await page.locator('#mnav').evaluate(e=>e.hidden);
 const firstCard=page.locator('a.card[href]').first(); await firstCard.scrollIntoViewIfNeeded(); await firstCard.hover(); await page.waitForTimeout(200);
 const hoverWorks=await page.locator('#cur').evaluate(e=>e.classList.contains('big')&&e.textContent.trim()==='Read');
 const target=new URL(await firstCard.getAttribute('href'),base); const expected=target.pathname;
 await Promise.all([page.waitForURL(u=>u.pathname===expected,{timeout:15000}),firstCard.click()]);
 const navigated=new URL(page.url()).pathname===expected;
 results.push({site:label,menuOpened,menuClosed,hoverWorks,navigated,path:expected,title:await page.title()});
 await fs.mkdir(`evidence/${label}`,{recursive:true});
 await page.screenshot({path:`evidence/${label}/project-after-navigation.png`,fullPage:false});
 await context.close();
}
await browser.close();
await fs.writeFile('evidence/interactions.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
if(results.some(r=>!r.menuOpened||!r.menuClosed||!r.hoverWorks||!r.navigated))throw new Error('An original or clone interaction did not behave as expected');
