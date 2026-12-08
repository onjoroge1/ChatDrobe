// The redesigned upgrade page shows real scene art; its claims must stay tied to the code that backs them.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=path.join(__dirname,'../extension');
const read=f=>fs.readFileSync(path.join(E,f),'utf8');

test('upgrade page loads its own stylesheet and the still-preview module; account keeps upgrade.css',()=>{
 const html=read('upgrade.html');
 assert.match(html,/href="upgrade-page\.css"/);
 assert.match(html,/<script type="module" src="upgrade-preview\.mjs"><\/script>/);
 assert.match(read('account.html'),/href="upgrade\.css"/,'account page styling must not change with the upgrade redesign');
 assert.doesNotMatch(read('account.html'),/upgrade-page\.css/);
});

test('free theme count on the page matches the theme catalogue minus Premium ids',()=>{
 const themes=require('../extension/themes.json'),list=Array.isArray(themes)?themes:(themes.themes||Object.values(themes));
 const premium=read('access.js').match(/premiumIds=Object\.freeze\(\[([^\]]*)\]\)/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));
 const free=list.filter(t=>!premium.includes(t.id)).length;
 assert.ok(premium.length>=4);
 assert.match(read('upgrade.html'),new RegExp(`\\b${free} original themes`));
 assert.match(read('upgrade.html'),new RegExp(`${premium.length} extra themes`));
});

test('preview offers only real controls: worlds and day/dusk/night, no motion buttons for a still render',()=>{
 const html=read('upgrade.html');
 const lights=[...html.matchAll(/data-light="(\w+)"/g)].map(m=>m[1]);
 assert.deepEqual(lights,['day','dusk','night']);
 assert.deepEqual([...html.matchAll(/data-world="(\w+)"/g)].map(m=>m[1]),['tokyo','train','starship','cat']);
 assert.doesNotMatch(html,/data-motion|aria-pressed="[^"]*"[^>]*>(?:Still|Subtle|Playful)</);
 assert.match(html,/A still render of the extension's own scene art/);
});

test('preview module renders local scene code only: no network, storage, messaging or HTML injection',()=>{
 const js=read('upgrade-preview.mjs');
 assert.deepEqual([...js.matchAll(/from '([^']+)'/g)].map(m=>m[1]).sort(),['./living/model.mjs','./living/quiet-scene.mjs']);
 assert.doesNotMatch(js,/\b(fetch|XMLHttpRequest|WebSocket|sendMessage|chrome\.storage|innerHTML|insertAdjacentHTML)\b/);
});

test('both sign-in controls open the same account action and nothing else unlocks Premium',()=>{
 const html=read('upgrade.html'),js=read('upgrade.js');
 assert.match(html,/data-account>Sign in \/ manage access<\/button>/);
 assert.match(js,/querySelectorAll\('\[data-account\]'\)\]\)node\.addEventListener\('click',openAccount\)/);
 assert.match(js,/kind:'open-account'/);
 assert.doesNotMatch(js,/kind:'(?:billing-start|tester-preview|mutate)'/);
});
test('in-extension plan card derives its Free world count from the catalogue',()=>{
 const src=require('fs').readFileSync(require('path').join(__dirname,'../extension/workspace.js'),'utf8');
 assert.doesNotMatch(src,/'\d+ original starter worlds'/);
 assert.match(src,/\$\{C\.THEMES\.filter\(t=>t\.plan==='free'\)\.length\} original starter worlds/);
});
