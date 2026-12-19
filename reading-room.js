// Store the path, including non-interactive scenes. A rewind needs the exact
// decisions that led here, even when two paths currently show the same choices.
function rememberBranch(path){
 const id=path.at(-1);
 let key=id,i=1;
 while(log.routes[key]&&log.routes[key].join('/')!==path.join('/'))key=id+'~'+(++i);
 log.routes[key]=path.slice();
 return key
}

function lastPageRead(){
 const i=library.findIndex(b=>b.id===db.last);
 if(i<0||!opened(i))return;
 const b=library[i],night=!!(db.lastNight&&b.night&&unlocked(b));
 const r=record(night?b.night:b),save=r.save;
 if(save&&!save.end&&nodes[save.path?.at(-1)])return {b,i,r,night,save}
}
function resumeLast(){
 const recent=lastPageRead();
 if(!recent)return;
 book=recent.b;log=recent.r;state=recent.save;
 pos=Math.floor(recent.i/step())*step();
 document.documentElement.style.setProperty('--accent',book.color);
 render()
}
function shelfIntro(){
 const recent=lastPageRead();
 if(!recent)return '<p>読みたい本を選んでください</p>';
 const {i,night,b}=recent;
 const label='第'+pad(i+1)+'巻'+(night?'　夜の章':'');
 return btn('resumeLast',icon(night?'moon':'mark')+'<span>'+label+'</span>つづきから'+icon('next'),'resume','aria-label="'+label+'　'+b.title+'のつづきから"')
}
function shelfPosition(start,total,capacity){
 const size=Math.ceil(total/capacity),current=Math.floor(start/capacity);
 return '<div class="shelfposition" aria-live="polite" aria-label="全'+size+'棚の'+(current+1)+'棚目">'+
   pad(current+1)+'<span>'+Array.from({length:size},(_,i)=>'<i'+(i===current?' class="active"':'')+'></i>').join('')+'</span>'+pad(size)+'</div>'
}
// A side of the same moment, independent of the reader's path and ending count.
function currentViews(){
 if(mode!=='question'||atNight()||!unlocked(book))return [];
 return viewpoints[currentNode().id]||[]
}
function viewKey(i){return currentNode().id+'#'+i}
function viewLink(){
 const views=currentViews();
 if(!views.length)return '';
 const next=views.findIndex((_,i)=>!log.views?.includes(viewKey(i)));
 return btn('view:'+Math.max(next,0)+':0',icon('book')+' もうひとつの視点 <b>'+views.map(x=>x.name).join('・')+'</b>'+
   (next<0?'<small>既読</small>':icon('next')),'viewlink')
}
function showView(i,side){
 const views=currentViews(),v=views[i];
 if(!v||![0,1].includes(side))return;
 if(side&&!log.views?.includes(viewKey(i))){
   (log.views??=[]).push(viewKey(i));persist()
 }
 const tabs=views.length>1?'<div class="viewtabs">'+views.map((x,j)=>
   btn('view:'+j+':0',x.name+(log.views?.includes(viewKey(j))?' <small>既読</small>':''),'','aria-pressed="'+(i===j)+'"')).join('')+'</div>':'';
 const heading='<div class="viewart" style="--photo:url('+asset(v.pic)+')"><small>'+v.name+'の視点　'+(side+1)+' / 2</small><h3>'+v.title+'</h3></div>';
 const text='<article class="viewtext"><div class="echoquote">「'+v.echo+'」</div>'+
    (side?v.last:v.first).split('~').map(t=>'<p>'+t+'</p>').join('')+'</article>';
 const buttons=side?btn('view:'+i+':0',icon('back')+' 前へ')+btn('close','選択に戻る','primary'):
   btn('close','選択に戻る')+btn('view:'+i+':1',v.action+' '+icon('next'),'primary');
 pop('もうひとつの視点',tabs+heading+text+'<nav class="actions viewnav">'+buttons+'</nav>','viewpage'+(side?' secondpage':''));readingActivity.page('view:'+viewKey(i)+':'+side)
}
function choiceRow(a,i,id){
 const used=log.visited.includes(id+'-'+a.to);
 const label=used?'選択済':a.gate?(a.gate.feel?'気持ち':a.gate.have?'条件':'新着'):a.fresh||a.legacy?'追加':'';
 return btn('pick:'+i,'<i>'+String.fromCharCode(65+i)+'</i><span>'+a.label+'</span><em>'+label+'</em>',used?'picked':label?'new':'')
}
function bookmarkButton(){
 const on=log.mark&&log.mark.margin===state.margin&&log.mark.p===state.p&&log.mark.path.join('/')===state.path.join('/');
 return btn('saveMark',icon('mark'),'round markhere','aria-pressed="'+!!on+'" title="ここにしおりを挟む" aria-label="ここにしおりを挟む"')
}
function catalogRow(b,i){
 const ready=opened(i),s=tally(b);
 const progress=!ready?icon('lock'):s.count?'完 '+s.pct+'%':record(b).save?'読書中':'未読';
 return btn('choose:'+i,'<small>'+pad(i+1)+'</small><img loading="lazy" alt="" src="'+asset(b.cover)+'">'+
  '<b>'+b.title+'</b><small>'+progress+'</small>','indexrow'+(ready?'':' sealed'))
}

