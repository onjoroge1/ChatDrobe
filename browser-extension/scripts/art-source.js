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
    }else if(theme.motif==='sun'){
      // Striped retro sun sinking behind a perspective grid horizon.
      const bg=theme.bg;
      svg.append(n('circle',{cx:100,cy:96,r:50,fill:a}));
      for(const [y,h] of [[104,4],[116,6],[128,8]])svg.append(n('rect',{x:46,y,width:108,height:h,fill:bg}));
      svg.append(n('path',{d:'M24 140 H176',stroke:b,'stroke-width':4,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M100 140 L100 190 M100 140 L58 190 M100 140 L142 190 M100 140 L22 184 M100 140 L178 184 M44 156 H156 M30 172 H170',stroke:b,'stroke-width':2.5,'stroke-linecap':'round',opacity:.85}));
    }else if(theme.motif==='book'){
      // An open book with a ribbon marker: a reading room, not a library brand.
      svg.append(n('path',{d:'M100 72 Q70 58 38 66 V150 Q70 142 100 156 Z M100 72 Q130 58 162 66 V150 Q130 142 100 156 Z',fill:theme.surface,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M50 84 Q70 80 88 86 M50 100 Q70 96 88 102 M50 116 Q70 112 88 118 M112 86 Q130 80 150 84 M112 102 Q130 96 150 100 M112 118 Q130 112 150 116',stroke:theme.muted,'stroke-width':2.5,'stroke-linecap':'round',opacity:.7}));
      svg.append(n('path',{d:'M128 62 V100 L135 93 L142 100 V60',fill:a,stroke:stroke,'stroke-width':2,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M58 172 H142',stroke:b,'stroke-width':7,'stroke-linecap':'round'}));
    }else if(theme.motif==='pencil'){
      // A pencil over a ruler, drawn in the theme's neutral tones.
      svg.append(n('path',{d:'M40 176 H166',stroke:b,'stroke-width':12,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M52 176 V168 M72 176 V171 M92 176 V168 M112 176 V171 M132 176 V168 M152 176 V171',stroke:theme.surface,'stroke-width':2.5,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M60 144 L136 68 L154 86 L78 162 Z',fill:a,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M60 144 L78 162 L50 168 Z',fill:theme.surface,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M136 68 L146 58 L164 76 L154 86 Z',fill:b,stroke:stroke,'stroke-width':3,'stroke-linejoin':'round'}));
    }else if(theme.motif==='moon'){
      // A crescent moon with a few sparks: built for true-black screens.
      svg.append(n('path',{d:'M126 46 A56 56 0 1 0 160 138 A46 46 0 1 1 126 46 Z',fill:b,stroke:stroke,'stroke-width':2.5,'stroke-linejoin':'round'}));
      svg.append(n('path',{d:'M58 52 L62 64 L74 68 L62 72 L58 84 L54 72 L42 68 L54 64 Z',fill:a}));
      svg.append(n('circle',{cx:156,cy:58,r:4,fill:a}),n('circle',{cx:44,cy:150,r:3,fill:a}),n('circle',{cx:170,cy:168,r:2.5,fill:b}));
    }else if(theme.motif==='leaf'){
      svg.append(n('path',{d:'M101 168 V65',stroke:a,'stroke-width':5,'stroke-linecap':'round'}));
      svg.append(n('path',{d:'M98 137 Q43 139 43 98 Q87 93 99 137 M105 108 Q159 116 164 69 Q115 65 105 108 M99 82 Q64 75 73 39 Q109 45 99 82',fill:a,stroke:stroke,'stroke-width':2}));
      svg.append(n('path',{d:'M73 174 H130',stroke:b,'stroke-width':7,'stroke-linecap':'round'}));
    }else{
      svg.append(n('circle',{cx:109,cy:106,r:40,fill:a,opacity:.8}),n('ellipse',{cx:109,cy:106,rx:76,ry:23,transform:'rotate(-28 109 106)',stroke:b,'stroke-width':6}),n('circle',{cx:58,cy:42,r:8,fill:b}),n('circle',{cx:157,cy:156,r:5,fill:a}));
    }
    return svg;
  }
