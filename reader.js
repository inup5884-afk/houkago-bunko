const $=q=>document.querySelector(q), app=$('#app'), panel=$('#panel'), art=$('#art');
const asset=k=>'assets/'+k+'.webp';
const pad=n=>String(n).padStart(2,'0'), secret='houkago.bunko.v1';
const opts={sound:true,vol:28,bgm:78,fx:90,fear:'normal',visual:'full',size:1,instant:false}, db={opts,books:{}};
const store=readingStore(secret,db);
const persist=()=>store.write();
const pen=(()=>{try{return voiceInk}catch{return null}})()||{
 score:()=>[],pieces:text=>text?[{text}]:[],tint(){},pause:()=>0,still(){},
 mount(row,run){const part=document.createElement('span');part.textContent=run.text;row.append(part);return part}
};
function record(b){return db.books[b.id]??={seen:[],routes:{},visited:[],finished:[],read:[]}}
function unlocked(b){return record(b).finished.some(i=>ends[i]?.ok)}
function revealLastBook(){
 if(!library.includes(lastBook)&&library.every(b=>rewardCount(b)===4)){
   library.push(lastBook);return true
 }
 return false
}
function opened(i){return i>=0&&i<library.length&&library.slice(0,i).every(b=>unlocked(b))}
function needed(){return library.findIndex(b=>!unlocked(b))}
let book,log,state,mode='shelf',pos=0,auto=false,tm,typing,complete,notifyTimer,previous='',latest=false;
function toast(m){$('#toast').textContent=m;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('#toast').textContent='',3000)}
const iconpaths={picture:'M3 4H21V20H3ZM3 16L9 10L14 15L17 12L21 16M15 8H16',moon:'M20 14A9 9 0 0 1 10 3A9 9 0 1 0 20 14Z',stats:'M4 20V13H8V20ZM10 20V8H14V20ZM16 20V3H20V20Z',lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',book:'M12 6C8 3 4 4 2 4V19Q7 18 12 21Q17 18 22 19V4Q16 3 12 6V21',close:'M6 6L18 18M6 18L18 6',back:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',play:'M7 4L20 12L7 20Z',stop:'M8 4V20M16 4V20',menu:'M3 6H21M3 12H21M3 18H21',list:'M9 5H21M9 12H21M9 19H21M3 5H4M3 12H4M3 19H4',on:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',off:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9',gear:'M4 7H20M4 17H20M8 4V10M16 14V20',map:'M5 20V5H19M5 12H15M5 19H12M16 2L19 5L16 8',skip:'M3 5L12 12L3 19ZM12 5L21 12L12 19Z',mail:'M2 5H22V19H2ZM2 6L12 13L22 6',heart:'M12 20L4 12C-2 5 7 1 12 7C17 1 26 5 20 12Z',mark:'M6 3H18V21L12 16L6 21Z',full:'M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconpaths[k]+'"/></svg>';
const btn=(act,text,cl='',extra='')=>'<button class="'+cl+'" data-do="'+act+'" '+extra+'>'+text+'</button>';
const round=(act,k,t)=>btn(act,icon(k),'round','title="'+t+'" aria-label="'+t+'"');
const soundButton=()=>round('sound',opts.sound?'on':'off',opts.sound?'音を消す':'音を出す');
// Keep the last illustration visible if the reader turns pages faster than
// the network. Only the latest request can replace it once it is decoded.
let incomingArt;
function bg(k){
 document.body.dataset.short=portraitArt(k)?'yes':'no';
 if(k===previous)return;
 previous=k;
 const el=incomingArt=new Image();
 el.alt='';el.dataset.pic=k;
 el.onload=async()=>{
   try{await el.decode()}catch{}
   if(incomingArt!==el)return;
   art.style.setProperty('--back','url('+asset(k)+')');
   while(art.children.length>1)art.firstChild.remove();
   art.append(el);
   el.getBoundingClientRect();
   el.classList.add('show');bookArt.align()
 };
 el.onerror=()=>{if(incomingArt===el)previous=''};
 el.src=asset(k)
}
function clearTimers(){clearTimeout(tm);clearTimeout(typing);complete=null}
function setMode(m){$('#toast').textContent='';mode=m;document.body.dataset.mode=m;document.body.dataset.visuals=opts.visual;if(m!=='read'){sceneVisuals.clear();bookArt.clear()}app.className=m;clearTimers();document.documentElement.style.setProperty('--size',opts.size)}
function stop(){clearTimeout(tm);auto=false;if($('#au'))$('#au').innerHTML=icon('play')+'自動'}
function refreshOuter(){
 if(mode==='shelf'){paintShelf();return}
 const wait=$('.waitanswer span');
 if(wait)wait.innerHTML=sleeveTitle();
 for(const link of app.querySelectorAll('.final [data-do^="side:link"]')){
   if(extras.found(link.dataset.do.slice(5)).length)link.remove()
 }
}
function sleeveTitle(){return '黙って待つ<small>寄り道'+(extras.found('sleeve').length?'・既読':'')+'</small>'}
function activitySync(){
 if(!window.libraryReady)return;
 const cls=panel.className||'';let kind='',volume=book?library.indexOf(book)+1:0;
 if(panel.open&&cls.includes('wordview')){kind='study';volume=wordBook.activityVolume()}
 else if(panel.open&&panel.classList.contains('sideend'))kind='';
 else if(panel.open&&(cls.includes('sideread')||cls.includes('detective')||cls.includes('viewpage'))){kind='side';volume=+panel.dataset.volume||volume}
 else if(!panel.open&&((mode==='courtyard'&&courtyard.active())||(mode==='manga'&&manga.active()))){kind='side';volume=0}
 else if(!panel.open&&['read','question'].includes(mode)&&book)kind=atNight()?'night':'main';
 readingActivity.set(volume,kind)
}
function queueActivitySync(){queueMicrotask(activitySync)}
function close(){extras.leave();if(panel.open){panel.close();refreshOuter()}panel.innerHTML='';queueActivitySync()}
panel.addEventListener('cancel',()=>{if(mode==='shelf'||mode==='question'||mode==='ending')refreshOuter();queueActivitySync()});
document.addEventListener('visibilitychange',extras.tick);
panel.addEventListener('close',()=>{
 queueActivitySync();
 if(!panel.open)extras.leave();
 if(!panel.open&&mode==='ending'&&state?.end===1&&$('.final .postlink')){
   const link=$('.final .postlink'),focused=document.activeElement===link;
   link.outerHTML=afterLetter.button('end');
   if(focused)$('.final .postlink')?.focus({preventScroll:true})
 }
 if(mode==='question'&&!panel.open&&panel.classList.contains('viewpage')&&$('.viewlink')){
   const link=$('.viewlink'),focused=document.activeElement===link;
   link.outerHTML=viewLink();
   if(focused)$('.viewlink')?.focus({preventScroll:true})
 }
});
function pop(title,body,cl=''){if(mode==='courtyard')courtyard.cancel();finishText();stop();panel.className=cl;delete panel.dataset.volume;panel.innerHTML='<div class="ptop"><h2>'+title+'</h2>'+round('close','close','閉じる')+'</div><div class="scroll">'+body+'</div>';panel.setAttribute('aria-label',title);if(!panel.open)panel.showModal();$('.scroll').scrollTop=0;activitySync()}
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
function cover(b,i){return '<div class="cover '+b.id+polish(b)+'" style="--c:'+b.color+';background-image:url('+asset(b.cover)+')"><div class="print">'+(b.head||b.title)+'</div>'+bookArt.cover(b,i)+'<span class="ed">放 課 後 文 庫　'+pad(i+1)+'</span>'+(opened(i)?(record(b).save?'<i class="ribbon"></i>':''):'<span class="lock">'+icon('lock')+' 第'+i+'巻の「完」で解放</span>')+'</div>'}
function step(){return innerWidth<=600?2:3}
function shelf(){
 readingActivity.newVisit();
 close();stop();stopFoley();setMode('shelf');document.body.classList.remove('nocturne');bg('shelf');score('night');document.title='放課後文庫';
 paintShelf()
}
function tier(kind,title,items,start,total,capacity,prev,next){
 const label={extras:'番外編',comics:'漫画編',mainline:'本編'}[kind],more=capacity<total;
 const controls=more?shelfPosition(start,total,capacity):'<small>全 '+total+' 冊</small>';
 return '<section class="home-tier '+kind+'" aria-label="'+label+'" style="--slots:'+capacity+'">'+
   '<header><h2>'+title+'</h2>'+controls+'</header>'+
   '<div class="shelf-line">'+(more?round(prev,'back',label+'の前の棚'):'')+
   '<div class="display">'+items+'</div>'+(more?round(next,'next',label+'の次の棚'):'')+'</div></section>'
}
function paintShelf(){
 const row=library.slice(pos,pos+step()).map((b,j)=>btn('choose:'+library.indexOf(b),cover(b,library.indexOf(b)),'book'+(opened(library.indexOf(b))?'':' locked'),'aria-label="'+(opened(library.indexOf(b))?'':'ロック中　')+'第'+(library.indexOf(b)+1)+'巻　'+b.title+'"')).join('');
 app.innerHTML=shelfResult()+'<div class="tools">'+(familySync.badge()||versionButton())+soundButton()+round('options','gear','設定')+'</div><header class="mast"><div class="flourish">✦　'+icon('book')+'　✦</div><h1>放課後文庫</h1>'+shelfIntro()+'</header><div class="home-shelves">'+tier('mainline',icon('book')+'本編',row,pos,library.length,step(),'prev','next')+courtyard.homeTier()+manga.homeTier()+'</div><nav class="snav">'+btn('index',icon('list')+' 目録','slim')+courtyard.link()+manga.link('slim manga-link')+btn('help',icon('book')+' 遊び方','slim')+'</nav>'
}
let oldStep=step(),oldExtraStep=courtyard.homeSize();
window.addEventListener('resize',()=>{
 if(!window.libraryReady||oldStep===step()&&oldExtraStep===courtyard.homeSize())return;
 oldStep=step();oldExtraStep=courtyard.homeSize();pos=Math.floor(pos/oldStep)*oldStep;
 if(mode==='shelf'&&!panel.open)paintShelf()
});
function list(){
 pop('蔵書目録',btn('jumpExtra','番外編へ ↓','catalog-jump')+'<h3>本編　'+library.filter(unlocked).length+' / '+library.length+' 巻クリア</h3>'+library.map(catalogRow).join('')+'<h3 id="specialIndex">番外編　全7冊</h3>'+courtyard.homeIndex()+'<h3>漫画編　全'+manga.keys.length+'冊</h3>'+manga.indexRow(),'catalog');
 if(pos>0)panel.querySelectorAll('.indexrow')[pos]?.scrollIntoView({block:'start'})
}
function choose(i){
 if(!library[i])return;
 if(!opened(i)){cue('locked');let b=library[i],m=needed();return pop('第 '+pad(i+1)+' 巻　鍵のかかった本','<div class="bookInfo">'+cover(b,i)+'<div><h3>'+b.title+'</h3><p>'+b.intro+'</p><small>第'+i+'巻で「完」に到達すると開きます。</small></div></div><div class="actions">'+btn('choose:'+m,'第'+(m+1)+'巻を読む','primary')+btn('close','閉じる')+'</div>','details')}
 book=library[i];log=record(book);state=log.save;pos=Math.floor(i/step())*step();
 document.documentElement.style.setProperty('--accent',book.color);
 const info=unlocked(book)?'<details class="routehint"><summary>クリア済み　視点と分岐のヒント</summary><p>最初の分岐で'+viewpoints[book.start].map(v=>v.name).join('・')+'の視点を読めます。<br>'+book.extra+(book.inspired?'<br>もうひとつの着想　'+book.inspired+'<br>「'+book.detour+'」を探してみよう。':'')+'</p></details>':'';
 pop('第 '+pad(i+1)+' 巻　'+book.tag,'<div class="bookInfo">'+cover(book,i)+'<div><h3><span>'+(book.head||book.title).replaceAll('<br>','</span><span>')+'</span></h3><small>主人公　'+book.name+'</small><p>'+book.intro+'</p><small>着想　『'+book.motif+'』</small></div></div><div class="actions">'+info+(state&&!state.end?btn('continue','つづきから　<span>'+nodes[state.path.at(-1)].title+'</span>','primary'):'')+(i===0?afterLetter.button('book'):'')+nightLink(book)+markLink()+btn('start',unlocked(book)?(tally(book).pct===100?'もう一度読む':'もう一度読む　✧ 新しい選択肢あり'):'はじめから読む',state&&!state.end?'':'primary')+(state&&state.end&&!ends[state.end].ok?btn('retry','直前の選択からやり直す'):'')+btn('album','結末の記録　'+log.finished.length+' / '+book.list.length)+(Object.keys(log.routes).length?btn('branch',icon('map')+' 分岐チャート'):'')+pictureAlbum.link(i,'shelf')+extras.indexButton(i+1)+extrasLink(i)+'</div>','details')
}
function currentNode(){return routeScene(state.path)}
function here(){return extras.extraPage()||currentNode().pages[state.p]||currentNode().pages.at(-1)}
function remember(){log.save=stamp(state);db.last=book.id;db.lastNight=atNight();store.write(true)}
function jump(path,p=0,margin,visited){
 const prev=log.save;
 close();stop();stopFoley();
 state={path:[...path],p};
 if(margin)state.margin=margin;
 const hidden=visited||margin||(prev?.path.at(-1)===path.at(-1)&&prev.thirteenth);
 if(hidden&&(margin||p===currentNode().pages.length))state.thirteenth=hidden;
 render()}
function retry(){const path=[...state.path];while(path.length&&typeof nodes[path.at(-1)].next!=='object')path.pop();if(!path.length)return jump([book.start]);jump(path,nodes[path.at(-1)].pages.length)}
function available(n,path=state?.path||[]){return shownOptions(n,log.finished,path)}
function finishText(){if(complete)complete()}
function runAuto(){
 clearTimeout(tm);
 if(!auto||mode!=='read'||panel.open||complete||document.hidden)return;
 const rest=activeSample?(activeSample.until-ctx.currentTime)*1000+400:0;
 const readTime=Math.min(7800,1300+Array.from(here().line).length*85);
 tm=setTimeout(advance,Math.max(rest,readTime))
}
function suspendAuto(){if(auto)stop()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendAuto()});
document.addEventListener('freeze',suspendAuto);
window.addEventListener('pagehide',suspendAuto);
function speakerName(n,p,index){
 return p.who||({ritsu:'律',sota:'颯太',kanon:'花音',aside:'花音',own:'花音',truthB:'花音'})[n.id]||
   (n.id==='ownvoice'&&index>=2&&index<=7?'しずく':book.hero)
}
// Lay out the entire line before revealing it. Longer sentences then keep
// their line breaks and speaker positions at every step of the reveal.
function writeLine(p){
 const el=$('#line'),section=el.closest('.text'),rows=p.line.split('\n');
 const items=pen.score(p),runs=[];
 el.setAttribute('aria-busy','true');
 rows.forEach((text,index)=>{
   const row=document.createElement('span');
   row.className='story-row';
   el.append(row);
   if(index+1<rows.length)el.append('\n');
   for(const run of wordBook.typeset(row,text,items)){
     run.row=index;runs.push(run)
   }
 });
 complete=()=>{
   clearTimeout(typing);
   for(const run of runs)run.el.textContent=run.text;
   for(const run of runs)if(run.key)pen.tint(section,run.key);
   for(const link of el.querySelectorAll('.inline-term'))link.inert=false;
   el.setAttribute('aria-busy','false');complete=null;
   $('#turn')?.classList.add('ready');runAuto()
 };
 if(!runs.length||opts.instant||matchMedia('(prefers-reduced-motion: reduce)').matches){finishText();return}
 for(const link of el.querySelectorAll('.inline-term'))link.inert=true;
 for(const run of runs){
   run.shown=document.createTextNode('');
   run.rest=document.createElement('span');
   run.rest.className='unprinted';run.rest.textContent=run.text;
   run.el.replaceChildren(run.shown,run.rest)
 }
 let i=0;
 function type(){
   const {shown,rest,key,row,el:part}=runs[i];
   if(!shown.length&&part.parentNode.inert)part.parentNode.inert=false;
   if(!shown.length)pen.tint(section,key);
   const c=String.fromCodePoint(rest.textContent.codePointAt(0));
   shown.appendData(c);rest.textContent=rest.textContent.slice(c.length);
   let wait=c==='…'&&!rest.textContent.startsWith('…')?148:c==='。'?89:/[、！？]/.test(c)?60:18;
   if(!rest.textContent){
     if(++i===runs.length){finishText();return}
     if(runs[i].row!==row)wait=Math.max(wait,89);
     if(runs[i].key!==key||runs[i].row!==row)wait+=pen.pause(runs[i].key)
   }
   typing=setTimeout(type,wait)
 }
 type()
}
let displayedChoices;
function render(){
 close();let n=currentNode(),p=here(),question=state.p===n.pages.length;
 setMode(question?'question':'read');document.body.classList.toggle('nocturne',atNight());bg(p.pic);score(p.mood);document.title=book.title+'｜放課後文庫';
 if(question){stop();saveBranch(n)}
 const key=state.margin?'margin:'+state.margin:pageKey(n,state.p);
 activitySync();
 if(!question)readingActivity.page((library.indexOf(book)+1)+':'+key);
 if(!question)pictureAlbum.meet(p.pic);
 const wasRead=log.read.includes(key);
 if(!wasRead)log.read.push(key);remember();
 const head='<section class="hud"><div><small>'+p.place+'</small><div>'+n.title+'</div></div><aside>'+bookmarkButton()+soundButton()+round('menu','menu','メニュー')+'</aside></section>';
 shownMark=JSON.stringify(log.mark);
 const back=state.path.length>1||state.p>0?btn('back',icon('back')+'前へ'):'';
 const nav='<div class="readnav">'+back+btn('history',icon('list')+'履歴',extras.historyMark())+btn('branch',icon('map')+'分岐')+(question?extras.caseButton():'')+(!question?btn('auto',icon(auto?'stop':'play')+(auto?'停止':'自動'),'','id="au"')+(wasRead?btn('skip',icon('skip')+'既読'):''):'')+'</div>';
 if(question){
 const arr=displayedChoices=available(n),link=viewLink();
 app.innerHTML=head+(link?'<div class="viewchoice">'+link:'')+'<section class="questions">'+clueButton()+'<h2>'+n.next.q+'</h2>'+(reason(n,state.path)?'<p class="cause">'+reason(n,state.path)+'</p>':'')+compareClips(n)+arr.map((a,i)=>choiceRow(a,i,n.id)).join('')+(n.id==='kanon'&&arr.length<4?btn('side:sleeve','<i>'+String.fromCharCode(65+arr.length)+'</i><span>'+sleeveTitle()+'</span>','waitanswer'):'')+'</section>'+(link?'</div>':'')+nav;
 return
 }
 app.innerHTML=head+'<div class="surface" data-do="go"><section class="text"><div class="speaker"><span class="voice">'+speakerName(n,p,state.p)+'</span><i style="--progress:'+((state.p+1)/n.pages.length*100)+'%"></i>'+pageReplay(p.sfx)+'<small>'+pad(state.margin?13:state.p+1)+' / '+pad(n.pages.length)+'</small></div><div id="line" aria-live="polite"></div>'+(extras.pagePrompt()||('<div class="readtools">'+btn('look',icon('picture')+' 挿絵','lookart','aria-label="挿絵を大きく見る"')+wordBook.cue(p)+'</div>'))+'<button aria-label="次へ" data-do="go" id="turn">'+(state.p===n.pages.length-1&&n.next.a?'選択へ':'次へ')+icon('next')+'</button></section></div>'+nav;
 bookArt.draw();sceneVisuals.draw();
 if(p.sfx)cue(p.sfx);
 writeLine(p)
}
function advance(){
 if(panel.open||mode!=='read')return;
 if(complete){finishText();return}
 let n=currentNode();if(extras.insert(n)){stop();render();return}
 delete state.margin;
 if(state.p+1<n.pages.length||typeof n.next==='object')state.p++;
 else if(typeof n.next==='string'){state.path.push(n.next);state.p=0;delete state.thirteenth}
 else return ending(n.next);
 render()
}
function pick(i){
 if(mode!=='question')return;
 // Other tabs may have unlocked a new answer since this list was painted.
 const n=currentNode(),arr=displayedChoices,a=arr[i];
 if(n.id==='kanon'&&i===arr.length&&i<4)return extras.input('side','sleeve');
 if(!a)return;
 readingActivity.event('choice',a.label);
 personality.rememberPick(log,n.id,a.to);const key=n.id+'-'+a.to;if(!log.visited.includes(key))log.visited.push(key);jump([...state.path,a.to])}