const rewardNames=['人物メモ','秘密の日記','挿絵の画廊','特別な後日談'];
function rewardCount(b){
 const {count,total}=tally(b);
 return Math.floor(4*count/total)
}
function extrasLink(i,back='book',result=0){
 const b=library[i],k=rewardCount(b);
 return btn('extras:'+i+':'+back+':'+result,icon('mark')+' 巻末のおまけ　'+k+' / 4','bonuslink')
}
function bonusShelf(i,back,result){
 const b=library[i];if(!b||!opened(i))return;
 const k=rewardCount(b),from=i+':'+back+':'+result;
 const info=keepsakes[i];
 const titles=[info[0],info[2]+'の手帳',b.tag,info[5]];
 const rows=rewardNames.map((label,j)=>{
   const ready=j<k,goal=Math.ceil(tally(b).total*(j+1)/4);
   return btn('leaf:'+from+':'+j,'<small>'+25*(j+1)+'%</small><span>'+label+'<small>'+(ready?titles[j]:'「完」をあと'+(goal-tally(b).count)+'種類')+'</small>'+icon(ready?'next':'lock'),'reward',ready?'':'disabled')
 }).join('');
 const dest=back==='album'?'volume:'+i+':'+result:back==='book'?'choose:'+i:'close';
 pop('第'+pad(i+1)+'巻　巻末のおまけ','<div class="bonushead">'+b.title+'<small>'+progressLine(b)+'</small></div>'+rows+
    '<p class="explain">「完」をすべて集めると金の装丁に。未完もすべて読むと表紙に星が灯ります。</p>'+btn(dest,icon('back')+' 戻る','slim'),'extras')
}
function gallery(b,i){
 if(b===lastBook)return ['shelf','letter','class','alone','library','walk'];
 return [['cover','letter','court','library','friend','walk','promise'],['wash','cafe2','girls','braid','sea','station','rain'],['booth','lemon','witness','mic','chair','window','exit']][i]||
    [b.cover,'art'+(i+1),'memory'+(i+1),({5:'jewel',6:'paper',12:'anime',25:'manga'})[i]].filter(Boolean)
}
function readLeaf(i,back,result,j){
 const b=library[i];if(!b||!opened(i)||!(j>=0&&j<rewardCount(b)))return;
 const entry=keepsakes[i],by=[b.name,entry[2],b.title,'もうひとつの未来'][j];
 const title=[entry[0],entry[3],b.tag,entry[5]][j],txt=[entry[1],entry[4],'',entry[6]][j];
 const pics=gallery(b,i);
 const images=j===2?pics.map(k=>'<img alt="第'+(i+1)+'巻の挿絵" loading="lazy" src="'+asset(k)+'">').join(''):'';
 const words='<article class="leafpage"><small>'+by+'</small><h3>'+title+'</h3>'+txt.split('~').map(s=>'<p>'+s+'</p>').join('')+'<footer>✦　放課後文庫　'+pad(i+1)+'　✦</footer></article>';
 pop(rewardNames[j],(images||words)+btn('extras:'+i+':'+back+':'+result,icon('back')+' おまけに戻る','slim'),'leafview')
}
function polish(b){
 const s=tally(b);
 return s.count===s.total?s.bad===s.others?' gilt starry':' gilt':''
}
function choicesNote(path){
 const score=feelings(path);
 const note=score['勇気']>=2?'言いづらいことにも、自分から一歩踏み出した。':score['思いやり']>=2?'相手が言い終わるまで、立ち止まって耳を傾けた。':score['勇気']&&score['思いやり']?'自分から動くときと、相手を待つときがあった。':'';
 return note?'<p class="traceNote">'+note+'</p>':''
}
function bonusNotice(i,old){
 const k=rewardCount(book);
 if(!k)return '';
 return btn('extras:'+i+':end:0',icon('mark')+(k>old?' 解放　'+rewardNames[k-1]:' 巻末のおまけ　'+k+' / 4')+icon('next'),'rewardnote')
}
function saveBranch(){
 for(let i=0;i<state.path.length;i++)
   if(nodes[state.path[i]].next?.a)rememberBranch(state.path.slice(0,i+1))
}
function rememberEnd(id){
 saveBranch();
 const trail=state.path.join('/');
 (log.trails??={})[trail]=id
}
function chartRow(key,path){
 const n=nodes[path.at(-1)],choices=available(n,path);
 const picked=choices.filter(a=>log.visited.includes(n.id+'-'+a.to)).length;
 const here=path.every((x,i)=>x===state?.path[i])&&state.path.slice(path.length).every(x=>!nodes[x].next?.a);
 return btn('to:'+key,'<span><small>'+(atNight()?n.pages.at(-1).place:n.title)+(here?'　◆ ここまで':'')+'</small>'+n.next.q+'</span><small>'+picked+' / '+choices.length+' '+icon('next')+'</small>','jumpnode'+(here?' current':''))+
   (n.id==='kanon'&&choices.length<4&&extras.allowed('sleeve')?btn('side:sleeve',sleeveTitle(),'sleevebranch'):'')
}
function branch(){
 const paths=Object.entries(log.routes);
 const at=new Map(paths.map(([k,p])=>[p.join('/'),k]));
 const branches=new Map(),roots=[];
 function link(path,key,end){
   for(let i=path.length-2;i>=0;i--){
     const k=at.get(path.slice(0,i+1).join('/'));
     if(!k)continue;
     if(!branches.has(k))branches.set(k,new Map());
     branches.get(k).set(path[i+1],{key,end});return
   }
   if(key)roots.push(key)
 }
 paths.forEach(([k,p])=>link(p,k));
 for(const [p,end] of Object.entries(log.trails||{}))link(p.split('/'),null,end);
 function draw(key,depth){
   const path=log.routes[key],n=nodes[path.at(-1)],kids=branches.get(key)||new Map();
   const options=available(n,path).slice();
   // A pre-update save might have taken a route that has since gained an interlude.
   for(const id of kids.keys())if(!options.some(a=>a.to===id)){
     const old=n.next.a.find(a=>a.legacy===id);
     options.push({label:old?old.label+'（以前の記録）':'以前の記録',to:id});
   }
   const rows=options.map(a=>{
     const link=kids.get(a.to),e=ends[link?.end];
     const tried=link||log.visited.includes(n.id+'-'+a.to);
     const edge=tried?a.label:'？？？';
     const tail=e?'<span class="leaf '+(e.ok?'':'unfinished')+'">'+(e.ok?'完':'未完')+' '+pad(readingBook().list.indexOf(e.n)+1)+'　'+e.title+'</span>':
       link?'':tried?'選択済':a.gate?'解放済・未選択':'未選択';
     return '<li>'+btn('to:'+key,'<span>'+edge+'</span>'+(tail?'<small>'+tail+'</small>':''),'edge'+(tried?'':' fog'))+
       (link?.key?draw(link.key,depth+1):'')+'</li>'
   }).join('');
   return chartRow(key,path)+'<ul class="twigs'+(depth>=3?' deep':'')+'">'+rows+'</ul>'
 }
 const tools='<div class="maptools"><small>分岐を押すと、その選択からやり直せます。</small>'+btn('compact',icon('list')+' 一覧','slim')+'</div>';
 pop('分岐チャート',tools+(roots.map(key=>draw(key,0)).join('')||'<p>最初の選択から、この本の地図が広がります。</p>'),'treemap');
 panel.querySelector('.current')?.scrollIntoView({block:'nearest'})
}
function compact(){
 const rows=Object.entries(log.routes).map(([k,path])=>{
   const n=nodes[path.at(-1)];
   const trace=path.slice(0,-1).flatMap((id,j)=>nodes[id].next?.a?.find(a=>a.to===path[j+1]||a.legacy===path[j+1])?.label||[]);
   return '<div class="branchitem">'+chartRow(k,path)+'<small>'+(reason(n,path)||trace.slice(-2).join('　→　'))+'</small></div>'
 });
 pop('分岐一覧',btn('mapback',icon('map')+' チャート','slim')+rows.join(''),'treemap')
}
let shownMark;
function saveMark(overwrite=false){
 stop();
 const remote=store.otherMark(log);
 if(!overwrite&&(remote||shownMark!==JSON.stringify(log.mark))&&(log.mark||remote)){
   store.refresh();
   return pop('しおりが更新されています','<p>別のタブで「'+nodes[(remote||log.mark).path.at(-1)].title+'」にしおりを挟みました。どちらを残しますか？</p><div class="actions">'+btn('keepMark','別のタブのしおりを残す','primary')+btn('overwrite','今のページに挟み直す')+'</div>')
 }
 const old=log.mark;
 log.mark=stamp({path:[...state.path],p:state.p});
 if(state.margin)log.mark.margin=state.margin;
 if(state.thirteenth)log.mark.thirteenth=state.thirteenth;
 if(!persist()){
   log.mark=old;close();toast('しおりは保存できませんでした');return
 }
 shownMark=JSON.stringify(log.mark);
 close();if($('.markhere'))$('.markhere').outerHTML=bookmarkButton();
 toast('「'+currentNode().title+'」にしおりを挟みました')
}
function goMark(){if(log.mark)jump(log.mark.path,log.mark.p,log.mark.margin,log.mark.thirteenth)}
function markLink(){
 return log.mark?btn('goMark',icon('mark')+' しおりから　<span>'+nodes[log.mark.path.at(-1)].title+'</span>'):''
}
// A former question page can share its number with newly appended prose.
function pageKey(n,i){return n.pages[i]?.uid||n.id+':'+(n.pages[i]?.deep?'deep:':n.pages[i]?.added?'added:':'')+i}
function fastForward(){
 stop();finishText();
 while(true){
   const n=currentNode();
   if(state.p+1<n.pages.length){
     if(!log.read.includes(pageKey(n,state.p+1)))break;
     state.p++;
   }else if(typeof n.next==='string'&&log.read.includes(pageKey(routeScene([...state.path,n.next]),0))){
     state.path.push(n.next);state.p=0
   }else break
 }
 advance()
}
