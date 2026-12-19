const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const premium=require('../extension/themes.json').filter(theme=>theme.plan==='pro');
const siteArt=require('../../src/art.json');
const css=fs.readFileSync(path.join(__dirname,'../extension/themes.css'),'utf8');
test('Premium collection ships five distinct drawings on the website and in the extension',()=>{
 assert.equal(premium.length,5);
 const drawings=new Set();
 for(const {id} of premium){
  const art=siteArt[id];
  assert.ok(art.includes('data-edition="'+id+'"'));
  assert.ok(css.includes(encodeURIComponent(art)));
  assert.doesNotMatch(art,/<script|href=|<animate|<foreignObject|\son\w+=/i);
  drawings.add(art.replace(/data-edition="[^"]+"/,''));
 }
 assert.equal(drawings.size,5);
});
test('every focus chapter has its own bounded, deterministic illustration',async()=>{
 const {chapterArt}=await import('../extension/living/art/interior-art.mjs');
 const {WORLDS}=await import('../extension/living/model.mjs');
 const signatures=new Set();
 for(const world of WORLDS){
  for(const stage of world.stages.keys()){
   const art=chapterArt(world.id,stage);
   assert.deepEqual(art,chapterArt(world.id,stage));
   assert.equal(art[1]['data-chapter-art'],world.id+'-'+stage);
   const geometry=JSON.stringify(art[2]);
   assert.doesNotMatch(geometry,/NaN|undefined|Infinity|href|script|animate/);
   assert.ok(!signatures.has(geometry));
   signatures.add(geometry);
   assert.ok(art[2].length<=21);
  }
  assert.throws(()=>chapterArt(world.id,world.stages.length));
 }
 assert.equal(signatures.size,14);
});
