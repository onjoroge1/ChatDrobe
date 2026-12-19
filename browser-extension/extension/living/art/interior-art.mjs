// Original, checked-in interiors shared by the live scene and static previews.
// Material depth comes from a few broad planes; no texture assets or animation.
const path=(d,fill,extra={})=>['path',{d,fill,...extra}];
const rect=(x,y,width,height,rx,fill,extra={})=>['rect',{x,y,width,height,rx,fill,...extra}];
const ellipse=(cx,cy,rx,ry,fill,extra={})=>['ellipse',{cx,cy,rx,ry,fill,...extra}];
const line=(d,stroke,width=2,extra={})=>path(d,'none',{stroke,'stroke-width':width,'stroke-linecap':'round',...extra});
// Keep cup and steam left of the companion, including the larger portal habitat.
export const TOKYO_TEA_OFFSET=-332;
export const INTERIOR_ART={
 tokyo:{
  desk:[
   rect(0,518,1000,142,0,'var(--wood)'),
   path('M0 522H1000V538H0Z','#fff3d5',{opacity:'.13'}),
   line('M0 521H1000','var(--frame)',5),
   line('M25 577Q135 570 255 578M32 621Q204 613 370 622M523 629Q625 622 714 628','#30272d',2,{opacity:'.14'}),
   // Fountain pen, book ribbon and cast shadow.
   line('M396 606L512 618','#392e3e',9,{opacity:'.3'}),
   line('M394 602L509 614','#23334b',8),
   line('M422 602L421 608M503 611L502 617','#edc575',3),
   path('M510 610L524 616L509 618Z','#efcb76'),
   ellipse(510,586,110,10,'#201e29',{opacity:'.13'}),
   rect(407,534,202,58,8,'var(--frame)'),
   rect(410,530,196,55,7,'var(--pane)'),
   line('M428 544H529M428 555H565M428 566H510','var(--frame)',2,{opacity:'.75'}),
   line('M588 535V580','var(--wood)',2,{opacity:'.3'}),
   path('M578 530v23l5-4l5 4v-23Z','#a16f67'),
   ['g',{'data-interior-prop':'tea-cup',transform:`translate(${TOKYO_TEA_OFFSET} 0)`},[
   ellipse(698,546,39,9,'#201e29',{opacity:'.17'}),
   ellipse(698,541,34,7,'var(--pane)'),
   line('M717 501Q746 508 719 526','var(--frame)',7),
   rect(675,492,43,48,8,'var(--pane)'),
   path('M709 497v31q0 8-8 9h10q7 0 7-8v-32Z','var(--frame)',{opacity:'.4'}),
   ellipse(696.5,495,21.5,6,'var(--frame)'),
   ellipse(696.5,496,17,3.5,'#675345'),
   line('M681 505V524','#fff9e9',2,{opacity:'.4'})
   ]]
  ],
  lamp:[
   ellipse(165,512,150,62,'#ffe4a25c',{class:'lamp-glow'}),
   ellipse(159,518,49,9,'#201e29',{opacity:'.17'}),
   line('M163 510V418L209 380','var(--frame)',9),
   path('M183 355Q235 333 262 375L190 398Z','var(--frame)'),
   path('M190 359Q224 342 247 362L192 388Z','#fff1cf',{opacity:'.26'}),
   ellipse(227,385,35,7,'#ffdda0'),
   ellipse(159,513,44,8,'var(--frame)'),
   line('M127 510Q158 505 189 510','#fff1cf',2,{opacity:'.3'})
  ]
 },
 train:{
  carriage:[
   path('M0 481H1000V660H0Z','var(--wall)'),
   path('M0 482H1000V496H0Z','var(--frame)',{opacity:'.35'}),
   line('M0 501H1000','var(--frame)',6),
   line('M0 509H1000','var(--pane)',2,{opacity:'.7'}),
   line('M38 517V552M962 517V552','var(--frame)',2,{opacity:'.55'}),
   rect(0,547,285,113,33,'var(--carriage-seat,#527674)'),
   rect(590,547,410,113,33,'var(--carriage-seat,#527674)'),
   path('M0 595H285V660H0ZM590 595H1000V660H590Z','#142f37',{opacity:'.18'}),
   line('M14 588H263Q273 588 273 599V647M607 647V599Q607 588 617 588H986','#d0dfcf',2,{opacity:'.3'}),
   line('M28 558V579M92 554V579M158 554V579M224 558V579M641 558V579M704 558V579M766 558V579M831 554V579M897 554V579M961 558V579','#d0dfcf',2,{opacity:'.2'}),
   path('M477 577H517L529 660H466Z','var(--frame)'),
   path('M484 581H504V660H478Z','#24323b',{opacity:'.15'}),
   rect(291,553,289,29,12,'var(--wood)'),
   path('M302 551H569Q578 551 580 559H291Q293 551 302 551Z','var(--frame)'),
   line('M308 568H563','#e8d4b5',2,{opacity:'.35'}),
   // Piped upholstery and a folded travel map on the table.
   line('M601 584Q603 553 635 553H965Q993 553 995 584','#e9ddbe',3,{opacity:'.55'}),
   path('M430 549L446 522L480 526L509 521L546 528L528 551L496 547L467 551Z','#e1cfaa'),
   line('M446 540L471 535L499 539L527 533','#85998b',3),
   line('M480 527L467 550M509 523L496 546','#ab9978',2),
   ellipse(373,553,33,6,'#28383a',{opacity:'.18'}),
   ellipse(373,550,30,5,'var(--pane)'),
   line('M387 524Q410 535 388 545','var(--pane)',6),
   rect(356,516,32,34,5,'var(--pane)'),
   ellipse(372,518,16,4,'var(--frame)'),
   ellipse(372,519,12,2,'#675345')
  ]
 },
 starship:{
  console:[
   path('M0 530L94 484H910L1000 529V660H0Z','var(--pane)',{stroke:'var(--frame)','stroke-width':5}),
   path('M0 588H1000V660H0Z','var(--wall)'),
   line('M0 588H1000','var(--frame)',3),
   path('M94 484H910L932 499H69Z','#fff',{opacity:'.15'}),
   line('M331 500L354 580M671 500L649 580','var(--frame)',2,{opacity:'.55'}),
   path('M69 513H296L315 585H44Z','var(--frame)'),
   path('M704 513H931L956 585H680Z','var(--frame)'),
   path('M76 519H291L307 579H51Z','#1b3c54'),
   path('M709 519H926L948 579H687Z','#1b3c54'),
   path('M76 519H291L295 534H72ZM709 519H926L932 534H705Z','#41647b',{opacity:'.35'}),
   line('M105 542H248M100 555H188M742 542H891','#79bcce',3,{opacity:'.8'}),
   line('M101 566H136M145 566H162','#79bcce',2,{opacity:'.45'}),
   line('M749 559H757M778 559H786M807 559H815M836 559H844M865 559H873','#9cd8c9',5,{class:'signal'}),
   // A recessed navigation globe and course trace in the centre console.
   ellipse(500,542,109,33,'var(--frame)',{opacity:'.4'}),
   ellipse(500,541,101,29,'#233f57'),
   ellipse(500,541,63,18,'none',{stroke:'#4c808e','stroke-width':2}),
   ellipse(500,541,24,10,'#77bab5'),
   line('M419 548Q447 515 508 539T581 530','#e9c890',2),
   ellipse(453,534,4,4,'#faf3c9'),
   ellipse(551,547,3,3,'#faf3c9'),
   rect(379,611,242,32,8,'var(--frame)',{opacity:'.22'}),
   line('M403 622H462M403 632H489M535 622H591M561 632H591','var(--frame)',2,{opacity:'.5'}),
   line('M27 610V642M973 610V642','var(--frame)',3,{opacity:'.4'})
  ]
 }
};

