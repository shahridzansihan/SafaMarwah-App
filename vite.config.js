import {defineConfig} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
function files(directory){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(path.join(directory,entry.name)):[path.join(directory,entry.name)]);}
const hash=createHash('sha256');
for(const file of [...files('src'),...files('public'),'package-lock.json'].sort()){hash.update(file);hash.update(fs.readFileSync(file));}
const buildId=hash.digest('hex').slice(0,16);
export default defineConfig({base:'./',define:{__SM_BUILD_ID__:JSON.stringify(buildId)},build:{target:'es2022',manifest:true},server:{host:'0.0.0.0'},plugins:[{name:'offline-build-identity',generateBundle(){this.emitFile({type:'asset',fileName:'offline-build.json',source:JSON.stringify({buildId})});}}]});
