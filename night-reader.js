// The main story keeps its own page, manual bookmark, chart and completion rate.
function atNight(){return !!book?.night && log===db.books[book.night.id]}
function readingBook(){return atNight()?book.night:book}
function nightLink(b){
 if(!b.night||!unlocked(b))return '';
 const c=b.night,s=tally(c);
 return btn('night','<b>'+icon('moon')+' 夜の章</b> '+c.title+'<small>'+c.genre+'　'+(s.count+s.bad)+' / '+c.list.length+'</small>','nightlink')
}
function nightSummary(b){
 if(!b.night||!unlocked(b))return '';
 const s=tally(b.night);
 return '<span class="nightcount">'+icon('moon')+' 夜の章　完 '+s.count+' / '+s.total+'　未完 '+s.bad+' / '+s.others+'</span>'
}
let chartLog;
function showMap(draw,source=log){
 const previousLog=log,previousState=state;
 chartLog=source;log=source;state=log.save;
 try{draw()}finally{log=previousLog;state=previousState}
}
function resumeBranch(key){
 if(!chartLog?.routes[key])return;
 log=chartLog;const path=log.routes[key];jump(path,nodes[path.at(-1)].pages.length)
}
function nightPlace(pos){
 const n=nodes[pos.path.at(-1)];
 const place=n.pages[pos.p]?.place||n.pages.at(-1).place||n.title;
 return place+'　'+(pos.margin?'13 / 12':pos.p===n.pages.length?'選択へ':pad(pos.p+1)+' / '+pad(n.pages.length))
}
function nightMenu(){
 const c=book?.night;
 if(!c||!unlocked(book))return;
 const r=record(c),s=tally(c);
 const details=c.list.map((id,j)=>{
   const e=ends[id],found=r.finished.includes(id);
   return '<details class="nightrecord"><summary>'+pad(j+1)+'　'+(found?(e.ok?'完':'未完')+'　'+e.title:'？？？　ヒントを見る')+'</summary><p>'+(found?e.quote:e.hint)+'</p></details>'
 }).join('');
 const head='<div class="casehead" style="--scene:url('+asset(c.pic)+')"><small>'+c.genre+'　怖さ '+['','★☆☆','★★☆','★★★'][c.level]+'</small><h3>'+c.title+'</h3><p>'+c.teaser+'</p></div>';
 const actions=(r.save&&!r.save.end?btn('investigate:resume','つづきから　<span>'+nightPlace(r.save)+'</span>','primary'):'')+
 btn('investigate:start','夜の章をはじめから読む',r.save&&!r.save.end?'':'primary')+
 (r.mark?btn('investigate:mark','しおりから　<span>'+nightPlace(r.mark)+'</span>'):'')+
 (Object.keys(r.routes).length?btn('investigate:branch',icon('map')+' 夜の分岐チャート'):'');
 pop('第'+pad(library.indexOf(book)+1)+'巻　夜の章',head+'<div class="actions">'+actions+'</div><div class="rnums nightstats">完 '+s.count+' / '+s.total+'（'+s.pct+'%）<small>未完 '+s.bad+' / '+s.others+'</small></div>'+details+
 '<p class="explain">本編とは別に記録します。夜の章を読まなくても、次の巻やおまけは開きます。</p>'+btn('choose:'+library.indexOf(book),'本編の表紙に戻る','slim'),'extras nightmenu')
}
function investigate(action){
 if(!book?.night||!unlocked(book))return;
 const r=record(book.night);
 if(action==='branch'){
   // Merely looking at the chart must not switch an open story's save.
   showMap(branch,r);
   return
 }
 log=r;state=r.save;
 if(action==='resume'&&state&&!state.end)return render();
 if(action==='mark'&&r.mark)return goMark();
 jump([book.night.start])
}
function cluesHere(){
 return state.path.filter((id,i)=>nodes[id].clue&&(i<state.path.length-1||state.p>=nodes[id].pages.length))
}
function clueButton(){
 return atNight()?btn('clues',icon('mark')+' 手がかり帳　'+cluesHere().length,'caseclues'):''
}
function clueNotes(){
 const items=cluesHere();
 const lines=items.map((id,j)=>'<div class="evidence"><small>'+pad(j+1)+'　'+nodes[id].pages.at(-1).place+'</small><p>'+nodes[id].clue+'</p>'+clueAudio(id)+'</div>').join('');
 pop('手がかり帳　'+items.length+'件','<h3>'+book.night.title+'</h3>'+(lines||'<p>気になる場所を調べると、ここに手がかりが残ります。</p>')+
   '<p class="explain">今の道で確かめたことだけを記録しています。分岐に戻ると、その後の手がかりも巻き戻ります。</p>'+btn('close','調査に戻る','slim'),'extras casefile')
}
function nightEnding(x){
 const c=book.night,e=ends[x];state.end=x;
 latest=!log.finished.includes(x);
 if(latest)log.finished.push(x);
 rememberEnd(x);remember();score(e.ok?'night':'dark');cue(e.ok?'ok':'bad');
 const done=tally(c);
 app.innerHTML='<section class="final '+(e.ok?'happy':'bad')+'"><div class="ename">夜の章　'+c.title+'　／　結末 '+pad(c.list.indexOf(x)+1)+'</div><div class="sign">'+(e.ok?'完':'未完')+'</div><strong>─　'+(e.kind==='true'?'TRUE END':e.ok?'CLEAR':'BAD END')+'　─</strong><h2>'+e.title+'</h2><p>'+e.quote+'</p><div class="feedback">夜の章　完 '+done.count+' / '+done.total+'　未完 '+done.bad+' / '+done.others+'</div><nav class="actions">'+btn('retry','直前の選択からやり直す','primary')+btn('investigate:start','夜の章をもう一度読む')+btn('night','夜の章の結末とヒント')+personality.link('run')+'<div class="sub">'+btn('branch','分岐')+btn('clues','手がかり帳')+btn('home','本棚へ')+'</div></nav></section>'
}
