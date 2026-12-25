import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
const manifest=JSON.parse(fs.readFileSync('dist/.vite/manifest.json','utf8'));
const seen=new Set();
function visit(key){if(seen.has(key))return;seen.add(key);for(const dependency of manifest[key].imports||[])visit(dependency);}
visit('index.html');
const files=[...seen].map(key=>manifest[key].file);
const bytes=files.reduce((sum,file)=>sum+fs.statSync('dist/'+file).size,0);
const gzip=files.reduce((sum,file)=>sum+gzipSync(fs.readFileSync('dist/'+file)).length,0);
assert.ok(bytes<350000,'Initial JavaScript exceeds the 350 KB budget: '+bytes);
assert.ok(gzip<108000,'Compressed initial JavaScript exceeds 108 KB: '+gzip);
assert.ok(manifest['index.html'].dynamicImports.length>=4,'Secondary features must retain lazy entry points');
console.log(`PASS initial JavaScript: ${bytes} bytes (${gzip} gzip); ${((1-bytes/369471)*100).toFixed(1)}% below the prior release`);
