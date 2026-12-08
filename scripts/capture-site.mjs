import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const origin = 'https://www.leandropuca.it';
const root = path.resolve('evidence/original');
await fs.mkdir(root, { recursive: true });
const routes = ['/', '/project-mediroutes.html', '/project-caddibot.html', '/project-apple.html', '/project-sigillo.html', '/project-11me.html', '/project-prkd.html', '/project-pawpinion.html', '/project-quadrant-eye.html', '/project-icreon.html', '/project-statue-of-liberty.html'];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 1000 }, recordHar: { path: path.join(root, 'site.har'), content: 'embed', mode: 'full' } });
const assetIndex = new Map();
for (const [i, route] of routes.entries()) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); await cdp.send('Network.enable');
  const cssSheets = [];
  cdp.on('CSS.styleSheetAdded', e => cssSheets.push(e.header));
  page.on('response', async response => {
    try {
      const u = new URL(response.url());
      if (u.origin === origin && response.status() < 400) {
        const body = await response.body();
        const filename = path.join(root, 'responses', u.pathname.replace(/^\//, '') || 'index.html');
        await fs.mkdir(path.dirname(filename), { recursive: true });
        await fs.writeFile(filename, body);
        assetIndex.set(response.url(), { path: u.pathname || '/', status: response.status(), contentType: response.headers()['content-type'] || '', bytes: body.length });
      }
    } catch {}
  });
  await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(3000);
  const documentHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < documentHeight; y += 700) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(80); }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  const snapshot = await page.evaluate((includeComputed) => {
    const media = [...document.querySelectorAll('img,video,audio,canvas,source')].map(e => ({ tag:e.tagName, src:e.currentSrc || e.src || e.getAttribute('src'), poster:e.poster || null, srcset:e.srcset || null }));
    const backgrounds = [...document.querySelectorAll('*')].flatMap((e,i) => {const b=getComputedStyle(e).backgroundImage; return b && b !== 'none' ? [{i,tag:e.tagName,backgroundImage:b}] : [];});
    const computed = includeComputed ? [...document.querySelectorAll('*')].map((e,i)=>{const s=getComputedStyle(e), o={}; for(let j=0;j<s.length;j++){const k=s[j];o[k]=s.getPropertyValue(k)} return {i,tag:e.tagName,id:e.id,classes:e.className,style:o}}) : undefined;
    return { html:document.documentElement.outerHTML, title:document.title, media, backgrounds, computed,
      inlineStyles:[...document.querySelectorAll('style')].map(x=>x.textContent), fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,style:f.style,status:f.status})) };
  }, i === 0);
  await fs.writeFile(path.join(root, `route-${i}.json`), JSON.stringify(snapshot));
  const texts = [];
  for (const h of cssSheets) {
    try { const r = await cdp.send('CSS.getStyleSheetText', {styleSheetId:h.styleSheetId}); texts.push({header:h,text:r.text}); } catch {}
  }
  await fs.writeFile(path.join(root, `cssom-${i}.json`), JSON.stringify(texts));
  if (i === 0) await page.screenshot({ path:path.join(root,'landing-1440.png'), fullPage:true });
  await page.close();
  console.log(`captured ${route}: ${snapshot.html.length} DOM chars, ${texts.length} CSS sheets`);
}
await fs.writeFile(path.join(root,'asset-index.json'), JSON.stringify([...assetIndex.values()], null, 2));
await context.close();
await browser.close();
