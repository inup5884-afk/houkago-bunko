// The seven companion books share the reading log and preferences with the main shelf.
// Local scene names are scoped to each book and never enter the main route graph.
const courtyard=(()=>{
 const {list,artNames}=schoolTales;
 const sheets=['serena','sol','bell','meeting'];
 const labels=['セレナ Ⅰ','セレナ Ⅱ','ソル Ⅰ','ソル Ⅱ','ベル Ⅰ','ベル Ⅱ','出会い編'];
 const covers=[0,2,4,6,8,10,15];
 const paw='<svg viewBox="0 0 24 24" aria-hidden="true" style="stroke:none;fill:currentColor"><ellipse cx="4" cy="10" rx="2.2" ry="3.1" transform="rotate(-22 4 10)"/><ellipse cx="9" cy="6" rx="2.1" ry="3.2"/><ellipse cx="15" cy="6" rx="2.1" ry="3.2"/><ellipse cx="20" cy="10" rx="2.2" ry="3.1" transform="rotate(22 20 10)"/><path d="M12 10C8 10 5 16 5 18Q5 22 10 20Q12 19 14 20Q19 22 19 18C19 16 16 10 12 10Z"/></svg>';
 let current=null,path=[],at=0,view='shelf',animation,scroll=0,autoTimer,playing=false;
 const rec=i=>record(list[i]);
 const count=i=>rec(i).finished.filter(k=>list[i].parts[k]?.kind!=='bad'&&list[i].endings.includes(k)).length;
 const done=i=>count(i)>0;
 const cleared=()=>list.filter(b=>done(b.number)).length;
 const opened=i=>i===6?list.slice(0,6).every(b=>done(b.number)):i%2===0||done(i-1);
 const node=()=>current.parts[path.at(-1)];
 const choices=n=>n.choices.filter(([,key])=>key!=='true'||done(current.number));
 const action=(name,text,cl='',attr='')=>btn('court:'+name,text,cl,attr);
 const title=i=>labels[i]+'　'+list[i].title;
 const hasResume=i=>{
   const b=list[i],s=rec(i).extraSave;
   if(s?.path?.[0]!=='start'||!Number.isInteger(s.at)||s.at<0||s.path.length>4)return false;
   if(!s.path.every((k,j)=>b.parts[k]&&(!j||b.parts[s.path[j-1]].choices.some(([,to])=>to===k))))return false;
   const n=b.parts[s.path.at(-1)];
   return s.at<n.pages.length||s.at===n.pages.length&&!n.kind
 };
 const picture=k=>'<span role="img" class="court-art" aria-label="'+artNames[k]+'" style="background-image:url(assets/extra/'+sheets[k>>2]+'.webp);background-position:'+(k%2*100)+'% '+((k>>1)%2*100)+'%"></span>';
 function link(results=false){
   return action('shelf',paw+'番外編'+(results?'　セレナとソルとベル　'+cleared()+' / 7 冊'+icon('next'):''),results?'court-result':'slim court-link')
 }
 function cancel(){
   cancelAnimationFrame(animation);clearTimeout(autoTimer);playing=false;
   const button=$('.court-auto');if(button)button.innerHTML=icon('play')+'自動'
 }
 // Apply shared motion curves to the ink and its accents inside a fixed touch target.
 function accent(kind){
   const el=$('.court-flash'),drawing=$('.court-frame .court-art');
   if(!el||opts.visual!=='full'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const start=performance.now();
   function frame(now){
     const time=(now-start)/1000;
     if(!el.isConnected)return;
     if(time>SolSerena.durations[kind]){drawing.style.transform=el.style.transform='';return}
     const f=SolSerena.frame({time,motion:kind});
     drawing.style.transform='translateY('+(-f.rise*45)+'px) rotate('+(f.tilt*.28)+'rad)';
     el.style.transform='translateY('+(-f.rise*120)+'px) rotate('+f.tilt+'rad)';
     animation=requestAnimationFrame(frame)
   }
   animation=requestAnimationFrame(frame)
 }
 function prepare(){
   close();stop();stopFoley();cancel();setMode('courtyard');
   document.body.classList.remove('nocturne');
   document.documentElement.style.removeProperty('--accent')
 }
 const lock=i=>i===6?'手がかりをあと'+(6-list.slice(0,6).filter(b=>done(b.number)).length)+'つ集める':labels[i-1]+' の「完」で開く';
 const tone=i=>' t'+Math.floor(i/2);
 let focus=0,fromHome=false;
 const homeCount=list.length+manga.styles.length;
 function homeSize(){
   if(innerHeight<=540&&innerWidth>innerHeight)return innerWidth>810?3:2;
   return innerWidth>=1120?homeCount:innerWidth>=760?4:innerWidth>=601?3:2
 }
 function homeIndex(){
   return list.map((b,i)=>{
     const progress=!opened(i)?icon('lock'):done(i)?'完 '+Math.floor(count(i)*100/3)+'%':hasResume(i)?'読書中':'未読';
     return action('book:'+i,'<small>'+pad(i+1)+'</small>'+picture(covers[i])+'<b>'+b.title+'</b><small>'+progress+'</small>',
       'indexrow'+(opened(i)?'':' sealed'),'aria-label="'+title(i)+'"')
   }).join('')
 }
 function homeCover(i){
   const b=list[i],free=opened(i),reading=hasResume(i);
   const heading=['窓に書いた<br>招待状','三歩目の<br>休符','五分遅れの<br>名探偵','さよならの<br>Ｂ面','パンかごの<br>大冒険','鈴の<br>鳴らない夜','三つ目の<br>ノック'][i];
   const mark=free?(reading?'<i class="ribbon"></i>':''):'<span class="lock">'+icon('lock')+' '+lock(i)+'</span>';
   const status=reading?'つづきから':done(i)?'完 '+count(i)+'/3':rec(i).finished.length?'未完':'番外編　'+pad(i+1);
   const image='<div class="cover home-special'+tone(i)+'"><span class="print">'+heading+'</span>'+
     picture(covers[i])+'<span class="edition-name">'+labels[i]+'</span>'+mark+'<span class="ed">'+status+'</span></div>';
   return action('book:'+i,image,'extra-book'+(free?'':' locked'),'aria-label="番外編　'+title(i)+'　'+(free?status:lock(i))+'"')
 }
 // Keep the two editions together, even on the narrowest shelf.
 function homeRows(){
   const size=homeSize(),rows=[];
   for(let i=0;i<list.length;i+=size)rows.push(list.slice(i,i+size).map(b=>b.number));
   if(rows.at(-1).length+manga.styles.length>size)rows.push([]);
   rows.at(-1).push(...manga.styles.map((_,j)=>list.length+j));
   return {size,rows,index:rows.findIndex(row=>row.includes(focus))}
 }
 function homeTier(){
   const {size,rows,index}=homeRows();
   const row=rows[index].map(i=>i<list.length?homeCover(i):manga.cover(manga.styles[i-list.length])).join('');
   return tier('extras',paw+'番外編',row,index*size,homeCount,size,'court:previousShelf','court:nextShelf')
 }
 function turnShelf(dir){
   const {rows,index}=homeRows();
   focus=rows[(index+dir+rows.length)%rows.length][0];
   paintShelf()
 }
 function leaveBook(){
   if(!fromHome)return shelfPage(true);
   cancel();focus=current.number;view='shelf';current=null;shelf()
 }
 const destination=()=>fromHome?'ホームに戻る':'番外編の棚へ';
 function shelfPage(restore=false){
   fromHome=false;
   prepare();view='shelf';current=null;score('spring');readingActivity.newVisit();activitySync();
   document.title='セレナとソルとベル｜放課後文庫・番外編';
   const books=list.map((b,i)=>{
     const free=opened(i),read=done(i);
     const status=!free?icon('lock')+lock(i):hasResume(i)?icon('mark')+'つづきから':read?'完　'+count(i)+' / 3':rec(i).finished.length?'未完　もう一度':'読む'+icon('next');
     return action('book:'+i,'<span class="court-cover"><span class="court-seq">'+labels[i]+'</span>'+picture(covers[i])+
       '<b>'+(i===6?'<span>三つ目の</span><span>ノック</span>':b.title)+'</b></span><span class="court-tag">'+status+'</span>',
       'court-book'+tone(i)+(free?'':' shut')+(read?' stamped':''),'aria-label="'+title(i)+'　'+(free?'開く':lock(i))+'"')
   }).join('');
   app.innerHTML='<div class="court-scroll"><div class="court-library">'+
     '<header class="court-bar">'+btn('home',icon('back')+'本編の棚')+'<div>'+action('results',icon('stats')+'記録　'+cleared()+' / 7')+soundButton()+'</div></header>'+
     '<div class="court-title"><small>放 課 後 文 庫　・　番 外 編</small><h1>セレナとソルとベル</h1>'+
     '<p>'+(opened(6)?'六つの手がかりがそろいました。出会い編をどうぞ。':'好きな主人公のⅠから。各冊の「完」で手がかりが集まります。')+'</p></div>'+
     '<div class="court-grid">'+books+'</div>'+manga.link('court-comic')+'<footer>'+action('notes',icon('book')+'手がかり帳')+action('guide','遊び方')+'</footer></div></div>';
   $('.court-scroll').scrollTop=restore?scroll:0
 }
 function rememberScroll(){if(view==='shelf'&&$('.court-scroll'))scroll=$('.court-scroll').scrollTop}
 function guide(){
   pop('番外編の遊び方','<p>セレナ、ソル、ベル。それぞれのⅠで一つ「完」を見つけると、同じ主人公のⅡを読めます。六冊をクリアしたら、最後は「出会い編」へ。</p><p>一冊に「完」が三つ、「未完」が二つ。最初の「完」で選択肢が増えます。未完でも、直前の選択からやり直せます。</p><p>点線をタップして言葉の意味を調べたり、挿絵を押して大きく見たりできます。続きは一冊ずつ自動保存します。本編のクリア率としおりはそのままです。</p>','court-popup')
 }
 function bookPage(i){
   if(mode==='shelf'){fromHome=true;view='shelf';focus=i}
   rememberScroll();
   const b=list[i],free=opened(i),resume=hasResume(i);
   const other=i===6?list.findIndex(v=>!done(v.number)):i-1;
   pop(labels[i],'<div class="court-blurb">'+picture(covers[i])+'<h3>'+b.title+'</h3><small>'+b.when+'</small><p>'+b.about+'</p></div><div class="actions">'+
     (free?(resume?action('resume:'+i,'つづきから','primary'):'')+
     action('start:'+i,'はじめから読む',resume?'':'primary')+action('log:'+i,'結末の記録　'+rec(i).finished.length+' / 5'):
     '<p>'+lock(i)+'</p>'+action('book:'+other,labels[other]+'を開く','primary'))+btn('close',destination())+'</div>','court-popup')
 }
 function notes(){
   pop('手がかり帳',list.map((b,i)=>'<article class="court-hint"><small>'+labels[i]+'</small><h3>'+
     (done(i)?b.clue:'まだ見つけていない')+'</h3><p>'+(done(i)?b.detail:'『'+b.title+'』の「完」で開きます。')+'</p></article>').join('')+btn('close','閉じる','slim'),'court-popup')
 }
 function results(){
   const total=list.reduce((n,b)=>n+count(b.number),0);
   pop('番外編の記録','<h3>完　'+total+' / 21　（'+Math.floor(100*total/21)+'％）</h3>'+
     list.map((b,i)=>action('log:'+i,'<span>'+labels[i]+'　'+b.title+'</span><small>完 '+count(i)+'/3　未完 '+(rec(i).finished.length-count(i))+'/2</small>','court-row')).join('')+
     '<div class="actions">'+action('notes','手がかり帳')+btn('close','閉じる')+'</div>','court-popup')
 }
 function logPage(i){
   const b=list[i];
   pop(b.title,'<h3>完　'+count(i)+' / 3　（'+Math.floor(count(i)*100/3)+'％）</h3>'+
     b.endings.map(k=>'<div class="court-row"><small>'+({bad:'未完',clear:'完',true:'真の結末'})[b.parts[k].kind]+'</small>'+
       (rec(i).finished.includes(k)?b.parts[k].name:'？？？')+'</div>').join('')+
     '<p>'+(done(i)?'もう一度読むと、新しい選択肢が現れます。':'「完」で手がかりと新しい選択肢が開きます。')+'</p><div class="actions">'+
     (view==='shelf'?action('book:'+i,'この本へ')+action('results','番外編の記録へ'):btn('close','閉じる'))+'</div>','court-popup')
 }
 function begin(i,resume){
   if(!opened(i)||resume&&!hasResume(i))return;
   rememberScroll();prepare();current=list[i];readingActivity.newVisit();
   const save=resume?rec(i).extraSave:null;
   path=save?[...save.path]:['start'];at=save?.at||0;paint();
   readingActivity.event('choice','番外編　'+current.title)
 }
 function previous(){
   if(view==='shelf')return;
   if(at>0)at--;
   else if(path.length>1){path.pop();at=node().pages.length}
   else return;
   paint()
 }
 function advance(){
   if(view!=='page')return;
   at++;paint()
 }
 function pick(i){
   if(view!=='choice')return;
   const pair=choices(node())[i];if(!pair)return;
   readingActivity.event('choice',current.title+'　'+pair[0]);path.push(pair[1]);at=0;paint()
 }
 function retry(){
   if(view!=='end')return;
   path.pop();at=node().pages.length;paint()
 }
 function history(){
   const pages=[];
   for(const k of path){
     const n=current.parts[k];
     pages.push(...n.pages.slice(0,k===path.at(-1)?at+1:n.pages.length))
   }
   pop('読み返す',pages.map(p=>'<section class="entry"><b>'+(p.voice||current.voice)+'</b><p></p></section>').join('')+
     '<div class="actions">'+btn('close','本文に戻る')+'</div>','hist');
   panel.querySelectorAll('.entry').forEach((el,j)=>wordBook.historyEntry(el,pages[j]));
   const sc=panel.querySelector('.scroll');sc.scrollTop=sc.scrollHeight
 }
 function menu(){
   const i=current.number;
   pop(current.title,'<div class="actions">'+btn('close','読書に戻る','primary')+action('notes','手がかり帳')+
     action('log:'+i,'結末の記録')+wordBook.link('court')+action('size',opts.size===1?'文字を大きくする':'文字を標準に戻す')+
     action('return',destination())+'</div><small>'+store.label()+'</small>','court-popup')
 }
 function illustration(){
   const k=node().pages[at]?.art??node().art;
   pop('挿絵',picture(k)+'<p>'+artNames[k]+'</p>'+btn('close','本文に戻る','slim'),'court-popup court-zoom')
 }
 function auto(){
   const el=$('.court-auto');if(!el)return;
   el.innerHTML=playing?icon('stop')+'停止':icon('play')+'自動';
   clearTimeout(autoTimer);
   if(playing)autoTimer=setTimeout(()=>{if(!panel.open&&mode==='courtyard'&&playing)advance()},1800+node().pages[at].line.length*100)
 }
 function ending(n,i,fresh){
   const next=i%2===0&&i<6&&!done(i+1)?list[i+1]:list.find(b=>!done(b.number)&&opened(b.number));
   const bad=n.kind==='bad',r=rec(i);
   const message=bad?'直前の選択から、別の道を選べます。':
     fresh&&count(i)===1?'手がかり「'+current.clue+'」を見つけました。'+(i===6?'':i%2===0?labels[i+1]+'が開きました。':opened(6)?'出会い編が開きました。':''):
     '完　'+count(i)+' / 3　・　未完　'+(r.finished.length-count(i))+' / 2';
   return '<div class="court-end"><small>'+({bad:'未完　/　BAD END',true:'完　/　TRUE END',clear:'完　/　CLEAR'})[n.kind]+'</small><h2>'+n.name+'</h2><p>'+message+'</p>'+
     '<div class="court-answers">'+(bad?'':next?action('start:'+next.number,labels[next.number]+'を読む'+icon('next'),'court-main'):'')+
     action('retry','直前の選択に戻る',bad?'court-main':'')+action('log:'+i,'結末の記録')+action('return',destination())+'</div></div>'
 }
 function paint(){
   if(panel.open)close();
   clearTimeout(autoTimer);cancelAnimationFrame(animation);stopFoley();
   const i=current.number,r=rec(i),n=node(),p=n.pages[at],key=path.at(-1);
   view=p?'page':n.kind?'end':'choice';
   if(!p)playing=false;
   const fresh=view==='end'&&!r.finished.includes(key);
   if(fresh)r.finished.push(key);
   if(p&&!r.read.includes(p.uid))r.read.push(p.uid);
   r.extraSave={path:[...path],at};store.write();
   if(view==='end')readingActivity.event(n.kind==='bad'?'incomplete':'clear',current.title+'　'+n.name);
   activitySync();
   if(p)readingActivity.page(p.uid);

   document.title=current.title+'｜放課後文庫・番外編';
   score(n.mood);
   const sound=p?p.sfx:view==='end'?(n.kind==='bad'?'bad':fresh?'unlock':'ok'):'';
   if(sound)cue(sound);
   const text=p?'<div class="court-copy" data-do="court:next"><div class="court-speaker">'+(p.voice||current.voice)+'<small>'+current.when+'</small></div>'+
     '<div class="court-line" aria-live="polite"></div></div>':view==='end'?ending(n,i,fresh):
     '<div class="court-question"><h2>'+n.question+'</h2><div class="court-answers">'+choices(n).map(([label,to],j)=>action('pick:'+j,
       '<i>'+'ABCD'[j]+'</i>'+label+(to==='true'?' <small>✦</small>':''))).join('')+'</div></div>';
   const bar=action('back',icon('back')+'前へ','',''+(at===0&&path.length===1?'disabled':''))+action('history',icon('list')+'履歴')+
     (p?action('auto',icon('play')+'自動','court-auto')+action('next',at===n.pages.length-1?(n.kind?'結末へ':'選択へ'):'次へ','court-main'):action('notes',icon('book')+'手がかり'));
   app.innerHTML='<article class="court-reader'+tone(i)+' '+view+'">'+
     '<header class="court-bar">'+action('return',icon('back')+(fromHome?'ホーム':'番外編'))+'<h1><small>'+labels[i]+'</small>'+current.title+'</h1><div>'+soundButton()+action('menu',icon('menu'),'','aria-label="メニュー"')+'</div></header>'+
     '<div class="court-body"><section class="court-picture">'+action('art',picture(p?.art??n.art),'court-frame','aria-label="挿絵を大きく見る"')+
     '<span class="court-flash" aria-hidden="true">'+(view==='end'?'✧':'✦')+'</span></section><section class="court-page">'+text+'</section></div>'+
     '<footer class="court-nav">'+bar+'</footer></article>';
   if(p){
     wordBook.typeset($('.court-line'),p.line,[]);
     const mark=document.createElement('span');
     mark.className='court-count';mark.textContent=pad(at+1)+' / '+pad(n.pages.length);
     $('.court-speaker').append(mark);
     if(at===0||sound||p.art!==n.pages[at-1]?.art)accent(n.kind==='bad'||sound==='knock'?'surprise':p.art===11?'jump':'wave');
     auto()
   }else accent(view==='choice'?'wave':'cheer')
 }
 function key(e){
   if(e.key==='Escape'){e.preventDefault();view==='shelf'?shelf():leaveBook();return}
   if(view==='shelf')return;
   if(e.key==='ArrowLeft')previous();
   else if(e.key==='ArrowRight'||(['Enter',' '].includes(e.key)&&e.target.tagName!=='BUTTON')){
     e.preventDefault();advance()
   }else if(view==='choice'&&/^[1-4a-d]$/i.test(e.key))pick('1234'.includes(e.key)?+e.key-1:e.key.toLowerCase().charCodeAt(0)-97)
 }
 function act(name,value){
   const i=Number(value);
   if(name!=='auto'&&name!=='next')cancel();
   const handlers={shelf:()=>shelfPage(),return:leaveBook,previousShelf:()=>turnShelf(-1),nextShelf:()=>turnShelf(1),guide,results,book:()=>bookPage(i),start:()=>begin(i,false),
     resume:()=>begin(i,true),back:previous,next:advance,pick:()=>pick(i),retry,menu,history,notes,log:()=>logPage(i),art:illustration,
     auto:()=>{playing=!playing;auto()},
     size:()=>{opts.size=opts.size===1?1.16:1;persist();document.documentElement.style.setProperty('--size',opts.size);close()}};
   if(Object.hasOwn(handlers,name))handlers[name]()
 }
 return {act,key,cancel,link,history,homeTier,homeIndex,homeSize,homeCount,active:()=>view==='page'||view==='choice'}
})();
