import fs from 'node:fs';
import path from 'node:path';

// Web and Android consume the same production React output.
const root = path.resolve(import.meta.dirname, '../..');
const source = path.join(root, 'dist');
const out = path.join(root, 'android-capacitor/www');
const index = path.join(source, 'index.html');
if (!fs.existsSync(index)) throw Error('Missing React build. Run npm run build in the repository root first.');
const html = fs.readFileSync(index, 'utf8');
if (!html.includes('type="module"') || !html.includes('./assets/')) throw Error('dist/index.html is not a production React build.');
fs.rmSync(out, {recursive: true, force: true});
fs.cpSync(source, out, {recursive: true});
fs.writeFileSync(path.join(out, 'offline.html'), html);
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'android-capacitor/hybrid-shell.html'), 'utf8'));
console.log('Prepared Android online-first shell with shared React dist/ as offline fallback.');