// One foreground landmark per chapter. Shared coordinates for the extension,
// live website and static cards. Only a chapter change replaces these nodes.
const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join(' ');
const nightBlue='#293b59',cream='#ffedcc',amber='#ffc679';
const glint=(x,y)=>`M${x} ${y-9}q1 8 8 9q-7 1-8 9q-1-8-8-9q7-1 8-9Z`;
function tokyo(stage){
 const paint=['#b76758','#bb6350','#cd6245','#8b5264'][stage];
 const light=['#eab880','#f4c397','#ffd694','#ffe7a3'][stage];
 const lit=stage>=2;
 const x=[-12,155,390,627][stage];
 return [
  // Thin aerials and rooftop equipment break up the skyline.
  line('M114 270V176M100 198H128M107 189H121M116 210L139 228M627 259V164M618 180H636','#465977',3),
  path('M77 280h57v12H77ZM597 268h42v9h-42Z','#43566e'),
  path('M83 247h24v20H83ZM607 241h12v26h-12Z','#677989'),
  // Red and ivory lattice on the eastern skyline.
  path('M777 402Q848 285 848 145H858Q858 285 928 402H900Q854 306 806 402Z',paint),
  line('M853 60V156M834 242L881 288M873 242L825 288M819 309L898 334M886 309L809 334',paint,5),
  line('M853 74V87M853 100V113M853 125V137',cream,4),
  path('M843 190H864L868 205H839ZM826 267H880L885 280H821Z',cream),
  rect(816,284,74,21,3,nightBlue),rect(813,283,80,5,2,paint),
  line('M822 295H884M845 146H861',light,6),
  ellipse(853,58,4,4,'#f78d75'),
  line('M852 163L837 250M855 163L870 250',light,2,{opacity:.8}),
  // Elevated commuter train visible around the reading column.
  path('M0 379H1000V392H0ZM97 392H112V430H97ZM869 392H884V430H869Z',nightBlue),
  rect(x,349,298,30,7,'#c6d3d6'),
  path(repeat(16,i=>`M${x+9+i*18} 354h12v10h-12Z`),lit?light:'#45596c'),
  rect(x,368,298,5,1,paint),
  line('M28 441H107M235 453H286M787 445H879M810 460H908M114 461H171',light,4,{opacity:lit ? .8 : .35}),
  path(lit?repeat(15,i=>`M${67+i*61} 392v14l-3 18h-3v-32Z`):'M47 121Q98 117 114 101T161 96Q193 119 266 120Q177 131 47 121Z',light,{opacity:lit ? .42 : .25}),
  ...(stage===3?[path(glint(136,88)+glint(222,144)+glint(668,81),cream)]:[])
 ];
}
function station(arrival){
 const wall=arrival?'#995e56':'#506d7b';
 return [
  rect(0,414,1000,44,0,'#485761'),rect(0,414,1000,6,0,'#e2bd82'),
  path('M0 188H282L231 219H0ZM702 187H1000V218H760Z',wall),
  line('M15 213H240M752 213H980',nightBlue,9),
  line('M104 216V414M902 216V414M104 271L165 220M902 271L849 220',wall,11),
  line('M201 220V247M779 220V251',nightBlue,5),
  ellipse(201,276,33,33,nightBlue),ellipse(201,276,27,27,cream),
  line(arrival?'M201 254V276L184 287':'M201 254V276L217 285',nightBlue,4),
  path(repeat(12,i=>{const x=i<6?i*38+15:i*38+540;return `M${x} 199h19v4h-19Z`}),cream),
  path('M753 266L768 247H790L805 266Z',nightBlue),
  ellipse(779,269,12,9,amber),
  ...(arrival?[ellipse(779,270,50,50,amber,{opacity:.17}),line('M43 436H282M731 436H950',amber,4)]:[])
 ];
}
function train(stage){
 if(stage===0||stage===4)return station(stage===4);
 if(stage===1)return [
  path('M0 421Q220 355 465 439T1000 404V471H0Z','#b0aa61'),
  path('M151 401L169 272H199L222 401Z','#efe0ba'),
  path('M146 278L183 241L218 278Z','#9c574c'),
  rect(178,354,17,47,7,nightBlue),
  line('M119 217L247 345M119 345L247 217',nightBlue,5),
  path('M111 224L126 209L166 256L154 267ZM241 353L255 338L210 299L198 311ZM110 338L126 354L166 306L154 294ZM240 207L255 223L210 261L198 249Z',cream),
  ellipse(183,281,10,10,'#a96249'),
  path(repeat(15,i=>`M${600+i*40} 470q40-34 221-60q-170 34-192 60Z`),'#e3c778')
 ];
 if(stage===2)return [
  path('M0 400Q145 368 345 413T740 387T1000 436V475H0Z','#5b93a1'),
  path('M0 299H1000V438H0Z'+repeat(9,i=>`M${5+i*114} 438V395a47 47 0 0 1 94 0v43Z`),'#555d6b',{'fill-rule':'evenodd'}),
  line('M0 302H1000M0 314H1000','#bdab9f',5),
  line('M30 452H178M722 449H813M851 457H948','#b3d8da',3)
 ];
 return [
  path('M0 382Q196 415 422 404T1000 380V472H0Z','#d2e2e9'),
  ...[88,741,853].flatMap((x,i)=>[
   rect(x,354,80,60,2,i===1?'#754d50':'#975f54'),
   path(`M${x-9} 357l49-48 49 48Z`,'#52637b'),
   line(`M${x-9} 357l49-48 49 48`,'#f5fcff',10),
   path(`M${x+12} 368h14v19h-14Zm42 0h14v19h-14Z`,amber)
  ]),
  path(repeat(9,i=>`M${-15+i*132} 442l28-78 27 78Z`),'#3e6270')
 ];
}
const moon=(x,y,r,c)=>[ellipse(x,y,r,r,c),path(`M${x} ${y-r}a${r} ${r} 0 0 1 0 ${2*r}q${r} ${-r} 0 ${-2*r}`,'#172038',{opacity:.4})];
function starship(stage){
 const sky=[path(glint(258,75)+glint(890,100)+glint(105,329)+glint(815,391),'#c6e8f5',{opacity:.85})];
 if(stage===0)return [...sky,
  line('M70 409Q434 358 623 201M830 111Q889 88 931 49','#a4d9ed',2,{opacity:.38}),
  ['g',{transform:'translate(180 379) rotate(-13)'},[
   line('M-86 0H86M0-40V37','#a7cbdb',5),
   path('M-86-16H-18V16H-86ZM18-16H86V16H18Z','#406b95',{stroke:'#a9cfdf','stroke-width':2}),
   path(repeat(6,i=>`M${-76+i*10} -15v30h2v-30ZM${24+i*10} -15v30h2v-30Z`),'#7599bd'),
   rect(-14,-23,28,46,7,'#c3d9de'),rect(-14,-14,28,9,2,amber),ellipse(0,23,10,6,'#718e9f')
  ]]
 ];
 if(stage===1)return [...sky,...moon(124,137,37,'#6babc8'),
  path('M0 466Q490 274 1000 456V490H0Z','#9da4b4'),
  path('M0 466Q490 274 1000 456Q511 299 0 472Z','#dce3eb'),
  ...[120,262,677,831].map((x,i)=>ellipse(x,445-i%3*12,36,7,'#717d92'))
 ];
 if(stage===2)return [...sky,...[[145,362,1],[848,118,.6],[817,364,1.25],[233,90,.45]].map(([x,y,k])=>['g',{transform:`translate(${x} ${y}) scale(${k})`},[
  path('M-49 9L-31-33L5-42L41-14L35 20L4 38L-33 27Z','#837b83'),
  path('M-49 9L-31-33L5-42L24-27L-7-19L-22 13Z','#ccb19b'),
  path('M-33 27L-22 13L8 6L41-14L35 20L4 38Z','#514f65')
 ]])];
 if(stage===3)return [...sky,...moon(179,352,32,'#edb773'),...moon(882,262,17,'#e6d4bf'),...moon(527,97,11,'#e9d9a1'),
  ellipse(773,219,18,8,'#ab6553',{opacity:.85}),ellipse(771,216,12,4,'#e8b183')
 ];
 return [...sky,['g',{transform:'translate(760 137) rotate(-24)'},[
  ...[1,.75,.5,.3,.15].map((k,i)=>ellipse(0,0,220*k,71*k,i<2?'#8b7dcb':'#f0cfd4',{opacity:.13+i*.08})),
  path('M-190 10Q-70-78 27-21T165-2Q49 23-5-7T-190 10','#e2c6fc',{opacity:.45}),
  ellipse(0,0,27,9,'#fff7dd')
 ]],line('M80 331L166 356L211 295L231 367L292 396','#bbcaeb',1.6,{opacity:.58}),
 path(glint(80,331)+glint(166,356)+glint(211,295)+glint(231,367)+glint(292,396),cream)];
}
export function chapterArt(id,stage=0){
 const draw={__proto__:null,tokyo,train,starship}[id];
 if(!draw||!Number.isInteger(stage)||stage<0||stage>(id==='tokyo'?3:4))throw Error('Unknown journey chapter');
 return ['g',{'data-chapter-art':id+'-'+stage,'aria-hidden':'true'},draw(stage)];
}
