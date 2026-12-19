import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const P=createRequire(import.meta.url)('../browser-extension/extension/prefs.js');
const themes=JSON.parse(fs.readFileSync('src/themes.json'));
test('catalog preserves 19 unique worlds and 14 proposed free themes',()=>{assert.equal(themes.length,19);assert.equal(new Set(themes.map(t=>t.id)).size,19);assert.equal(themes.filter(t=>t.plan==='free').length,14);});
test('every world has a pre-rendered page and compatible appearance export',()=>{for(const t of themes){assert.ok(fs.readFileSync(`dist/themes/${t.id}/index.html`,'utf8').includes(t.name.replaceAll('&','&amp;')));const appearance=JSON.parse(fs.readFileSync(`dist/downloads/appearances/${t.id}.json`));assert.equal(appearance.format,'chatdrobe-appearance');assert.equal(appearance.version,1);assert.equal(appearance.prefs.theme,t.id);assert.equal(appearance.prefs.motion,false);assert.equal(P.scheme(P.prefs(appearance.prefs)),t.dark?'dark':'light');}});
test('static output excludes extension runtime and remains private by default',()=>{assert.ok(!fs.existsSync('dist/browser-extension'));assert.ok(!fs.existsSync('dist/background.js'));assert.match(fs.readFileSync('dist/robots.txt','utf8'),/Disallow: \//);assert.ok(!JSON.parse(fs.readFileSync('package.json')).dependencies);});
test('internal go-to-market strategy is not published, linked or listed in the sitemap',()=>{
 const manifest=JSON.parse(fs.readFileSync('dist/build-manifest.json','utf8'));
 assert.equal(manifest.routes.includes('/go-to-market/'),false);assert.equal(fs.existsSync('dist/go-to-market'),false);
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
 for(const file of walk('dist').filter(f=>/\.(html|xml|txt|json)$/.test(f)))assert.doesNotMatch(fs.readFileSync(file,'utf8'),/go-to-market/,file);
 assert.ok(fs.existsSync('docs/GO-TO-MARKET.md'));
});
test('build manifest versions come from package.json and release.json, not hardcoded values',()=>{
 const manifest=JSON.parse(fs.readFileSync('dist/build-manifest.json','utf8'));
 assert.equal(manifest.websiteVersion,JSON.parse(fs.readFileSync('package.json','utf8')).version);
 assert.equal(manifest.extensionVersion,JSON.parse(fs.readFileSync('release.json','utf8')).extension.version);
});

// When the mobile layout hides a headline <br>, the words on either side must stay separated.
test('living-worlds hero keeps a space where the mobile layout hides a line break',()=>{const html=fs.readFileSync('src/living-collection.mjs','utf8');assert.match(html,/Make ChatGPT <br>/);assert.doesNotMatch(html,/ChatGPT<br><span class="italic">feel/);});

// The paid tier is called "Premium" everywhere users can read it; internal plan ids are unchanged.
test('built website never calls the paid tier Plus',()=>{const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);const hits=walk('dist').filter(f=>/\.(html|js|mjs|json)$/.test(f)).filter(f=>/\b(Plus|PLUS)\b/.test(fs.readFileSync(f,'utf8').replace(/ChatGPT Plus/g,'')));assert.deepEqual(hits,[]);});
