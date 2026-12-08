const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const E=path.join(__dirname,'../extension');
require('../extension/commerce-config.js');
const C=require('../extension/core.js'),P=require('../extension/prefs.js'),A=require('../extension/access.js');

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
 const chrome={runtime:{id:'test',getManifest:()=>({version:'0.9.1'}),onMessage:{addListener(){}},async sendMessage(message){messages.push(message);if(message.kind==='mutate'){state=C.reduce(state,message.action);revision++;}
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

test('1: Subtle and Playful are visibly locked for Free and explain Premium before any account tab opens',async()=>{
 const p=await panel();
 for(const label of ['Subtle','Playful']){
  // Changed with the panel redesign: one lock pattern, named like locked cards.
  const choice=p.find('button',label+', Premium, locked');assert.ok(choice,label+' is marked as Premium');
  assert.equal(choice.querySelector('.lockBadge')?.textContent,'Premium');
 }
 assert.equal(p.find('button','Still').querySelector('.lockBadge'),null);
 await p.click('button','Playful, Premium, locked');
 assert.equal(p.upgrades().length,0,'no silent redirect');
 assert.equal(p.messages.filter(m=>m.kind==='mutate').length,0);
 const upsell=p.shadow.querySelector('.upsell');assert.equal(upsell.hidden,false);
 assert.match(upsell.textContent,/Playful motion is part of Premium/);
 await p.click('button','Connect account to unlock');
 assert.equal(p.upgrades().length,1);assert.equal(p.upgrades()[0].target.motion,'playful');
 assert.equal(upsell.hidden,true);
});
test('1: entitled users see no motion locks',async()=>{
 const p=await panel({premium:true});
 assert.ok(p.find('button','Subtle'));assert.equal(p.shadow.querySelector('.motionOptions .lockBadge'),null);
});
test('2: applying a saved workspace with Premium settings names them and offers an upgrade action instead of redirecting',async()=>{
 const living=C.selectExperience({}, {kind:'living',id:'tokyo',motion:'playful'});
 const p=await panel({state:{presets:[{id:'w',name:'Night desk',prefs:living}]}});
 await p.click('button','Read');await p.click('button','Apply');
 assert.equal(p.upgrades().length,0);
 const text=p.shadow.querySelector('.upsell').textContent;
 // Changed with the panel redesign: user-facing copy says Premium only, never Plus.
 assert.match(text,/saved workspace “Night desk” contains Premium settings/);assert.doesNotMatch(text,/\bPlus\b/);
 assert.match(text,/Rainy Tokyo Loft/);assert.match(text,/Playful motion/);
 assert.match(p.shadow.querySelector('.status').textContent,/Premium required/);
 await p.click('button','Connect account to unlock');
 assert.equal(p.upgrades().length,1);assert.equal(p.upgrades()[0].target.livingWorld,'tokyo');
 assert.equal(P.experience(p.state().prefs).kind,'theme','local appearance unchanged');
});
test('2: importing an appearance with Premium settings shows a status message with an upgrade action',async()=>{
 const p=await panel();await p.click('button','About');
 const input=p.find('input','Import appearance JSON');
 input.files=[{size:200,text:async()=>JSON.stringify({format:'chatdrobe-appearance',version:1,prefs:{theme:'starlit'}})}];
 await input.dispatch('change');await p.settle();
 assert.equal(p.upgrades().length,0);
 assert.match(p.shadow.querySelector('.upsell').textContent,/This appearance file contains Premium settings: Starlit Cat theme/);
 assert.ok(p.find('button','Connect account to unlock'));
 await p.click('button','Not now');assert.equal(p.shadow.querySelector('.upsell').hidden,true);
});
test('3: About copy makes no prompt or shortcut quota promise the code does not enforce',async()=>{
 const p=await panel();await p.click('button','About');
 const text=p.shadow.textContent;
 assert.doesNotMatch(text,/\b50 prompts|\b25 shortcuts/);
 assert.match(text,/Saved prompts, chat shortcuts \+ workspaces/);
 assert.match(fs.readFileSync(path.join(E,'core.js'),'utf8'),/1,000 prompts/,'only the 1,000 safety limit exists');
});
test('4: a shortcut opens in the active ChatGPT tab and never navigates the side panel',async()=>{
 const p=await panel({state:{bookmarks:[{id:'b',title:'Weekly planning',url:'https://chatgpt.com/c/abc-123'}]}});
 await p.click('button','Tools');await p.click('button','Shortcuts');
 const link=p.shadow.querySelectorAll('a').find(a=>a.textContent==='Weekly planning');
 assert.equal(link.getAttribute('href'),'https://chatgpt.com/c/abc-123','still a focusable, keyboard-activated link');
 const event=await link.click();await p.settle();
 assert.equal(event.defaultPrevented,true);
 assert.deepEqual(p.tabCalls.map(c=>c[0]),['query','update']);
 assert.deepEqual({...p.tabCalls[0][1]},{active:true,currentWindow:true});
 assert.equal(p.tabCalls[1][1],7);assert.equal(p.tabCalls[1][2].url,'https://chatgpt.com/c/abc-123');
});
test('4: without an active ChatGPT tab the shortcut opens a new tab',async()=>{
 const p=await panel({activeTab:{id:3,url:'https://example.com/'},state:{bookmarks:[{id:'b',title:'Plan',url:'https://chatgpt.com/c/x'}]}});
 await p.click('button','Tools');await p.click('button','Shortcuts');
 await p.click('a','Plan');
 assert.deepEqual(p.tabCalls.map(c=>c[0]),['query','create']);assert.equal(p.tabCalls[1][1].url,'https://chatgpt.com/c/x');
});
test('5: shortcuts and saved workspaces have empty states like prompts',async()=>{
 const p=await panel();
 await p.click('button','Tools');await p.click('button','Shortcuts');
 assert.match(p.shadow.querySelector('.empty')?.textContent||'',/No saved shortcuts yet/);
 await p.click('button','Read');
 assert.match(p.shadow.querySelector('.empty')?.textContent||'',/No saved workspaces yet/);
});
test('6: About links include the configured privacy page',async()=>{
 const p=await panel();await p.click('button','About');
 const privacy=p.shadow.querySelectorAll('a').find(a=>a.textContent==='Privacy ↗');
 assert.ok(privacy);assert.equal(privacy.getAttribute('href'),globalThis.ChatDrobeCommerceConfig.privacyUrl);
 assert.equal(privacy.getAttribute('rel'),'noopener noreferrer');
});
test('7: panel surfaces partial styling when the page reports a missing composer',async()=>{
 const p=await panel({diagnostics:(s,revision)=>({ok:true,experience:{...P.experience(s.prefs),revision,state:'partial',visible:true,reason:'The ChatGPT message box was not found.'}})});
 await p.click('button','Check display');
 assert.match(p.shadow.querySelector('[data-page-status]').textContent,/Partially styled.*layout may have changed.*message box was not found/);
 assert.ok(p.shadow.querySelector('.status').className.includes('error'));
});

async function boot({pathname='/c/abc',ready='complete',ids=[]}={}){
 let callback;const attrs=new Map();
 const chrome={runtime:{id:'id',onMessage:{addListener:fn=>callback=fn},sendMessage:()=>new Promise(()=>{})}};
 const document={readyState:ready,getElementById:k=>ids.includes(k)?{}:null,documentElement:{getAttribute:k=>attrs.get(k)}};
 const context=vm.createContext({chrome,ChatDrobePrefs:P,location:{origin:'https://chatgpt.com',pathname},ChatDrobeAdapter:{create:()=>({apply:p=>attrs.set('data-md-enabled',p.enabled?'true':null),diagnostics:()=>({})})},document,window:{addEventListener(){}}});
 vm.runInContext(fs.readFileSync(path.join(E,'boot.js'),'utf8'),context);
 const message=m=>{let response;callback(m,{id:'id'},r=>response=r);return response;};
 message({scope:'mooddock',kind:'prefs',snapshot:{revision:1,prefs:{theme:'mooncat'}}});
 return ()=>message({scope:'mooddock',kind:'diagnostics'}).experience;
}
test('7: boot reports partial styling only when the composer anchor is missing on a loaded chat route',async()=>{
 const missing=(await boot())();assert.equal(missing.state,'partial');assert.equal(missing.anchors.composer,false);
 assert.equal((await boot({ids:['prompt-textarea']}))().state,'applied','empty chat: no messages is normal');
 assert.equal((await boot({pathname:'/',ids:['prompt-textarea']}))().state,'applied');
 assert.equal((await boot({ready:'interactive'}))().state,'applied','still loading is not a layout change');
 assert.equal((await boot({pathname:'/gpts'}))().state,'applied','non-chat pages have no composer');
 assert.equal((await boot({pathname:'/'}))().state,'partial');
});
test('8: INSTALL.txt names the manifest and release version',()=>{
 const version=JSON.parse(fs.readFileSync(path.join(E,'manifest.json'),'utf8')).version;
 const release=JSON.parse(fs.readFileSync(path.join(__dirname,'../../release.json'),'utf8')).extension.version;
 assert.equal(version,release);
 const install=fs.readFileSync(path.join(E,'INSTALL.txt'),'utf8');
 const named=[...install.matchAll(/\b0\.\d+\.\d+\b/g)].map(m=>m[0]);
 assert.ok(named.length>=2);for(const v of named)assert.equal(v,version);
});
test('9: upgrade page names the full Premium collection and keeps its honest no-checkout wording',()=>{
 const js=fs.readFileSync(path.join(E,'upgrade.js'),'utf8'),html=fs.readFileSync(path.join(E,'upgrade.html'),'utf8');
 for(const name of ['Starlit Cat','Mecha Reactor','Neon Sentinel','Retro Arcade','Rainy Tokyo Loft','Cozy Train Journey','Starship Journey','natural cat companion','Still, Subtle or Playful'])assert.match(js,new RegExp(name),name);
 assert.match(html,/This opens product information, not checkout\./);
 assert.match(html,/No charge is possible in this build\./);
 assert.match(html,/id="collection"/);
});
