// The extension cannot take payment, so the price it shows must stay labelled as proposed,
// and user-facing copy names the paid tier "Premium" (internal plan ids are unchanged).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=path.join(__dirname,'../extension');
test('upgrade page price stays labelled as a proposed price after script rendering',()=>{const js=fs.readFileSync(path.join(E,'upgrade.js'),'utf8'),html=fs.readFileSync(path.join(E,'upgrade.html'),'utf8');assert.match(html,/\/ month, proposed/);const m=js.match(/getElementById\('price'\)[^;]*textContent:'([^']*)'/);assert.ok(m,'price renderer found');assert.match(m[1],/proposed/);});
test('upgrade and account pages call the paid tier Premium, never Plus',()=>{for(const f of ['upgrade.html','upgrade.js','account.html','account.js']){const text=fs.readFileSync(path.join(E,f),'utf8').replace(/ChatGPT Plus/g,'').replace(/['"](?:plus|test_plus|pro)['"]/g,'');assert.doesNotMatch(text,/\bPlus\b|\bPLUS\b/,f);}});
