// Guards for the ChatGPT answer polish in theme.css (code blocks, tables, typography, composer focus/send).
// The colour checks evaluate the derivations exactly as written in theme.css, so editing a mix percentage,
// a hue rotation or the variable a token uses is re-checked against all 38 palette variants.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../extension/prefs.js');
const base=path.join(__dirname,'../extension');
const SCOPE='html[data-md-enabled="true"]';
const source=()=>fs.readFileSync(path.join(base,'theme.css'),'utf8');

// ---- minimal CSS parser: rules with their enclosing at-rule chain ----
const strip=css=>css.replace(/\/\*[\s\S]*?\*\//g,'');
function splitTop(text,sep){const out=[];let depth=0,cur='';for(const ch of text){if(ch==='(')depth++;if(ch===')')depth--;if(ch===sep&&!depth){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out.map(s=>s.trim()).filter(Boolean);}
function parse(css,at=[]){
 const rules=[];let i=0;
 while(i<css.length){
  const open=css.indexOf('{',i);if(open<0)break;
  const prelude=css.slice(i,open).trim();let depth=1,j=open+1;
  while(j<css.length&&depth){if(css[j]==='{')depth++;else if(css[j]==='}')depth--;j++;}
  const body=css.slice(open+1,j-1);
  if(/^@keyframes/.test(prelude)){}
  else if(/^@(media|supports)/.test(prelude))rules.push(...parse(body,[...at,prelude]));
  else rules.push({at,selectors:splitTop(prelude,','),decls:splitTop(body,';').map(d=>{const k=d.indexOf(':');return [d.slice(0,k).trim(),d.slice(k+1).trim()];})});
  i=j;
 }
 return rules;
}
function block(css){const a=css.indexOf('/* page-polish:start'),b=css.indexOf('/* page-polish:end */');assert.ok(a>=0&&b>a,'page-polish block markers missing');return strip(css.slice(a,b));}

// ---- colour model (sRGB, color-mix in srgb, OKLCH relative colours with per-channel clipping) ----
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,gam=v=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055,clip=v=>Math.min(1,Math.max(0,v));
const fromHex=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
const toHex=rgb=>'#'+rgb.map(v=>Math.round(clip(v)*255).toString(16).padStart(2,'0')).join('');
function toOklch(rgb){const[r,g,b]=rgb.map(lin);
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 const L=.2104542553*l+.7936177850*m-.0040720468*s,A=1.9779984951*l-2.4285922050*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.8086757660*s;
 return [L,Math.hypot(A,B),(Math.atan2(B,A)*180/Math.PI+360)%360];}
function fromOklch([L,C,H]){const A=C*Math.cos(H*Math.PI/180),B=C*Math.sin(H*Math.PI/180);
 const l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.2914855480*B)**3;
 return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s].map(v=>clip(gam(clip(v))));}
const channel=(expr,name,value)=>{
 if(expr===name)return value;
 if(/^[\d.]+$/.test(expr))return +expr;
 let k=expr.match(new RegExp(`^calc\\(([\\d.]+) - ${name}\\)$`));if(k)return k[1]-value;
 let m=expr.match(new RegExp(`^calc\\(${name} ([+-]) ([\\d.]+)\\)$`));if(m)return m[1]==='+'?value+ +m[2]:value-m[2];
 m=expr.match(new RegExp(`^max\\(${name}, ?([\\d.]+)\\)$`));if(m)return Math.max(value,+m[1]);
 throw new Error(`unsupported oklch channel "${expr}"`);
};
// Resolves a CSS colour expression to opaque sRGB [0..1]^3 against a variable environment.
function resolve(expr,env,seen=[]){
 expr=expr.replace(/!important$/,'').trim();
 let m;
 if(/^#[0-9a-f]{6}$/i.test(expr))return fromHex(expr);
 if((m=expr.match(/^var\((--[\w-]+)(?:,(.*))?\)$/))){
  if(env[m[1]]!==undefined){assert.ok(!seen.includes(m[1]),'cyclic '+m[1]);return resolve(env[m[1]],env,[...seen,m[1]]);}
  if(m[2]!==undefined)return resolve(m[2],env,seen);
  throw new Error('undefined '+m[1]);
 }
 if((m=expr.match(/^color-mix\(in srgb,(.*)\)$/))){
  const[a,b]=splitTop(m[1],',');const pa=a.match(/^(.*?) ([\d.]+)%$/);assert.ok(pa,'color-mix needs an explicit first percentage: '+expr);
  assert.ok(b!=='transparent'&&!/^#[0-9a-f]{8}$/i.test(b),'text/background colours must be opaque: '+expr);
  const p=pa[2]/100,x=resolve(pa[1],env,seen),y=resolve(b,env,seen);return x.map((v,i)=>v*p+y[i]*(1-p));
 }
 if((m=expr.match(/^oklch\(from (var\([^)]*\)) (.*)\)$/))){
  const parts=[];let depth=0,cur='';for(const ch of m[2]){if(ch==='(')depth++;if(ch===')')depth--;if(ch===' '&&!depth){parts.push(cur);cur='';}else cur+=ch;}parts.push(cur);
  assert.equal(parts.length,3,'oklch() needs l c h: '+expr);
  const[L,C,H]=toOklch(resolve(m[1],env,seen));
  return fromOklch([channel(parts[0],'l',L),channel(parts[1],'c',C),((channel(parts[2],'h',H)%360)+360)%360]);
 }
 throw new Error('unsupported colour expression: '+expr);
}
const contrast=(a,b)=>P.contrast(toHex(a),toHex(b));

// ---- environment per palette variant: palette + generated link/button-ink + block variables ----
function variants(){
 const palettes=require('../extension/palettes.json'),themes=fs.readFileSync(path.join(base,'themes.css'),'utf8');const out=[];
 for(const[id,modes]of Object.entries(palettes))for(const[mode,p]of Object.entries(modes)){
  const line=themes.split('\n').find(l=>l.startsWith(`html[data-md-theme="${id}"][data-md-scheme="${mode}"]`));
  const env={};for(const[k,v]of Object.entries(p))env['--md-'+k]=v;
  env['--md-link']=line.match(/--md-link:(#[0-9a-f]{6})/)[1];env['--md-button-ink']=line.match(/--md-button-ink:(#[0-9a-f]{6})/)[1];
  out.push({id,mode,env});
 }
 assert.equal(out.length,38,'expected 38 palette variants');
 return out;
}
const varRule=(rules,mode,supports)=>{const env={};for(const r of rules){
 const sup=r.at.some(a=>a.startsWith('@supports'));if(sup!==supports)continue;if(r.at.some(a=>a.startsWith('@media')))continue;
 for(const s of r.selectors){const ok=[`${SCOPE} [data-message-author-role]`,`${SCOPE}[data-md-scheme="${mode}"] [data-message-author-role]`,`${SCOPE} form:has(#prompt-textarea)`].includes(s);if(!ok)continue;
  for(const[k,v]of r.decls)if(k.startsWith('--md-'))env[k]=v;}
}return env;};
// Colour of the first block rule whose selector contains `needle`.
function colourOf(rules,needle,prop='color'){for(const r of rules)if(r.selectors.some(s=>s.includes(needle))){const d=r.decls.find(([k])=>k===prop);if(d)return d[1].replace(/!important$/,'');}throw new Error(`no ${prop} for ${needle}`);}
function fullRules(css){return parse(strip(css));}
// In-file (outside the block) rules the polish depends on: the pre surface and inline-code fill.
function outsideColour(css,selectorEnd,prop){const r=fullRules(css).find(r=>r.at.length===0&&r.selectors.some(s=>s===`${SCOPE} [data-message-author-role] ${selectorEnd}`)&&r.decls.some(([k])=>k===prop));assert.ok(r,`missing ${selectorEnd} ${prop}`);return r.decls.find(([k])=>k===prop)[1].replace(/!important$/,'');}

function checkContrast(css){
 const rules=parse(block(css)),failures=[];
 const syntax={keyword:'.hljs-keyword',string:'.hljs-string',number:'.hljs-number',title:'.hljs-title',comment:'.hljs-comment'};
 for(const{id,mode,env:palette}of variants())for(const supports of [true,false]){
  const env={...palette,...varRule(rules,mode,false),...(supports?varRule(rules,mode,true):{})};
  const need=(label,fg,bg,min=4.5)=>{const c=contrast(resolve(fg,env),resolve(bg,env));if(!(c>=min))failures.push(`${id}/${mode}${supports?'':' (no relative colour)'} ${label} ${c.toFixed(2)}`);};
  const codeBg=outsideColour(css,'pre','background');
  for(const[name,sel]of Object.entries(syntax)){need(`syntax ${name} on code surface`,colourOf(rules,sel),codeBg);need(`syntax ${name} on panel`,colourOf(rules,sel),'var(--md-panel)');}
  need('code header text on header strip',colourOf(rules,'[data-testid="code-block-toolbar"]'),colourOf(rules,'[data-testid="code-block-toolbar"]','background'));
  need('table header text on header row',colourOf(rules,'table thead th'),colourOf(rules,'table thead th','background'));
  need('table text on table card','var(--md-text)',colourOf(rules,'.markdown table','background'));
  need('table text on zebra row','var(--md-text)',colourOf(rules,'tr:nth-child(even) td','background'));
  for(const surface of ['bg','surface'])need(`h3 on ${surface}`,colourOf(rules,'.markdown h3'),`var(--md-${surface})`);
  need('list marker on bg',colourOf(rules,'li::marker'),'var(--md-bg)');
  need('inline code text on tint','var(--md-text)',outsideColour(css,'code:not(pre code)','background'));
  const send=colourOf(rules,'button[data-testid="send-button"]','background').match(/^linear-gradient\([^,]+,(.*)\)$/);assert.ok(send,'send button gradient');
  for(const stop of splitTop(send[1],','))need('send icon on gradient stop','var(--md-button-ink)',stop.replace(/ [\d.]+%$/,''));
 }
 return failures;
}
function distinctSyntax(css){
 const rules=parse(block(css)),bad=[];
 for(const{id,mode,env:palette}of variants()){
  const env={...palette,...varRule(rules,mode,false),...varRule(rules,mode,true)};
  const cols=['.hljs-keyword','.hljs-string','.hljs-number','.hljs-title'].map(s=>toOklch(resolve(colourOf(rules,s),env)));
  for(let i=0;i<cols.length;i++)for(let j=i+1;j<cols.length;j++){const[a,b]=[cols[i],cols[j]];const d=Math.hypot(a[0]-b[0],a[1]*Math.cos(a[2]*Math.PI/180)-b[1]*Math.cos(b[2]*Math.PI/180),a[1]*Math.sin(a[2]*Math.PI/180)-b[1]*Math.sin(b[2]*Math.PI/180));if(d<.08)bad.push(`${id}/${mode} tokens ${i},${j} too similar (ΔE ${d.toFixed(3)})`);}
 }
 return bad;
}
function unscoped(css,{blockOnly=false}={}){
 const rules=blockOnly?parse(block(css)):fullRules(css),bad=[];
 for(const r of rules)for(const s of r.selectors){
  if(s.startsWith(SCOPE))continue;
  if(!blockOnly&&/#chatdrobe-|\(chatdrobe-idle-bite\)/.test(s))continue; // ChatDrobe's own nodes/highlight
  bad.push(s);
 }
 return {bad,count:rules.length};
}
const FORBIDDEN=/^(display|position|order|visibility|float|z-index|inset|top|right|bottom|left|transform|translate|rotate|scale|width|height|min-width|max-width|min-height|max-height|inline-size|block-size|margin(-.*)?|flex(-.*)?|grid(-.*)?|align-self|justify-self|place-self|overflow(-.*)?|clip|clip-path|content|pointer-events|font-size|font|line-height|zoom|contain)$/;
function hiding(css){
 const rules=parse(block(css)),bad=[];
 for(const r of rules)for(const[k,v]of r.decls){
  if(FORBIDDEN.test(k)&&!(k==='display'&&v.replace(/!important/,'')==='block'&&r.selectors.every(s=>/pre>code$/.test(s))))bad.push(`${r.selectors[0]} { ${k}:${v} }`);
  if(k==='opacity'&&parseFloat(v)<.5)bad.push(`${r.selectors[0]} { opacity:${v} }`);
 }
 const animated=rules.filter(r=>!r.at.length&&r.decls.some(([k])=>/^(transition|animation)/.test(k)));
 const calmed=rules.filter(r=>r.at.some(a=>/prefers-reduced-motion:\s*reduce/.test(a))&&r.decls.some(([k,v])=>/^(transition|animation)$/.test(k)&&/^none/.test(v)));
 for(const r of animated)for(const s of r.selectors)if(!calmed.some(c=>c.selectors.includes(s)))bad.push('no reduced-motion override for '+s);
 return bad;
}

test('page polish: every theme.css rule is scoped under html[data-md-enabled="true"] (ChatDrobe-owned nodes excepted)',()=>{
 const css=source(),all=unscoped(css),own=unscoped(css,{blockOnly:true});
 assert.deepEqual(all.bad,[]);assert.deepEqual(own.bad,[]);assert.ok(own.count>=25,`page-polish block has ${own.count} rules`);
});
test('page polish: syntax, table header, h3, inline code and send colours meet 4.5:1 for all 38 palette variants',()=>{
 assert.deepEqual(checkContrast(source()),[]);
});
test('page polish: derived syntax colours stay visibly distinct',()=>{assert.deepEqual(distinctSyntax(source()),[]);});
test('page polish: no hiding, moving, reordering or resizing properties; motion respects reduced-motion',()=>{
 assert.deepEqual(hiding(source()),[]);
 const css=source();assert.ok(!/form:has\(#prompt-textarea\):focus-within\{[^}]*outline:\s*none/.test(strip(css)),'focus ring must not be removed');
});
test('page polish: code blocks use one padding layer and keep the relative-colour fallback',()=>{
 const css=strip(source());
 assert.match(css,/\[data-message-author-role\] pre\{[^}]*padding:0!important/);
 assert.match(css,/--md-syn-str:var\(--md-link\)/);assert.match(css,/@supports \(color:oklch\(from red l c h\)\)/);
});


// Living Worlds hide while composer geometry animates (engine.mjs nativeLayoutMoving), so a
// composer transition would blink the world out on every focus change.
test('no transitions or animations on composer elements',()=>{const css=require('node:fs').readFileSync(require('node:path').join(__dirname,'../extension/theme.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');const bad=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,sel,body])=>/prompt-textarea|composer|thread-bottom/.test(sel)&&/\b(transition|animation)\s*:(?!\s*none)/.test(body)).map(m=>m[1].trim());assert.deepEqual(bad,[]);});
