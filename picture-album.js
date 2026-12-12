// This album follows pictures met while reading. It is independent from
// the existing 75% gallery reward and never counts toward book unlocks.
const pictureAlbum=(()=>{
 const captions={
   class:'夕陽の教室',notes:'机に残したもの',phone:'画面に浮かぶ返事',court:'放課後の体育館',alone:'ひとりの帰り道',
   post:'図書委員のポスト',friend:'隣の席',cover:'桜の放課後',letter:'手紙の続き',library:'本のあいだで',walk:'帰り道',
   promise:'小さな約束',ghost:'空いた席',haunt:'誰かの気配',girls:'親友との時間',wash:'春の光',braid:'振り向く前に',
   rain:'雨の向こう',screen:'秘密のやりとり',sea:'海のそばで',station:'駅で待つ',chair:'窓ぎわの席',booth:'放送室',
   witness:'二人の証言',mic:'マイクの向こう',lemon:'金曜日のこと',exit:'放課後の校舎',photo:'記録の断片',
   window:'雨の窓',jewel:'借りた星',paper:'星の列車',anime:'開演前',manga:'おばけ当番',shelf:'閉館のベル',cafe2:'午後の喫茶店'
 };
 const names={...captions,...pictureNames};
 const scopes=new Map();
 const allBooks=[...library,lastBook];
 const distinct=a=>[...new Set(a)];
 function items(vol){
   if(!vol)return [];
   if(scopes.has(vol))return scopes.get(vol);
   const set=new Set(),pics=[];
   function walk(id){
     if(set.has(id))return;
     set.add(id);
     const n=nodes[id];
     for(const p of n.pages){
       const k=p.pic;
       if(!names[k])names[k]=k.startsWith('memory')?p.place:k.startsWith('art')?n.title:vol.title;
       if(!pics.includes(k))pics.push(k)
     }
     if(typeof n.next==='string')walk(n.next);
     else for(const a of n.next.a||[])walk(a.to)
   }
   walk(vol.start);
   scopes.set(vol,pics);return pics
 }
 const perBook=b=>distinct([...items(b),...items(b.night)]);
 const total=distinct(allBooks.flatMap(perBook));
 // Only infer old illustrations when a pre-album record first opens.
 function known(vol){
   if(!vol)return [];
   const r=db.books[vol.id];if(!r)return [];
   if(!r.pictures){
     const read=new Set(r.read);
     const seen=new Set(),scenes=new Set();
     function old(id){
       if(scenes.has(id))return;
       scenes.add(id);
       const n=nodes[id];
       n.pages.forEach((p,j)=>{if(read.has(pageKey(n,j)))seen.add(p.originalPic||p.pic)});
       if(typeof n.next==='string')old(n.next);
       else for(const a of n.next.a||[])old(a.to)
     }
     if(read.size)old(vol.start);
     return items(vol).filter(pic=>seen.has(pic))
   }
   return r.pictures
 }
 function meet(pic){
   const vol=readingBook(),list=record(vol).pictures??=known(vol);
   if(!list.includes(pic))list.push(pic)
 }
 function collected(b){
   const seen=new Set([...known(b),...known(b.night)]);
   return perBook(b).filter(k=>seen.has(k))
 }
 function label(b){return collected(b).length+' / '+perBook(b).length}
 function link(i,back){
   const b=library[i];
   return btn('prints:'+i+':'+back,icon('picture')+' 挿絵帳　'+label(b),'printlink')
 }
 function progress(){
   const count=distinct(library.flatMap(collected)).length;
   return btn('prints:all',icon('picture')+'<span>挿絵帳</span><b>'+count+' / '+total.length+'</b>'+icon('next'),'printlink allprints')
 }
 function all(){
   const rows=library.map((b,i)=>{
     if(!opened(i))return '';
     const got=collected(b),pic=got.at(-1)||b.cover;
     return btn('prints:'+i+':all','<img loading="lazy" alt="" src="'+asset(pic)+'"><span><small>第'+pad(i+1)+'巻</small>'+b.title+'</span><b>'+label(b)+'</b>'+icon('next'),'printvolume')
   }).join('');
   pop('挿絵帳','<p class="artintro">本文と夜の章で出会った絵が集まります。全体では同じ原画を一枚と数えます。</p>'+rows+btn('results','結果に戻る','slim'),'printbook')
 }
 function page(i,back){
   const b=library[i];if(!b||!opened(i))return;
   const got=collected(b),day=items(b),night=items(b.night).filter(k=>!day.includes(k));
   const section=(heading,list)=>{
     if(!list.length)return '';
     return '<h3>'+heading+' <small>'+list.filter(p=>got.includes(p)).length+' / '+list.length+'</small></h3><div class="plategrid">'+list.map(k=>{
       const j=got.indexOf(k);
       if(j<0)return '<div class="plateunknown" aria-label="まだ出会っていない絵">'+icon('lock')+'</div>';
       return btn('frame:'+i+':'+j+':'+back,'<img alt="" loading="lazy" src="'+asset(k)+'"><span>'+names[k]+'</span>','plate')
     }).join('')+'</div>'
   };
   const dest=back==='all'?'prints:all':back==='menu'?'menu':back==='shelf'?'choose:'+i:'close';
   const t=back==='all'?'巻一覧':back==='menu'?'メニュー':back==='shelf'?'表紙':'本文';
   pop('第'+pad(i+1)+'巻　挿絵帳','<div class="platehead">'+btn(dest,icon('back')+t,'slim')+'<span>'+label(b)+' 枚</span></div>'+
     '<p class="artintro">'+(got.length?'絵を押すと、原画を一枚ずつ楽しめます。':'物語を読むと、出会った絵がここに残ります。')+'</p>'+
     section('本編',day)+section('夜の章',night),'printbook')
 }
 let active=null;
 function show(i,j,back){
   const b=library[i];if(!b||!opened(i))return;
   const got=collected(b),k=got[j];if(!k)return;
   active={i,j,back};
   const count=got.length;
   const dest=back==='read'?'close':'prints:'+i+':'+back;
   const title=names[k]||b.title;
   pop(title,'<button class="artfull" data-do="bare" aria-label="操作の表示と非表示" aria-pressed="false"><img alt="'+title+'" src="'+asset(k)+'"></button>'+
    '<div class="platefoot">'+round('flip:-1','back','前の絵')+'<div>'+btn('prints:'+i+':'+back,icon('picture')+' 挿絵帳','plateopen')+'<small>'+pad(j+1)+' / '+pad(count)+'</small></div>'+round('flip:1','next','次の絵')+'</div>','pictureview');
   panel.querySelector('.ptop button').dataset.do=dest;
   if(back!=='read')panel.querySelector('.ptop button').setAttribute('aria-label','挿絵帳に戻る');
   if(count===1)panel.querySelectorAll('.platefoot .round').forEach(el=>el.disabled=true);
   panel.querySelector('.artfull').focus({preventScroll:true})
 }
 function flip(dir){
   if(!panel.open||!panel.classList.contains('pictureview')||!active)return;
   const {i,j,back}=active,n=collected(library[i]).length;
   if(n<2)return;
   const bare=panel.classList.contains('bare');
   show(i,(j+n+dir)%n,back);if(bare)toggle()
 }
 function toggle(){
   const bare=panel.classList.toggle('bare');
   panel.querySelector('.artfull').setAttribute('aria-pressed',bare);
   panel.querySelector('.artfull').focus({preventScroll:true})
 }
 function install(){
   panel.addEventListener('keydown',e=>{
     if(!panel.classList.contains('pictureview')||!['ArrowLeft','ArrowRight'].includes(e.key)||e.ctrlKey||e.altKey||e.metaKey)return;
     e.preventDefault();flip(e.key==='ArrowLeft'?-1:1)
   });
   let start=null;
   panel.addEventListener('touchstart',e=>{
     start=e.target.closest('.artfull')&&e.touches.length===1?e.touches[0]:null
   },{passive:true});
   panel.addEventListener('touchend',e=>{
     if(!start)return;
     const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
     start=null;
     if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){if(e.cancelable)e.preventDefault();flip(dx<0?1:-1)}
   },{passive:false})
 }
 function action(a,v,d,s){
   switch(a){
     case 'look':show(library.indexOf(book),collected(book).indexOf(here().pic),'read');break;
     case 'prints':if(v==='all')all();else page(+v,d);break;
     case 'frame':show(+v,+d,s==='read'?'reader':s);break;
     case 'flip':flip(+v);break;
     case 'bare':toggle();break;
     default:return false
   }
   return true
 }
 return {install,action,meet,link,progress,items,total}
})()
