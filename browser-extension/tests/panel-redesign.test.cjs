const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const E=path.join(__dirname,'../extension');
require('../extension/commerce-config.js');
const C=require('../extension/core.js'),P=require('../extension/prefs.js'),A=require('../extension/access.js');

// Side-panel redesign: compact header, real tab semantics, one Premium lock
// pattern, attention-only display status, Premium-only naming, plain copy,
// Read preset state and inline form validation. Uses the panel-gaps fixture
// (real panel code, minimal DOM; it does not certify browser layout).
// Minimal DOM fixture, as in workspace.test.cjs, extended with chrome.tabs and
// cancellable clicks. It runs the real panel code, not browser layout.
class Node{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.events={};this.value='';this._text='';this.style={setProperty(k,v){this[k]=v;},getPropertyValue(){return '';},getPropertyPriority(){return '';},removeProperty(k){delete this[k];}};this.classList={toggle:(name,on)=>{const set=new Set(this.className.split(' ').filter(Boolean));on?set.add(name):set.delete(name);this.className=[...set].join(' ');}};}
 set className(value){this.attributes.class=value;} get className(){return this.attributes.class||'';}
 set textContent(value){this._text=String(value);this.children=[];} get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 setAttribute(k,v){this.attributes[k]=String(v);} getAttribute(k){return this.attributes[k]??null;}
 removeAttribute(k){delete this.attributes[k];}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
 append(...nodes){for(let node of nodes){if(typeof node==='string'){const t=new Node('#text');t.textContent=node;node=t;}node.parentNode=this;this.children.push(node);}}
 prepend(...nodes){this.children.unshift(...nodes);for(const n of nodes)n.parentNode=this;}
 replaceChildren(...nodes){for(const n of this.children)n.parentNode=null;this.children=[];this._text='';this.append(...nodes);}
 attachShadow(){this.shadowRoot=new Node('#shadow');this.shadowRoot.parentNode=this;return this.shadowRoot;}
 get isConnected(){return this.connected===true||!!this.parentNode?.isConnected;}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}
 focus(){}
 async click(){const event={target:this,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};for(const fn of this.events.click||[])await fn(event);return event;}
 async dispatch(name,extra={}){for(const fn of this.events[name]||[])await fn({target:this,...extra});}
 matches(selector){if(selector.startsWith('.'))return this.className.split(' ').includes(selector.slice(1));const attr=selector.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(attr)return this.getAttribute(attr[1])!==null&&(attr[2]===undefined||this.getAttribute(attr[1])===attr[2]);return this.tagName.toLowerCase()===selector.toLowerCase();}
 querySelectorAll(selector){return this.children.flatMap(n=>[...(n.matches(selector)?[n]:[]),...n.querySelectorAll(selector)]);}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
}
async function panel({state:initial={},premium=false,activeTab={id:7,url:'https://chatgpt.com/c/current'},diagnostics}={}){
 let state=C.state(initial),revision=1;
 const messages=[],tabCalls=[];
 const html=new Node('html');html.connected=true;
 const document={documentElement:html,body:new Node('body'),hidden:false,createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag),createTextNode:text=>{const n=new Node('#text');n.textContent=text;return n;},getElementById:()=>null,addEventListener(){}};
 const effective=()=>C.state({...state,prefs:A.effective(state.prefs,{premium})});
 const chrome={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,getManifest:()=>({version:'0.9.1'}),onMessage:{addListener(){}},async sendMessage(message){messages.push(message);if(message.kind==='mutate'){state=C.reduce(state,message.action);revision++;}
  if(message.kind==='open-upgrade')return {ok:true};
  if(message.kind==='diagnostics')return diagnostics?.(effective(),revision)||{ok:true,experience:{...P.experience(effective().prefs),revision,state:'applied',visible:true}};
  return {ok:true,state:effective(),desiredPrefs:state.prefs,revision,access:{premium,testSubscription:premium,accessSource:premium?'test':'free'}};}},
  storage:{onChanged:{addListener(){}}},
  tabs:{async query(q){tabCalls.push(['query',q]);return activeTab?[activeTab]:[];},async update(id,props){tabCalls.push(['update',id,props]);},async create(props){tabCalls.push(['create',props]);}}};
 const window={innerWidth:400,addEventListener(){},confirm:()=>true,matchMedia:()=>({matches:false})};
 const context={MoodDockCore:C,ChatDrobePrefs:P,ChatDrobeAccess:A,ChatDrobeCommerceConfig:globalThis.ChatDrobeCommerceConfig,MoodDockPanelCSS:'',document,window,chrome,location:{protocol:'chrome-extension:'},crypto:require('node:crypto').webcrypto,URL,Blob,setTimeout:(fn,d=0)=>d<1000?setTimeout(fn,0):0,clearTimeout,confirm:window.confirm,navigator:{},console};
 vm.runInNewContext(fs.readFileSync(path.join(E,'workspace.js'),'utf8'),context);
 const settle=async()=>{for(let i=0;i<8;i++)await new Promise(resolve=>setTimeout(resolve,0));};
 await settle();const shadow=html.children.find(n=>n.id==='mooddock-root').shadowRoot;
 const find=(tag,label)=>shadow.querySelectorAll(tag).find(n=>n.getAttribute('aria-label')===label||n.textContent===label);
 return {shadow,messages,tabCalls,settle,find,state:()=>state,
  upgrades:()=>messages.filter(m=>m.kind==='open-upgrade'),
  async click(tag,label){const node=find(tag,label);assert.ok(node,'Missing '+tag+': '+label);const event=await node.click();await settle();return event;}};
}


