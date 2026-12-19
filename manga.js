// Pages are assembled from individual images. Dialogue and branch state live outside the art.
const manga=(()=>{
 const bubble='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 19l-4 3 1-6a9 9 0 0 1-2-5C2 0 22 0 22 11c0 6-6 10-15 8ZM7 9h10M7 13h7"/></svg>';
 const button=(key,text,cl='',attr='')=>btn('manga:'+key,text,cl,attr);
 function reader(story,style,dir,heading,tag,front,blurb,branches){
 const {scenes,endings,title,art}=story;
 const save=()=>record(story);
 const all=Object.keys(endings),bad=k=>endings[k][0]==='未完';
 const clears=all.filter(k=>!bad(k)),stops=all.filter(bad);
 const count=keys=>keys.filter(k=>save().finished.includes(k)).length;
 const complete=()=>count(clears);
 const progress=()=> '完 '+complete()+'/'+clears.length+'　未完 '+count(stops)+'/'+stops.length;
 const img=k=>'assets/manga/'+dir+'/'+k+'.webp';
 const picture=k=>'<img width="760" height="504" data-frame="'+k+'" src="'+img(k)+'" alt="'+art[k]+'">';
 const stamped=route=>save().read.includes('clear:'+route);
 const both=()=>story.stamps?.every(stamped);
 function hint(){
   if(!story.stamps)return '';
   const marks=story.stamps.map((route,i)=>(stamped(route)?'★ ':'☆ ')+branches[i]);
   const extra=story===tideComic?(station()?'前作の真の結末を読んだので、金魚鉢の場面で青い舟の話も選べます。':'前作の真の結末を読むと、青い舟の話が加わります。'):'';
   return '<div class="comic-stamps">'+marks.join('　')+'<small>'+
     (clears.some(k=>endings[k][0]==='真の結末'&&count([k]))?story.solved:both()?story.clue:'どちらの道でも一度ずつ「完」を迎えると、最後のセリフが増えます。')+'</small>'+(extra?'<small>'+extra+'</small>':'')+'</div>'
 }
 let path=[],selected=0,fromExtra=false,finished=false,observer;
 const page=()=>scenes[path.at(-1)];
 const speaker=s=>s.speaker||story.speaker||'セレナ';
 const station=()=>record(starComic).finished.some(k=>starComic.endings[k]?.[0]==='真の結末');
 const lines=s=>(s.lines||[]).filter(([,,gate])=>{
   if(gate==='both')return both();
   if(gate==='station')return station();
   return !gate||complete()
 });
 const valid=p=>Array.isArray(p)&&p[0]==='start'&&p.length<=Object.keys(scenes).length&&
   p.every((k,i)=>typeof k==='string'&&Object.hasOwn(scenes,k)&&(!i||
     scenes[p[i-1]].next===k||lines(scenes[p[i-1]]).some(l=>l[1]===k)));
 const resume=()=>valid(save().comic?.path);
 const status=()=>resume()?'つづきから':complete()?'完 '+complete()+'/'+clears.length:save().finished.length?'未完':'未読';
 const onCover=()=>status()+(resume()&&complete()?'　完 '+complete()+'/'+clears.length:'');
 const name=()=>title+'　'+onCover();
 function cover(){
   return button('open:'+style,'<div class="cover home-special manga-book '+style+'"><span class="edition-name">'+tag+'</span>'+
     '<span class="print">'+heading+'</span><img src="'+img(front)+'" alt="">'+
     (resume()?'<i class="ribbon"></i>':'')+'<span class="ed">'+onCover()+'</span></div>','extra-book','aria-label="漫画　'+name()+'"')
 }
 function indexRow(){
   return button('open:'+style,bubble+'<img src="'+img(front)+'" alt=""><b>'+title+
     '<small>'+tag+'</small></b><small>'+status()+'</small>','indexrow comic-index')
 }
 function card(){
   return button('open:'+style,picture(front)+'<span><small>'+tag+'</small><strong>'+title+'</strong>'+
     '<span>'+blurb+'</span><b>'+status()+icon('next')+'</b></span>','comic-card '+style)
 }
 // Older saves carry the pages read and the choices taken. Follow only those
 // links, then prefer the reader's actual path at a merge in newer saves.
 function stopsRead(){
   const r=save(),seen=new Set(r.read),paths=new Map(),queue=[['start']];
   if(!seen.has(story.id+':start')&&!r.comic?.path?.length&&!r.finished.length&&!r.read.some(k=>k.startsWith('start>')))return [];
   for(const prefix of queue){
     const id=prefix.at(-1);
     if(paths.has(id))continue;
     const s=scenes[id];
     paths.set(id,prefix);
     if(s.next&&seen.has(story.id+':'+s.next))queue.push([...prefix,s.next]);
     for(const [,dest] of lines(s))if(seen.has(id+'>'+dest))queue.push([...prefix,dest])
   }
   const route=mode==='manga'&&path.length?path:r.comic?.path;
   const entries=[];
   for(const [id,fallback] of paths){
     const s=scenes[id],options=lines(s);
     if(!options.length)continue;
     const used=options.map(([,dest])=>seen.has(id+'>'+dest));
     let trail=r.trails?.[id],here=route?.indexOf(id)??-1;
     if(here>=0)trail=route.slice(0,here+1);
     if(!valid(trail)||trail.at(-1)!==id||!trail.every((k,i)=>!i||
        scenes[trail[i-1]].next===k||seen.has(trail[i-1]+'>'+k)))trail=fallback;
     entries.push({id,trail,s,used,left:used.filter(x=>!x).length})
   }
   return entries
 }
 function journal(only=false){
   const entries=stopsRead(),remaining=entries.filter(x=>x.left);
   if(!entries.length)return;
   const rows=(only?remaining:entries).map(({id,s,used,left,trail})=>{
     const branch=story.scenes.start.lines.findIndex(([,dest])=>dest===trail[1]);
     const badge=branch<0?'はじまり':branches[branch];
     const dots=used.map((chosen,i)=>'<i class="'+(chosen?'tried':'')+'">'+'ＡＢＣＤ'[i]+'</i>').join('');
     return button('jump:'+id,'<img width="90" height="60" loading="lazy" alt="" src="'+img(s.frames.at(-1)[0])+'">'+
      '<span><small>'+badge+'</small><b>'+s.title+'</b><span class="route-letters" aria-hidden="true">'+dots+'</span></span>'+
      '<span class="route-count">'+(left?'残り '+left:'選択済み')+icon('next')+'</span>',
      'route-stop'+(left?' has-new':''),'aria-label="'+badge+'　'+s.title+'　未選択 '+left+'件"')
   }).join('');
   const home=mode!=='manga';
   pop('分岐帳','<div class="route-book"><h3>'+title+'</h3>'+
    '<p>読んだ場面から選び直せます。白い印はまだ選んでいないセリフです。</p>'+
    '<div class="route-filter">'+button('journal','すべて '+entries.length,'','aria-pressed="'+!only+'"')+
      button('untried','未選択あり '+remaining.length,'','aria-pressed="'+only+'"')+'</div>'+
    (rows||'<p class="route-empty">今選べるセリフは、すべて試しました。</p>')+
    button(home?'intro':'closeJournal',home?'作品に戻る':'漫画に戻る','comic-other')+'</div>','court-popup comic-journal')
 }
 function jumpTo(id){
   if(!panel.open||!panel.classList.contains('comic-journal'))return;
   const entry=stopsRead().find(x=>x.id===id);
   if(!entry)return;
   start(false,{path:entry.trail,selected:Math.max(0,entry.used.indexOf(false)),place:'choices'})
 }
 function endingList(){
   const rows=Object.entries(endings).map(([id,[type,name,caption,key]])=>'<li><b>'+type+'</b>'+
      (save().finished.includes(id)?'<details><summary>'+name+'</summary><img width="760" height="504" loading="lazy" data-frame="'+key+'" src="'+img(key)+'" alt="'+art[key]+'"><p>'+caption+'</p></details>':'？？？')+'</li>').join('');
   return '<details class="comic-record"><summary>結末の記録　'+progress()+'</summary><ul>'+rows+'</ul></details>'
 }
 function meter(){
   const percent=Math.floor(complete()*100/clears.length);
   return '<div class="comic-meter"><span>完の達成率</span><progress value="'+complete()+'" max="'+clears.length+'" aria-label="完の達成率"></progress><b>'+percent+'%</b></div>'
 }
 function intro(){
   const mark=resume()?scenes[save().comic.path.at(-1)].title:'';
   pop('漫画編','<article class="comic-intro '+style+'"><h3>'+title+'</h3>'+
    picture(front)+'<p>'+blurb+'</p>'+(mark?'<small class="comic-mark">'+icon('mark')+' しおり　'+mark+'</small>':'<small><b>赤い吹き出し</b>をタップして、セリフを選ぼう。</small>')+'</article>'+
    '<div class="actions">'+(mark?button('resume','つづきから','primary'):'')+button('start','はじめから読む',mark?'':'primary')+'</div>'+
    (stopsRead().length?button('journal',icon('map')+' 分岐帳から選び直す','journal-open'):'')+
    meter()+endingList()+hint()+button('open','漫画を選び直す','comic-other'),'court-popup')
 }
 function start(resuming,jump){
   if(resuming&&!resume())return;
   if(mode!=='manga')fromExtra=mode==='courtyard';
   const old=jump||(resuming?save().comic:null);
   close();stop();stopFoley();courtyard.cancel();setMode('manga');
   document.body.classList.remove('nocturne');
   app.dataset.edition=style;
   document.title=title+'｜放課後文庫';
   path=old?old.path.slice():['start'];selected=old?.selected??0;
   readingActivity.newVisit();paint(false,old&&Object.hasOwn(old,'place')?old.place:(selected?'choices':undefined));
   readingActivity.event('choice',(jump?'分岐帳　':'漫画　')+title)
 }
 function leave(){
   pin();observer?.disconnect();stopFoley();path=[];finished=false;delete app.dataset.edition;
   if(fromExtra)courtyard.act('shelf');else shelf()
 }
 // Store a panel and its relative offset so a font or viewport change doesn't
 // bring the reader to an unrelated line. A choice stays pinned to the bottom.
 let scrollTimer;
 function position(box){
   if(box.scrollTop<2)return null;
   if(box.scrollTop+box.clientHeight>=box.scrollHeight-6)return 'choices';
   const y=box.getBoundingClientRect().top;
   for(const [index,f] of box.querySelectorAll('.comic-cell').entries()){
     const r=f.getBoundingClientRect();
     if(r.bottom>y&&r.height>0)return {frame:f.dataset.art,index,at:Math.round((y-r.top)/r.height*1000)/1000}
   }
   return 'choices'
 }
 function pin(box=app.querySelector('.comic-scroll')){
   clearTimeout(scrollTimer);
   if(!path.length||mode!=='manga')return;
   const mark=save().comic;
   if(finished||!box?.isConnected||!mark||mark.path?.join('/')!==path.join('/'))return;
   const place=position(box);
   if(JSON.stringify(mark.place)!==JSON.stringify(place)){mark.place=place;persist()}
 }
 function restore(box,place){
   if(place==='choices')box.scrollTop=box.scrollHeight;
   else if(place&&Number.isFinite(place.at)){
     const frames=box.querySelectorAll('.comic-cell');
     const f=frames[place.index]?.dataset.art===place.frame?frames[place.index]:[...frames].find(el=>el.dataset.art===place.frame);
     if(f){
       const r=f.getBoundingClientRect();
       box.scrollTop+=r.top-box.getBoundingClientRect().top+r.height*place.at
     }
   }
   box.addEventListener('scroll',()=>{
     clearTimeout(scrollTimer);
     scrollTimer=setTimeout(()=>pin(box),220)
   },{passive:true})
 }
 function remember(place){
   clearTimeout(scrollTimer);
   save().comic={path:finished?[]:path.slice(),selected,place};persist()
 }
 function frame([k,caption,who,line,side='',sfx,sound],i){
   return '<figure class="comic-cell '+side+'" data-art="'+k+'"'+(sound?' data-sound="'+sound+'"':'')+'>'+
    (caption?'<figcaption>'+caption+'</figcaption>':'')+
    button('zoom:'+i,picture(k)+
     (sfx?'<i>'+sfx+'</i>':''),'comic-picture','aria-label="'+art[k]+'　拡大"')+
    (line?'<div class="speech"><small>'+who+'</small><span>'+line+'</span></div>':'')+'</figure>'
 }
 function choiceKey(dest){return path.at(-1)+'>'+dest}
 function chosen(i){return save().read.includes(choiceKey(lines(page())[i][1]))}
 function label(i){
   return speaker(page())+'　'+(i+1)+' / '+lines(page()).length+(chosen(i)?'　選択済み':'')
 }
 function controls(){
   const s=page(),choices=lines(s);
   if(!choices.length)return button('next',(s.end?'結末を見る':'次のページ')+icon('next'),'comic-go');
   return '<section class="comic-select'+(s===scenes.start?' opening':'')+'" aria-label="'+speaker(s)+'のセリフ">'+
    button('cycle','<small>'+label(selected)+'</small><strong aria-live="polite">'+choices[selected][0]+'</strong>','speech change')+
    '<p>吹き出しをタップしてセリフを変える</p><div class="comic-dots">'+
    choices.map(([text],i)=>button('line:'+i,s===scenes.start?'ＡＢ'[i]+'　'+branches[i]:'<em>'+'ＡＢＣＤ'[i]+'</em><span>'+text+'</span>',chosen(i)?'picked':'','aria-label="'+text+(chosen(i)?'　選択済み':'')+'" aria-pressed="'+(selected===i)+'"')).join('')+
    '</div>'+(s===scenes.start?'':button('compare','セリフを見比べる','comic-compare','aria-expanded="false"'))+
    button('next','このセリフで進む'+icon('next'),'comic-go')+'</section>'
 }
 function bar(){
   return '<header class="comic-bar">'+button('exit',icon('back')+(fromExtra?'番外編':'ホーム'))+
    '<h1>'+title+'</h1><div>'+button('journal',icon('map')+'<span>分岐帳</span>','journal-short','aria-label="分岐帳を開く"')+soundButton()+'</div></header>'
 }
 function setLine(n){
   const all=lines(page());if(!all[n])return;
   const box=$('.comic-scroll'),place=position(box);
   selected=n;remember(place);cue('paper');
   const el=$('.comic-select .change');
   el.querySelector('strong').textContent=all[n][0];el.querySelector('small').textContent=label(n);
   app.querySelectorAll('.comic-dots button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
   if(place==='choices')box.scrollTop=box.scrollHeight
 }
 function paint(focusLine=false,place){
   observer?.disconnect();stopFoley();finished=false;
   const s=page();if(!lines(s)[selected])selected=0;
   const readKey=story.id+':'+path.at(-1);
   if(!save().read.includes(readKey))save().read.push(readKey);
   if(s.lines)(save().trails??={})[path.at(-1)]=path.slice();
   if(s.end){const preload=new Image();preload.src=img(endings[s.end][3])}
   remember(focusLine?'choices':place);score(s.mood||'spring');
   app.innerHTML=bar()+'<div class="comic-scroll" tabindex="0"><article class="strip'+(s.mood?' nocturnal':'')+'">'+
    '<header class="strip-heading">'+(path.length>1?button('back',icon('back')+'戻る'):'<span>漫画</span>')+
    '<h2>'+s.title+'</h2><small>'+pad(path.length)+'</small></header>'+
    s.frames.map(frame).join('')+controls()+'</article></div>';
   for(const el of app.querySelectorAll('.strip figcaption,.strip .speech span')){
     const text=el.textContent;el.replaceChildren();wordBook.typeset(el,text,[])
   }
   activitySync();readingActivity.page(story.id+':'+path.join('/'));
   const viewport=$('.comic-scroll');viewport.focus({preventScroll:true});
   restore(viewport,focusLine?'choices':place);
   if('IntersectionObserver' in window){
     observer=new IntersectionObserver(entries=>{
       for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
         observer.unobserve(e.target);
         if(!panel.open)cue(e.target.dataset.sound)
       }
     },{root:viewport,threshold:.3});
     app.querySelectorAll('[data-sound]').forEach(el=>observer.observe(el))
   }
 }
 function finish(){
   const s=page(),id=s.end,[type,name,caption,k]=endings[id];
   observer?.disconnect();finished=true;stopFoley();
   const first=!complete()&&!bad(id),fresh=!save().finished.includes(id);
   if(story.stamps&&!bad(id)&&!stamped(path[1]))save().read.push('clear:'+path[1]);
   if(fresh)save().finished.push(id);
   remember();readingActivity.event(bad(id)?'incomplete':'clear',title+'　'+name);activitySync();
   score(bad(id)?'night':'spring');
   if(fresh)cue(bad(id)?'bad':type==='真の結末'?'lateStar':'ok');
   app.innerHTML=bar()+'<div class="comic-scroll" tabindex="0"><article class="strip comic-end">'+
    '<small>'+(bad(id)?'未完　/　BAD END':type==='真の結末'?'完　/　TRUE END':'完　/　CLEAR')+'</small><h2>'+name+'</h2>'+
    button('zoomEnd',picture(k),'comic-last','aria-label="'+art[k]+'　拡大"')+'<p>'+caption+'</p>'+
    (fresh?'<span class="comic-new">初めて見つけた結末</span>':'')+'<b>'+progress()+'</b>'+meter()+
    (first?'<p>二つの道に新しいセリフが増えました。</p>':'')+hint()+
    button('retry','吹き出しに戻る','comic-go')+button('journal',icon('map')+' 分岐帳を開く','comic-alt')+button('restart','最初から読む','comic-alt')+
    button('exit',fromExtra?'番外編の棚へ':'ホームに戻る','comic-alt')+'</article></div>';
   $('.comic-scroll').focus({preventScroll:true})
 }
 function back(retry=false){
   if(path.length<=1)return;
   let dest=path.pop();
   if(retry)while(path.length>1&&!page().lines)dest=path.pop();
   selected=Math.max(0,lines(page()).findIndex(l=>l[1]===dest));paint(!!page().lines)
 }
 function action(a,v){
   if(a==='journal'||a==='untried'){journal(a==='untried');return}
   if(a==='jump'){jumpTo(v);return}
   if(a==='intro'){intro();return}
   if(a==='closeJournal'){close();return}
   if(a==='start'||a==='resume'){start(a==='resume');return}
   if(mode!=='manga'||!page())return;
   if(a==='exit'){leave();return}
   if(a==='zoomEnd'&&finished){pop('結末の一枚',picture(endings[page().end][3]),'comic-zoom');return}
   if(a==='restart'){path=['start'];selected=0;readingActivity.newVisit();paint();return}
   if(a==='retry'&&finished){back(true);return}
   if(finished)return;
   const s=page(),options=lines(s);
   if(a==='zoom'&&s.frames[+v]){
     const k=s.frames[+v][0];pop('コマを拡大',picture(k),'comic-zoom');return
   }
   if(a==='back')back();
   if(a==='compare'&&options.length){
     const open=$('.comic-dots').classList.toggle('compare'),control=$('.comic-compare');
     control.textContent=open?'一覧を閉じる':'セリフを見比べる';control.setAttribute('aria-expanded',String(open));
     $('.comic-select').scrollIntoView({block:'nearest'});return
   }
   if(a==='cycle'&&options.length)setLine((selected+1)%options.length);
   if(a==='line'){
     setLine(+v);
     if($('.comic-dots')?.classList.contains('compare'))$('.comic-go').scrollIntoView({block:'nearest'})
   }
   if(a==='next'){
     if(s.end){finish();return}
     const pick=options[selected];
     if(pick){
       const k=choiceKey(pick[1]);
       if(!save().read.includes(k))save().read.push(k);
       readingActivity.event('choice',title+'　'+pick[0])
     }
     path.push(pick?pick[1]:s.next);selected=0;paint()
   }
 }
 function key(e){
   if(e.key==='Escape'){leave();return}
   if(e.key==='ArrowLeft'){e.preventDefault();action(finished?'retry':'back');return}
   if(e.key==='ArrowRight'||(e.key==='Enter'&&e.target.classList.contains('comic-scroll'))){
     e.preventDefault();
     const el=$('.comic-scroll');
     if(el.scrollTop+el.clientHeight+1<el.scrollHeight)el.scrollTop+=el.clientHeight*.85;
     else if(!finished)action('next');
     return
   }
   if(/^[1-4a-d]$/i.test(e.key)&&!finished&&page()?.lines){
     action('line',Math.max('1234'.indexOf(e.key),'abcd'.indexOf(e.key.toLowerCase())));
     $('.comic-go').scrollIntoView({block:'nearest'})
   }
 }
 return {cover,indexRow,card,intro,action,key,pin,active:()=>!!path.length&&!finished}
 }
 // Keep the original save under comic-ribbon, including reads made in its former color style.
 const books={
   ink:reader(ribbonComic,'ink','ribbon','写真に<br>いない私','学園ミステリー','camera-club',
    '集合写真から消えた私と、文化祭で消えた巨大な猫パン。セレナのひと言で、追いかける謎が変わります。',['写真の怪談','文化祭の事件']),
   simple:reader(starComic,'simple','stars','ベルと<br>星くず駅','星空ファンタジー','cover',
    '明日、ソルが引っ越す。二人が言いそびれた言葉を拾った子猫のベルは、星の降る駅へ。',['夜行列車','忘れ物係']),
   tide:reader(tideComic,'tide','tide','ベルと<br>海底郵便局','星くず駅・続編','cover',
    '花火大会の前日、明日のベルから貝殻の手紙が届いた。途切れた声の続きを追って、海の底へ、それとも夏祭りへ？',['海底郵便局','夏祭り'])
 };
 const keys=Object.keys(books);
 let current;
 function action(a,v){
   if(a!=='open'){current?.action(a,v);return}
   if(Object.hasOwn(books,v)){
     current=books[v];current.intro();return
   }
   pop('漫画を選ぶ','<div class="comic-choices">'+keys.map(k=>books[k].card()).join('')+'</div>','court-popup')
 }
 const link=cl=>button('open',bubble+'漫画'+(cl.includes('slim')?'':'ストーリー　全'+keys.length+'冊'+icon('next')),cl,'aria-label="漫画ストーリーを選ぶ"');
 const homeTier=()=>tier('comics',bubble+'漫画編',keys.map(k=>books[k].cover()).join(''),0,keys.length,keys.length);
 return {keys,homeTier,pin:()=>current?.pin(),indexRow:()=>keys.map(k=>books[k].indexRow()).join(''),
   link,action,key:e=>current?.key(e),active:()=>current?.active()}
})();
