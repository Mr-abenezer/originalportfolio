import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run=promisify(execFile);
const routes=['/','/project-mediroutes.html','/project-caddibot.html','/project-apple.html','/project-sigillo.html','/project-11me.html','/project-prkd.html','/project-pawpinion.html','/project-quadrant-eye.html','/project-icreon.html','/project-statue-of-liberty.html'];
const root=path.resolve('evidence/animations'), temp=path.resolve('evidence/animation-frames'), width=1280,height=900,frames=20,fps=4;
const randomSeed=0x4c505543;
await fs.mkdir(root,{recursive:true}); await fs.mkdir(temp,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium-browser',headless:true,args:['--no-sandbox']});
async function record(label,base,route){
 const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},deviceScaleFactor:1});const page=await ctx.newPage();
 await page.addInitScript(seed=>{let s=seed>>>0;Math.random=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}},randomSeed);
 await page.goto(base+route,{waitUntil:'networkidle',timeout:90000});await page.waitForTimeout(3000);
 const maxY=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 for(let y=0;y<maxY;y+=700){await page.evaluate(y=>{if(window.__lenis)window.__lenis.scrollTo(y,{immediate:true,force:true});else window.scrollTo(0,y)},y);await page.waitForTimeout(80);}
 await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
 await page.evaluate(()=>{if(window.__lenis)window.__lenis.scrollTo(0,{immediate:true,force:true});else window.scrollTo(0,0)});
 await page.waitForTimeout(2000);
 await page.evaluate(async()=>{for(const v of document.querySelectorAll('video')){v.pause();if(v.readyState<2)await new Promise(resolve=>v.addEventListener('loadeddata',resolve,{once:true}));try{v.currentTime=0;await new Promise(resolve=>{if(v.seeking)v.addEventListener('seeked',resolve,{once:true});else resolve()});await v.play()}catch{}}});
 await page.waitForTimeout(150);
 const dir=path.join(temp,label,route==='/'?'home':route.slice(1,-5));await fs.mkdir(dir,{recursive:true});
 const start=Date.now(), scrollSamples=[];
 for(let i=0;i<frames;i++){
  const targetY=Math.round(maxY*i/(frames-1));
  await page.evaluate(y=>{if(window.__lenis)window.__lenis.scrollTo(y,{immediate:true,force:true});else window.scrollTo(0,y)},targetY);
  const due=start+(i+1)*1000/fps;const delay=due-Date.now();if(delay>0)await page.waitForTimeout(delay);
  scrollSamples.push(await page.evaluate(()=>Math.round(window.scrollY)));
  await fs.writeFile(path.join(dir,`${String(i).padStart(3,'0')}.png`),await page.screenshot({type:'png'}));
 }
 const video=path.join(root,label,`${route==='/'?'home':route.slice(1,-5)}.mp4`);await fs.mkdir(path.dirname(video),{recursive:true});
 await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-i',path.join(dir,'%03d.png'),'-frames:v',String(frames),'-c:v','libopenh264','-b:v','2M','-pix_fmt','yuv420p',video]);
 await ctx.close();return {dir,scrollSamples};
}
const all=[];
for(const route of routes){
 const slug=route==='/'?'home':route.slice(1,-5);
 const a=await record('original','https://www.leandropuca.it',route);
 const b=await record('clone','http://127.0.0.1:4173',route);
 const diffDir=path.join(temp,'diff',slug);await fs.mkdir(diffDir,{recursive:true});let changed=0,total=0,max=0;
 for(let i=0;i<frames;i++){
  const aa=PNG.sync.read(await fs.readFile(path.join(a.dir,`${String(i).padStart(3,'0')}.png`)));
  const bb=PNG.sync.read(await fs.readFile(path.join(b.dir,`${String(i).padStart(3,'0')}.png`)));
  if(aa.width!==bb.width||aa.height!==bb.height)throw new Error(`Frame dimensions differ on ${route}`);
  const d=new PNG({width,height});const n=pixelmatch(aa.data,bb.data,d.data,width,height,{threshold:.1,includeAA:false});
  changed+=n;total+=width*height;max=Math.max(max,n);await fs.writeFile(path.join(diffDir,`${String(i).padStart(3,'0')}.png`),PNG.sync.write(d));
 }
 const diffVideo=path.join(root,'diffs',`${slug}.mp4`);await fs.mkdir(path.dirname(diffVideo),{recursive:true});
 await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-i',path.join(diffDir,'%03d.png'),'-frames:v',String(frames),'-c:v','libopenh264','-b:v','2M','-pix_fmt','yuv420p',diffVideo]);
 all.push({route,frames,fps,clipSeconds:frames/fps,width,height,randomSeededForComparison:true,randomSeed,scrollSamplesMatch:a.scrollSamples.every((y,i)=>y===b.scrollSamples[i]),meanDifferencePercent:Number((changed/total*100).toFixed(4)),maxFrameDifferencePercent:Number((max/(width*height)*100).toFixed(4)),originalClip:`evidence/animations/original/${slug}.mp4`,cloneClip:`evidence/animations/clone/${slug}.mp4`,differenceClip:`evidence/animations/diffs/${slug}.mp4`});
 console.log(`${route}: mean ${all.at(-1).meanDifferencePercent}% / max frame ${all.at(-1).maxFrameDifferencePercent}%`);
}
await fs.writeFile('evidence/animation-diff.json',JSON.stringify(all,null,2));
await browser.close();
await fs.rm(temp,{recursive:true,force:true});
