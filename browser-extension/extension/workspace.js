/* ChatDrobe side-panel tools. All user data remains in local extension storage.
 * Real extension data uses chrome.storage, not the website's localStorage.
 * Plain-browser demo uses localStorage only when the explicit demo flag is set.
 */
(async function () {
  'use strict';
  const C=globalThis.MoodDockCore,P=globalThis.ChatDrobePrefs;
  if(!C || document.getElementById('mooddock-root')) return;
  const DEMO=globalThis.__MOODDOCK_DEMO__===true;
  const SIDE=location.protocol==='chrome-extension:'||globalThis.__CHATDROBE_SIDE_FIXTURE__===true;
  if(!DEMO && !SIDE)return;
  const root=document.createElement('div');root.id='mooddock-root';
  const shadow=root.attachShadow({mode:'open'});
  const sheet=document.createElement('style');sheet.textContent=globalThis.MoodDockPanelCSS;shadow.append(sheet);
  document.documentElement.append(root);
  let access={premium:false,testerPreview:false,paid:false},demoPreview=false;
  let s=C.state(),desiredPrefs=s.prefs,tab='worlds',filter='All',tier='all',tool='prompts',open=true,promptQuery='',lastFocus=null;
  let motionChoice='still',pageStatus=null,pageCheck=0,expectedRevision=0,pageTick=null,pageHidden=false;
  let localQueue=Promise.resolve(),uiQueue=Promise.resolve(),noteDirty=false,noteSaving=false,clockTick=null,lastScene=null;
  // Sandboxed previews may not expose localStorage. The demo can still run in memory.
  let demoStorage=null,demoMemory={};
  if(DEMO){try{demoStorage=window.localStorage;demoStorage.getItem('mooddock-demo');}catch{demoStorage=null;}}
  const originalVars=new Map();
  const varNames=['--md-width','--md-font','--md-font-size','--md-line-height','--md-accent','--md-link'];
  const attrs=['data-md-enabled','data-md-theme','data-md-focus','data-md-motion','data-md-decoration','data-md-bubbles','data-md-sidebar'];
  for(const k of varNames)originalVars.set(k,{v:document.documentElement.style.getPropertyValue(k),p:document.documentElement.style.getPropertyPriority(k)});
  function el(tag,attr={},...children){
    const node=document.createElement(tag);
    for(const [k,v] of Object.entries(attr)){
      if(v===undefined||v===null)continue;
      if(k==='class')node.className=v;
      else if(k==='on')Object.entries(v).forEach(([event,fn])=>node.addEventListener(event,fn));
      else if(k==='value')node.value=v;
      else if(k==='checked')node.checked=Boolean(v);
      else if(k==='hidden')node.hidden=Boolean(v);
      else node.setAttribute(k,String(v));
    }
    for(const c of children.flat(Infinity))if(c!==null&&c!==undefined)node.append(typeof c==='string'?document.createTextNode(c):c);
    return node;
  }
  function button(label,fn,klass='ghost',attrs={}){return el('button',{type:'button',class:klass,on:{click:fn},...attrs},label);}
  // Section headings stay short: one title and an optional one-line description.
  function title(heading,desc){return desc?[el('h1',{class:'sectionTitle'},heading),el('p',{class:'sub'},desc)]:[el('h1',{class:'sectionTitle'},heading)];}
  function field(label,node,extra=''){const l=el('label',{class:'field'},el('span',{class:'fieldTitle'},label),node);if(extra)l.append(el('p',{class:'tiny'},extra));return l;}
  // Inline validation: an error slot sits directly after its field, the input is
  // marked aria-invalid and described by the message, and the footer repeats it.
  function errorSlot(input){const id='err-'+uid();const slot=el('p',{class:'fieldError',id,hidden:true});input.setAttribute('aria-describedby',id);input.addEventListener('input',()=>clearFieldError(input,slot));return slot;}
  function clearFieldError(input,slot){input.removeAttribute('aria-invalid');slot.hidden=true;slot.textContent='';}
  function validate(checks){
    let first=null;
    for(const [input,slot,message] of checks){
      if(message){input.setAttribute('aria-invalid','true');slot.textContent=message;slot.hidden=false;if(!first)first={input,message};}
      else clearFieldError(input,slot);
    }
    if(first){info(first.message,true);first.input.focus?.({preventScroll:false});return false;}
    return true;
  }
  function uid(){
    if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
    // getRandomValues remains available to offline/sandboxed showroom documents.
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  }
  function info(message,error=false){status.textContent=message;status.classList.toggle('error',error);}
  async function request(kind,action){
    if(DEMO){
      localQueue=localQueue.catch(()=>{}).then(()=>{
        let raw=demoMemory;if(demoStorage){try{raw=JSON.parse(demoStorage.getItem('mooddock-demo')||'{}');}catch{raw={};}}
        let data=C.state(raw);if(kind==='mutate'){data=C.reduce(data,action);if(demoStorage)demoStorage.setItem('mooddock-demo',JSON.stringify(data));else demoMemory=data;}desiredPrefs=data.prefs;return data;
      });return localQueue;
    }
    const reply=await chrome.runtime.sendMessage({scope:'mooddock',kind,action});
    if(!reply?.ok)throw new Error(reply?.error||'Extension was reloaded. Refresh this page.');
    access=reply.access||access;desiredPrefs=P.prefs(reply.desiredPrefs||reply.state?.prefs);expectedRevision=reply.revision??expectedRevision;return C.state(reply.state);
  }
  function enqueueUI(task){const run=uiQueue.catch(()=>{}).then(task);uiQueue=run;return run;}
  async function saveAction(action,redraw=false){
    try{
      const before=JSON.stringify(s.prefs);s=await request('mutate',action);motionChoice=P.experience(s.prefs).motion;
      if(before!==JSON.stringify(s.prefs)){pageStatus=null;pageCheck++;}
      clearUpsell();apply();if(redraw)render();schedulePageCheck(true);info(DEMO&&!demoStorage?'Demo saved in memory only.':'Saved on this browser.');return true;
    }catch(err){info(err.message||'Could not save changes.',true);return false;}
  }
  function mutate(action,redraw=false){return enqueueUI(()=>saveAction(action,redraw));}
  async function openUpgrade(world='',target=null){
    if(DEMO){info('Premium upgrade preview. Checkout is not connected; no payment is collected.');return;}
    try{info('Checking Premium access…');const reply=await chrome.runtime.sendMessage({scope:'mooddock',kind:'open-upgrade',world,target});if(!reply?.ok)throw new Error(reply?.error||'Could not check access.');if(reply.applied){access=reply.access;s=C.state(reply.state);desiredPrefs=P.prefs(reply.desiredPrefs||s.prefs);expectedRevision=reply.revision??expectedRevision;motionChoice=P.experience(s.prefs).motion;apply();render();await checkPageExperience();}else info(reply.errorHint||'Selection remembered, including motion. Connect your account to verify Premium, then return to ChatGPT.');}catch(e){info(e.message,true);}
  }
  const LIVING=[['tokyo','Rainy Tokyo Loft','A city window, a desk lamp and an illustrated cat.'],['starship','Starship Journey','A view of space that progresses with your focus timer.'],['train','Cozy Train Journey','Changing countryside outside a quiet train window.']];
  const MOTION={still:'Still',subtle:'Subtle',playful:'Playful'};
  const WORD_BITES='a brief highlight on a few visible ChatGPT words while you are idle';
  // Name the Premium parts of a saved or imported appearance in plain words.
  function premiumParts(value){
    const p=P.prefs({...s.prefs,...value}),x=P.experience(p),parts=[];
    if(x.kind==='living')parts.push((LIVING.find(w=>w[0]===x.id)||[])[1]||'a Living World');
    else if(x.kind==='companion')parts.push('the Natural Cat companion');
    else if(ChatDrobeAccess.premiumIds.includes(p.theme))parts.push(C.themeById(p.theme).name+' theme');
    if(x.motion!=='still')parts.push(MOTION[x.motion]+' motion');
    if(p.idleMode==='bites')parts.push(`Word Bites (${WORD_BITES})`);
    return parts.length?parts.join(', '):'Premium effects';
  }
  // The product information page. It explains Premium; it never starts a payment itself.
  async function openPremiumInfo(){
    if(DEMO){info('Premium upgrade preview. Checkout is not connected; no payment is collected.');return;}
    try{await chrome.tabs.create({url:chrome.runtime.getURL('upgrade.html')});}catch{info('Could not open the Premium page.',true);}
  }
  function experienceName(selection){
    if(selection.kind==='living')return (LIVING.find(w=>w[0]===selection.id)||[])[1]||'This Living World';
    if(selection.kind==='companion')return 'Natural Cat';
    return C.themeById(selection.id).name;
  }
  // The one Premium lock pattern for cards, motion, workspaces and imports: explain
  // in the panel first. Account linking opens only from this explicit button.
  function premiumPrompt(message,world='',target=null){
    const connect=button('Connect account to unlock',()=>{clearUpsell();void openUpgrade(world,target);},'primary');
    upsell.replaceChildren(el('p',{},message),el('div',{class:'row'},connect,button('Not now',clearUpsell,'ghost')));
    upsell.hidden=false;info('Premium required. Your current appearance was not changed.');
    connect.focus?.({preventScroll:true});
  }
  function clearUpsell(){upsell.hidden=true;upsell.replaceChildren();}
  function selectExperience(value){
    // Resolve the active world inside the mutation queue: a quick motion click
    // after choosing a new card must change the new world, not restore the old one.
    return enqueueUI(async()=>{
      const selection={...P.experience(s.prefs),...value};
      if(!access.premium&&ChatDrobeAccess.requiresPremium(C.selectExperience(s.prefs,selection))){
        if(!('kind' in value)){premiumPrompt(`${MOTION[selection.motion]} motion is part of Premium. Your world stays Still until a verified Premium account is connected.`,'',selection);return false;}
        premiumPrompt(`${experienceName(selection)} is part of Premium. Your current world stays selected until a verified Premium account is connected.`,selection.kind==='theme'?selection.id:'',selection);return false;
      }
      if(!await saveAction({type:'select-experience',value:selection},true))return false;
      void checkPageExperience();return true;
    });
  }
  function pageStatusText(){
    if(DEMO)return 'Panel preview only. Open the installed extension on ChatGPT to check display.';
    if(!pageStatus)return 'Your selection is saved. Display not checked yet.';
    if(pageStatus.state==='paused'&&!pageStatus.visible)return ['Selection saved; the scene is currently hidden.',pageStatus.reason,pageStatus.action].filter(Boolean).join(' ');
    if(pageStatus.state==='unconfirmed')return ['Your selection is saved.',calmHint(pageStatus.action)].join(' ');
    const lead=({applied:'Theme styling reached the active ChatGPT tab.',displayed:'Displayed on the active ChatGPT tab.',paused:'Visible on the active ChatGPT tab; motion is paused.',blocked:'Selected, but the scene cannot be displayed here.',partial:'Partially styled on the active ChatGPT tab: ChatGPT’s layout may have changed.',off:'Styling is paused.',loading:'Checking the active ChatGPT tab…'})[pageStatus.state]||'Your selection is saved.';
    // The page's own "settings reached this tab" reason repeats the applied lead.
    const reason=pageStatus.state==='applied'?'':pageStatus.reason;
    return [lead,reason,pageStatus.action].filter(Boolean).join(' ');
  }
  // No ChatGPT tab yet is an ordinary situation, not an error: say what will happen.
  function calmHint(action=''){
    if(/Open ChatGPT in the active tab/i.test(action))return 'It appears when ChatGPT is open in the active tab.';
    if(/Keep ChatGPT open/i.test(action))return 'Waiting for the ChatGPT tab; this updates automatically.';
    return action||'It appears when ChatGPT is open in the active tab.';
  }
  // ok: say nothing in the gallery (the footer confirms actions). neutral: a quiet
  // one-line hint. attention: a highlighted box with a way to check again.
  function pageTone(){
    if(DEMO||!pageStatus)return 'neutral';
    const st=pageStatus.state;
    if(st==='applied'||st==='displayed'||st==='paused'&&pageStatus.visible)return 'ok';
    if(st==='blocked'||st==='partial'||st==='paused')return 'attention';
    return 'neutral';
  }
  function drawPageStatus(){
    const text=pageStatusText(),tone=pageTone();
    for(const node of shadow.querySelectorAll('[data-page-status]'))if(node.textContent!==text)node.textContent=text;
    for(const box of shadow.querySelectorAll('[data-status-tone]')){box.setAttribute('data-status-tone',tone);box.hidden=tone==='ok';}
  }
  function watchesPage(){return SIDE&&!DEMO&&open&&!document.hidden&&!pageHidden&&tab==='worlds';}
  function stopPageChecks(){clearTimeout(pageTick);pageTick=null;pageCheck++;}
  // One completion-scheduled poll, only while its gallery is visible. Background
  // updates never replace action feedback or repeatedly announce unchanged text.
  function schedulePageCheck(immediate=false){
    clearTimeout(pageTick);pageTick=null;
    if(!watchesPage())return;
    pageTick=setTimeout(()=>{pageTick=null;void checkPageExperience({announce:false});},immediate?0:3000);
  }
  async function checkPageExperience({announce=true}={}){
    clearTimeout(pageTick);pageTick=null;
    const check=++pageCheck;
    if(DEMO){if(announce)info(pageStatusText());return;}
    if(announce){pageStatus={state:'loading'};drawPageStatus();}
    const attempts=announce?4:1;
    try{
      for(let attempt=0;attempt<attempts;attempt++){
        try{
          if(check!==pageCheck)return;
          const reply=await chrome.runtime.sendMessage({scope:'mooddock',kind:'diagnostics'});
          if(check!==pageCheck)return;
          if(!reply?.ok)throw new Error(reply?.error||'Open a ChatGPT conversation and refresh it after installing this build.');
          const active=P.experience(s.prefs),observed=reply.experience;
          const matches=observed&&observed.kind===active.kind&&observed.id===active.id&&observed.motion===active.motion&&(observed.revision??0)>=expectedRevision;
          if(matches&&observed.state!=='loading'){pageStatus=observed;drawPageStatus();if(announce)info(pageStatusText(),['blocked','partial'].includes(observed.state));return;}
          if(attempt<attempts-1)await new Promise(resolve=>setTimeout(resolve,200));
        }catch(error){if(check!==pageCheck)return;pageStatus={state:'unconfirmed',action:error.message};drawPageStatus();if(announce)info(pageStatusText());return;}
      }
      if(check!==pageCheck)return;
      pageStatus={state:'unconfirmed',action:'Keep ChatGPT open. Display status updates automatically while this gallery is visible.'};drawPageStatus();if(announce)info(pageStatusText());
    }finally{if(check===pageCheck)schedulePageCheck();}
  }
  function settings(value,redraw=false,source='This change'){
    if(!access.premium&&ChatDrobeAccess.requiresPremium(value)){premiumPrompt(`${source} contains Premium settings: ${premiumParts(value)}. Your current appearance was not changed.`,value.theme||'',value);render();return Promise.resolve(false);}
    return mutate({type:'settings',value},redraw);
  }
  async function testerPreview(enabled){
    if(enabled&&!confirm('Enable Premium features for private testing? This is not a purchase or a paid subscription.'))return;
    if(DEMO){demoPreview=enabled;access={premium:enabled,testerPreview:enabled,paid:false};render();return;}
    try{const r=await chrome.runtime.sendMessage({scope:'mooddock',kind:'tester-preview',enabled});if(!r?.ok)throw new Error(r?.error||'Could not change preview.');access=r.access;s=C.state(r.state);apply();render();info(enabled?'Private tester preview on — not a paid subscription.':'Free mode restored.');}catch(e){info(e.message,true);}
  }
  function restoreVars(){for(const [k,{v,p}]of originalVars){if(v)document.documentElement.style.setProperty(k,v,p);else document.documentElement.style.removeProperty(k);}}
  // Static original vector primitives. No user-supplied SVG or HTML is executed.
  function art(theme){
    const ns='http://www.w3.org/2000/svg';
    const n=(tag,attributes,...children)=>{const x=document.createElementNS(ns,tag);Object.entries(attributes).forEach(([k,v])=>x.setAttribute(k,String(v)));children.forEach(c=>x.append(c));return x;};
    const svg=n('svg',{viewBox:'0 0 200 200',fill:'none','aria-hidden':'true'});
    const a=theme.accent,b=theme.second,stroke=theme.dark?theme.text:theme.muted;
    // Shared with the panel and website at build time. No external fonts, IDs or filters.
    if(theme.plan==='pro'){
      const ink='#17253e',gold='#ffd889',ice='#b5f5ec',white='#fff6df';
      const shape=(fill,d,extra={})=>svg.append(n('path',{fill,d,...extra}));
      const line=(stroke,d,w=3)=>shape('none',d,{stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
      const disc=(cx,cy,r,fill)=>svg.append(n('circle',{cx,cy,r,fill}));
      const box=(x,y,width,height,rx,fill)=>svg.append(n('rect',{x,y,width,height,rx,fill}));
      const star=(x,y,s,c)=>shape(c,'M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z',{transform:'translate('+x+' '+y+') scale('+s+')'});
      svg.setAttribute('data-edition',theme.id);
      if(theme.id==='starlit'){
        disc(99,98,82,'#38315e');
        disc(107,96,68,'#494371');
        shape(gold,'M93 23A77 77 0 1 0 176 118Q147 171 84 141Q21 100 93 23Z');
        shape('#e5a857','M28 119Q90 197 168 130Q137 184 72 168Q36 154 28 119');
        line(gold,'M131 32V65',2);star(131,68,1.6,gold);
        star(95,51,.65,white);star(158,84,.6,ice);star(109,31,.4,white);
        shape('#1c1936','M72 121Q67 89 112 94Q148 95 151 127Q146 152 98 145L74 135Z');
        shape('#272443','M64 104L65 72L83 84Q94 81 102 86L118 76L113 110Q108 130 85 129Q63 126 64 104Z');
        shape('#e9a99c','M69 80L79 88L70 92M111 84L105 89L110 93');
        line(white,'M74 105q5 6 10 0M94 105q5 6 10 0',2.5);
        line('#bf9ee8','M139 117Q153 143 111 140Q85 139 93 129Q98 124 108 129',9);
        line('#f1d6ec','M94 134q-3-10 11-6',7);disc(89,111,2,gold);
      }else if(theme.id==='reactor'){
        shape(ink,'M63 19H137L183 65V135L137 181H63L17 135V65Z');
        disc(100,100,75,'#495666');disc(100,100,65,'#121e2c');
        for(let i=0;i<8;i++){
          const transform='rotate('+45*i+' 100 100)';
          shape(i%2?'#dd8749':'#ffcb75','M76 35L123 35L115 55H85Z',{transform});
          shape('#77503b','M87 41H113V45H87Z',{transform});
          shape('#a8b8bd','M96 22H104V29H96Z',{transform});
        }
        disc(100,100,42,'#277583');disc(100,100,35,ice);disc(100,100,29,'#19394a');
        shape('#68ddce','M100 75L122 87V113L100 126L78 113V87Z');
        shape(white,'M100 75L122 87L100 100L78 87Z');shape('#399eac','M100 100L122 87V113L100 126Z');
      }else if(theme.id==='sentinel'){
        disc(100,99,80,'#112944');disc(100,99,68,'#1d4c66');
        shape('#448ca0','M29 61L87 86L100 108L114 86L171 61L153 136L100 181L47 136Z');
        shape(ink,'M34 52L100 87L166 52L146 127L100 167L54 127Z');
        shape('#2c6c83','M51 123L77 132L100 163L123 132L149 123L100 181Z');
        for(const x of [73,127]){disc(x,103,23,'#61e2dc');disc(x,103,18,'#092839');disc(x,103,9,ice);disc(x+3,100,4,white);}
        shape(ice,'M28 50L96 83L100 104L74 85L46 78ZM172 50L104 83L100 104L126 85L154 78Z');
        shape(gold,'M90 119L100 109L110 119L100 138Z');
        star(100,52,1.5,ice);star(75,48,.45,white);star(124,48,.45,white);
      }else if(theme.id==='arcade'){
        const pink='#ed849d',mint='#67e1c5';
        shape('#374678','M34 20H144L166 37V64L154 73V113L172 131V146L159 153V185H43L30 170V140L20 130L36 108V63L26 52Z');
        shape('#17213c','M34 20H144L150 57L139 65V109L151 130V143L140 149V185H35V145L20 131L36 107V62L26 54Z');
        box(38,29,100,22,4,pink);line(ink,'M52 40H68M78 40H97M108 40H123',6);
        box(44,61,87,50,9,'#314475');box(50,65,75,41,7,'#0d1833');
        shape(mint,'M77 75H84V80H96V75H103V80H97V85H105V91H111V99H103V94H76V99H68V91H74V85H82V80H77Z');
        box(82,86,5,5,5,ink);box(93,86,5,5,5,ink);
        shape('#738bd0','M38 114H136L147 130H24Z');line(ink,'M59 122V109',5);disc(59,108,8,pink);
        disc(111,121,5,gold);disc(127,121,5,mint);box(44,144,87,31,3,'#283a5d');
        line(gold,'M81 153H95',4);line(pink,'M49 168H124',3);
      }else if(theme.id==='synthwave'){
        disc(100,100,84,'#352558');disc(100,94,60,'#ffc086');
        shape('#f97f95','M40 90H160A60 60 0 0 1 40 90');
        line('#352558','M35 76H165M35 87H165M35 99H165M35 112H165',4);
        shape('#9053a3','M16 105L44 82L87 120L111 102L129 108L156 78L184 108L172 137H27Z');
        shape('#261e4b','M16 105L50 119L67 111L99 130L153 102L184 108A84 84 0 0 1 16 105');
        line('#cf86ce','M28 133H172M37 144H163M49 159H151M69 176H131M92 133L45 160M98 133L80 181M102 133L120 181M108 133L155 160',2.5);
        star(54,44,.75,white);star(151,55,.65,white);
      }
      return svg;
    }
    svg.append(n('circle',{cx:111,cy:91,r:67,fill:a,opacity:.12}));
    if(theme.motif==='cat'){
      svg.append(n('path',{d:'M68 135 Q38 140 49 162 Q80 189 131 156 Q149 143 138 113 L135 61 L111 80 Q99 78 87 81 L63 62 L67 105 Q57 119 68 135Z',fill:b,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M88 137 Q69 157 97 164 M138 146 Q180 155 175 123 Q171 108 160 115',stroke:stroke,'stroke-width':7,'stroke-linecap':'round'}));
      svg.append(n('ellipse',{cx:86,cy:108,rx:3,ry:5,fill:stroke}),n('ellipse',{cx:116,cy:107,rx:3,ry:5,fill:stroke}),n('path',{d:'M98 117 L103 117 M101 121 Q109 128 115 121',stroke:stroke,'stroke-width':3,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M128 56 Q143 40 146 59 Q148 44 164 50 Q149 51 151 69 Q144 55 128 56Z',fill:a}));
      svg.append(n('circle',{cx:88,cy:89,r:4,fill:theme.surface}),n('circle',{cx:96,cy:92,r:2,fill:theme.surface}));
    }else if(theme.motif==='robot'){
      svg.append(n('rect',{x:60,y:69,width:85,height:73,rx:26,fill:a,stroke:stroke,'stroke-width':3}));
      svg.append(n('rect',{x:72,y:84,width:61,height:31,rx:14,fill:theme.bg}),n('circle',{cx:88,cy:100,r:6,fill:b}),n('circle',{cx:116,cy:100,r:6,fill:b}));
      svg.append(n('path',{d:'M101 69V49 M79 146 L73 165 H87 M124 146 L130 165 H116 M57 103 L44 115 M150 101 L165 113',stroke:stroke,'stroke-width':6,'stroke-linecap':'round'}));
      svg.append(n('circle',{cx:101,cy:44,r:7,fill:b}),n('path',{d:'M87 126 H117',stroke:theme.bg,'stroke-width':4,'stroke-linecap':'round'}));
      svg.append(n('circle',{cx:166,cy:60,r:13,stroke:b,'stroke-width':3}));
    }else if(theme.motif==='burst'){
      svg.append(n('path',{d:'M102 28 L117 65 L158 51 L145 91 L182 110 L143 129 L155 169 L115 155 L94 185 L77 148 L36 162 L49 121 L18 101 L58 85 L47 43 L84 59Z',fill:b,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('circle',{cx:101,cy:105,r:37,fill:a,stroke:stroke,'stroke-width':3}),n('ellipse',{cx:101,cy:105,rx:48,ry:15,transform:'rotate(-35 101 105)',stroke:theme.surface,'stroke-width':5}),n('circle',{cx:101,cy:105,r:10,fill:theme.surface}));
    }else if(theme.motif==='rally'){
      svg.append(n('rect',{x:14,y:23,width:172,height:146,rx:17,fill:theme.surface,stroke:theme.line,'stroke-width':2}));
      svg.append(n('path',{d:'M29 44 H170 M29 54 H112 M30 145 H168 M39 31 V157 M164 31 V157',stroke:theme.line,'stroke-width':1}));
      svg.append(n('path',{d:'M25 138 H177',stroke:stroke,'stroke-width':3,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M38 104 L61 80 Q65 75 79 75 H116 L142 99 L164 105 L170 123 H31 L32 111Z',fill:b,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M67 82 H86 V98 H54Z M94 82 H114 L135 98 H94Z',fill:'#4f6875'}));
      svg.append(n('path',{d:'M145 106 H163 V112 H145Z',fill:'#ffdf8b'}));
      for(const x of [60,141])svg.append(n('circle',{cx:x,cy:125,r:14,fill:'#303841',stroke:theme.surface,'stroke-width':2}),n('circle',{cx:x,cy:125,r:6,fill:'#b9c4cc'}));
      svg.append(n('rect',{x:87,y:102,width:25,height:17,rx:3,fill:theme.surface}),n('path',{d:'M93 108 H102 L94 115 H103 M107 107 H111 L108 116',stroke:stroke,'stroke-width':1.5,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M26 70 H45 M36 60 V80',stroke:a,'stroke-width':2}));
    }else if(theme.motif==='bridge'){
      svg.append(n('rect',{x:11,y:20,width:178,height:153,rx:27,fill:theme.surface,stroke:theme.line,'stroke-width':2}));
      svg.append(n('rect',{x:24,y:33,width:152,height:87,rx:25,fill:'#132d49',stroke:a,'stroke-width':3}));
      svg.append(n('circle',{cx:129,cy:73,r:29,fill:'#7cafd9'}),n('path',{d:'M112 53 Q138 46 145 68 L128 70 L125 85 L105 86',fill:'#bce0e5',opacity:.8}));
      for(const [x,y,r]of [[41,54,1.5],[72,83,2],[88,45,1],[151,102,1]])svg.append(n('circle',{cx:x,cy:y,r,fill:'#fff7d3'}));
      svg.append(n('path',{d:'M20 147 L35 132 H166 L181 148 L175 163 H26Z',fill:theme.soft,stroke:theme.line,'stroke-width':2}));
      svg.append(n('path',{d:'M36 144 H80 M122 144 H163 M35 154 H63',stroke:a,'stroke-width':3,'stroke-linecap':'round'}));
      svg.append(n('ellipse',{cx:95,cy:115,rx:29,ry:9,fill:theme.line,opacity:.3}));
      svg.append(n('path',{d:'M58 101 L68 91 M58 101 L73 108 M126 101 L115 91 M126 101 L110 108',stroke:b,'stroke-width':5,'stroke-linecap':'round'}));
      svg.append(n('rect',{x:70,y:77,width:44,height:36,rx:14,fill:'#eef6fb',stroke:a,'stroke-width':2}),n('rect',{x:77,y:85,width:30,height:15,rx:6,fill:'#234361'}));
      svg.append(n('circle',{cx:85,cy:92,r:3,fill:'#95e1df'}),n('circle',{cx:99,cy:92,r:3,fill:'#95e1df'}),n('path',{d:'M92 77 V67',stroke:a,'stroke-width':2}),n('circle',{cx:92,cy:65,r:3,fill:b}));
    }else if(theme.motif==='observatory'){
      svg.append(n('rect',{x:13,y:20,width:174,height:154,rx:20,fill:theme.surface,stroke:theme.line,'stroke-width':2}));
      svg.append(n('circle',{cx:102,cy:92,r:66,fill:theme.bg,stroke:theme.line,'stroke-width':1}));
      svg.append(n('ellipse',{cx:101,cy:94,rx:66,ry:28,transform:'rotate(-22 101 94)',stroke:a,'stroke-width':1.5}),n('ellipse',{cx:101,cy:94,rx:48,ry:46,transform:'rotate(15 101 94)',stroke:theme.line,'stroke-width':1.5}));
      svg.append(n('circle',{cx:101,cy:94,r:19,fill:b}),n('circle',{cx:96,cy:88,r:9,fill:'#ffcf77',opacity:.8}));
      svg.append(n('circle',{cx:153,cy:63,r:11,fill:'#5b86b0',stroke:theme.surface,'stroke-width':2}),n('circle',{cx:51,cy:126,r:6,fill:'#a181bc'}),n('circle',{cx:63,cy:62,r:4,fill:a}));
      svg.append(n('path',{d:'M101 137 V154 M82 157 H120 M36 159 H62 M139 159 H164',stroke:a,'stroke-width':3,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M29 38 H46 M37 30 V47 M150 35 H168',stroke:theme.line,'stroke-width':2}));
    }else if(theme.motif==='leaf'){
      svg.append(n('path',{d:'M101 168 V65',stroke:a,'stroke-width':5,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M98 137 Q43 139 43 98 Q87 93 99 137 M105 108 Q159 116 164 69 Q115 65 105 108 M99 82 Q64 75 73 39 Q109 45 99 82',fill:a,stroke:stroke,'stroke-width':2}));
      svg.append(n('path',{d:'M73 174 H130',stroke:b,'stroke-width':7,'stroke-linecap':'round'}));
    }else{
      svg.append(n('circle',{cx:109,cy:106,r:40,fill:a,opacity:.8}),n('ellipse',{cx:109,cy:106,rx:76,ry:23,transform:'rotate(-28 109 106)',stroke:b,'stroke-width':6}),n('circle',{cx:58,cy:42,r:8,fill:b}),n('circle',{cx:157,cy:156,r:5,fill:a}));
    }
    return svg;
  }
  const panel=el('section',{class:'panel','aria-label':'ChatDrobe workspace controls'});
  const upsell=el('div',{class:'upsell',role:'region','aria-label':'Premium required',hidden:true});
  const header=el('header',{class:'head'},el('div',{class:'brandrow'},el('span',{class:'brandmark','aria-hidden':'true'},'◔'),el('span',{class:'brand'},'ChatDrobe'),el('span',{class:'badge'},'Private beta'),button('×',()=>setOpen(false),'iconbutton',{'aria-label':'Close ChatDrobe'})));
  // Main sections are a real tab list: one tab stop, arrow keys move between tabs.
  const TABS=[['worlds','Worlds'],['read','Read'],['tools','Tools'],['account','Account'],['about','About']];
  const nav=el('nav',{class:'nav','aria-label':'ChatDrobe sections'});
  const tabList=el('div',{class:'tablist',role:'tablist','aria-label':'ChatDrobe sections',on:{keydown:onTabKey}},...TABS.map(([key,label])=>button(label,()=>changeTab(key),'tab',{role:'tab',id:'tab-'+key,'aria-controls':'section-panel','data-tab':key})));
  nav.append(tabList);
  const body=el('div',{class:'content',id:'section-panel',role:'tabpanel',tabindex:'-1'});
  function activeTabKey(){return ['living','play'].includes(tab)?'worlds':tab;}
  function onTabKey(e){
    const keys=TABS.map(t=>t[0]),at=keys.indexOf(activeTabKey());
    const next=({ArrowRight:at+1,ArrowLeft:at-1,Home:0,End:keys.length-1})[e.key];
    if(next===undefined)return;
    e.preventDefault?.();
    changeTab(keys[(next+keys.length)%keys.length]);
    tabList.querySelector(`[data-tab="${activeTabKey()}"]`)?.focus?.();
  }
  const status=el('div',{class:'status',role:'status','aria-live':'polite'},DEMO&&!demoStorage?'Sandbox demo · In-memory storage only':'Free tools stay local. Account optional.');
  const pause=button('Pause styling',()=>settings({enabled:!s.prefs.enabled},false));
  panel.append(header,nav,body,upsell,el('footer',{class:'footer'},status,pause));shadow.append(panel);
  const dock=button('◔ ChatDrobe',()=>setOpen(true),'dock',{'aria-label':'Open ChatDrobe'});shadow.append(dock);
  const scenery=el('div',{class:'decoration','aria-hidden':'true'});if(!SIDE)shadow.prepend(scenery);
  if(SIDE){dock.hidden=true;header.querySelector('.iconbutton')?.remove();const sideStyle=el('style',{},':host{display:block;position:static!important;width:100%;min-height:100vh;}.panel{position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important;max-height:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;}.dock,.decoration{display:none!important;}.content{padding:14px 16px 20px!important;}.grid{gap:10px!important;}');shadow.append(sideStyle);}
  function setOpen(value){
    if(SIDE&&!value)return;
    if(!value&&noteDirty){info('Save your notes before closing this panel.',true);return;}
    if(value&&!open)lastFocus=document.activeElement;
    open=value;panel.hidden=!open;dock.hidden=open;scenery.hidden=open||!s.prefs.enabled||!s.prefs.decoration;
    if(DEMO)document.body.dataset.mdPanel=String(open);
    if(open){render();panel.querySelector('button')?.focus({preventScroll:true});}
    else if(lastFocus?.isConnected&&lastFocus!==root)lastFocus.focus?.({preventScroll:true});
    syncClock();if(!open)stopPageChecks();else schedulePageCheck(true);
  }
  function apply(){
    if(SIDE){
      root.setAttribute('data-panel-mode',s.prefs.panelMode);
      document.documentElement.style.colorScheme=s.prefs.panelMode==='system'?'light dark':s.prefs.panelMode;
      pause.textContent=s.prefs.enabled?'Pause styling':'Resume styling';syncClock();return;
    }
    const p=s.prefs,html=document.documentElement,t=C.themeById(p.theme);restoreVars();
    if(!p.enabled){attrs.forEach(a=>html.removeAttribute(a));}
    else{
      html.setAttribute('data-md-enabled','true');html.setAttribute('data-md-theme',t.id);
      html.setAttribute('data-md-focus',String(p.focus));html.setAttribute('data-md-motion',String(p.motion));html.setAttribute('data-md-decoration',String(p.decoration));html.setAttribute('data-md-bubbles',String(p.bubbles));html.setAttribute('data-md-sidebar',String(p.sidebar));
      html.style.setProperty('--md-width',`${p.width}px`);html.style.setProperty('--md-font',C.FONTS[p.font]);html.style.setProperty('--md-font-size',`${p.fontSize}px`);html.style.setProperty('--md-line-height',String(p.lineHeight));
      // Keep readable link color even when the chosen custom accent is too faint.
      if(p.accent){html.style.setProperty('--md-accent',p.accent);html.style.setProperty('--md-link',C.contrast(p.accent,t.bg)>=4.5?p.accent:t.accent);}
    }
    if(lastScene!==t.id){scenery.replaceChildren(art(t));lastScene=t.id;}scenery.hidden=open||!p.enabled||!p.decoration||window.innerWidth<1250;
    pause.textContent=p.enabled?'Pause styling':'Resume styling';
    dock.title='Alt + Shift + M';updateClock();
  }
  function changeTab(next){if(noteDirty){info('Save your notes before switching sections.',true);return;}if(next!==tab)clearUpsell();tab=next;render();}
  function render(){
    const current=activeTabKey();
    for(const node of tabList.children){const on=node.getAttribute('data-tab')===current;node.setAttribute('aria-selected',String(on));node.setAttribute('tabindex',on?'0':'-1');}
    body.setAttribute('aria-labelledby','tab-'+current);
    body.className=tab==='worlds'?'content worldsContent':'content';body.replaceChildren();
    if(tab==='worlds')renderWorlds();else if(tab==='read')renderRead();else if(tab==='living')renderLiving();else if(tab==='play')renderPlay();else if(tab==='tools')renderTools();else if(tab==='account')renderAccount();else renderAbout();
    syncClock();if(watchesPage())schedulePageCheck(true);else stopPageChecks();
  }
  function renderWorlds(){
    body.append(...title('Find your world.'));
    const active=P.experience(s.prefs);
    const mode=el('select',{'aria-label':'Gallery appearance',on:{change:async e=>{await settings({mode:e.target.value},true);await checkPageExperience();}}},...[
      ['light','Light'],['dark','Dark'],['theme','Each world’s original palette'],['system','Follow system'],['chatgpt','Follow ChatGPT']
    ].map(([value,label])=>el('option',{value},label)));mode.value=s.prefs.mode;
    const appearance=field('Appearance',mode);appearance.className='field galleryAppearance';body.append(appearance);
    if(s.prefs.mode==='chatgpt')body.append(el('p',{class:'tiny'},'Cards preview the system palette; the page follows ChatGPT.'));
    body.append(el('div',{class:'motionChoice',role:'group','aria-label':'Motion'},el('span',{class:'fieldTitle'},'Motion'),el('div',{class:'motionOptions'},...[
      ['still','Still'],['subtle','Subtle'],['playful','Playful']
    ].map(([value,label])=>{
      // Subtle and Playful need Premium; marked exactly like locked Premium cards.
      const locked=value!=='still'&&!access.premium,choice=button(label,()=>selectExperience({motion:value}),'',{'aria-pressed':String(active.motion===value),'aria-label':locked?lockedName(label):undefined,'data-locked':locked?'true':undefined});
      if(locked)choice.append(lockBadge('motionLock'));
      return choice;
    })),el('details',{class:'motionHelp'},el('summary',{},'How motion works'),el('p',{class:'tiny'},`Applied: ${MOTION[active.motion]}. Still has no animation. Themes use the same gentle decoration movement for Subtle and Playful. Living Worlds and Natural Cat add idle routines in Playful. Reduced motion and reading activity can pause movement.`))));
    // Shown only while something needs attention; success is confirmed in the footer.
    const tone=pageTone();
    body.append(el('div',{class:'experienceStatus','data-status-tone':tone,hidden:tone==='ok'},el('p',{'data-page-status':'',role:'status'},pageStatusText()),button('Check display',()=>checkPageExperience(),'ghost')));
    if(['stroll','bites'].includes(s.prefs.idleMode))body.append(el('p',{class:'readingNote'},s.prefs.idleMode==='bites'?`Advanced effect selected: Word Bites — ${WORD_BITES}. Choosing a world returns to its motion choice.`:'Advanced effect selected: world routine. Choosing a world returns to its motion choice.'));
    body.append(el('div',{class:'tierTabs',role:'group','aria-label':'Theme collection'},
      button('All worlds',()=>{tier='all';filter='All';render();},'',{'aria-pressed':String(tier==='all')}),
      button('Free · '+C.THEMES.filter(t=>t.plan==='free').length,()=>{tier='free';filter='All';render();},'',{'aria-pressed':String(tier==='free')}),
      button('Premium',()=>{tier='pro';filter='All';render();},'',{'aria-pressed':String(tier==='pro')})));
    // Locked cards carry their own badge; only verified access needs a note here.
    if(tier!=='free'&&access.premium)body.append(el('p',{class:'premiumNote'},access.adminPremium?'Admin Premium · complimentary':'Premium verified (test subscription).'));
    body.append(el('div',{class:'filters',role:'group','aria-label':'World type'},...['All','Themes','Living Worlds','Companion'].map(v=>button(v,()=>{filter=v;render();},'chip',{'aria-pressed':String(filter===v)}))));
    const grid=el('div',{class:'grid'});
    const entries=[...C.THEMES.map(t=>({kind:'theme',id:t.id,theme:t,name:t.name,label:t.label,plan:t.plan,description:t.description})),
      ...LIVING.map(([id,name,description])=>({kind:'living',id,theme:C.themeById(C.selectExperience(s.prefs,{kind:'living',id,motion:motionChoice}).theme),name,label:'Living World',plan:'pro',description})),
      {kind:'companion',id:'cat',theme:{...C.themeById(s.prefs.theme),motif:'cat'},name:'Natural Cat',label:'Companion',plan:'pro',description:'An articulated cat beside your current theme. Still, subtle or playful in one selection.'}];
    for(const entry of entries.filter(t=>(tier==='all'||t.plan===tier)&&(filter==='All'||filter==='Themes'&&t.kind==='theme'||filter==='Living Worlds'&&t.kind==='living'||filter==='Companion'&&t.kind==='companion'))){
      const scheme=P.scheme({...s.prefs,theme:entry.theme.id},{nativeDark:!!window.matchMedia?.('(prefers-color-scheme: dark)').matches,systemDark:!!window.matchMedia?.('(prefers-color-scheme: dark)').matches});
      const t={...entry.theme,...P.themeById(entry.theme.id).variants[scheme],dark:scheme==='dark'};
      const cover=el('div',{class:'cover'});cover.style.background=`radial-gradient(ellipse at 10% 10%, ${t.soft}, transparent),linear-gradient(140deg,${t.bg},${t.panel})`;cover.style.color=t.muted;
      cover.append(el('div',{class:'miniwindow'},...Array.from({length:4},()=>el('i'))),art(t));
      if(entry.kind!=='theme')void drawSceneCover(cover,entry);
      const locked=entry.plan==='pro'&&!access.premium;
      const selected=active.kind===entry.kind&&active.id===entry.id&&s.prefs.enabled;
      const card=button('',()=>selectExperience({kind:entry.kind,id:entry.id}),'world',{'aria-label':locked?lockedName(entry.name):`Select ${entry.name}`,'aria-pressed':String(selected),'data-experience':entry.kind+':'+entry.id,'data-locked':locked?'true':undefined,'data-preview-scheme':scheme,title:entry.description});
      // One Premium marker per card: the lock badge when locked, the plan text otherwise.
      card.append(cover,el('div',{class:'worldinfo'},el('span',{class:'worldtitle'},entry.name),el('span',{class:'worldmeta'},el('span',{},entry.label),locked?null:el('span',{},entry.plan==='free'?'Free':'Premium')),el('span',{class:'worlddetail'},entry.description)));
      if(locked)card.append(lockBadge());
      if(selected)card.append(el('span',{class:'check','aria-hidden':'true'},'✓'));
      grid.append(card);
    }
    if(!grid.children.length)grid.append(el('p',{class:'empty'},'No worlds in this filter. Choose All.'));
    body.append(grid,el('p',{class:'readingNote'},'Living Worlds and companions use clear page margins. If the window has too little room, the display status explains how to make space. A saved selection does not guarantee a visible scene.'));
    body.append(el('div',{class:'row advancedLinks'},button('Scene details & focus journeys',()=>changeTab('living'),'ghost'),button('Advanced effects',()=>changeTab('play'),'ghost')));
  }
  function lockedName(name){return `${name}, Premium, locked`;}
  function lockBadge(extra=''){return el('span',{class:('lockBadge '+extra).trim(),'aria-hidden':'true'},'Premium');}
  let scenePreviewModules;
  async function drawSceneCover(cover,entry){
    // Preview the same bundled, still scene as the page renderer, with no page observation.
    if(DEMO||typeof chrome.runtime.getURL!=='function'){cover.append(el('span',{class:'previewLabel'},'Illustration only'));return;}
    try{
      scenePreviewModules??=Promise.all([import(chrome.runtime.getURL('living/quiet-scene.mjs')),import(chrome.runtime.getURL('living/model.mjs'))]);
      const [{createScene,SCENE_CSS},{worldById,settings:sceneSettings,sceneLighting}]=await scenePreviewModules;
      if(!cover.isConnected)return;
      const host=el('div',{class:'scenePreview','aria-hidden':'true'}),preview=host.attachShadow({mode:'open'});
      const target=C.selectExperience(s.prefs,{kind:entry.kind,id:entry.id,motion:motionChoice});
      const world=worldById(entry.kind==='companion'?'tokyo':target.livingWorld);
      const opts=sceneSettings({world:world.id,weather:entry.kind==='companion'?'clear':target.livingWeather,time:target.livingTime});
      const scene=createScene(document,world);
      if(entry.kind==='companion')scene.setCompanionOnly();
      scene.update({light:sceneLighting(opts.time,0,world.stages.length),weather:opts.weather,stage:0,motion:false,active:false,pose:'rest'});
      preview.append(el('style',{},SCENE_CSS+'\n.room{height:100%;border-radius:0}'),scene.element);
      cover.replaceChildren(host);
      if(target.livingTime==='journey')cover.append(el('span',{class:'previewLabel'},'Journey start'));
    }catch{cover.append(el('span',{class:'previewLabel'},'Preview unavailable'));}
  }
  function switchControl(label,key,detail){const input=el('input',{type:'checkbox',checked:s.prefs[key],on:{change:e=>settings({[key]:e.target.checked})}});return el('label',{class:'switch'},el('span',{},label,detail?el('div',{class:'detail'},detail):null),input);}
  function rangeControl(label,key,min,max,step,unit){
    const output=el('output',{},String(s.prefs[key])+unit);const input=el('input',{type:'range',min,max,step,value:s.prefs[key],'aria-label':label,on:{input:e=>{output.textContent=e.target.value+unit;},change:e=>settings({[key]:Number(e.target.value)})}});
    return el('label',{class:'field'},el('span',{class:'fieldTitle'},label,output),input);
  }
  function renderRead(){
    body.append(...title('Your reading rhythm.','Keep the parts you need. Give the rest some space.'));
    // Presets read as one choice: the one matching the current settings is pressed.
    const presets=[['Balanced',{width:850,font:'system',fontSize:16,lineHeight:1.65,focus:false}],['Reading',{width:760,font:'serif',fontSize:18,lineHeight:1.9,focus:true}],['Coding',{width:1200,font:'system',fontSize:15,lineHeight:1.6,focus:false}]];
    body.append(el('div',{class:'segmented',role:'group','aria-label':'Reading preset'},...presets.map(([label,value])=>button(label,()=>settings(value,true),'',{'aria-pressed':String(Object.entries(value).every(([k,v])=>s.prefs[k]===v))}))));
    const font=el('select',{'aria-label':'Reading font',on:{change:e=>settings({font:e.target.value})}},...Object.keys(C.FONTS).map(k=>el('option',{value:k},({system:'System sans',serif:'Book serif',mono:'Monospace'})[k])));font.value=s.prefs.font;
    body.append(button('Use light workspace and panel',()=>settings({mode:'light',panelMode:'light'},true),'ghost quiet'));
    const mode=el('select',{'aria-label':'Workspace appearance',on:{change:e=>settings({mode:e.target.value})}},
      ...[['theme','World’s original palette'],['light','Light variant'],['dark','Dark variant'],['chatgpt','Follow ChatGPT appearance'],['system','Follow system appearance']].map(([v,n])=>el('option',{value:v},n)));mode.value=s.prefs.mode;
    const panelMode=el('select',{'aria-label':'Panel appearance',on:{change:e=>settings({panelMode:e.target.value})}},...['system','light','dark'].map(v=>el('option',{value:v},v[0].toUpperCase()+v.slice(1))));panelMode.value=s.prefs.panelMode;
    body.append(field('Workspace appearance',mode,'Choose Follow ChatGPT appearance to change automatically with ChatGPT. New installations start in Light. Light/Dark and the original palette are fixed choices. Existing selections are preserved.'),field('Panel appearance',panelMode));
    body.append(button('Match ChatGPT light / dark',()=>settings({mode:'chatgpt'},true),'ghost quiet'));
    body.append(el('p',{class:'readingNote'},'The input bar is centered in the conversation column, with a separate surface and visible focus ring. The original ChatGPT warning remains visible in the native footer.'));
    body.append(field('Reading font',font),rangeControl('Text size','fontSize',13,24,1,' px'),rangeControl('Line spacing','lineHeight',1.3,2.2,.05,'×'),rangeControl('Conversation width','width',600,1400,25,' px'));
    body.append(switchControl('Focus mode','focus','Hide the history sidebar. Turn off to restore it.'),switchControl('Conversation bubbles','bubbles'),switchControl('Styled sidebar','sidebar'),switchControl('Ambient decorations','decoration'),button('Choose world & motion',()=>changeTab('worlds')));
    body.append(el('hr',{class:'rule'}));
    const name=el('input',{type:'text',maxlength:60,placeholder:'e.g. My writing desk','aria-label':'Workspace name'}),nameError=errorSlot(name);
    const duration=el('select',{'aria-label':'Focus duration'},
      el('option',{value:0},'Appearance only'),
      ...[5,25,45,90].map(m=>el('option',{value:m},m+' minutes')));
    body.append(field('Save this workspace',name),nameError);
    if(access.premium)body.append(field('Focus duration',duration,'Start your layout, world and timer together. Apply restores just the look.'));
    else body.append(button('Add a focus timer · Premium',()=>premiumPrompt('Save a timed workspace to launch a favorite layout, world and focus timer together.')));
    body.append(button('Save workspace',async()=>{
      if(!validate([[name,nameError,name.value.trim()?'':'Name this workspace first.']]))return;
      if(await mutate({type:'preset-add',id:uid(),name:name.value,minutes:Number(duration.value)},true))info('Workspace saved locally.');
    },'primary'));
    const list=el('div',{class:'stack'});
    if(!s.presets.length)list.append(el('p',{class:'empty'},'No saved workspaces yet. Name one above and save it.'));
    for(const p of s.presets){
      const start=async()=>{
        if(!access.premium)return premiumPrompt('Starting a timed workspace requires Premium. You can still use the free timer in Tools.');
        if(await mutate({type:'session-start',id:p.id},true)){
          await checkPageExperience();
          info(p.name+' started. Find your '+p.minutes+' minute timer in Tools.');
        }
      };
      list.append(el('div',{class:'saved'},el('div',{class:'savedtitle'},p.name),
        el('div',{class:'row'},
          p.minutes?button('Start '+p.minutes+' min'+(access.premium?'':' · Premium'),start,'primary'):null,
          button('Apply',async()=>{if(await settings({...p.prefs,enabled:true},true,`The saved workspace “${p.name}”`)){motionChoice=P.experience(s.prefs).motion;await checkPageExperience();}}),
          button('Delete',()=>mutate({type:'preset-delete',id:p.id},true),'ghost danger',{'aria-label':`Delete workspace ${p.name}`})
        )));
    }
    body.append(list);
    body.append(el('p',{class:'readingNote'},'Reading controls do not change the AI model or its answers. These are comfort preferences, not a medical treatment or an accessibility certification.'));
  }
  function selectControl(label,key,options){const select=el('select',{'aria-label':label,on:{change:e=>settings({[key]:key==='idleSeconds'?Number(e.target.value):e.target.value},key==='companion')}},...options.map(([v,n])=>el('option',{value:v},n)));select.value=String(s.prefs[key]);return field(label,select);}
  function renderLiving(){
    body.append(button('← Back to Worlds',()=>changeTab('worlds')),...title('Tune your scene.','World and motion are chosen together in Worlds. These controls customize the selected scene.'));
    if(!access.premium){
      body.append(el('div',{class:'callout'},'Choose a Living World from the gallery to remember the complete selection while you connect your account.'),button('Choose a Living World',()=>{filter='Living Worlds';tier='all';changeTab('worlds');},'primary'));return;
    }
    if(P.experience(s.prefs).kind==='theme')body.append(el('p',{class:'readingNote'},'A theme is currently selected. Scene details are remembered for your next Living World or companion.'));
    body.append(selectControl('Environment presentation','livingView',[['portal','Portal — a small window'],['full','Full World — around the reading column']]));
    const weather=s.prefs.livingWorld==='starship'?['clear','aurora']:['clear','rain','snow','fog'];
    body.append(selectControl('Illustrated weather','livingWeather',weather.map(v=>[v,v[0].toUpperCase()+v.slice(1)])),selectControl('Scene lighting','livingTime',[['day','Day'],['dusk','Golden hour'],['night','Night'],['journey','Follow focus journey'],['local','Follow local clock (not real sunrise)']]));
    body.append(el('p',{class:'readingNote'},'45 seconds: notice and look. 2 minutes: groom or scratch. 4 minutes: stretch and knead. 8–10 minutes: settle to sleep. Actions stay in the margin with long quiet gaps. Reading without input also counts as inactivity; use Subtle or Quiet during focus for stillness.'));
    body.append(button('Preview the motion — no waiting',()=>{const url=chrome.runtime.getURL('motion-preview.html');chrome.tabs.create({url});},'ghost'));
    body.append(switchControl('Quiet during focus','livingQuiet','Keeps motion still during a focus session. Turn this off if you want the motion selected in Worlds during timer sessions.'),switchControl('Activity reactions','livingReactions','Locally observes input occurrence and composer control state, never draft text or key values. Sleep/wake, desk light and supported streaming signals.'));
    body.append(el('div',{class:'callout'},'Journeys use the focus timer, not how much you type. Elapsed timer minutes are not measured productive work.'),el('div',{class:'row'},...[5,25,45,90].map(m=>button(m+' min journey',async()=>{if(await mutate({type:'timer',value:Date.now()+m*60000}))info('Focus session started. Return to ChatGPT; the scene advances at chapter boundaries.');}))),button('Cancel focus session',()=>mutate({type:'timer',value:0})));
    const progress=el('p',{class:'readingNote'},'Focus totals are stored locally.');body.append(progress);
    if(!DEMO)chrome.runtime.sendMessage({scope:'mooddock',kind:'living-state'}).then(r=>{if(r?.ok&&progress.isConnected)progress.textContent=`Completed timer sessions: ${r.progress.completed} · Scheduled minutes completed: ${r.progress.minutes}. No message contents are stored.`;}).catch(()=>{});
    body.append(button('Refresh focus totals',()=>render()),button('Reset focus history',async()=>{if(!confirm('Reset timer-session totals and cancel the current focus timer? Notes and saved prompts stay unchanged.'))return;if(!DEMO){const r=await chrome.runtime.sendMessage({scope:'mooddock',kind:'living-reset-progress'});if(!r?.ok){info(r?.error||'Reset failed.',true);return;}s=await request('read');}render();}),button('Return to theme only',()=>selectExperience({kind:'theme',id:s.prefs.theme,motion:'still'}),'primary'));
    body.append(el('p',{class:'readingNote'},'Full World protects the whole reading band. Portal uses a clear margin above the input area. If no margin exists, the scene hides instead of covering controls; try a narrower conversation width. Audio, real weather, custom uploads and creator publishing are not implemented.'));
  }
  function renderPlay(){
    body.append(button('← Back to Worlds',()=>changeTab('worlds')),...title('Occasional idle effects.','These effects replace the selected scene or companion. They stop when you return to the page.'));
    if(!access.premium){body.append(el('p',{class:'readingNote'},'Advanced effects require verified Premium access.'),button('Open account',()=>changeTab('account'),'primary'));return;}
    const routine=({rally:['Rally cruise','An illustrated car follows a clear page margin, parks and briefly lights its headlights.'],bridge:['drone inspection','An illustrated drone inspects a decorative console, then returns to charge.'],observatory:['solar orbit','A small planet follows the orbit of the miniature observatory.']})[s.prefs.theme];
    if(routine)body.append(el('div',{class:'callout'},el('strong',{},routine[0]),el('p',{},routine[1]+' No conversation text is read.'),button('Start '+routine[0],()=>settings({idleMode:'stroll',companion:'theme',livingEnabled:false,motion:false,livingMotion:false,enabled:true},true),'primary')));
    else body.append(el('p',{class:'readingNote'},'Rally Garage, Orbital Bridge and Solar Observatory have optional world routines. Select one of those themes in Worlds to see its action here.'));
    body.append(el('h2',{class:'savedtitle'},'Word Bites'),el('p',{class:'tiny'},'Word Bites is a brief highlight on a few visible assistant words while you are idle. It needs a separate text permission.'));
    const consent=el('input',{type:'checkbox',checked:s.prefs.wordBitesConsent,on:{change:e=>{const allowed=e.target.checked;settings({wordBitesConsent:allowed,...(!allowed&&s.prefs.idleMode==='bites'?{idleMode:'off'}:{})},true);}}});
    body.append(el('label',{class:'switch'},el('span',{},'Allow Word Bites on visible assistant text',el('div',{class:'detail'},'Optional: examines short, visible assistant text locally to pick up to three words. No sampled text is saved or transmitted. Your draft, links, code and user messages are excluded.')),consent));
    const effect=el('select',{'aria-label':'Idle effect',on:{change:e=>{
      const value=e.target.value;
      if(value==='bites'&&!s.prefs.wordBitesConsent){info('First enable the Word Bites permission above.',true);e.target.value='off';return;}
      settings({idleMode:value,livingEnabled:false,motion:false,livingMotion:false,enabled:true},true);
    }}},el('option',{value:'off'},'Off'),el('option',{value:'bites'},'Word Bites'));effect.value=s.prefs.idleMode==='bites'?'bites':'off';
    body.append(field('Idle effect',effect,'Starting Word Bites replaces the current animated scene or companion. Selecting a world returns to its chosen motion.'),selectControl('Start after inactivity','idleSeconds',[[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes'],[300,'5 minutes']]));
    body.append(el('div',{class:'callout'},el('strong',{},'A reversible visual effect.'),'Only temporary highlights change. Moving the mouse, typing, scrolling or switching tabs restores the words immediately. Each appearance ends by itself, with one run per idle spell.'));
    body.append(button('Preview on chat in 3 seconds',async()=>{
      if(DEMO){info('This panel preview does not control a real ChatGPT tab.');return;}
      if(s.prefs.idleMode!=='stroll'&&(s.prefs.idleMode!=='bites'||!s.prefs.wordBitesConsent)){info('Start a world routine, or allow and select Word Bites first.',true);return;}
      try{const reply=await chrome.runtime.sendMessage({scope:'mooddock',kind:'idle-preview'});if(!reply?.ok)throw new Error(reply?.error||'Could not start preview.');info('Preview armed. Return to ChatGPT and keep the mouse still for 3 seconds; activity cancels it.');}catch(e){info(e.message,true);}
    },'primary'));
    body.append(el('p',{class:'readingNote'},'Reduced motion, hidden tabs, text selection, generation controls, dialogs and playing media suppress the effect. Saved appearances and backups never grant this permission.'));
  }
  function switchTool(next){if(noteDirty){info('Save your notes before switching tools.',true);return;}tool=next;render();}
  function renderTools(){
    body.append(...title('Keep your flow.','Everything you save stays in this browser profile.'));
    body.append(el('div',{class:'filters',role:'group','aria-label':'Tool'},...['prompts','notes','shortcuts','timer'].map(v=>button(v[0].toUpperCase()+v.slice(1),()=>switchTool(v),'chip',{'aria-pressed':String(tool===v)}))));
    if(tool==='prompts')renderPrompts();else if(tool==='notes')renderNotes();else if(tool==='shortcuts')renderShortcuts();else renderTimer();
  }
  async function copy(text){try{await navigator.clipboard.writeText(text);info('Copied. Paste it into ChatGPT when ready.');}catch{info('Clipboard access was blocked. Select the saved text to copy manually.',true);}}
  function renderPrompts(){
    const name=el('input',{type:'text',maxlength:100,placeholder:'Give this prompt a name','aria-label':'Prompt title'});
    const input=el('textarea',{maxlength:12000,placeholder:'Your reusable prompt…','aria-label':'Prompt text'});
    const nameError=errorSlot(name),inputError=errorSlot(input);
    body.append(field('Title',name),nameError,field('Prompt',input),inputError,button('Save prompt',()=>{
      if(!validate([[name,nameError,name.value.trim()?'':'Give your prompt a title.'],[input,inputError,input.value.trim()?'':'Add the prompt text.']]))return;
      return mutate({type:'prompt-add',id:uid(),title:name.value,body:input.value},true);
    },'primary'));
    body.append(el('p',{class:'readingNote'},'Copy and paste only. ChatDrobe never sends a message, inserts hidden instructions, or captures your prompt history.'));
    const list=el('div',{class:'stack'});
    const search=el('input',{class:'search',type:'search',placeholder:'Search saved prompts…','aria-label':'Search prompts',value:promptQuery,on:{input:e=>{promptQuery=e.target.value;draw();}}});
    body.append(el('hr',{class:'rule'}),search,list);
    function draw(){list.replaceChildren();const matches=s.prompts.filter(p=>(p.title+' '+p.body).toLowerCase().includes(promptQuery.toLowerCase()));if(!matches.length)list.append(el('p',{class:'empty'},'No saved prompts here yet. Add one above.'));for(const p of matches)list.append(el('div',{class:'saved'},el('div',{class:'savedtitle'},p.title),el('div',{class:'savedbody'},p.body),el('div',{class:'row'},button('Copy',()=>copy(p.body)),button('Delete',()=>mutate({type:'prompt-delete',id:p.id},true),'ghost danger',{'aria-label':`Delete prompt ${p.title}`}))));}draw();
  }
  function renderNotes(){
    const area=el('textarea',{maxlength:20000,value:s.notes,placeholder:'Keep an idea, a reminder, or your next step…','aria-label':'Workspace notes',on:{input:()=>{noteDirty=true;info('Unsaved note changes.');}}});area.style.minHeight='240px';
    const save=button('Save notes',async()=>{noteSaving=true;save.disabled=true;area.disabled=true;const ok=await mutate({type:'notes',value:area.value});if(ok)noteDirty=false;noteSaving=false;save.disabled=false;area.disabled=false;},'primary');
    body.append(field('Your local scratchpad',area),save,el('p',{class:'readingNote'},'These are workspace-wide notes, not notes attached to your ChatGPT account. Save before leaving. Anyone with access to this browser profile can read them. Do not store passwords or secrets here.'));
  }
  function renderShortcuts(){
    const name=el('input',{type:'text',maxlength:100,placeholder:'e.g. Weekly planning','aria-label':'Shortcut title'});
    const url=el('input',{type:'url',placeholder:'https://chatgpt.com/c/…','aria-label':'Chat URL'});
    const tagInput=el('input',{type:'text',maxlength:40,placeholder:'e.g. Work, Study','aria-label':'Shortcut tag'});
    const nameError=errorSlot(name),urlError=errorSlot(url);
    body.append(field('Shortcut name',name),nameError,field('Paste a saved chat URL',url),urlError,field('Tag',tagInput),button('Save shortcut',()=>{
      if(!validate([[name,nameError,name.value.trim()?'':'Give this shortcut a name.'],[url,urlError,C.safeChatURL(url.value)?'':'This isn’t a ChatGPT chat link. Copy the address of a chat; it starts with https://chatgpt.com/c/.']]))return;
      return mutate({type:'bookmark-add',id:uid(),title:name.value,url:url.value,tag:tagInput.value},true);
    },'primary'),el('p',{class:'readingNote'},'Manual local bookmarks only. No account-wide indexing or conversation downloads. Opening a shortcut loads it in your active ChatGPT tab, or a new tab when ChatGPT is not active.'));
    const list=el('div',{class:'stack'});if(!s.bookmarks.length)list.append(el('p',{class:'empty'},'No saved shortcuts yet. Paste a chat URL above.'));for(const b of s.bookmarks)list.append(el('div',{class:'saved'},el('a',{href:b.url,rel:'noreferrer',on:{click:e=>{e.preventDefault();void openShortcut(b.url);}}},b.title),el('p',{class:'tiny'},b.tag||'Untagged'),button('Delete',()=>mutate({type:'bookmark-delete',id:b.id},true),'ghost danger',{'aria-label':`Delete shortcut ${b.title}`})));body.append(list);
  }
  // A plain link would navigate the side panel itself. Open the chat where the user reads ChatGPT.
  async function openShortcut(raw){
    const url=C.safeChatURL(raw);
    if(!url){info('This shortcut is not a ChatGPT conversation link.',true);return;}
    if(DEMO){window.open(url,'_blank','noopener,noreferrer');return;}
    try{
      const [active]=await chrome.tabs.query({active:true,currentWindow:true});
      if(Number.isInteger(active?.id)&&typeof active.url==='string'&&active.url.startsWith('https://chatgpt.com/'))await chrome.tabs.update(active.id,{url});
      else await chrome.tabs.create({url});
      info('Opened in ChatGPT.');
    }catch{info('Could not open this shortcut. Open ChatGPT and try again.',true);}
  }
  function renderTimer(){
    body.append(el('div',{class:'timer'},el('p',{class:'tiny'},'ONE THING AT A TIME'),el('div',{class:'clock','data-clock':'true','aria-label':'Focus time remaining'},'25:00'),el('p',{class:'tiny','data-timer-label':'true'},'Choose a session below.'),el('div',{class:'row'},button('25 min',()=>mutate({type:'timer',value:Date.now()+25*60*1000})),button('5 min',()=>mutate({type:'timer',value:Date.now()+5*60*1000})),button('Reset',()=>mutate({type:'timer',value:0})))));
    body.append(el('p',{class:'readingNote'},'No sound or background notifications. The deadline is saved locally and the display catches up when a tab wakes. Closing every ChatGPT tab does not send you a reminder.'));
  }
  function updateClock(){const clocks=shadow.querySelectorAll('[data-clock]');const left=s.timerUntil?Math.max(0,Math.ceil((s.timerUntil-Date.now())/1000)):1500;for(const c of clocks)c.textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');const label=shadow.querySelector('[data-timer-label]');if(label)label.textContent=s.timerUntil?(left?'A little uninterrupted time.':'Session complete. Take a breath.'):'Choose a session below.';}
  function downloadAppearance(){const blob=new Blob([JSON.stringify({format:'chatdrobe-appearance',version:1,prefs:desiredPrefs},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a',{href:url,download:'chatdrobe-appearance.json'});shadow.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);info('Saved appearance exported. Notes and prompts are not included.');}

  function renderAccount(){
   body.append(...title('Your Premium access.','Connect to your ChatDrobe account. No ChatGPT messages, notes or prompts are sent.'));
   body.append(el('p',{class:'testBuild'},'Test build — no real payments are taken.'));
   body.append(el('div',{class:'callout'},el('strong',{},access.adminPremium?'Admin Premium — complimentary':access.testSubscription?'Premium (test subscription) — verified':'Free'),el('p',{},access.accountEmail||'No account connected.')));
   body.append(button('Open account connection',async()=>{const r=await chrome.runtime.sendMessage({scope:'mooddock',kind:'open-account'});if(!r?.ok)info(r?.error||'Unable to open account.',true);},'primary'));
   body.append(button('Refresh Premium access',async()=>{const r=await chrome.runtime.sendMessage({scope:'mooddock',kind:'billing-refresh'});if(!r?.ok){info(r?.error||'Unable to refresh.',true);return;}s=await request('read');render();info(r.billing.lastError||(r.billing.adminPremium?'Admin Premium ready.':r.billing.testSubscription?'Premium verified (test subscription).':'Free account.'));},'ghost'));
   body.append(el('p',{class:'readingNote'},'Once your account is connected and verified, Premium worlds apply directly. After a cancellation, Premium can stay active for up to ten minutes; disconnecting here locks it immediately.'));
  }
  function renderAbout(){
    body.append(...title('Your local workspace.','Themes, reading controls and tools, with optional Premium scenes and companions.'));
    const version=!DEMO&&chrome.runtime.getManifest?chrome.runtime.getManifest().version:'preview';
    body.append(el('div',{class:'callout'},el('strong',{},'Test build '+version+' — no real payments'),'Free mode is the default. Premium unlocks from a connected account with a verified test subscription or complimentary admin access.'));
    body.append(el('div',{class:'two'},el('div',{class:'plan'},el('h3',{},'Free'),el('div',{class:'price'},'$0'),el('p',{},'No subscription required'),el('div',{class:'bulletline'},`${C.THEMES.filter(t=>t.plan==='free').length} original starter worlds`),el('div',{class:'bulletline'},'All reading controls'),el('div',{class:'bulletline'},'Saved prompts, chat shortcuts + workspaces'),el('div',{class:'bulletline'},'Notes + focus timer')),el('div',{class:'plan'},el('h3',{},'Premium'),el('div',{class:'price'},'$3.99/month'),el('p',{},'Monthly plan · test build, no real payments'),el('div',{class:'bulletline'},'Full Premium world library'),el('div',{class:'bulletline'},'Idle companions + Word Bites (brief highlights on a few visible words while idle)'),el('div',{class:'bulletline'},'Living rooms + weather + journeys'),el('div',{class:'bulletline'},'Three Living environments'))));
    body.append(el('p',{class:'readingNote'},'Cross-device sync is not included. Each browser profile keeps its own local data.'));
    if(!access.premium)body.append(button('Explore Premium',()=>openPremiumInfo(),'primary'));
    const siteLinks=ChatDrobeAccess.websiteLinks();
    body.append(el('div',{class:'row'},...Object.entries({home:'ChatDrobe website ↗',premium:'Premium details ↗',help:'Help ↗',privacy:'Privacy ↗'}).filter(([name])=>siteLinks[name]).map(([name,label])=>el('a',{href:siteLinks[name],target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'},label))));
    if(ChatDrobeCommerceConfig.channel==='private-beta'&&ChatDrobeCommerceConfig.allowTesterPreview)body.append(el('div',{class:'callout'},el('strong',{},'Private testing only'),el('p',{},'This deliberately bypasses payment for this test package. It does not claim a purchase and is not enabled by appearance imports.'),button(access.testerPreview?'Turn off tester preview':'Enable private tester preview',()=>testerPreview(!access.testerPreview),'ghost')));
    body.append(el('hr',{class:'rule'}),el('h2',{class:'savedtitle'},'Your appearance, portable'));
    const file=el('input',{type:'file',accept:'.json,application/json','aria-label':'Import appearance JSON',on:{change:async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>10000)throw new Error('Choose a JSON file smaller than 10 KB.');const prefs=C.importAppearance(await f.text());if(await settings(prefs,true,'This appearance file')){motionChoice=P.experience(s.prefs).motion;await checkPageExperience();}}catch(err){info(err.message,true);}}}});
    body.append(button('Export appearance JSON',downloadAppearance),field('Import appearance',file),el('p',{class:'tiny'},'Only validated appearance settings. No scripts, images, prompts, notes, or payment status. Importing or applying a saved workspace never grants Word Bites permission (the optional idle word-highlight effect).'));
    body.append(button('Export local data backup',()=>{
      if(!window.confirm('This backup includes your saved notes, prompts and chat shortcuts. Save it privately; do not upload it to public bug reports.'))return;
      const url=URL.createObjectURL(new Blob([JSON.stringify({format:'chatdrobe-local-backup',version:1,state:{...s,prefs:desiredPrefs}},null,2)],{type:'application/json'}));
      const a=el('a',{href:url,download:'chatdrobe-local-backup.json'});shadow.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);info('Local data backup exported. Keep it private.');
    }));
    const backup=el('input',{type:'file',accept:'.json,application/json','aria-label':'Restore local data backup',on:{change:async e=>{
      try{
        const file=e.target.files[0];if(!file)return;
        if(file.size>16*1024*1024)throw new Error('Choose a backup smaller than 16 MB.');
        const restored=C.importBackup(await file.text());
        if(!window.confirm(`Replace this browser’s notes, ${s.prompts.length} prompts, ${s.bookmarks.length} shortcuts and ${s.presets.length} saved workspaces with this backup? Export your current backup first if you need to keep it.`))return;
        if(await mutate({type:'restore-backup',value:restored},true)){motionChoice=P.experience(s.prefs).motion;info('Backup restored locally. Timer stopped. Word Bites permission is off. Premium settings still require verified access.');}
      }catch(error){info(error.message||'Could not restore this backup.',true);}finally{e.target.value='';}
    }}});
    body.append(field('Restore local data backup',backup,'Replaces local notes, prompts, shortcuts, saved workspaces and appearance. Account access and text-inspection permission are never imported. Active focus timers are stopped.'));
    body.append(el('hr',{class:'rule'}),el('h2',{class:'savedtitle'},'Privacy & recovery'),el('p',{class:'notice'},'This build has no analytics. Linking an account enables account-only requests to www.chatdrobe.com and periodic entitlement refreshes. No messages or local notes are sent. Website links open www.chatdrobe.com only when you click them; the site receives a normal browser visit, not your ChatDrobe notes or conversations. It stores only what you save into ChatDrobe plus appearance preferences, the timer, and local aggregate focus-session totals. It does not run ChatGPT requests. The optional Word Bites effect briefly examines small visible assistant-text fragments in memory. It never stores or transmits that text; with the effect off, no text scan runs. Data is local, not encrypted, and shared across accounts using the same browser profile.'));
    body.append(el('div',{class:'row'},button('Restore original appearance',()=>mutate({type:'reset'},true)),button('Delete all ChatDrobe data',async()=>{if(window.confirm('Delete your saved ChatDrobe prompts, notes, shortcuts, workspaces, and timer from this browser? This cannot be undone.')){await mutate({type:'wipe'},true);}},'ghost danger')));
    if(SIDE)body.append(button('Check active ChatGPT tab',()=>checkPageExperience()));
    body.append(el('p',{class:'readingNote'},'Independent of OpenAI. Not an official ChatGPT feature. Works in the browser only, not in the ChatGPT mobile or desktop apps.'));
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open&&e.composedPath().includes(root)){e.stopPropagation();setOpen(false);}if(DEMO&&e.altKey&&e.shiftKey&&e.code==='KeyM'){e.preventDefault();setOpen(!open);}},true);
  window.addEventListener('beforeunload',e=>{if(noteDirty||noteSaving){e.preventDefault();e.returnValue='';}});
  window.addEventListener('resize',()=>{scenery.hidden=open||!s.prefs.enabled||!s.prefs.decoration||window.innerWidth<1250;});
  function syncClock(){
    clearTimeout(clockTick);clockTick=null;
    if(!open||document.hidden||tab!=='tools'||tool!=='timer')return;
    updateClock();
    if(s.timerUntil>Date.now())clockTick=setTimeout(syncClock,1000);
  }
  document.addEventListener('visibilitychange',()=>{syncClock();if(document.hidden)stopPageChecks();else schedulePageCheck(true);});
  window.addEventListener('pagehide',()=>{pageHidden=true;clearTimeout(clockTick);clockTick=null;stopPageChecks();});
  window.addEventListener('pageshow',()=>{pageHidden=false;syncClock();schedulePageCheck(true);});
  if(!DEMO){
    chrome.runtime.onMessage.addListener((msg,sender,respond)=>{if(sender.id===chrome.runtime.id&&msg?.scope==='mooddock'&&msg.kind==='toggle'){setOpen(!open);respond({ok:true});}});
    window.addEventListener('focus',()=>{schedulePageCheck(true);chrome.runtime.sendMessage({scope:'mooddock',kind:'billing-refresh'}).catch(()=>{});});
    chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.mooddock||changes['mooddock:prefs-v2']||changes['chatdrobe:access-beta-v1']||changes['chatdrobe:billing-v1'])){const before=access.premium,source=access.accessSource,prefsBefore=JSON.stringify(s.prefs);request('read').then(data=>{s=data;apply();if(before!==access.premium||source!==access.accessSource||prefsBefore!==JSON.stringify(s.prefs)){motionChoice=P.experience(s.prefs).motion;pageStatus=null;pageCheck++;if(['worlds','living','account','play'].includes(tab))render();else schedulePageCheck(true);}}).catch(()=>{});/* Never redraw unsaved notes, prompts or reading controls. */}});
  } else window.addEventListener('storage',e=>{if(e.key==='mooddock-demo'){try{s=C.state(JSON.parse(e.newValue||'{}'));apply();}catch{}}});
  try{s=await request('read');if(DEMO)desiredPrefs=s.prefs;motionChoice=P.experience(s.prefs).motion;apply();render();panel.hidden=!open;dock.hidden=open;if(DEMO)document.body.dataset.mdPanel=String(open);}
  catch(err){info(err.message,true);panel.hidden=false;dock.hidden=true;open=true;render();}
})();