function back(){
 stop();stopFoley();
 if(state.margin){delete state.margin;render()}
 else if(state.p>0){
   const fromQuestion=state.p===currentNode().pages.length;
   state.p--;
   if(fromQuestion&&state.thirteenth)state.margin=state.thirteenth;
   render()
 }else if(state.path.length>1){
   state.path.pop();let n=currentNode();
   state.p=n.pages.length-(typeof n.next==='object'?0:1);
   delete state.thirteenth;
   const hidden=extras.pageKeyFor(n);
   if(hidden&&log.read.includes('margin:'+hidden))state.thirteenth=hidden;
   render()
 }
}

function historyPage(){
 let body='';
 const shown=[];
 function entry(name,p){
   shown.push(p);
   return '<section class="entry"><b>'+name+'</b><p>'+p.line+'</p>'+replayButton(p.sfx)+'</section>'
 }
 for(const [j,id] of state.path.entries()){
   const n=routeScene(state.path,j),end=id===currentNode().id?state.p+1:n.pages.length;
   body+='<h4>'+n.title+'</h4>'+n.pages.slice(0,end).map((p,i)=>entry(speakerName(n,p,i),p)).join('');
   const hidden=extras.hiddenHistory(n,j<state.path.length-1);
   if(hidden)body+=entry('13 / 12',hidden)
 }
 pop('読み返す',body+extras.history(),'hist');
 panel.querySelectorAll('.entry').forEach((el,i)=>wordBook.historyEntry(el,shown[i]));
 $('.scroll').scrollTop=$('.scroll').scrollHeight
}