const text=p=>p.shadow.textContent;
const tabs=p=>p.shadow.querySelectorAll('[role]').filter(n=>n.getAttribute('role')==='tab');
async function visitAll(p,fn){for(const label of ['Worlds','Read','Tools','Account','About']){await p.click('button',label);await fn(label);}}

test('header is compact: no tagline or section eyebrows',async()=>{
 const p=await panel();
 assert.equal(p.shadow.querySelector('.tagline'),null);
 assert.doesNotMatch(text(p),/Dress your ChatGPT workspace/);
 await visitAll(p,()=>{assert.equal(p.shadow.querySelector('.eyebrow'),null);assert.ok(p.shadow.querySelector('.sectionTitle'));});
});

test('main navigation is a tab list with aria-selected, roving tabindex and arrow keys',async()=>{
 const p=await panel();
 const list=p.shadow.querySelectorAll('[role]').find(n=>n.getAttribute('role')==='tablist');
 assert.ok(list,'tablist exists');assert.equal(list.getAttribute('aria-label'),'ChatDrobe sections');
 const all=tabs(p);assert.deepEqual(all.map(t=>t.textContent),['Worlds','Read','Tools','Account','About']);
 const selected=()=>all.filter(t=>t.getAttribute('aria-selected')==='true').map(t=>t.textContent);
 assert.deepEqual(selected(),['Worlds']);
 assert.deepEqual(all.map(t=>t.getAttribute('tabindex')),['0','-1','-1','-1','-1']);
 for(const t of all){assert.equal(t.tagName,'BUTTON');assert.equal(t.getAttribute('aria-pressed'),null,'tabs use aria-selected, not aria-pressed');}
 const panelNode=p.shadow.querySelectorAll('[role]').find(n=>n.getAttribute('role')==='tabpanel');
 assert.equal(panelNode.getAttribute('aria-labelledby'),'tab-worlds');
 assert.equal(all[0].getAttribute('aria-controls'),panelNode.getAttribute('id'));
 let focused=null;for(const t of all)t.focus=()=>{focused=t.textContent;};
 await list.dispatch('keydown',{key:'ArrowRight'});await p.settle();
 assert.deepEqual(selected(),['Read']);assert.equal(focused,'Read');
 assert.equal(panelNode.getAttribute('aria-labelledby'),'tab-read');
 await list.dispatch('keydown',{key:'End'});await p.settle();assert.deepEqual(selected(),['About']);
 await list.dispatch('keydown',{key:'ArrowRight'});await p.settle();assert.deepEqual(selected(),['Worlds'],'wraps around');
 await list.dispatch('keydown',{key:'ArrowLeft'});await p.settle();assert.deepEqual(selected(),['About']);
 await list.dispatch('keydown',{key:'Home'});await p.settle();assert.deepEqual(selected(),['Worlds']);
 // Sub-pages of Worlds keep Worlds selected.
 await p.click('button','Advanced effects');assert.deepEqual(selected(),['Worlds']);
});

