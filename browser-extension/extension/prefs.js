/* Shared bounded settings. Contains no notes, prompts or entitlement state. */
(function(root){
'use strict';
const THEMES=[["mooncat",0,"fcf3eafffaf5f5e5d5332a326f596497506ff5dfe7dec8cd","21141a2f1d2527191ff4ebefccb7c0e6a8c3492d39734e5f"],["circuit",1,"f1f9f7fafdfce4f1ee2334304a6862318c7adcefebaec7c2","071b22102a320b222be0f7f69dbbc56aead11d4a4e31505b"],["comic",0,"f5ecfffffcffe8dcf230263c6b567b7845afead8ffcebadd","1b1421261d2f201927f0ebf4c1b7ccc6a8e63a2d49604e73"],["aurora",1,"ecfaeff9fefad9f1de20332543644c0b764dceecd5a4c4ab","0e1b331b2a45091429ecf4ffacbfdf9bdf97324568485b7d"],["paper",0,"f5f1e7fffdf5eae3d5302e2769634f526648e5eadbcdc6b4","192114232f1d1e2719eef4ebbeccb7bde6a836492d5b734e"],["midnight",1,"f1f2f9fafafde4e6f12325344a4e68313c8cdcdeefaeb1c7","101320191e310c101beef0ffaab4d3abb5ff30395338405c"],["forest",1,"f5f9f1fbfdfaebf1e42c34235a684a618c31e6efdcbbc7ae","112c281a3a330d231fedf4dab3c6a8bfdba0385d40466448"],["ocean",0,"e8f4f5f8feffd3e8ec183c473c5e69236d86d5ebf1a8cbd2","141e211d2b2f192327ebf2f4b7c7cca8d6e62d42494e6a73"],["starlit",1,"f7f5fcfffeffece7f626213758496c634189e9e0f4bbb0d2","1c1930282341141226f7f2ffc9bedfe5bcff41355d625479"],["reactor",1,"f7f7f3fffffbe5e7e22429254d564e804911ece7dbbabeb7","1c2023282e3114181af6f2e7c3c8c0ffca78433a2d62605a"],["sentinel",1,"eff8f8fbffffd9ecec122d3636545c005841d6eae998bbc2","0b2030123045091928e5f8fcafcfdb5bdbff164655406676"],["arcade",1,"f4f5fcffffffe4e6f72324414a506c314d97e3e4fab2b8d6","171932242948101329f1f3ffbdc5ec78ebbd284451515d82"],["rally",0,"faf5ebfffdf7eee4d3302d286954439e421bf4dfc7c4ac91","201b1730272129221dfff1e4d2bda9f4b17e493328795a43"],["bridge",0,"edf4fbfcfdffdce8f321344b445d79285f9dd1e2f29fb8d0","101d2c192d42142539eaf4ffb2c9e098c8ff2b435e4e6e8e"],["observatory",0,"fcf5e6fffcf6f4e9cf352d19685936604e8cefe2c2c8b996","1b1732292544141128f2f2ffbbb9ddffb391433f6659567b"],["graphite",0,"f4f6f8fcfdffe8eaec24272955585d324e73e1e3e6b8bbbe","181a1b252729111314edeff1b5b8bbb5cdeb3b3d4055585c"],["sepia",0,"ffebcafef5e8faddb1392a1e6b523e7a3c14f5d6a7c6b191","1d160d2c2217171008efe3cfc4b199e8a86946372664523d"],["oled",1,"fffffffafafaeff0f11212124848484b4dbae6ecf3c3c4c5","0000000e0f11000000f2f2f2b7b7b782baff1e22273a3d42"],["synthwave",1,"fff6f0fffdfbf8e6e23424346046578c3266f5e2e8cdb0bd","21182f31233f1b1129ffeffad8bfd9ffa6cb4e334d6b4c68"]].map(([id,dark,l,d])=>{const v=s=>Object.fromEntries(["bg","surface","panel","text","muted","accent","soft","line"].map((k,i)=>[k,'#'+s.slice(i*6,i*6+6)]));return {id,dark:!!dark,variants:{light:v(l),dark:v(d)}};});
const DEFAULTS=Object.freeze({enabled:true,theme:'mooncat',mode:'light',panelMode:'light',font:'system',fontSize:16,lineHeight:1.65,width:850,focus:false,motion:false,decoration:true,bubbles:true,sidebar:true,accent:'',idleMode:'off',idleSeconds:60,wordBitesConsent:false,companion:'theme',livingEnabled:false,livingWorld:'tokyo',livingView:'portal',livingWeather:'rain',livingTime:'day',livingMotion:false,livingQuiet:true,livingReactions:false,livingBehavior:'progressive'});
const FONTS=Object.freeze({system:'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',serif:'Georgia, "Times New Roman", serif',mono:'ui-monospace, "SFMono-Regular", Consolas, monospace'});
const bool=(v,d)=>typeof v==='boolean'?v:d;
const numeric=(v,lo,hi,d)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d;
const choice=(v,values,d)=>values.includes(v)?v:d;
const natural=p=>p.idleMode==='natural'||p.idleMode==='stroll'&&(p.companion==='cat'||p.companion==='theme'&&['mooncat','starlit'].includes(p.theme));
function prefs(value={}){
 const v=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const consent=bool(v.wordBitesConsent,false),idle=choice(v.idleMode,['off','stroll','bites','natural'],'off');
 const result={enabled:bool(v.enabled,true),theme:THEMES.some(t=>t.id===v.theme)?v.theme:'mooncat',mode:choice(v.mode,['theme','light','dark','system','chatgpt'],'light'),panelMode:choice(v.panelMode,['system','light','dark'],'light'),font:Object.hasOwn(FONTS,v.font)?v.font:'system',fontSize:numeric(v.fontSize,13,24,16),lineHeight:numeric(v.lineHeight,1.3,2.2,1.65),width:numeric(v.width,600,1400,850),focus:bool(v.focus,false),motion:bool(v.motion,false),decoration:bool(v.decoration,true),bubbles:bool(v.bubbles,true),sidebar:bool(v.sidebar,true),accent:typeof v.accent==='string'&&/^#[a-f0-9]{6}$/i.test(v.accent)?v.accent:'',idleMode:idle==='bites'&&!consent?'off':idle,idleSeconds:choice(v.idleSeconds,[30,60,120,300],60),wordBitesConsent:consent,companion:choice(v.companion,['theme','cat','robot','spark'],'theme'),livingEnabled:bool(v.livingEnabled,false),livingWorld:choice(v.livingWorld,['tokyo','starship','train'],'tokyo'),livingView:choice(v.livingView,['portal','full'],'portal'),livingWeather:choice(v.livingWeather,['clear','rain','snow','fog','aurora'],'rain'),livingTime:choice(v.livingTime,['day','dusk','night','local','journey'],'day'),livingMotion:bool(v.livingMotion,false),livingQuiet:bool(v.livingQuiet,true),livingReactions:bool(v.livingReactions,false),livingBehavior:choice(v.livingBehavior,['progressive','subtle'],'progressive')};
 // Resolve historic combinations once, so only one renderer owns the experience.
 if(result.livingEnabled){result.idleMode='off';result.motion=false;}
 else if(natural(result)){result.motion=false;}
 else result.livingMotion=false;
 return result;
}
function experience(value){
 const p=prefs(value),kind=p.livingEnabled?'living':natural(p)?'companion':'theme';
 const active=kind==='theme'?p.motion:p.livingMotion;
 return {kind,id:kind==='living'?p.livingWorld:kind==='companion'?'cat':p.theme,motion:active?(p.livingBehavior==='subtle'?'subtle':'playful'):'still'};
}

const themeById=id=>THEMES.find(t=>t.id===id)||THEMES[0];
function scheme(p,{nativeDark=false,systemDark=false}={}){return p.mode==='chatgpt'?(nativeDark?'dark':'light'):p.mode==='system'?(systemDark?'dark':'light'):['light','dark'].includes(p.mode)?p.mode:(themeById(p.theme).dark?'dark':'light');}
function luminance(hex){const a=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function contrast(a,b){const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function ink(color){return contrast(color,'#101010')>contrast(color,'#ffffff')?'#101010':'#ffffff';}
const api=Object.freeze({DEFAULTS,FONTS,prefs,experience,contrast,ink,themeById,scheme});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ChatDrobePrefs=api;
})(globalThis);