// Use the catalog as the denominator, even for saves made before new endings were added.
function tally(b){
 const found=new Set(db.books[b.id]?.finished||[]);
 const good=b.list.filter(id=>ends[id].ok);
 const count=good.filter(id=>found.has(id)).length;
 const bad=b.list.filter(id=>!ends[id].ok&&found.has(id)).length;
 return {count,total:good.length,bad,others:b.list.length-good.length,pct:Math.round(100*count/good.length)}
}
function progressLine(b){
 const s=tally(b);
 return '「完」 '+s.count+' / '+s.total+'　達成率 '+s.pct+'%'
}
function meter(s){
 return '<span class="meter" aria-hidden="true"><i style="width:'+s.pct+'%"></i></span>'
}
let resultScroll=0;
function results(backToList=false){
 const stats=library.map(tally);
 const intro=readingCard();
 const rows=library.map((b,i)=>{
   const s=stats[i],locked=!opened(i),complete=s.count===s.total;
   const text='<img src="'+asset(b.cover)+'" loading="lazy" alt=""><span class="rbody"><span class="rmeta">第'+pad(i+1)+'巻'+(locked?'　'+icon('lock')+' 未解放':complete?'　✦ 全種達成':'')+'</span><span class="rtitle">'+b.title+'</span>'+meter(s)+
    '<span class="rnums">完　'+s.count+' / '+s.total+'<small>未完　'+s.bad+' / '+s.others+'</small></span>'+nightSummary(b)+'</span><span class="rate">'+(s.pct>0?'<span class="tenths">'+s.pct/10+'割</span>':'')+'<span class="percent">'+s.pct+'<small>%</small></span></span>';
   return btn('volume:'+i,text,'resultrow'+(complete?' collected':''),'style="--tint:'+b.color+'"'+(locked?' disabled':''))
 }).join('');
 pop('結果　全体と各巻の記録',intro+courtyard.link(true)+manga.link('court-result')+rows,'results');
 if(backToList)$('.scroll').scrollTop=resultScroll;
 else if(mode!=='shelf'&&book)$('.resultrow[data-do="volume:'+library.indexOf(book)+'"]')?.scrollIntoView({block:'nearest'})
}
function album(i=library.indexOf(book),fromResults=false){
 const b=library[i];if(!b||!opened(i))return;
 const s=tally(b),seen=record(b).finished;
 const summary='<div class="albumhead" style="--tint:'+b.color+'">'+
 (fromResults?btn('resultsBack',icon('back')+' 結果一覧','slim'):'')+
 '<h3>'+b.title+'</h3><div class="rnums">'+progressLine(b)+'（'+s.pct/10+'割）</div>'+meter(s)+
 '<small>未完　'+s.bad+' / '+s.others+'　　すべての結末　'+(s.count+s.bad)+' / '+b.list.length+'</small></div>';
 pop('第'+pad(i+1)+'巻　結末の記録',summary+extrasLink(i,'album',Number(fromResults))+b.list.map((x,j)=>{
   const e=ends[x],found=seen.includes(x);
   return btn('endinfo:'+x+':'+i+':'+Number(fromResults),'<small>'+pad(j+1)+'</small><b>'+(found?e.title:'・・・・・・')+'</b><small>'+(e.ok?'完':'未完')+(found?'':'　ヒント')+'</small>','indexrow '+(found?'':'dim'))
 }).join('')+(fromResults?'':btn('results','全巻の結果を見る','slim allresults')))
}
function endInfo(x,i,fromResults){
 const b=library[i];if(!b||!opened(i)||!b.list.includes(x))return;
 const e=ends[x],seen=record(b).finished.includes(x);
 pop('結末 '+pad(b.list.indexOf(x)+1)+'　'+(e.ok?'完':'未完'),'<h3>'+(seen?e.title:'ヒント')+'</h3><p>'+(seen?e.quote:e.hint)+'</p>'+(i===0&&x===1?afterLetter.button(fromResults?'results':'entry'):'')+btn('volume:'+i+':'+Number(fromResults),'記録に戻る','slim'))
}
function ending(x){
 stop();close();stopFoley();setMode('ending');let e=ends[x];readingActivity.event(e.ok?'clear':'incomplete',e.title);activitySync();if(atNight())return nightEnding(x);state.end=x;const first=!unlocked(book)&&e.ok,old=rewardCount(book);latest=!log.finished.includes(x);
 if(latest)log.finished.push(x);rememberEnd(x);remember();score(e.ok?'love':'night');cue(first?'unlock':e.ok?'ok':'bad');
 const trace=state.path.slice(0,-1).map((id,j)=>nodes[id].next?.a?.find(a=>a.to===state.path[j+1]||a.legacy===state.path[j+1])?.label).filter(Boolean);
 const revealed=revealLastBook();
 const ni=library.indexOf(book)+1,nb=library[ni],canNext=nb&&e.ok&&opened(ni);let type=e.ok?e.kind==='true'?'TRUE END':'CLEAR':'BAD END';
 app.innerHTML='<section class="final '+(e.ok?'happy':'bad')+'"><div class="ename">'+book.title+'　／　結末 '+pad(book.list.indexOf(x)+1)+'</div><div class="sign">'+(e.ok?'完':'未完')+'</div><strong>─　'+type+'　─</strong><h2>'+e.title+'</h2><p>'+e.quote+'</p><div class="feedback">'+(first?'２周目の最初の分岐で「もうひとつの視点」を読めます。'+book.extra:e.ok?'この本で見つけた結末　'+log.finished.length+' / '+book.list.length:'途中で物語が終わりました。'+(!unlocked(book)?'「完」にたどり着くと２周目が開きます。':''))+'</div>'+btn('results',icon('stats')+' '+progressLine(book)+icon('next'),'finalrate')+bonusNotice(ni-1,old)+'<nav class="actions">'+(x===1?afterLetter.button('end'):'')+(e.ok?extras.newsAtEnd():'')+(revealed?btn('choose:28',icon('book')+' 隠し第29巻を読む　解放！','primary'):canNext?btn('choose:'+ni,icon('book')+' 第'+(ni+1)+'巻を読む'+(first?'　解放！':''),'primary'):'')+(e.ok?btn('start',first?'２周目を始める':'もう一度読む',canNext?'':'primary'):'')+nightLink(book)+btn('retry','直前の選択からやり直す',e.ok?'':'primary')+personality.link('run')+'<div class="sub">'+btn('branch','分岐')+btn('album','結末の記録')+btn('home','本棚へ')+'</div><details><summary>私の選択を振り返る</summary>'+choicesNote(state.path)+trace.map((s,i)=>'<p>'+pad(i+1)+'　'+s+'</p>').join('')+'</details></nav></section>'
}
function options(){
 const full=document.fullscreenEnabled?btn('full',icon('full')+' <span>'+screenLabel()+'</span>'):'';
 pop('設定','<section class="actions">'+audioOptions()+readingOptions()+btn('family','読書の記録と保護者連携','familybtn')+btn('backup','読書記録をファイルに保存','slim')+
    '<div class="pref-links">'+full+btn('help',icon('book')+' 遊び方')+'</div>'+
    versionButton('settings')+'</section>','preferences')
}
function screenLabel(){return document.fullscreenElement?'全画面をやめる':'全画面で読む'}
document.addEventListener('fullscreenchange',()=>{
 const label=panel.querySelector('[data-do="full"] span');
 if(label)label.textContent=screenLabel()
});
function help(){
 pop('遊び方','<h4>表紙を選んで、物語を開こう。</h4><p>本編・番外編・漫画編の表紙を押すと本を開けます。本編と番外編の棚は、左右の矢印やスワイプでめくれます。「番外編」で七冊の一覧も開けます。好きな主人公のⅠからどうぞ。六冊の「完」で、三人が出会う最後の一冊が開きます。</p><p>途中で閉じても、本棚の「つづきから」で最後のページへ戻れます。右上のしおりを押すと、読み返したい場所を別に１か所残せます。</p><p>本棚の「結果を見る」で、第1〜28巻のクリア率と次の目標を確認できます。「すべての結末」を押すと、隠し巻、夜の章、未完や別視点の記録も開きます。各巻の達成率は本編の「完」で計算します。同じ結末は一度だけ数えます。</p><p>隣り合う二冊で「完」を見つけると、前の巻の「巻末の寄り道」に短編が届きます。表紙の封筒が目印です。「結果を見る」で寄り道の記録と、選び方からわかる性格診断も読めます。</p><p>二周目は挿絵の小さな変化や、履歴に灯る光にも注目。第1巻の最初のページや、第3巻の選択画面の「証言」にも、別の物語が隠れています。</p><p>ホームの「漫画編」には『写真にいない私』『ベルと星くず駅』と、続編『ベルと海底郵便局』が並びます。しおりと結末は別々に記録します。赤い吹き出しをタップして、好きなセリフに変えてから先に進みましょう。「分岐帳」では読んだ場面に戻れます。「未選択あり」を押すと、まだ試していないセリフがある場面だけが並びます。点線の言葉を押すと読み方・意味・例文を確認できます。下の「ことば」でそのページの語句をまとめて読めます。ほかの場所を押すと次のページへ。文字が出ている間に押すと全文を表示します。選択肢が出たら、好きな行動を選んでください。</p><p>選択肢は2〜4つ。誰に会ったか、何を手に入れたか、どの結末を見たかで変わります。「未完 / BAD END」でも結末は記録されます。直前の選択からやり直せます。「完 / CLEAR」で、次の巻と、この巻の新しい選択肢が開きます。すべての結末を集める必要はありません。</p><p>一度「完」にたどり着いたら、最初の分岐で「もうひとつの視点」を開いてみてください。名前が二つ出たら、切り替えて読み比べられます。第3巻は証言を突き合わせた先にも別の視点が隠れています。</p><p>名前の横の波形を押すと、そのページの音をもう一度聞けます。前のページの音は「履歴」からどうぞ。夜の章では、二つの波形を見比べて、音の数や間隔も確かめてみてください。設定では音楽と効果音を別々に調節できます。怖い演出が苦手なときは「怖い音」をオフにしてください。音を消しても、文章だけで謎を解けます。</p><p>第2巻からは本編の「完」で、その巻だけの「夜の章」も開きます。怪談や推理が好きなときにどうぞ。記録としおりは本編とは別々です。</p><p>各巻の「完」が25％増えるごとに、人物メモ、秘密の日記、挿絵、後日談が順番に開きます。第1〜28巻で本編の「完」をすべて集めると、最後の棚にもう一冊、特別な物語が現れます。</p><p>各巻の「分岐」から、読んだ選択肢へ戻れます。「既読」は次の未読ページか選択肢まで進みます。記録は本ごとにこのブラウザに自動保存されます。</p><small>キーボード　Enter で次へ、← で前へ、数字か A〜D で選択、Esc でメニュー。音は操作後に流れます。</small>')}
