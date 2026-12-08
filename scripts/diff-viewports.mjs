import fs from 'node:fs/promises';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const widths=[375,768,1024,1280,1440,1920,2560];
const report=[];
await fs.mkdir('evidence/diffs',{recursive:true});
for(const width of widths){
  const a=PNG.sync.read(await fs.readFile(`evidence/original/viewports/${width}.png`));
  const b=PNG.sync.read(await fs.readFile(`evidence/clone/viewports/${width}.png`));
  if(a.width!==b.width||a.height!==b.height) throw new Error(`${width}px dimensions differ: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  const diff=new PNG({width:a.width,height:a.height});
  const changed=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:0.1,includeAA:false});
  await fs.writeFile(`evidence/diffs/${width}.png`,PNG.sync.write(diff));
  report.push({width,height:a.height,totalPixels:a.width*a.height,differentPixels:changed,differencePercent:Number((changed/(a.width*a.height)*100).toFixed(4)),threshold:0.1,antialiasPixelsExcluded:true});
}
await fs.writeFile('evidence/pixel-diff.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
