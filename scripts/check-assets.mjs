import fs from 'node:fs/promises';

const assets=JSON.parse(await fs.readFile('evidence/asset-manifest.json','utf8'));
const failures=[];
for(let i=0;i<assets.length;i+=12){
 const batch=await Promise.all(assets.slice(i,i+12).map(async item=>{
  const url='http://127.0.0.1:4173/'+item.path.split('/').map(encodeURIComponent).join('/');
  try{const response=await fetch(url,{method:'HEAD'});const bytes=Number(response.headers.get('content-length'));return response.status===200&&bytes===item.bytes?null:{path:item.path,status:response.status,expectedBytes:item.bytes,actualBytes:bytes};}
  catch(error){return {path:item.path,error:String(error)}}
 }));
 failures.push(...batch.filter(Boolean));
}
console.log(JSON.stringify({files:assets.length,failed:failures},null,2));
if(failures.length)throw new Error('One or more captured site files failed local HTTP verification');