function act(raw){
 if(!window.libraryReady)return;
 if(raw==='retrySave'){if(store.write())toast('読書記録を保存しました');return}
 if(raw==='backup'){store.backup();return}
 if(raw==='overwrite'){saveMark(true);return}
 if(raw==='keepMark'){close();render();return}
 let [a,v,detail,origin]=raw.split(':');let i=Number(v);
 if(a==='sound'||a==='toggle'){opts.sound=!opts.sound;if(opts.sound)awaken();volume();persist();document.querySelectorAll('[data-do="sound"]').forEach(x=>x.outerHTML=soundButton());if(a==='toggle')refreshPreferences();return}
 if(a==='speed'||a==='size'){
   if(a==='speed')opts.instant=v?v==='all':!opts.instant;
   else opts.size=v?(v==='big'?1.16:1):opts.size===1?1.16:1;
   document.documentElement.style.setProperty('--size',opts.size);
   persist();refreshPreferences();return
 }
 if(a==='home'&&mode==='courtyard'&&location.hash==='#extra')history.replaceState(null,'',location.href.split('#')[0]);
 if(a==='manga'){manga.action(v,detail);return}
 if(a==='jumpExtra'){$('#specialIndex')?.scrollIntoView({block:'start'});return}
 if(a==='court'){courtyard.act(v,detail);return}
 if(familySync.action(a)||pictureAlbum.action(a,v,detail,origin)||wordBook.action(a,v,detail))return;
 if(extras.input(a,v))return;
 if(a==='profile'){personality.show(v,detail);return}
 if(a==='returnProfile'){personality.back();return}
 if(a==='listen'){listenTo(v);return}
 if(a==='fear'){setFear(v);return}
 if(a==='visual'){setVisual(v);return}
 if(a==='saveMark')cue('bookmark');
 else if(!['go','auto','back','skip','pick','to','continue','retry','start','investigate','resumeLast'].includes(a))cue('touch');
 if(a==='choose'&&mode!=='shelf'&&opened(i))shelf();
 const fn={mail:()=>afterLetter.read(i,detail),visitNight:()=>{if(opened(i)&&library[i]?.night&&unlocked(library[i])){if(mode!=='shelf')shelf();choose(i);nightMenu()}},release:()=>releaseNotes(v),view:()=>showView(i,Number(detail)),resumeLast,go:advance,back,choose:()=>choose(i),index:list,close,home:shelf,start:()=>jump([book.start]),continue:render,pick:()=>pick(i),retry,skip:fastForward,night:nightMenu,investigate:()=>investigate(v),clues:clueNotes,compact:()=>showMap(compact,chartLog),mapback:()=>showMap(branch,chartLog),saveMark,goMark,album,history:historyPage,branch:()=>showMap(branch),to:()=>resumeBranch(v),endinfo:()=>endInfo(i,Number(detail),origin==='1'),options,help,
 extras:()=>bonusShelf(i,detail,origin),leaf:()=>readLeaf(i,detail,origin,Number(raw.split(':')[4])),results,resultsBack:()=>results(true),
 volume:()=>{if(detail===undefined)resultScroll=$('.scroll').scrollTop;album(i,detail!=='0')},
 auto:()=>{if(auto)stop();else{auto=true;$('#au').innerHTML=icon('stop')+'停止';runAuto()}},
 prev:()=>{pos=pos>0?pos-step():Math.floor((library.length-1)/step())*step();shelf()},next:()=>{pos=pos+step()>=library.length?0:pos+step();shelf()},
 full:async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{}},
 menu:()=>pop(readingBook().title,'<div class="actions">'+btn('close','読書に戻る','primary')+(atNight()?btn('clues','手がかり帳'):'')+btn('saveMark',icon('mark')+' ここにしおりを挟む')+markLink()+btn('branch','分岐チャート')+pictureAlbum.link(library.indexOf(book),'menu')+wordBook.link('menu')+btn(atNight()?'night':'album','結末の記録')+btn('options','設定・遊び方')+btn('home','本棚に戻る')+'</div><small class="savestatus">'+store.label()+'</small>')};fn[a]?.()
}
document.addEventListener('click',e=>{if(!window.libraryReady)return;let b=e.target.closest('[data-do]');if(!b||panel.open&&!panel.contains(b))return;awaken();act(b.dataset.do)});
document.addEventListener('input',changeVolume);
window.addEventListener('resize',bookArt.align);
document.addEventListener('keydown',e=>{
 const term=e.target.closest?.('.inline-term');
 if(term&&['Enter',' '].includes(e.key)){
   e.preventDefault();if(!e.repeat)term.click();return
 }
 if(!window.libraryReady||panel.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(mode==='courtyard'){courtyard.key(e);return}
 if(mode==='manga'){manga.key(e);return}
 if(e.key==='Escape'&&['read','question'].includes(mode)){act('menu');return}
 if(mode==='shelf'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   const extra=e.target.closest?.('.extras.home-tier'),left=e.key==='ArrowLeft';
   const comics=e.target.closest?.('.comics.home-tier');
   if(comics){
     e.preventDefault();
     const items=[...comics.querySelectorAll('.extra-book')],i=items.indexOf(e.target);
     items[(i+items.length+(left?-1:1))%items.length]?.focus({preventScroll:true});return
   }
   if(extra&&courtyard.homeSize()>=courtyard.homeCount)return;
   e.preventDefault();
   const dir=extra?(left?'court:previousShelf':'court:nextShelf'):(left?'prev':'next');
   act(dir);app.querySelector('[data-do="'+dir+'"]')?.focus({preventScroll:true});return
 }
 if(e.key==='ArrowLeft'&&['read','question'].includes(mode)){act('back');return}
 if(mode==='question'&&/^[1-4a-d]$/i.test(e.key))act('pick:'+('1234'.includes(e.key)?+e.key-1:e.key.toLowerCase().charCodeAt(0)-97));
 if(mode==='read'&&(e.key==='ArrowRight'||(['Enter',' '].includes(e.key)&&e.target.tagName!=='BUTTON'))){e.preventDefault();awaken();advance()}
});
$('#dust').innerHTML=Array.from({length:22},(_,i)=>'<i style="left:'+((i*71)%97)+'%;animation-delay:-'+(i*1.34)+'s;animation-duration:'+(9+i%8)+'s"></i>').join('');
let swipe;
app.addEventListener('touchstart',e=>{
 const row=e.target.closest('.home-tier');
 swipe=mode==='shelf'&&row&&!row.classList.contains('comics')&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY,extra:row.classList.contains('extras')}:null
},{passive:true});
function shelfDrag(touch,min){
 if(!swipe||mode!=='shelf'||panel.open)return 0;
 const dx=touch.clientX-swipe.x,dy=touch.clientY-swipe.y;
 return Math.abs(dx)>Math.max(min,Math.abs(dy)*1.65)?dx:0
}
// Claim horizontal drags before momentum scrolling can swallow a subsequent tap.
app.addEventListener('touchmove',e=>{
 if(e.cancelable&&swipe&&shelfDrag(e.touches[0],9))e.preventDefault()
},{passive:false});
app.addEventListener('touchcancel',()=>{swipe=null},{passive:true});
app.addEventListener('touchend',e=>{
 const dx=shelfDrag(e.changedTouches[0],55),extra=swipe?.extra;swipe=null;
 if(!dx)return;
 if(e.cancelable)e.preventDefault();
 if(!extra)act(dx<0?'next':'prev');
 else if(courtyard.homeSize()<courtyard.homeCount)act(dx<0?'court:nextShelf':'court:previousShelf')
},{passive:false});
function launch(){
 const books=[...library,lastBook];
 const ids=['sakura','sea','voices',...Array.from({length:25},(_,i)=>'v'+(i+4)),'lastreader'];
 if(window.loadingTrouble||books.length!==ids.length||books.some((b,i)=>b.id!==ids[i]||!nodes[b.start]||
    !links[i+1]||i>0&&!nodes[b.night?.start]||b.list.some(x=>!ends[x]))||
    wordList.length!==240||Object.keys(pictureNames).length!==70||pictureAlbum.total.length!==180||returnsByEdge.size!==17||
    Object.keys(ends).length!==441||Object.keys(sideStories).length!==45||
    Object.keys(nodes).length!==1258||Object.values(nodes).reduce((sum,n)=>sum+n.pages.length,0)!==4807||
    Object.values(nodes).some(n=>!n.pages.length||n.next.a&&!signals[n.id]))return;
 store.read();revealLastBook();
 const lastRead=library.findIndex(b=>b.id===db.last);
 if(lastRead>0&&opened(lastRead))pos=Math.floor(lastRead/step())*step();
 shelf();
 window.addEventListener('storage',e=>{if(e.key===secret)store.refresh()});
 window.addEventListener('pagehide',manga.pin);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)manga.pin()});
 pictureAlbum.install();
 window.libraryReady=true;
 readingTime.install();readingActivity.install();activitySync();familySync.install();
 const extraLink=()=>{
   if(location.hash==='#extra'&&mode!=='courtyard')courtyard.act('shelf');
   const comic=location.hash.match(/^#manga(?:-(ink|simple|stars|tide))?$/);
   if(comic&&mode!=='manga'){
     if(mode!=='shelf')shelf();
     history.replaceState(null,'',location.href.split('#')[0]);manga.action('open',comic[1]==='stars'?'simple':comic[1])
   }
 };
 window.addEventListener('hashchange',extraLink);extraLink();
 $('#boot').remove()
}
if(!window.loadingTrouble)launch();
