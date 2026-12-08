import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const pages=['index.html','project-mediroutes.html','project-caddibot.html','project-apple.html','project-sigillo.html','project-11me.html','project-prkd.html','project-pawpinion.html','project-quadrant-eye.html','project-icreon.html','project-statue-of-liberty.html'];
const personalizedHeroPaths=['assets/img/me-dark-hero.jpg','assets/img/me-dark-hero-1600.jpg','assets/img/me-dark-hero-1024.jpg','assets/img/me-dark-hero-640.jpg'];
const walk=async dir=>{const out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(f));else out.push(f)}return out};
const siteFiles=(await walk('.')).filter(p=>!p.startsWith('.')&&!p.startsWith('node_modules/')&&!p.startsWith('evidence/')&&!p.startsWith('scripts/')&&!p.startsWith('mirror/')&&!['README.md','package.json','package-lock.json','server.mjs'].includes(p)).sort();
const assets=[];
for(const file of siteFiles){const bytes=await fs.readFile(file);assets.push({path:file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}
await fs.writeFile('evidence/asset-manifest.json',JSON.stringify(assets,null,2));
const capturedAssets=JSON.parse(await fs.readFile('evidence/original/asset-index.json','utf8'));
const responseIntegrity=[];
for(const item of capturedAssets){const local=item.path==='/'?'index.html':item.path.replace(/^\//,'');const captured=path.join('evidence/original/responses',local);const localBytes=await fs.readFile(local).catch(()=>null);const capturedBytes=await fs.readFile(captured).catch(()=>null);responseIntegrity.push({path:item.path,matched:!!localBytes&&!!capturedBytes&&localBytes.equals(capturedBytes),bytes:localBytes?.length??null});}
await fs.writeFile('evidence/response-integrity.json',JSON.stringify(responseIntegrity,null,2));
const heroReplacement=JSON.parse(await fs.readFile('evidence/personalized-hero.json','utf8'));
const source=await Promise.all(pages.map(async p=>[p,await fs.readFile(p,'utf8')]));
const original=new Map(await Promise.all(pages.map(async p=>[p,await fs.readFile(`evidence/original/responses/${p==='index.html'?'index.html':p}`,'utf8')])));
const linked=new Set();
for(const [,html] of source){
 const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'');
 for(const m of markup.matchAll(/(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi))linked.add(m[1]);
 for(const m of markup.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi))for(const item of m[1].split(','))linked.add(item.trim().split(/\s+/)[0]);
 for(const m of markup.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi))linked.add(m[1]);
 for(const m of markup.matchAll(/<meta\s+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)/gi)){try{const u=new URL(m[1]);if(u.origin==='https://www.leandropuca.it')linked.add(u.pathname)}catch{}}
}
const missingLocal=[];
for(const url of linked){if(/^(?:[a-z]+:|#|\/\/)/i.test(url))continue;const clean=decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\/+/, '');if(clean&&!await fs.stat(path.resolve(clean)).then(x=>x.isFile()).catch(()=>false))missingLocal.push(url);}
const har=JSON.parse(await fs.readFile('evidence/original/site.har','utf8'));
const cloneHar=JSON.parse(await fs.readFile('evidence/clone/site.har','utf8'));
const pixelDiff=JSON.parse(await fs.readFile('evidence/pixel-diff.json','utf8'));
const animationDiff=JSON.parse(await fs.readFile('evidence/animation-diff.json','utf8'));
const requestPath=e=>new URL(e.request.url).pathname;
const originalPaths=[...new Set(har.log.entries.map(requestPath))].sort();
const clonePaths=[...new Set(cloneHar.log.entries.map(requestPath))].sort();
const networkDiff={originalRequests:har.log.entries.length,cloneRequests:cloneHar.log.entries.length,originalUniquePaths:originalPaths.length,cloneUniquePaths:clonePaths.length,missingFromClone:originalPaths.filter(x=>!clonePaths.includes(x)),extraInClone:clonePaths.filter(x=>!originalPaths.includes(x)),originalFailedRequests:har.log.entries.filter(x=>x.response.status>=400).length,cloneFailedRequests:cloneHar.log.entries.filter(x=>x.response.status>=400).length};
await fs.writeFile('evidence/har-diff.json',JSON.stringify(networkDiff,null,2));
const css=JSON.parse(await fs.readFile('evidence/original/cssom-0.json','utf8')).map(x=>x.text).join('\n')+'\n'+source.map(x=>x[1]).join('\n');
const keyframes=[...new Set([...css.matchAll(/@keyframes\s+([\w-]+)/gi)].map(m=>m[1]))];
const breakpoints=[...new Set([...css.matchAll(/@media[^\{]*?(?:min|max)-width\s*:\s*([^\)\s]+)/gi)].map(m=>m[1]))].sort();
const ext=new Set();for(const [,html] of source)for(const m of html.matchAll(/https?:\/\/[^"'\s<>]+/gi)){try{const u=new URL(m[0]);if(u.hostname!=='www.leandropuca.it')ext.add(u.origin)}catch{}}
const reports=[];
for(let i=0;i<pages.length;i++){
 const [file,html]=source[i]; const raw=original.get(file);
 reports.push({path:file,sourceBytes:Buffer.byteLength(html),capturedBytes:Buffer.byteLength(raw),sha256:crypto.createHash('sha256').update(html).digest('hex'),matchesCapturedResponse:html===raw});
}
const mismatchedPages=reports.filter(x=>!x.matchesCapturedResponse).map(x=>x.path);
const expectedResponseChanges=new Set([...personalizedHeroPaths,'index.html']);
const integrityPath=x=>x.path==='/'?'index.html':x.path.replace(/^\//,'');
const unexpectedResponseMismatches=responseIntegrity.filter(x=>!x.matched&&!expectedResponseChanges.has(integrityPath(x)));
const report={capture:{origin:'https://www.leandropuca.it',routes:pages,chromium:'158.0.8127.36',harPages:har.log.pages.length,harRequests:har.log.entries.length,failedRequests:har.log.entries.filter(x=>x.response.status>=400).map(x=>({url:x.request.url,status:x.response.status}))},rebuild:{framework:'plain static HTML/CSS/JavaScript',frameworkVersion:null,bundler:'none detected',packageManager:'npm is added only for local server and fidelity capture tools',animationLibraries:[{name:'GSAP',version:'3.12.5'},{name:'ScrollTrigger',version:'3.12.5'},{name:'Lenis',version:'1.1.13'}],customModules:'Each original page is a single HTML file with inline authored code; no module graph or environment variables detected.',externalOrigins:[...ext].sort(),analyticsOrThirdPartyScripts:[],sourceMaps:{siteFilesWithMapReference:['js/lenis.min.js'],availableOnOrigin:false,checked:['/js/lenis.min.js.map (404)','/js/gsap.min.js.map (404)','/js/ScrollTrigger.min.js.map (404)']},css:{keyframes,mediaWidthValues:breakpoints,fontFaceRules:(css.match(/@font-face/gi)||[]).length},routes:reports},personalization:{heroImage:heroReplacement,intentionalHtmlChange:'Hero image alt text now describes the site owner rather than the original black-and-white portrait.'},completeness:{siteFiles:assets.length,missingLocalReferences:missingLocal,assetManifest:'evidence/asset-manifest.json',allRawPageResponsesMatch:reports.every(x=>x.matchesCapturedResponse),unexplainedPageResponseMismatches:mismatchedPages.filter(x=>x!=='index.html'),capturedResponsesByteIdentical:responseIntegrity.every(x=>x.matched),expectedReplacedImagePaths:personalizedHeroPaths,unexplainedResponseMismatches:unexpectedResponseMismatches.map(x=>x.path),responseIntegrity:'evidence/response-integrity.json',harDiff:networkDiff,screenshotDiffs:pixelDiff,animationDiffs:animationDiff,visualDiffEvidencePredatesHeroPersonalization:true}};
await fs.writeFile('evidence/reconstruction-report.json',JSON.stringify(report,null,2));
if(missingLocal.length)throw new Error('Missing linked local files: '+missingLocal.join(', '));
if(report.completeness.unexplainedPageResponseMismatches.length||unexpectedResponseMismatches.length)throw new Error('Unexpected differences from captured site responses');
console.log(JSON.stringify(report,null,2));
