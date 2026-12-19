import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const server=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),root=path.resolve(server,'..');
// Production code only: top-level server modules and Vercel API functions (not tests/integration/node_modules).
const sources=[...fs.readdirSync(server).filter(f=>f.endsWith('.mjs')).map(f=>path.join(server,f)),...fs.readdirSync(path.join(root,'api')).filter(f=>/\.m?js$/.test(f)).map(f=>path.join(root,'api',f))];
const READ=/\b(?:process\.env|env)(?:\.([A-Z][A-Z0-9_]*)|\[\s*['"]([A-Z][A-Z0-9_]*)['"]\s*\])/g;

function readVariables(){
 const found=new Map();
 for(const file of sources){const code=fs.readFileSync(file,'utf8');for(const m of code.matchAll(READ)){const name=m[1]||m[2];if(!found.has(name))found.set(name,path.relative(root,file));}}
 return found;
}

test('every environment variable read by production server/api code is documented in server/.env.example',()=>{
 const example=fs.readFileSync(path.join(server,'.env.example'),'utf8'),found=readVariables();
 assert.ok(found.size>=20,'scanner found too few variables: '+[...found.keys()].join(','));
 const missing=[...found].filter(([name])=>!new RegExp('(^|[^A-Z0-9_])'+name+'([^A-Z0-9_]|$)','m').test(example)).map(([name,file])=>name+' ('+file+')');
 assert.deepEqual(missing,[],'Add to server/.env.example: '+missing.join(', '));
});

test('server/.env.example contains placeholders, not secrets',()=>{
 const example=fs.readFileSync(path.join(server,'.env.example'),'utf8');
 assert.doesNotMatch(example,/sk_(test|live)_[A-Za-z0-9]{8,}|whsec_[A-Za-z0-9]{8,}|re_[A-Za-z0-9_-]{16,}|BEGIN [A-Z ]*PRIVATE KEY|scrypt-v1\$[a-f0-9]{32}/);
 assert.match(example,/^BILLING_MODE=off$/m);
});
