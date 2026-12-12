// Recurring objects are drawn as transparent, hand-lettered margin prints.
// Alternate light follows the actual branch, even when the reader rewinds.
const bookArt=(()=>{
 const shapes={
   letter:'M6 16H58V49H6ZM6 16L32 37L58 16M6 49L25 32M58 49L39 32M18 10L41 6L46 12',
   umbrella:'M4 32Q7 11 31 10T60 32Q53 25 46 32Q39 26 32 32Q25 26 18 32Q11 26 4 32M32 5V49Q32 60 24 57Q20 56 20 51M18 32Q18 18 32 10Q46 19 46 32M8 42L6 47M45 41L43 46M53 39L51 44',
   drop:'M32 4C29 17 14 27 14 40A18 18 0 0 0 50 40C50 27 35 17 32 4ZM20 40Q21 49 29 51',
   bell:'M15 33Q19 23 19 18A13 13 0 0 1 45 18Q45 28 52 40H12L15 33ZM25 45Q33 60 39 45M7 33Q1 24 6 16M58 33Q64 24 58 16M28 6V3H35V6',
   star:'M32 4L40 23L60 25L45 39L49 58L32 48L14 58L18 38L4 25L24 22Z',
   ticket:'M4 14H60V26Q49 32 60 38V50H4V38Q15 32 4 26ZM43 14V21M43 25V31M43 35V40M43 44V50M16 24H35M16 30H28M16 40H35',
   mirror:'M36 39A18 18 0 1 0 29 35L10 54Q8 61 17 59ZM39 30A12 12 0 1 0 37 30M33 21L41 13M38 25L42 21',
   feather:'M7 58L44 17M14 51Q9 18 56 6L51 24L39 30L48 29Q37 50 14 51M23 40L22 29',
   fox:'M8 6L24 19Q32 16 40 19L56 6L53 32L58 39L32 57L6 39L11 32ZM13 32L25 38M51 32L39 38M29 48H35L32 51Z',
   paper:'M4 11L60 23L24 54L23 33ZM23 33L60 23L29 41L24 54M29 41L46 52L60 23',
   thread:'M6 50Q17 61 21 44C28 17 42 1 53 17S27 62 24 33Q23 24 37 30M14 6L53 52M9 13L43 58',
   key:'M31 34A15 15 0 1 0 25 40L44 59L57 46L52 41L46 47L41 42L47 36L42 31L36 37ZM16 23A4 4 0 1 0 15 23',
   pencil:'M7 55L12 38L44 6Q47 3 50 6L58 14Q61 17 58 20L26 52ZM12 38L26 52M39 11L53 25M20 44L46 18',
   music:'M24 47V14L54 7V40M24 22L54 15M24 47C24 34 2 43 7 53Q14 62 24 47M54 40C54 27 32 36 37 46Q44 55 54 40',
   violet:'M32 28C5 5 2 41 25 36C4 51 38 64 32 39C35 62 58 43 39 35C62 40 58 9 36 28C51 0 15 0 32 28ZM35 32A3 3 0 1 1 29 32A3 3 0 1 1 35 32'
 };
 function ink(k){return '<svg class="etch" viewBox="0 0 64 64" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>'}
 function cover(b,i){
   if(!opened(i))return '';
   const good=tally(b).count,trueEnd=b.list.some(id=>ends[id].kind==='true'&&record(b).finished.includes(id));
   const shadow=b.night&&tally(b.night).bad>0;
   const pair='<svg aria-hidden="true" class="duet" viewBox="0 0 100 64"><path d="M3 60Q9 52 18 52L13 31L12 39L6 36L10 22L20 17Q10 2 24 2Q39 3 30 17L39 23L44 35L39 38L34 30L39 45H34L36 53H55L60 38L54 30L48 37L44 34L51 22L60 17Q52 2 66 1Q78 4 70 18L81 22L87 34L81 38L76 28L74 53L94 58Z"/><path d="M20 12Q29 7 31 14L32 24Q21 27 17 21Z M62 12L59 6L69 4L73 9L71 14L65 16Z"/></svg>';
   return (good?'<div class="bloom">'+ink('violet')+'</div>':'')+(trueEnd?pair:'')+
    (shadow?'<span class="litwindow" aria-hidden="true"><i></i></span>':'')+
    (extras.linked(i+1)&&!record(b).sideSeen?.[links[i+1].key]?.length?'<span class="tucked">'+ink('letter')+'</span>':'')
 }
 // Coordinates are in the original frame. Match the current image's crop
 // so the same folded paper stays on the desk after the phone rotates.
 function align(){
   const overlay=document.querySelector('#traces .inpicture');
   const img=document.querySelector('#art img:last-child');
   if(!overlay||!img||overlay.dataset.for!==img.dataset.pic)return;
   const css=getComputedStyle(img),rect=img.getBoundingClientRect();
   const [ax,ay]=css.objectPosition.split(' ').map(x=>parseFloat(x)/100);
   const {naturalWidth:w,naturalHeight:h}=img;
   if(!w||!h)return;
   const scale=(css.objectFit==='contain'?Math.min:Math.max)(rect.width/w,rect.height/h);
   Object.assign(overlay.style,{width:w*scale+'px',height:h*scale+'px',
    top:rect.top+(rect.height-h*scale)*ay+'px',left:rect.left+(rect.width-w*scale)*ax+'px',visibility:'visible'})
 }
 function details(pic,v,hue,second,extra,answer){
   const night=atNight(),lost=state.margin,shadow=night&&log.finished.some(id=>!ends[id]?.ok);
   const answered=answer!==undefined,variant=answer||0;
   if(!second&&!hue&&!lost)return '';
   const pair=extra||hue==='f'||hue==='l';
   const pigment=lost?'#e1faff':({l:'#ff9eab',f:'#ffca7b',q:'#7ee1f7',c:'#c9b6f8',b:'#f8985f'})[hue]||(night?'#bde9ff':'#ffe3b2');
   const out=[];
   function put(x,y,shape,scale=1,angle=0,alpha=1){
     out.push('<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')" opacity="'+alpha+'">'+shape+'</g>')
   }
   const bird='<path fill="#512f49" d="M-9 -3Q-3 -4 0 -.5Q4 -4 9 -3Q3 -2 0 1.4Q-4 -2 -9 -3"/>';
   const shine='<path fill="#fffbdf" d="M0 -5L.8 -1L4 0L.8 .8L0 5L-.8 .8L-4 0L-.8 -1Z"/>';
   const petal='<path fill="#ffc5c1" stroke="#ffe9db" stroke-width=".36" d="M-4 3Q-6 -3 2 -4L2 -2L4 -3Q5 3 -4 3Z"/><path d="M-4 3L1 -1" stroke="#fa919b" stroke-width=".45"/>';
   const maple='<path d="M0 4L-4 5L-3 3L-8 0L-5 0L-7 -4L-2 -2L0 -8L2 -2L6 -5L5 0H8L3 3L4 5Z" fill="#d95228"/><path stroke="#ffe185" stroke-width=".48" d="M0 8V-5M-4 -2L0 3L4 -2"/>';
   const moth='<path d="M0 0Q-9 -10 -7 -3L-4 1Q-8 7 0 2Q8 7 4 1L7 -3Q9 -10 0 0Z" fill="currentColor" stroke="#fff8df" stroke-width=".5"/><path d="M0 3V-1L2 -4M0 -1L-2 -4" stroke="#5a456b" stroke-width=".6"/>';
   const plane='<path d="M-9 -2L10 -5L-3 0L-4 5L-1 2L4 5L10 -5" fill="#fff6d6" stroke="#ac9a96" stroke-width=".6"/><path d="M-3 0L10 -5L-1 2L-4 5Z" fill="#918aa0"/>';
   const envelope='<path d="M-20 3L18 6L26 -3L-12 -5Z" fill="#38223f" opacity=".45"/><path d="M-21 2L16 5L24 -4L-13 -6Z" fill="#fff0c8" stroke="#b48e89" stroke-width=".7"/><path d="M-13 -6L1 1L24 -4" stroke="#c09a90" stroke-width=".7"/><ellipse cx="1" rx="2.4" ry="1.2" fill="'+(variant?'#e68874':'#75a5c6')+'"/>';
   const umbrella='<path d="M-11 1Q-8 -13 4 -9Q10 -7 11 1Q7 -2 4 1Q0 -1 -4 1Q-9 -2 -11 1" fill="#ffc63f" stroke="#fff2bb" stroke-width=".5"/><path d="M-4 1Q-4 -7 0 -10Q5 -6 4 1M0 -11V7Q0 11 3 9" stroke="#a36f4e" stroke-width=".68"/>';
   const snow='<path d="M0 -5V5M-4 -2.5L4 2.5M4 -2.5L-4 2.5M-2 -4L0 -3L2 -4M-2 4L0 3L2 4" stroke="#f6fdff" stroke-width=".9"/>';
   const note='<path d="M0 1V-6Q5 -3 4 0" stroke="currentColor" stroke-width="1.2"/><ellipse cx="-2" cy="2" rx="2.5" ry="1.7" fill="currentColor"/>';
   const phantom='<circle r="15" fill="url(#lightHalo)" opacity=".4"/><path d="M-6 6Q-6 -8 0 -8Q6 -8 6 0Q7 4 10 5Q5 9 3 7Q1 10 -2 7Q-4 9 -6 6" fill="#c5dcff" fill-opacity=".68" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/><path d="M-3 -3V-1M0 -3V-1" stroke="#484669" stroke-width="1.3"/>';
   function glow(x,y,k=1){
     put(x,y,'<circle fill="url(#lightHalo)" r="8"/>'+shine,k)
   }
   function flock(x,y,k=1){
     put(x,y,bird,k,-6,.78);
     if(pair)put(x+14*k,y-6*k,bird,.64*k,15,.7);
     if(answered)put(x+22*k,y+2*k,bird,k*.45,-12,.64)
   }
   const tall=portraitArt(pic);
   if(tall){
     const detail={
      1:[petal,54,85],2:[petal,94,72],3:[shine,44,112],29:[moth,55,86],
      4:[moth,44,98],5:[maple,115,71],6:[petal,114,136],7:[shine,101,72],8:[moth,73,102],
      9:[bird,49,83],10:[plane,89,98],11:[plane,130,68],12:[snow,78,109],13:[moth,76,78],
      14:[moth,112,94],15:[petal,75,90],16:[snow,111,54],17:[petal,63,72],18:[bird,85,59],
      19:[petal,101,67],20:[umbrella,114,105],21:[shine,118,69],22:[maple,58,107],23:[moth,109,99],
      24:[moth,98,64],25:[snow,58,62],26:[phantom,45,80],27:[note,46,93],28:[moth,77,65]
     }[v];
     if(!detail)return '';
     const [mark,x,y]=detail;
     const angle=mark===bird||mark===umbrella?-6:mark===plane?6:-23;
     put(x,y,mark,.86,angle,.94);
     if(pair)put(x+17,y-16,mark,.54,angle+17,.83);
     if(answered)put(x-20,y+11,mark,.44,angle-33,.75);
     if(hue==='q'||night||v===7||v===21){
       glow(x-9,y-10,.76);glow(x+7,y-20,.48);
       if(shadow)glow(x-21,y-18,.66)
     }
   }else switch(pic){
     case 'class':
       flock(235,74,.77);
       if(extra)put(216,226,envelope,1.1,variant?5:-4,.96);
       if(hue==='l'||answered)put(251,181,petal,.71,17,.88);
       break;
     case 'notes':case 'shelf':
       put(pic==='notes'?193:213,pic==='notes'?180:187,envelope,1.21,variant?-12:3);
       if(pair)put(228,pic==='notes'?153:175,petal,.86,20);break;
     case 'post':put(300,107,envelope,.54,3);break;
     case 'court':case 'walk':case 'library':case 'letter':case 'friend':
       put(197,81,petal,.76,15);put(238,126,petal,.64,61);
       if(pair)put(209,136,petal,.87,-10);break;
     case 'girls':case 'cafe2':
       if(extra)put(pic==='girls'?181:147,pic==='girls'?168:86,umbrella,.83,-18);
       glow(pic==='girls'?226:192,pic==='girls'?192:108,.82);break;
     case 'chair':
       put(250,161,'<path d="M-12 0H12" stroke="#2f365e" stroke-width="2"/><path d="M-11 -.7H11" stroke="currentColor" stroke-width=".9"/><path d="M-12 -1L-15 0L-12 1" fill="#fbd3ae"/>',1,-6);
       if(extra)put(266,100,'<path d="'+shapes.umbrella+'" stroke="#fff1bd" stroke-width="3.2" fill="#ffe9944d"/>',.37,-7,.74);break;
     case 'witness':case 'booth':case 'photo':case 'rain':
       if(extra||lost)put(pic==='booth'?255:221,pic==='booth'?112:120,umbrella,.73,-7,lost ? .92 : .64);
       if(lost||shadow||record(book).sideSeen?.lamp?.some(i=>i!==2)){
         put(236,78,'<circle r="6" fill="#fc485f" opacity=".19"/><circle r="1.65" fill="#ff4448" stroke="#ffc8aa" stroke-width=".61"/>')
       }break;
     case 'braid':case 'screen':case 'phone':case 'promise':case 'sea':
       if(pic==='sea'){flock(239,35,.92);break}
       const x=pic==='braid'?282:pic==='phone'?247:228;
       glow(x,46,.9);glow(x+16,40,.52);
       if(pair)glow(x+25,53,.6);
       if(lost||shadow){
         put(pic==='braid'?298:221,pic==='braid'?136:122,'<path d="M-5 0V-16H5V0Z" fill="#ffda92" opacity=".76"/><path d="M-3.4 0V-5Q-2 -9 -1 -9Q-4 -14 0 -14Q4 -13 1 -9Q4 -8 4 0Z" fill="#191a37"/>',1,0,lost ? .94 : .48);
         if(lost)glow(290,120,.58)
       }break;
     default:if(pair){glow(233,88,.65);glow(222,94,.36)}
   }
   return out.length?'<svg data-for="'+pic+'" class="inpicture" viewBox="0 0 '+(tall?'165 286':'440 248')+'" preserveAspectRatio="none" style="color:'+pigment+'">'+
    '<defs><radialGradient id="lightHalo"><stop stop-color="currentColor" stop-opacity=".92"/><stop offset=".5" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>'+out.join('')+'</svg>':''
 }
 function clear(){const t=$('#traces');t.replaceChildren();delete t.dataset.light}
 function draw(){
   const t=$('#traces'),v=library.indexOf(book)+1,n=currentNode();
   let code='';
   for(let j=state.path.length-2;j>=0&&!code;j--){
     const prev=nodes[state.path[j]],i=prev.next.a?.findIndex(x=>x.to===state.path[j+1]);
     if(i>=0&&signals[prev.id][i]!=='-')code=signals[prev.id][i]
   }
   const second=unlocked(book);
   const key=links[v].key,previous=record(book).bonusPicks?.[key];
   const answer=record(book).sideSeen?.[key]?.includes(previous)?previous:undefined;
   const hue=code||sideStories[key].choices[answer]?.[0]||'';
   const light=state.margin?'lost':atNight()?(log.finished.length?'moon':''):hue||(second?'again':'');
   const extra=extras.linked(v);
   const motif=extra?links[v].motif:state.margin?'letter':(second||code)?({f:'violet',l:'star',c:'drop',q:'key',b:'feather'})[code]||'paper':'';
   t.dataset.light=light;
   const show=motif&&(state.margin||n.id===book.start||state.p===0||atNight());
   t.innerHTML=details(here().pic,v,hue,second,extra,answer)+(show?'<span class="traceprint '+(extra?'cross':'')+'">'+ink(motif)+'</span>':'');
   align()
 }
 return {cover,draw,clear,ink,align}
})()
