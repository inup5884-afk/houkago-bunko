// Pages are assembled from individual images. Dialogue and branch state live outside the art.
const manga=(()=>{
 const story=ribbonComic,{scenes,endings,title,art}=story;
 const save=()=>record(story);
 const all=Object.keys(endings),bad=k=>endings[k][0]==='未完';
 const clears=all.filter(k=>!bad(k)),stops=all.filter(bad);
 const count=keys=>keys.filter(k=>save().finished.includes(k)).length;
 const complete=()=>count(clears);
 const progress=()=> '完 '+complete()+'/'+clears.length+'　未完 '+count(stops)+'/'+stops.length;
 const img=k=>'assets/manga/ribbon/'+k+'.webp';
 const bubble='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 19l-4 3 1-6a9 9 0 0 1-2-5C2 0 22 0 22 11c0 6-6 10-15 8ZM7 9h10M7 13h7"/></svg>';
 const button=(key,text,cl='',attr='')=>btn('manga:'+key,text,cl,attr);
 let path=[],selected=0,fromExtra=false,finished=false,observer;
 const page=()=>scenes[path.at(-1)];
 const speaker=s=>s.speaker||'セレナ';
 const lines=s=>(s.lines||[]).filter(l=>!l[2]||complete());
 const valid=p=>Array.isArray(p)&&p[0]==='start'&&p.length<=Object.keys(scenes).length&&
   p.every((k,i)=>typeof k==='string'&&Object.hasOwn(scenes,k)&&(!i||
     scenes[p[i-1]].next===k||lines(scenes[p[i-1]]).some(l=>l[1]===k)));
 const resume=()=>valid(save().comic?.path);
 const status=()=>resume()?'つづきから':complete()?'完 '+complete()+'/'+clears.length:save().finished.length?'未完':'読み切り';
 const link=cl=>button('open',bubble+'漫画'+(cl.includes('slim')?'':'　'+title+'　'+status()+icon('next')),cl,'aria-label="漫画ストーリー　'+title+'"');
 function cover(){
   return button('open','<div class="cover home-special manga-book"><span class="edition-name">漫画ストーリー</span>'+
     '<span class="print">写真に<br>いない私</span><img src="'+img('camera-club')+'" alt="">'+
     (resume()?'<i class="ribbon"></i>':'')+'<span class="ed">'+status()+'</span></div>','extra-book','aria-label="漫画　'+title+'　'+status()+'"')
 }
 function indexRow(){
   return button('open','<small>01</small><img src="'+img('camera-club')+'" alt=""><b>'+title+'</b><small>'+status()+'</small>','indexrow')
 }
 function intro(){
   const rows=Object.entries(endings).map(([id,[type,name]])=>'<li><b>'+type+'</b>'+(save().finished.includes(id)?name:'？？？')+'</li>').join('');
   pop('漫画ストーリー','<article class="comic-intro"><img width="760" height="504" src="'+img('camera-club')+'" alt="'+art['camera-club']+'">'+
    '<h3>'+title+'</h3><p>私だけが消える集合写真の怪談。文化祭で巨大な猫パンが消える取材騒動。最初のひと言で、どちらかの物語が始まります。</p>'+
    '<p><b>赤い吹き出し</b>を押して、セレナのセリフを変えてみよう。選んだ言葉で次のコマが変わるよ。</p></article>'+
    '<div class="actions">'+(resume()?button('resume','つづきから','primary'):'')+button('start','はじめから読む',resume()?'':'primary')+'</div>'+
    '<details class="comic-record"><summary>結末の記録　'+progress()+'</summary><ul>'+rows+'</ul></details>','court-popup')
 }
 function start(resuming){
   if(resuming&&!resume())return;
   fromExtra=mode==='courtyard';
   const old=resuming?save().comic:null;
   close();stop();stopFoley();courtyard.cancel();setMode('manga');
   document.body.classList.remove('nocturne');
   document.title=title+'｜放課後文庫・漫画';
   path=old?old.path.slice():['start'];selected=old?.selected??0;
   readingActivity.newVisit();paint();
   readingActivity.event('choice','漫画　'+title)
 }
 function leave(){
   observer?.disconnect();stopFoley();path=[];finished=false;
   if(fromExtra)courtyard.act('shelf');else shelf()
 }
 function remember(){
   save().comic={path:finished?[]:path.slice(),selected};persist()
 }
 function frame([k,caption,who,line,side='',sfx,sound],i){
   return '<figure class="comic-cell '+side+'" data-art="'+k+'"'+(sound?' data-sound="'+sound+'"':'')+'>'+
    (caption?'<figcaption>'+caption+'</figcaption>':'')+
    button('zoom:'+i,'<img width="760" height="504" src="'+img(k)+'" alt="'+art[k]+'">'+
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
    choices.map(([text],i)=>button('line:'+i,s===scenes.start?['Ａ　写真の怪談','Ｂ　文化祭の事件'][i]:'ＡＢＣＤ'[i],chosen(i)?'picked':'','aria-label="'+text+(chosen(i)?'　選択済み':'')+'" aria-pressed="'+(selected===i)+'"')).join('')+
    '</div>'+button('next','このセリフで進む'+icon('next'),'comic-go')+'</section>'
 }
 function bar(){
   return '<header class="comic-bar">'+button('exit',icon('back')+(fromExtra?'番外編':'ホーム'))+
    '<h1>'+title+'</h1>'+soundButton()+'</header>'
 }
 function setLine(n){
   const all=lines(page());if(!all[n])return;
   selected=n;remember();cue('paper');
   const el=$('.comic-select .change');
   el.querySelector('strong').textContent=all[n][0];el.querySelector('small').textContent=label(n);
   app.querySelectorAll('.comic-dots button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
 }
 function paint(focusLine=false){
   observer?.disconnect();stopFoley();finished=false;
   const s=page();if(!lines(s)[selected])selected=0;
   remember();score(s.mood||'spring');
   app.innerHTML=bar()+'<div class="comic-scroll" tabindex="0"><article class="strip'+(s.mood?' nocturnal':'')+'">'+
    '<header class="strip-heading">'+(path.length>1?button('back',icon('back')+'戻る'):'<span>漫画</span>')+
    '<h2>'+s.title+'</h2><small>'+pad(path.length)+'</small></header>'+
    s.frames.map(frame).join('')+controls()+'</article></div>';
   for(const el of app.querySelectorAll('.strip figcaption,.strip .speech span')){
     const text=el.textContent;el.replaceChildren();wordBook.typeset(el,text,[])
   }
   activitySync();readingActivity.page('manga:'+path.join('/'));
   const viewport=$('.comic-scroll');viewport.focus({preventScroll:true});
   if(focusLine)viewport.scrollTop=viewport.scrollHeight;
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
   const s=page(),id=s.end,[type,name,caption]=endings[id],k=s.frames.at(-1)[0];
   observer?.disconnect();finished=true;stopFoley();
   const first=!complete()&&!bad(id);
   if(!save().finished.includes(id))save().finished.push(id);
   remember();readingActivity.event(bad(id)?'incomplete':'clear',title+'　'+name);activitySync();
   app.innerHTML=bar()+'<div class="comic-scroll" tabindex="0"><article class="strip comic-end">'+
    '<small>'+(bad(id)?'未完　/　BAD END':id==='spring'?'完　/　TRUE END':'完　/　CLEAR')+'</small><h2>'+name+'</h2>'+
    '<img src="'+img(k)+'" alt="'+art[k]+'"><p>'+caption+'</p>'+
    '<b>'+progress()+'</b>'+
    (first?'<p>どちらの物語にも、新しいセリフが増えました。</p>':'')+
    button('retry','吹き出しに戻る','comic-go')+button('restart','最初から読む','comic-alt')+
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
   if(a==='open'){intro();return}
   if(a==='start'||a==='resume'){start(a==='resume');return}
   if(mode!=='manga'||!page())return;
   if(a==='exit'){leave();return}
   if(a==='restart'){path=['start'];selected=0;readingActivity.newVisit();paint();return}
   if(a==='retry'&&finished){back(true);return}
   if(finished)return;
   const s=page(),options=lines(s);
   if(a==='zoom'&&s.frames[+v]){
     const k=s.frames[+v][0];pop('コマを拡大','<img width="760" height="504" src="'+img(k)+'" alt="'+art[k]+'">','comic-zoom');return
   }
   if(a==='back')back();
   if(a==='cycle'&&options.length)setLine((selected+1)%options.length);
   if(a==='line')setLine(+v);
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
 return {cover,indexRow,link,action,key,active:()=>!!path.length&&!finished}
})();
