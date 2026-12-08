// Themes must stay visibly distinct, and Premium themes visibly richer, without losing readability.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=path.join(__dirname,'../extension');
const palettes=require('../extension/palettes.json');
const css=fs.readFileSync(path.join(E,'theme.css'),'utf8'),themesCss=fs.readFileSync(path.join(E,'themes.css'),'utf8');
const premium=fs.readFileSync(path.join(E,'access.js'),'utf8').match(/premiumIds=Object\.freeze\(\[([^\]]*)\]\)/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));

const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
function oklab(h){const [r,g,b]=rgb(h).map(lin);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
const dE=(a,b)=>{const x=oklab(a),y=oklab(b);return 100*Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
const lum=h=>{const [r,g,b]=rgb(h).map(lin);return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const mix=(top,bottom,w)=>'#'+rgb(top).map((v,i)=>Math.round(v*w+rgb(bottom)[i]*(1-w)).toString(16).padStart(2,'0')).join('');

test('no two themes are near-duplicates: each pair differs clearly in background/panel or accent (ΔE OKLab ≥ 4)',()=>{
 const ids=Object.keys(palettes),close=[];
 for(const mode of ['light','dark'])for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const a=palettes[ids[i]][mode],b=palettes[ids[j]][mode];
  const score=Math.max(dE(a.bg,b.bg),dE(a.panel,b.panel),dE(a.accent,b.accent));
  if(score<4)close.push(`${mode} ${ids[i]}/${ids[j]} ${score.toFixed(1)}`);
 }
 assert.deepEqual(close,[]);
});

test('the formerly identical pairs are now far apart',()=>{
 for(const [a,b,mode] of [['starlit','sentinel','light'],['circuit','aurora','light'],['bridge','observatory','light'],['bridge','observatory','dark']]){
  const p=palettes[a][mode],q=palettes[b][mode];
  assert.ok(Math.max(dE(p.bg,q.bg),dE(p.panel,q.panel),dE(p.accent,q.accent))>=5.5,`${a}/${b} ${mode}`);
 }
});

const block=css.slice(css.indexOf('/* premium-atmosphere:start'),css.indexOf('/* premium-atmosphere:end'));

test('Premium atmosphere is scoped to Premium theme ids with decoration on, and has no motion',()=>{
 assert.ok(block.length>200,'atmosphere block present');
 const ids=[...new Set([...block.matchAll(/data-md-theme="(\w+)"/g)].map(m=>m[1]))].sort();
 assert.deepEqual(ids,[...premium].sort());
 for(const rule of block.split('}').filter(r=>r.includes('background')))assert.match(rule,/\[data-md-decoration="true"\]/,rule.slice(0,120));
 assert.doesNotMatch(block,/transition|animation|display\s*:\s*none|visibility/);
});

test('wash layers come first so per-layer attachment lists cannot slide with two-layer patterns',()=>{
 assert.match(block,/background-image:var\(--md-wash\),var\(--md-pattern\)!important;background-size:auto,auto,var\(--md-pattern-size\)!important;background-attachment:fixed,fixed,scroll,scroll!important;/);
 for(const p of themesCss.matchAll(/--md-pattern:([^;]+);/g))assert.ok(p[1].split(/,(?![^(]*\))/).length<=2,'pattern has at most two layers');
});

test('text, secondary text and links stay readable on the strongest Premium wash tint',()=>{
 const pct=(mode)=>{const scope=mode==='dark'?block.match(/\[data-md-scheme="dark"\][^{]*\{--md-wash-a:(\d+)%;--md-wash-b:(\d+)%/):block.match(/\{\s*--md-wash-a:(\d+)%;--md-wash-b:(\d+)%/);return [+scope[1]/100,+scope[2]/100];};
 const failures=[];
 for(const id of premium){
  const second=block.match(new RegExp(`data-md-theme="${id}"\\]\\{--md-wash-2:(#[0-9a-f]{6})`))[1];
  for(const mode of ['light','dark']){
   const p=palettes[id][mode],[a,b]=pct(mode);
   const link=themesCss.match(new RegExp(`data-md-theme="${id}"\\]\\[data-md-scheme="${mode}"\\]\\{[^}]*--md-link:(#[0-9a-f]{6})`))[1];
   // Worst case: both washes overlap at full strength over the page background.
   const worst=mix(second,mix(p.accent,p.bg,a),b);
   for(const [name,colour,min] of [['text',p.text,7],['muted',p.muted,4.5],['link',link,4.5]]){const c=contrast(colour,worst);if(c<min)failures.push(`${id} ${mode} ${name} ${c.toFixed(2)}`);}
  }
 }
 assert.deepEqual(failures,[]);
});
