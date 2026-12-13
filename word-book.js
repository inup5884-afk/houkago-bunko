// The word book is derived from the reading log. It needs no separate save
// and cannot change which answers, endings or volumes become available.
const wordBook=(()=>{
 const tagged=new WeakMap(),index=new Map();
 for(const n of [...Object.values(nodes),...returnsByEdge.values()]){
   n.pages.forEach((p,j)=>{
     if(!tagged.has(p)){
       const list=wordList.filter(w=>w.word==='一文'?/一文(?!字)/.test(p.line):p.line.includes(w.form));
       tagged.set(p,list)
     }
     const list=tagged.get(p);
     if(list.length)index.set(pageKey(n,j),list)
   })
 }
 const onPage=p=>tagged.get(p)||[];
 function learned(){
   const set=new Set();
   for(const r of Object.values(db.books))for(const key of r.read||[]){
     const terms=index.get(key);if(terms)for(const w of terms)set.add(w)
   }
   return [...set].sort((a,b)=>a.kana.localeCompare(b.kana,'ja'))
 }
 const sign='<span class="wordicon" aria-hidden="true">あ</span>';
 function cue(p){
   if(!onPage(p).length)return '';
   return btn('vocab',sign+'ことば','wordcue','aria-label="このページのことばの読み方と意味"')
 }
 function link(src){
   const n=learned().length;
   return btn('words:'+src,sign+'ことば帳'+(src==='results'?'<b>'+n+' / '+wordList.length+' 語</b>'+icon('next'):'　'+n+' 語'),src==='results'?'allprints wordlink':'wordlink')
 }
 function lesson(w){
   return '<article class="lesson"><h3>'+w.word+'<small>'+w.kana+'</small></h3><p>'+w.meaning+'</p>'+
     '<blockquote>'+w.example.replace(w.example.includes(w.word)?w.word:w.form,match=>'<strong>'+match+'</strong>')+'</blockquote>'+
     (w.note?'<p class="usagenote">'+w.note+'</p>':'')+'</article>'
 }
 function page(){
   if(mode!=='read')return;
   const rows=onPage(here());if(!rows.length)return;
   studyVolume=book?library.indexOf(book)+1:0;
   pop('このページのことば',rows.map(lesson).join('')+
     '<div class="actions">'+btn('close','本文に戻る','primary')+link('page')+'</div>','wordview');
   for(const w of rows)readingActivity.event('word',w.word)
 }
 let lastY=0,studyVolume=0;
 function list(src,restore=false){
   studyVolume=src==='results'?0:(book?library.indexOf(book)+1:0);
   const words=learned();
   const back=src==='page'?'vocab':src==='menu'?'menu':'results';
   const label=src==='page'?'本文のことば':src==='menu'?'メニュー':'結果';
   pop('ことば帳','<div class="platehead">'+btn(back,icon('back')+label,'slim')+'<span>'+words.length+' / '+wordList.length+' 語</span></div>'+
     (words.length?'<p>読んだページのことばが、五十音順に並びます。</p>'+
       btn('practice:'+src,'意味から選ぶ　'+Math.min(words.length,3)+'問に挑戦'+icon('next'),'trywords')+
       words.map(w=>btn('term:'+w.i+':'+src,'<b>'+w.word+'</b><small>'+w.kana+'</small>'+icon('next'),'wordrow')).join(''):
       '<p>本文に「ことば」が出たら、押してみてね。読み進めると、ここに言葉が集まります。</p>'),'wordview');
   if(restore)panel.querySelector('.scroll').scrollTop=lastY
 }
 const backTo=src=>btn('words:'+src+':back',icon('back')+'ことば帳に戻る','slim');
 function term(i,src){
   const w=wordList[i];if(!learned().includes(w))return;
   lastY=panel.querySelector('.scroll').scrollTop;
   pop('ことば帳',lesson(w)+backTo(src),'wordview');
   readingActivity.event('word',w.word)
 }
 function mix(items){
   const a=items.slice();
   for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}
   return a
 }
 let session=null;
 function start(src){
   const pool=learned();if(!pool.length)return;
   studyVolume=src==='results'?0:(book?library.indexOf(book)+1:0);
   lastY=0;
   session={src,pool,questions:mix(pool).slice(0,3),at:0,correct:0};
   ask()
 }
 function ask(){
   const {src,pool,questions,at}=session,w=questions[at];
   if(!w){
     pop('ことばの復習','<h3>'+questions.length+'問中、'+session.correct+'問正解</h3>'+
       questions.map(lesson).join('')+'<div class="actions">'+btn('practice:'+src,'もう一度やってみる','primary')+backTo(src)+'</div>','wordview');
     return
   }
   const others=mix((pool.length>=3?pool:wordList).filter(k=>k!==w)).slice(0,2);
   session.options=mix([w,...others]);
   pop('ことばの復習　'+(at+1)+' / '+questions.length,'<small>この意味に合う言葉は？</small><p class="cluedef">'+w.meaning+'</p><div class="actions">'+
      session.options.map(k=>btn('wordAnswer:'+k.i,k.word)).join('')+'</div>'+backTo(src),'wordview')
 }
 function answer(i){
   if(!session?.options?.includes(wordList[i]))return;
   const {src,questions,at}=session,w=questions[at],ok=w.i===i;
   readingActivity.event(ok?'right':'wrong',w.word);
   session.options=null;
   if(ok)session.correct++;
   session.at++;
   pop(ok?'正解！':'答えは「'+w.word+'」',lesson(w)+
     (ok?'':'<p class="usagenote">選んだ「'+wordList[i].word+'」は、'+wordList[i].meaning+'</p>')+
     '<div class="actions">'+btn('nextword',session.at<questions.length?'次の問題':'おさらいを見る','primary')+backTo(src)+'</div>','wordview')
 }
 function action(a,v,d){
   switch(a){
     case 'vocab':page();break;
     case 'words':list(v,d==='back');break;
     case 'term':term(+v,d);break;
     case 'practice':start(v);break;
     case 'wordAnswer':answer(+v);break;
     case 'nextword':if(session)ask();break;
     default:return false
   }
   return true
 }
 return {onPage,learned,cue,link,action,activityVolume:()=>studyVolume}
})();
