/* Still previews of the real Living World art. No network, storage or message access. */
import {createScene,SCENE_CSS} from './living/quiet-scene.mjs';
import {worldById} from './living/model.mjs';

const sheet=new CSSStyleSheet();sheet.replaceSync(SCENE_CSS);
const LIGHTS=['day','dusk','night'];
const NAMES={tokyo:'Rainy Tokyo Loft',train:'Cozy Train Journey',starship:'Starship Journey',cat:'Natural cat'};
// A later journey chapter for each thumbnail so the three worlds read differently at a glance.
const THUMB_STAGE={tokyo:0,train:2,starship:1};

export function mount(host,{world='tokyo',light='day',stage=0,companionOnly=false}={}){
 const w=worldById(world),root=host.shadowRoot||host.attachShadow({mode:'open'});
 root.adoptedStyleSheets=[sheet];root.replaceChildren();
 const scene=createScene(document,w);
 if(companionOnly)scene.setCompanionOnly?.();
 root.append(scene.element);
 scene.element.style.width='100%';scene.element.style.height='100%';
 const s={world:w.id,light,weather:w.defaultWeather,motion:false,active:true,idleStage:'settled',pose:'rest',poseSerial:0,busy:false,stage,quiet:false,label:w.stages[stage]};
 scene.update(s);
 return scene;
}

export function start(doc=document,search=location.search){
 const hero=doc.getElementById('hero-scene'),chip=doc.getElementById('chip');
 if(!hero||!chip)return null;
 const requested=new URLSearchParams(search).get('world');
 let current=Object.hasOwn(NAMES,requested)?requested:'tokyo',light='dusk';
 function draw(){
  const id=current==='cat'?'tokyo':current;
  const scene=mount(hero,{world:id,light,companionOnly:current==='cat',stage:current==='train'?1:current==='starship'?3:0});
  // In the hero the companion sits in the right-hand margin, as it does beside a real conversation.
  const habitat=hero.shadowRoot.querySelector('.companion-habitat');
  if(habitat&&current!=='cat'){habitat.style.left='auto';habitat.style.right='3%';habitat.style.width='24%';}
  chip.textContent=`${NAMES[current]} · ${light[0].toUpperCase()+light.slice(1)}`;
  for(const b of doc.querySelectorAll('.pick'))b.setAttribute('aria-pressed',String(b.dataset.world===current));
  for(const b of doc.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',String(b.dataset.light===light));
  return scene;
 }
 for(const b of doc.querySelectorAll('.pick')){
  const id=b.dataset.world,thumb=b.querySelector('.thumb');
  if(id!=='cat'){const sub=b.querySelector('.sub');if(sub&&!sub.textContent)sub.textContent=worldById(id).eyebrow;}
  const box=doc.createElement('span');box.className='thumb-art';thumb.append(box);
  mount(box,{world:id==='cat'?'tokyo':id,light:'day',companionOnly:id==='cat',stage:THUMB_STAGE[id]||0});
  b.addEventListener('click',()=>{current=id;draw();});
 }
 for(const b of doc.querySelectorAll('[data-light]'))b.addEventListener('click',()=>{if(LIGHTS.includes(b.dataset.light)){light=b.dataset.light;draw();}});
 draw();
 return {get world(){return current;},get light(){return light;}};
}

if(typeof document!=='undefined'&&document.getElementById('hero-scene'))start();
