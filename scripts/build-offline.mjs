import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

function files(directory) {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
}
const entries = files('dist').filter(file => !file.includes(path.sep + '.vite' + path.sep) && !/\.(?:map|webmanifest)$/.test(file) && !file.endsWith('CNAME'));
const {buildId} = JSON.parse(fs.readFileSync('dist/offline-build.json', 'utf8'));
const version = createHash('sha256');
for (const file of entries.sort()) {version.update(file); version.update(fs.readFileSync(file));}
const cache = 'safamarwah-react-' + version.digest('hex').slice(0, 16);
const core = [...new Set(['./', './index.html', './manifest.webmanifest', ...entries.map(file => './' + path.relative('dist', file).split(path.sep).join('/'))])];
fs.writeFileSync('dist/sw.js', `const CACHE=${JSON.stringify(cache)};
const BUILD_ID=${JSON.stringify(buildId)};
const CORE=${JSON.stringify(core)};
async function offlineStatus(){
  const cache=await caches.open(CACHE);
  const saved=await Promise.all(CORE.map(url=>cache.match(new URL(url,self.registration.scope),{ignoreSearch:true})));
  return {type:'SM_OFFLINE_STATUS',buildId:BUILD_ID,ready:saved.every(Boolean)};
}
self.addEventListener('message',event=>{
  if(!['SM_OFFLINE_STATUS','SM_PREPARE_OFFLINE'].includes(event.data?.type)||!event.ports[0])return;
  event.waitUntil((async()=>{
    if(event.data.type==='SM_PREPARE_OFFLINE'){
      try{await (await caches.open(CACHE)).addAll(CORE);}catch{/* Report incomplete storage accurately. */}
    }
    event.ports[0].postMessage(await offlineStatus());
  })());
});
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)));});
// Activate on the next app launch; avoid mixing an open page with another release's assets.
self.addEventListener('activate',event=>{event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('safamarwah-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})());});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(async()=>await caches.match(new URL('./index.html',self.registration.scope))||Response.error()));return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(request,{ignoreSearch:true});
    if(cached)return cached;
    return fetch(request);
  })());
});
`);
// Disable Jekyll processing for the generated GitHub Pages artifact.
fs.writeFileSync('dist/.nojekyll', '');
console.log(`Generated ${cache}: ${core.length} offline URLs`);