test('a locked Premium theme card explains Premium in the panel before any account tab opens',async()=>{
 const p=await panel();
 const card=p.find('button','Starlit Cat, Premium, locked');
 assert.ok(card,'accessible name includes Premium and locked');
 assert.equal(card.querySelectorAll('.lockBadge').length,1,'one lock badge');
 assert.equal(card.querySelector('.worldmeta').textContent.includes('Premium'),false,'no duplicated Premium text');
 assert.equal(card.querySelector('.lockBadge').getAttribute('aria-hidden'),'true');
 await card.click();await p.settle();
 assert.equal(p.upgrades().length,0,'no immediate account tab');
 assert.equal(p.tabCalls.length,0);
 assert.equal(p.messages.filter(m=>m.kind==='mutate').length,0);
 const upsell=p.shadow.querySelector('.upsell');assert.equal(upsell.hidden,false);
 assert.match(upsell.textContent,/Starlit Cat is part of Premium/);
 assert.ok(p.find('button','Not now'));
 await p.click('button','Connect account to unlock');
 assert.equal(p.upgrades().length,1);assert.equal(p.upgrades()[0].world,'starlit');
 assert.deepEqual({...p.upgrades()[0].target},{kind:'theme',id:'starlit',motion:'still'});
 assert.equal(upsell.hidden,true);
 assert.equal(p.state().prefs.theme,'mooncat','current appearance unchanged');
});
test('locked Living World and companion cards use the same pattern; Not now dismisses it',async()=>{
 const p=await panel();
 for(const name of ['Rainy Tokyo Loft','Natural Cat']){
  await p.click('button',name+', Premium, locked');
  assert.match(p.shadow.querySelector('.upsell').textContent,new RegExp(name+' is part of Premium'));
  await p.click('button','Not now');assert.equal(p.shadow.querySelector('.upsell').hidden,true);
 }
 assert.equal(p.upgrades().length,0);
 const locks=p.shadow.querySelectorAll('.lockBadge');
 assert.ok(locks.length>=10);for(const l of locks)assert.equal(l.textContent,'Premium');
});
test('Free cards and verified Premium users are not marked locked',async()=>{
 const free=await panel();assert.ok(free.find('button','Select Mooncat Café'));
 assert.equal(free.find('button','Select Mooncat Café').querySelector('.lockBadge'),null);
 const paid=await panel({premium:true});
 assert.ok(paid.find('button','Select Starlit Cat'));assert.equal(paid.shadow.querySelector('.lockBadge'),null);
 assert.equal(paid.shadow.querySelectorAll('.world').filter(c=>c.getAttribute('aria-label').includes('locked')).length,0);
});
test('Explore Premium opens the upgrade information page, not account sign-in',async()=>{
 const p=await panel();await p.click('button','About');await p.click('button','Explore Premium');
 assert.equal(p.upgrades().length,0);
 assert.equal(p.messages.filter(m=>m.kind==='open-account').length,0);
 const created=p.tabCalls.filter(c=>c[0]==='create');
 assert.equal(created.length,1);assert.equal(created[0][1].url,'chrome-extension://test/upgrade.html');
});

