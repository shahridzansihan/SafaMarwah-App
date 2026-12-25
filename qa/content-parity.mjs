import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {parse} from 'acorn';
const baseline = '6999092c9b17ec28ab03c26aeae12a1bea961ba0';
const html = execFileSync('git', ['show', baseline + ':index.html'], {encoding: 'utf8', maxBuffer: 2 * 1024 * 1024});
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
const source = scripts[1][1];
const data = JSON.parse(fs.readFileSync('src/data/content.json', 'utf8'));
const wanted = new Set(Object.keys(data));
for (const statement of parse(source, {ecmaVersion: 'latest'}).body) {
  if (statement.type !== 'VariableDeclaration') continue;
  for (const declaration of statement.declarations) {
    if (!wanted.has(declaration.id.name)) continue;
    const value = vm.runInNewContext('(' + source.slice(declaration.init.start, declaration.init.end) + ')', Object.create(null), {timeout: 1000});
    assert.deepEqual(JSON.parse(JSON.stringify(value)), data[declaration.id.name], declaration.id.name + ' changed from the original content');
    wanted.delete(declaration.id.name);
  }
}
assert.equal(wanted.size, 0, 'Missing content from baseline');
console.log('PASS content parity: all 24 original content arrays/dictionaries match the published main baseline');
