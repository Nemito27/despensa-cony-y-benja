import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
const dir='dist/server';
await mkdir(dir,{recursive:true});
const assets={};
for(const [path,type] of Object.entries({'index.html':'text/html','app.js':'text/javascript','styles.css':'text/css','config.js':'text/javascript','assets/familia.webp':'image/webp'})){
  assets['/'+path]={type,bytes:(await readFile('docs/'+path)).toString('base64')};
}
const auth=await readFile('server/auth.js','utf8');
const api=(await readFile('server/api.js','utf8')).replace(/^import .*?;\n/,'');
const handler=`
const assets=${JSON.stringify(assets)};
export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/'))return api(request,env);
  const asset=assets[path==='/'?'/index.html':path];
  if(!asset || typeof asset.bytes!=='string')return new Response('No encontrado',{status:404});
  return new Response(Uint8Array.from(atob(asset.bytes),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
}};
`;
await writeFile(dir+'/index.js',[auth,api,handler].join('\n'));
await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