test('display status: success hides the box and drops the duplicated page reason',async()=>{
 const p=await panel({diagnostics:(s,revision)=>({ok:true,experience:{...P.experience(s.prefs),revision,state:'applied',visible:true,reason:'Theme settings reached this ChatGPT tab.'}})});
 await p.click('button','Check display');
 const status=p.shadow.querySelector('[data-page-status]').textContent;
 assert.equal(status,'Theme styling reached the active ChatGPT tab.');
 assert.doesNotMatch(status,/Theme settings reached this ChatGPT tab/);
 const box=p.shadow.querySelector('[data-status-tone]');
 assert.equal(box.getAttribute('data-status-tone'),'ok');assert.equal(box.hidden,true);
 assert.equal(p.shadow.querySelector('.status').textContent,'Theme styling reached the active ChatGPT tab.','footer still confirms');
});
test('display status: no ChatGPT tab is a calm neutral hint, not an error',async()=>{
 const p=await panel({diagnostics:()=>({ok:false,error:'Open ChatGPT in the active tab and refresh it.'})});
 await p.click('button','Check display');
 const status=p.shadow.querySelector('[data-page-status]').textContent;
 assert.equal(status,'Your selection is saved. It appears when ChatGPT is open in the active tab.');
 assert.doesNotMatch(status,/not confirmed|refresh it/);
 const box=p.shadow.querySelector('[data-status-tone]');
 assert.equal(box.getAttribute('data-status-tone'),'neutral');assert.equal(box.hidden,false);
 assert.equal(p.shadow.querySelector('.status').className.includes('error'),false);
});
test('display status: blocked and partial pages get the attention box',async()=>{
 for(const state of ['blocked','partial']){
  const p=await panel({diagnostics:(s,revision)=>({ok:true,experience:{...P.experience(s.prefs),revision,state,visible:false,reason:'No clear page space.'}})});
  await p.click('button','Check display');
  const box=p.shadow.querySelector('[data-status-tone]');
  assert.equal(box.getAttribute('data-status-tone'),'attention',state);assert.equal(box.hidden,false);
  assert.match(box.textContent,/No clear page space/);
 }
});

test('user-facing panel text says Premium, never Plus, and drops internal or legal jargon',async()=>{
 for(const premium of [false,true]){
  const p=await panel({premium});
  await visitAll(p,label=>{
   const t=text(p);
   assert.doesNotMatch(t,/\bPlus\b|\bPLUS\b/,label);
   assert.doesNotMatch(t,/tester override|codename|cleared trademark|STRIPE SANDBOX/i,label);
  });
 }
 // Source check: no quoted user string in the panel names the tier Plus.
 const js=fs.readFileSync(path.join(E,'workspace.js'),'utf8');
 const strings=[...js.matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map(m=>m[1]??m[2]);
 assert.deepEqual(strings.filter(s=>/\bPlus\b/.test(s)),[]);
});
test('Account and About keep an honest, plain test-build payment disclosure',async()=>{
 const p=await panel();
 await p.click('button','Account');assert.match(text(p),/Test build — no real payments/);
 await p.click('button','About');assert.match(text(p),/Test build [\d.]+ — no real payments/);
 assert.match(text(p),/test build, no real payments/);
});
test('every visible Word Bites mention carries a one-line explanation',async()=>{
 const p=await panel({premium:true});
 await p.click('button','About');
 assert.match(text(p),/Word Bites \(brief highlights on a few visible words while idle\)/);
 assert.match(text(p),/Word Bites permission \(the optional idle word-highlight effect\)/);
 await p.click('button','Worlds');await p.click('button','Advanced effects');
 assert.match(text(p),/Word Bites is a brief highlight on a few visible assistant words/);
 const q=await panel({premium:true,state:{prefs:{idleMode:'bites',wordBitesConsent:true}}});
 assert.match(text(q),/Word Bites — a brief highlight on a few visible ChatGPT words while you are idle/);
});

test('Read presets show the active one and the quick fixes are secondary',async()=>{
 const p=await panel();await p.click('button','Read');
 const presetGroup=()=>p.shadow.querySelectorAll('[role]').find(n=>n.getAttribute('role')==='group'&&n.getAttribute('aria-label')==='Reading preset');
 assert.ok(presetGroup());
 const pressed=()=>presetGroup().children.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent);
 assert.deepEqual(pressed(),['Balanced'],'defaults match Balanced');
 await p.click('button','Reading');
 assert.deepEqual(pressed(),['Reading']);
 for(const label of ['Use light workspace and panel','Match ChatGPT light / dark']){
  const b=p.find('button',label);assert.ok(b);assert.doesNotMatch(b.className,/\bprimary\b/,label);
 }
});

