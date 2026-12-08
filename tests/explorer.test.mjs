import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {appearance,parseAppearance} from '../src/preferences.js';
const ids=['rally','bridge','observatory'];
test('Explorer worlds each have a rendered detail page, original SVG and safe appearance export',()=>{for(const id of ids){assert.ok(fs.existsSync(`dist/assets/${id}.svg`));const h=fs.readFileSync(`dist/themes/${id}/index.html`,'utf8');assert.match(h,/Check display/);assert.match(h,/Advanced effects/);assert.match(h,/separate start action/);assert.ok(h.includes(JSON.parse(fs.readFileSync('release.json')).extension.version));const v=JSON.parse(fs.readFileSync(`dist/downloads/appearances/${id}.json`));assert.equal(v.prefs.theme,id);assert.equal(v.prefs.motion,false);assert.equal(parseAppearance(JSON.stringify(appearance({},id)),id).theme,id);}});
test('homepage features all three worlds and updated counts without claiming payment availability',()=>{const h=fs.readFileSync('dist/index.html','utf8');for(const id of ids)assert.ok(h.includes(`/themes/${id}/`));assert.match(h,/11 Free worlds/);assert.doesNotMatch(h,/All 12 worlds unlocked|all 12 worlds|8 complete original worlds/);assert.match(h,/checkout is not connected/i);});
test('website explains optional local text access and new routines accurately',()=>{const h=fs.readFileSync('dist/privacy/index.html','utf8');assert.match(h,/Word Bites/);assert.match(h,/do not inspect message text/);assert.doesNotMatch(h,/Beta 0.2.0/);});
test('generated 404 and beta-use pages do not claim unlocked Premium access',()=>{for(const p of ['dist/404.html','dist/beta-use/index.html']){const h=fs.readFileSync(p,'utf8');assert.match(h,/11 Free worlds/);assert.doesNotMatch(h,/All 12 worlds unlocked/);}});
test('privacy page uses the release.json extension version and discloses verified Word Bites behavior',()=>{
 const h=fs.readFileSync('dist/privacy/index.html','utf8'),version=JSON.parse(fs.readFileSync('release.json')).extension.version;
 assert.ok(h.includes(`Extension ${version} does not transmit conversation bodies`));
 assert.match(h,/off by default/);assert.match(h,/Allow Word Bites on visible assistant text/);
 assert.match(h,/at most 80 text nodes and 1,536 characters per run/);assert.match(h,/not saved or transmitted/);
 assert.doesNotMatch(fs.readFileSync('src/render.mjs','utf8'),/Beta 0\.2\.0/);
});
