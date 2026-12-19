/* MoodDock core: deterministic validation and reducers. No network or page access. */
(function (root) {
  'use strict';
  const THEMES = [{"id":"mooncat","name":"Mooncat Café","label":"Cozy","plan":"free","motif":"cat","pattern":"dots","bg":"#fcf3ea","surface":"#fffaf5","panel":"#f5e5d5","text":"#332a32","muted":"#6f5964","accent":"#97506f","soft":"#f5dfe7","line":"#dec8cd","second":"#c28358","dark":false,"description":"A cinnamon-colored stargazing cat. Warm paper, soft petals, quiet corners."},{"id":"circuit","name":"Circuit Bay","label":"Mecha","plan":"free","motif":"robot","pattern":"grid","bg":"#071b22","surface":"#102a32","panel":"#0b222b","text":"#e0f7f6","muted":"#9dbbc5","accent":"#6aead1","soft":"#1d4a4e","line":"#31505b","second":"#eda969","dark":true,"description":"Your own little orbital workshop. Mint circuits and copper hardware."},{"id":"comic","name":"Comic Club","label":"Comics","plan":"free","motif":"burst","pattern":"dots","bg":"#f5ecff","surface":"#fffcff","panel":"#e8dcf2","text":"#30263c","muted":"#6b567b","accent":"#7845af","soft":"#ead8ff","line":"#cebadd","second":"#e29837","dark":false,"description":"Halftone pages and original cosmic emblems. Make room for big ideas."},{"id":"aurora","name":"Aurora Desk","label":"Atmosphere","plan":"free","motif":"orbit","pattern":"glow","bg":"#10202b","surface":"#172c36","panel":"#0c1a24","text":"#e8f4f4","muted":"#a0bfc9","accent":"#90dbc7","soft":"#294951","line":"#3a5661","second":"#9a96e7","dark":true,"description":"A northern-light palette, glassy surfaces, and a little space to think."},{"id":"paper","name":"Paper & Ink","label":"Minimal","plan":"free","motif":"leaf","pattern":"lines","bg":"#f5f1e7","surface":"#fffdf5","panel":"#eae3d5","text":"#302e27","muted":"#69634f","accent":"#526648","soft":"#e5eadb","line":"#cdc6b4","second":"#ad865a","dark":false,"description":"A sunlit notebook. Serif-friendly, deliberately simple, pleasantly analog."},{"id":"midnight","name":"Midnight Grid","label":"Code","plan":"free","motif":"orbit","pattern":"grid","bg":"#101320","surface":"#191e31","panel":"#0c101b","text":"#eef0ff","muted":"#aab4d3","accent":"#abb5ff","soft":"#303953","line":"#38405c","second":"#75cbd6","dark":true,"description":"A low-key control room for code, ideas, and one more good question."},{"id":"forest","name":"Forest Window","label":"Nature","plan":"free","motif":"leaf","pattern":"glow","bg":"#112c28","surface":"#1a3a33","panel":"#0d231f","text":"#edf4da","muted":"#b3c6a8","accent":"#bfdba0","soft":"#385d40","line":"#466448","second":"#d5b37b","dark":true,"description":"Soft green layers and botanical geometry. The outside, brought inside."},{"id":"ocean","name":"Ocean Glass","label":"Calm","plan":"free","motif":"orbit","pattern":"glow","bg":"#e8f4f5","surface":"#f8feff","panel":"#d3e8ec","text":"#183c47","muted":"#476c78","accent":"#236d86","soft":"#d5ebf1","line":"#a8cbd2","second":"#759cc2","dark":false,"description":"Sea-glass colors and open space. A clear desk for a fresh start."},{"id":"starlit","name":"Starlit Cat","label":"Cozy","plan":"pro","motif":"cat","pattern":"stars","bg":"#1c1930","surface":"#282341","panel":"#141226","text":"#f7f2ff","muted":"#c9bedf","accent":"#e5bcff","soft":"#41355d","line":"#625479","second":"#ffd889","dark":true,"description":"A sleeping cat on a golden crescent. Lavender paper by day, a violet sky at night."},{"id":"reactor","name":"Mecha Reactor","label":"Mecha","plan":"pro","motif":"robot","pattern":"grid","bg":"#1c2023","surface":"#282e31","panel":"#14181a","text":"#f6f2e7","muted":"#c3c8c0","accent":"#ffca78","soft":"#433a2d","line":"#62605a","second":"#ffb456","dark":true,"description":"A brass turbine around a glass energy core. Charcoal panels and amber links frame your code."},{"id":"sentinel","name":"Neon Sentinel","label":"Comics","plan":"pro","motif":"burst","pattern":"stars","bg":"#0b2030","surface":"#123045","panel":"#091928","text":"#e5f8fc","muted":"#afcfdb","accent":"#5bdbff","soft":"#164655","line":"#406676","second":"#62d6c4","dark":true,"description":"An owl keeps watch over cool blue panels. Sea glass highlights guide you through long threads."},{"id":"arcade","name":"Retro Arcade","label":"Play","plan":"pro","motif":"orbit","pattern":"grid","bg":"#171932","surface":"#242948","panel":"#101329","text":"#f1f3ff","muted":"#bdc5ec","accent":"#78ebbd","soft":"#284451","line":"#515d82","second":"#ed849d","dark":true,"description":"A pocket arcade with mint buttons and a pixel alien. Crisp edges and a quiet indigo screen."},{"id":"rally","name":"Rally Garage","label":"Cars","plan":"free","motif":"rally","pattern":"grid","bg":"#faf5eb","surface":"#fffdf7","panel":"#eee4d3","text":"#302d28","muted":"#695443","accent":"#9e421b","soft":"#f4dfc7","line":"#c4ac91","second":"#e28b4d","dark":false,"description":"An ivory design garage, blueprint details and an original rally car. A clear workbench for your next idea."},{"id":"bridge","name":"Orbital Bridge","label":"Spaceships","plan":"free","motif":"bridge","pattern":"glow","bg":"#edf4fb","surface":"#fcfdff","panel":"#dce8f3","text":"#21344b","muted":"#445d79","accent":"#285f9d","soft":"#d1e2f2","line":"#9fb8d0","second":"#eca865","dark":false,"description":"A pearl-white command deck with a planet-facing viewport and a tiny maintenance drone. Curiosity, ready for launch."},{"id":"observatory","name":"Solar Observatory","label":"Space","plan":"free","motif":"observatory","pattern":"stars","bg":"#f2f5fa","surface":"#fdfefe","panel":"#e0e8f3","text":"#293449","muted":"#4d5e79","accent":"#3e5991","soft":"#dbe3f2","line":"#adbcd3","second":"#d69430","dark":false,"description":"A sunlit observatory with blue instrument panels and a miniature orrery. A quiet place to explore bigger questions."},{"id":"graphite","name":"Graphite","label":"Mono","plan":"free","motif":"pencil","pattern":"lines","bg":"#f4f6f8","surface":"#fcfdff","panel":"#e8eaec","text":"#242729","muted":"#55585d","accent":"#324e73","soft":"#e1e3e6","line":"#b8bbbe","second":"#8a9099","dark":false,"description":"Quiet greys and a sharp pencil. Nothing competes with your words."},{"id":"sepia","name":"Sepia Reading Room","label":"Reading","plan":"free","motif":"book","pattern":"lines","bg":"#fcecd5","surface":"#fef5e8","panel":"#f2dec1","text":"#392a1e","muted":"#6b523e","accent":"#904016","soft":"#edd7b6","line":"#c6b191","second":"#b07a3c","dark":false,"description":"Warm paper tones for long reads. Pairs well with the serif font option."},{"id":"oled","name":"OLED Black","label":"Night","plan":"free","motif":"moon","pattern":"stars","bg":"#000000","surface":"#0e0f11","panel":"#000000","text":"#f2f2f2","muted":"#b7b7b7","accent":"#82baff","soft":"#1e2227","line":"#3a3d42","second":"#8ab4ff","dark":true,"description":"True black for OLED screens and late nights, with a crescent moon."},{"id":"synthwave","name":"Synthwave Sunset","label":"Retro","plan":"pro","motif":"sun","pattern":"grid","bg":"#21182f","surface":"#31233f","panel":"#1b1129","text":"#ffeffa","muted":"#d8bfd9","accent":"#ffa6cb","soft":"#4e334d","line":"#6b4c68","second":"#ffa470","dark":true,"description":"A striped sunset behind mountain peaks. Peach at the edges, violet after dark."}];
  const P=root.ChatDrobePrefs || (typeof require==='function'?require('./prefs.js'):null);
  const {DEFAULTS,FONTS,prefs,experience,contrast,ink}=P;
  // Text inspection is a device-local permission, never restored by a saved appearance.
  const appearancePrefs=value=>prefs({...value,wordBitesConsent:false,idleMode:value?.idleMode==='bites'?'off':value?.idleMode});
  const text = (v,max=200) => typeof v === 'string' ? v.slice(0,max) : '';
  const numeric = (v,lo,hi,fallback) => typeof v==='number' && Number.isFinite(v) ? Math.min(hi,Math.max(lo,v)) : fallback;
  const themeById=id=>THEMES.find(t=>t.id===id)||THEMES[0];
function selectExperience(value,selection){
 if(!selection||typeof selection!=='object'||Array.isArray(selection))throw new Error('Choose a supported experience.');
 const {kind,id,motion='still'}=selection;
 if(!['still','subtle','playful'].includes(motion))throw new Error('Choose Still, Subtle or Playful motion.');
 if(!(kind==='theme'&&THEMES.some(t=>t.id===id)||kind==='living'&&['tokyo','starship','train'].includes(id)||kind==='companion'&&id==='cat'))throw new Error('Choose a supported experience.');
 const p=prefs(value),previous=experience(p),same=previous.kind===kind&&previous.id===id;
 const reactions=same&&p.livingReactions;
 Object.assign(p,{enabled:true,motion:false,idleMode:'off',livingEnabled:false,livingMotion:false,livingReactions:reactions});
 if(motion!=='still')p.livingBehavior=motion==='subtle'?'subtle':'progressive';
 if(kind==='theme')Object.assign(p,{theme:id,accent:same?p.accent:'',motion:motion!=='still',decoration:same?p.decoration:true});
 if(kind==='living')Object.assign(p,{theme:same?p.theme:{tokyo:'mooncat',starship:'bridge',train:'paper'}[id],accent:same?p.accent:'',livingEnabled:true,livingWorld:id,livingMotion:motion!=='still',livingWeather:same?p.livingWeather:id==='tokyo'?'rain':'clear'});
 if(kind==='companion')Object.assign(p,{idleMode:'natural',companion:'cat',livingMotion:motion!=='still'});
 return prefs(p);
}
  function safeChatURL(v) {
    try {const u=new URL(v);if(u.protocol!=='https:' || u.hostname!=='chatgpt.com' || u.username || u.password || u.port || !/^\/(?:c\/[\w-]+|g\/[\w-]+\/c\/[\w-]+)\/?$/.test(u.pathname)) return ''; return u.origin+u.pathname;} catch {return '';}
  }
  const cleanList=(x)=>Array.isArray(x)?x.filter(v=>v&&typeof v==='object').slice(0,1000):[];
  function state(v={}) {
    v=v&&typeof v==='object'?v:{};
    const appearance=prefs(v.prefs);
    // Before unified selection, Natural always animated even when the stored flag was false.
    // Mark normalized states so a later explicit Still selection is never migrated again.
    if(v.experienceVersion!==1&&v.prefs&&experience(appearance).kind==='companion')appearance.livingMotion=true;
    return {version:1,experienceVersion:1,prefs:appearance,notes:text(v.notes,20000),timerUntil:numeric(v.timerUntil,0,8640000000000000,0),
      prompts:cleanList(v.prompts).map(p=>({id:text(p.id,80),title:text(p.title,100),body:text(p.body,12000)})).filter(p=>p.id&&p.title&&p.body),
      bookmarks:cleanList(v.bookmarks).map(b=>({id:text(b.id,80),title:text(b.title,100),url:safeChatURL(b.url),tag:text(b.tag,40)})).filter(b=>b.id&&b.title&&b.url),
      presets:cleanList(v.presets).slice(0,100).map(p=>({id:text(p.id,80),name:text(p.name,60),minutes:sessionMinutes(p.minutes),prefs:appearancePrefs(p.prefs)})).filter(p=>p.id&&p.name)};
  }
  const sessionMinutes=value=>[5,25,45,90].includes(value)?value:0;
  function reduce(raw,op,now=Date.now()) {
    const s=state(raw); if(!op || typeof op.type!=='string') throw new Error('Invalid action.');
    switch(op.type) {
      case 'settings':s.prefs=prefs({...s.prefs,...op.value});break;
      case 'select-experience':s.prefs=selectExperience(s.prefs,op.value);break;
      case 'restore-backup':{if(!op.value||typeof op.value!=='object'||Array.isArray(op.value)||op.value.version!==1)throw new Error('Not a supported ChatDrobe local backup.');const restored=state(op.value);restored.prefs=appearancePrefs(restored.prefs);restored.timerUntil=0;return restored;}
      case 'notes':s.notes=text(op.value,20000);break;
      case 'timer':s.timerUntil=numeric(op.value,0,8640000000000000,0);break;
      case 'prompt-add': {
        if(s.prompts.length>=1000) throw new Error('Local safety limit reached (1,000 prompts).');
        const p={id:text(op.id,80),title:text(op.title,100).trim(),body:text(op.body,12000).trim()};
        if(!p.id||!p.title||!p.body) throw new Error('Give your prompt a title and text.');
        if(s.prompts.some(x=>x.id===p.id)) throw new Error('Duplicate prompt ID.');
        s.prompts.unshift(p);break;
      }
      case 'prompt-delete':s.prompts=s.prompts.filter(p=>p.id!==op.id);break;
      case 'bookmark-add':{
        const b={id:text(op.id,80),title:text(op.title,100).trim(),url:safeChatURL(op.url),tag:text(op.tag,40).trim()};
        if(!b.id||!b.title||!b.url) throw new Error('Use a saved chat URL on chatgpt.com and add a title.');
        if(s.bookmarks.length>=1000) throw new Error('Local safety limit reached (1,000 shortcuts).');
        s.bookmarks=[b,...s.bookmarks.filter(x=>x.url!==b.url)];break;
      }
      case 'bookmark-delete':s.bookmarks=s.bookmarks.filter(b=>b.id!==op.id);break;
      case 'preset-add':{
        if(s.presets.length>=100) throw new Error('Local safety limit reached (100 presets).');
        const p={id:text(op.id,80),name:text(op.name,60).trim(),minutes:sessionMinutes(op.minutes),prefs:appearancePrefs(s.prefs)};
        if(!p.id||!p.name) throw new Error('Name this workspace first.');s.presets.unshift(p);break;
      }
      case 'session-start':{
        const profile=s.presets.find(item=>item.id===op.id);
        if(!profile?.minutes)throw new Error('Save a workspace with a focus duration first.');
        if(s.timerUntil>now)throw new Error('Finish or cancel the current timer before starting another session.');
        s.prefs=appearancePrefs({...profile.prefs,enabled:true});
        s.timerUntil=now+profile.minutes*60000;
        break;
      }
      case 'preset-delete':s.presets=s.presets.filter(p=>p.id!==op.id);break;
      case 'reset':s.prefs={...DEFAULTS,enabled:false};break;
      case 'wipe':return state({prefs:{...DEFAULTS,enabled:false}});
      default:throw new Error('Unsupported action.');
    }
    return s;
  }
  function importAppearance(raw) {
    if(typeof raw!=='string'||raw.length>10000) throw new Error('Appearance file is too large.');
    const v=JSON.parse(raw);
    if(!v||!['mooddock-appearance','chatdrobe-appearance'].includes(v.format)||v.version!==1||!v.prefs||typeof v.prefs!=='object'||Array.isArray(v.prefs)) throw new Error('Not a supported ChatDrobe appearance file.');
    return appearancePrefs(v.prefs); // No URLs, executable styles, account state, or entitlements accepted.
  }
  function importBackup(raw) {
    if(typeof raw!=='string'||raw.length>16000000)throw new Error('Local backup file is too large.');
    const v=JSON.parse(raw);
    if(!v||v.format!=='chatdrobe-local-backup'||v.version!==1||!v.state||typeof v.state!=='object'||Array.isArray(v.state))throw new Error('Not a supported ChatDrobe local backup.');
    return reduce({}, {type:'restore-backup',value:v.state});
  }
  const api=Object.freeze({THEMES,DEFAULTS,FONTS,prefs,experience,selectExperience,state,reduce,safeChatURL,themeById,importAppearance,importBackup,contrast,ink});
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  root.MoodDockCore=api;
})(globalThis);