test('shortcut validation is shown next to the field with aria-invalid and in the footer',async()=>{
 const p=await panel();await p.click('button','Tools');await p.click('button','Shortcuts');
 const name=p.find('input','Shortcut title'),url=p.find('input','Chat URL');
 name.value='Weekly';url.value='https://example.com/x';
 await p.click('button','Save shortcut');
 assert.equal(p.messages.filter(m=>m.kind==='mutate').length,0,'invalid input is not sent');
 assert.equal(url.getAttribute('aria-invalid'),'true');assert.equal(name.getAttribute('aria-invalid'),null);
 const slot=p.shadow.querySelectorAll('.fieldError').find(n=>n.getAttribute('id')===url.getAttribute('aria-describedby'));
 assert.ok(slot);assert.equal(slot.hidden,false);assert.match(slot.textContent,/isn’t a ChatGPT chat link/);
 const footer=p.shadow.querySelector('.status');assert.match(footer.textContent,/isn’t a ChatGPT chat link/);assert.ok(footer.className.includes('error'));
 await url.dispatch('input');assert.equal(url.getAttribute('aria-invalid'),null);assert.equal(slot.hidden,true);
 url.value='https://chatgpt.com/c/abc-123';await p.click('button','Save shortcut');
 assert.equal(p.state().bookmarks.length,1);
});
test('prompt and workspace forms mark each empty required field',async()=>{
 const p=await panel();await p.click('button','Tools');
 await p.click('button','Save prompt');
 assert.equal(p.find('input','Prompt title').getAttribute('aria-invalid'),'true');
 assert.equal(p.find('textarea','Prompt text').getAttribute('aria-invalid'),'true');
 assert.equal(p.messages.filter(m=>m.kind==='mutate').length,0);
 await p.click('button','Read');await p.click('button','Save workspace');
 assert.equal(p.find('input','Workspace name').getAttribute('aria-invalid'),'true');
 assert.match(p.shadow.querySelector('.status').textContent,/Name this workspace first/);
});

test('panel.css keeps a 12px type floor, visible focus and reduced motion',()=>{
 const css=fs.readFileSync(path.join(E,'panel.css'),'utf8');
 const sizes=[...css.matchAll(/font-size:\s*([\d.]+)px/g),...css.matchAll(/font:\s*\d+\s+([\d.]+)px/g)].map(m=>Number(m[1]));
 assert.ok(sizes.length>20);
 for(const size of sizes)if(size!==0)assert.ok(size>=12,'font-size below 12px: '+size);
 assert.doesNotMatch(css,/\.eyebrow|\.tagline/);
 assert.match(css,/button:focus-visible[^{]*\{outline:3px solid var\(--ui-accent\)/);
 assert.match(css,/\.tab\[aria-selected=true\]/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\*\{transition:none!important/);
 const generated=fs.readFileSync(path.join(E,'panel-style.js'),'utf8');
 assert.ok(generated.includes(JSON.stringify(css)),'panel-style.js is rebuilt from panel.css');
});
test('panel tokens keep 4.5:1 text contrast in light and dark',()=>{
 const css=fs.readFileSync(path.join(E,'panel.css'),'utf8');
 const blocks=[css.match(/:host\{--ui-bg[^}]+\}/)[0],css.match(/:host\(\[data-panel-mode="dark"\]\)\{[^}]+\}/)[0]];
 for(const block of blocks){
  const v=Object.fromEntries([...block.matchAll(/--ui-([\w-]+):(#[0-9a-f]{6})/g)].map(m=>[m[1],m[2]]));
  for(const fg of ['text','muted','accent','danger'])for(const bg of ['bg','surface','soft','warn-bg'])assert.ok(P.contrast(v[fg],v[bg])>=4.5,`${fg} on ${bg}: ${P.contrast(v[fg],v[bg])}`);
  assert.ok(P.contrast(v['badge-ink'],v['badge-bg'])>=4.5,'lock badge');
  assert.ok(P.contrast(v['button-ink'],v.accent)>=4.5,'primary button');
 }
});
