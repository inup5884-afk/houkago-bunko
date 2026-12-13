// Extra stories live in a separate reader. No borrowed scene IDs or ending
// numbers are written to the main save. Visits, choices and stamps belong to
// the receiving volume, even when the entry point is in its night chapter.
const extras=(()=>{
 const vol=i=>library[i-1],bookNo=()=>library.indexOf(book)+1;
 const rFor=i=>db.books[vol(i)?.id];
 const cleared=i=>!!vol(i)&&tally(vol(i)).count>0;
 const linked=i=>cleared(i)&&cleared(i===29?1:i+1);
 const read=(r,id,j)=>!!r?.read?.includes(pageKey(nodes[id],j));
 const found=k=>rFor(sideStories[k]?.v)?.sideSeen?.[k]||[];
 function source(k){
   const b=vol(sideStories[k]?.v);return k==='page2'||k.startsWith('h')?b?.night:b
 }
 const revealed=k=>db.books[source(k)?.id]?.discovered?.includes(k);
 const mark=k=>{
   const r=record(source(k));
   if(!(r.discovered??=[]).includes(k))r.discovered.push(k)
 };
 function witnesses(){
   const r=rFor(3),both=read(r,'both',5);
   return [both||read(r,'seri',4),both||read(r,'kasumi',5)]
 }
 function allowed(k){
   const item=sideStories[k];if(!item||!vol(item.v)||!opened(item.v-1))return false;
   if(k.startsWith('link'))return linked(item.v);
   if(k==='again'||k==='quiet')return cleared(1);
   if(k==='sleeve')return read(rFor(2),'kanon',5);
   if(k==='lamp')return witnesses().every(Boolean);
   if(k.startsWith('h'))return revealed(k)||k===intruder()?.key;
   return revealed(k)
 }
 function option(k,i){
   const a=sideStories[k]?.choices[i];
   return a?{name:a[1],code:a[0]}:null
 }
 function indexButton(v){
   const relevant=Object.values(sideStories).filter(s=>s.v===v&&allowed(s.key));
   if(!relevant.length&&v!==3&&!cleared(v))return '';
   const fresh=relevant.filter(s=>!found(s.key).length).length;
   const label=linked(v)&&!found(links[v].key).length?'本の間に短編が届きました':fresh?'新しい寄り道　'+fresh+'編':'見つけた物語と手がかり';
   return btn('sideindex:'+v,icon('book')+'<span>巻末の寄り道<small>'+label+'</small></span>'+icon('next'),'bonusbtn'+(fresh?' fresh':''))
 }
 function hint(k){
   if(k.startsWith('link'))return k==='link29'?'この巻と、最初の巻で「完」を一つずつ。':'この巻と、次の巻で「完」を一つずつ。';
   if(k.startsWith('h'))return '夜の章で「履歴」に小さな光がついたら、最後の行を確認。';
   return ({
     lamp:'芹と香澄、二人の証言を集めてみよう。別々の周でも大丈夫。',
     sleeve:'青い封筒の先、花音の章で立ち止まってみよう。',
     page2:'夜の章で結末を一つ見たら、最初の十二ページをもう一度。',
     page3:'二つの証言の食い違いを解いたら、月曜の朝を読み返して。',
     again:'本編の「完」のあと、最初の一秒に戻ろう。',quiet:'本編で「完」を一つ見つけよう。'
   })[k]
 }
 function index(v){
   if(!vol(v)||!opened(v-1))return;
   const stories=Object.values(sideStories).filter(s=>s.v===v);
   const rows=stories.map(s=>{
     const active=allowed(s.key),seen=found(s.key);
     return active?btn('side:'+s.key,icon('book')+'<span>'+s.title+'<small>'+(seen.length?'結末　'+seen.length+' / '+s.choices.length:'未読')+'</small></span>'+icon('next'),'bonusbtn'+(seen.length?'':' fresh')):
       '<p class="sidehint">'+icon('lock')+hint(s.key)+'</p>'
   }).join('');
   pop('第'+pad(v)+'巻　巻末の寄り道','<div class="actions">'+rows+btn('choose:'+(v-1),'表紙へ戻る')+'</div><p class="profilehint">寄り道の結末は別に記録します。本編のしおりや達成率は変わりません。</p>','sideindex')
 }
 function news(v){
   if(v<1||!vol(v)||!linked(v)||found(links[v].key).length)return '';
   return btn('side:'+links[v].key,icon('mail')+'<span>第'+v+'巻に短編が届きました<small>'+sideStories[links[v].key].title+'</small></span>'+icon('next'),'bonusbtn fresh')
 }
 function deliveries(){
   const items=library.map((b,i)=>i+1).filter(v=>linked(v)&&!found(links[v].key).length);
   const stories=Object.values(sideStories);
   const total=stories.reduce((n,s)=>n+s.choices.length,0);
   const count=stories.reduce((n,s)=>n+found(s.key).length,0);
   const letters=stories.filter(s=>s.key.startsWith('link'));
   const opened=letters.filter(s=>found(s.key).length).length;
   const mail=items.length?'<small>新着 '+items.length+' 通</small>':'';
   return '<details class="deliveries"><summary>寄り道の結末 <b>'+count+' / '+total+'</b>'+mail+'</summary>'+
    '<p>読み終えた連動短編　'+opened+' / '+letters.length+' 編</p>'+
    '<p class="profilehint">隣り合う巻で「完」を一つずつ見つけると、前の巻に短編が届きます。もう一度読むときは表紙の「巻末の寄り道」へ。寄り道は本編の達成率に含みません。</p>'+
    items.map(news).join('')+'</details>'
 }
 function intruder(){
   if(!['question','read'].includes(mode)||!atNight())return;
   const v=bookNo(),wh=whispers[v];
   if(wh&&state.path[0]===book.night.start&&(state.path.length>1||state.p>=(v===2?7:1)))return wh
 }
 function history(){
   const w=intruder();if(!w)return '';
   return btn('side:'+w.key,'<b>？？？</b><span>'+w.tag+'</span>'+icon('next'),'stranger')
 }
 function historyMark(){const w=intruder();return w&&!found(w.key).length?'odd':''}
 function pageKeyFor(n){
   if(n.id==='night2_start'&&atNight()&&log.finished.some(x=>book.night.list.includes(x)))return 'page2';
   if(n.id==='rainy'&&!atNight()&&found('lamp').some(x=>x<2))return 'page3'
 }
 function extraPage(){
   const n=currentNode();
   if(n.pages.length!==12||state.p!==11||!state.margin)return;
   const k=pageKeyFor(n);if(!k||k!==state.margin)return;
   return hiddenText(n,k)
 }
 function hiddenHistory(n,previous){
   const k=pageKeyFor(n);
   if(k&&(previous?log.read.includes('margin:'+k):state.margin===k||state.p===n.pages.length&&state.thirteenth===k))return hiddenText(n,k)
 }
 function hiddenText(n,k){
   return {...n.pages.at(-1),ink:k,who:'？？？',mood:'hush',sfx:k==='page2'?'broken':'static',
     line:k==='page2'?'履歴にない着信が一件。\n発信者は、昨日の私。':'録音は八秒で終わるはずだった。\n九秒目に、いまの私が息を吸った。'}
 }
 function insert(n){
   const k=pageKeyFor(n);
   if(!k||n.pages.length!==12||state.p!==11||state.margin)return false;
   state.margin=k;state.thirteenth=k;mark(k);return true
 }
 function pagePrompt(){
   let k,label;
   if(extraPage()){k=state.margin;label='余白の文字に触れる'}
   else if(currentNode().id==='open'&&state.p<2&&cleared(1)){k='again';label=state.p?'今の音、知ってる':'……次に、芯が折れる'}
   else if(currentNode().id==='pencil'&&state.p===1&&cleared(1)){k='quiet';label='律の声を追いかける'}
   return k?btn('side:'+k,'✧ '+label,'edgeprompt'):''
 }
 function caseButton(){
   if(atNight()||bookNo()!==3)return '';
   return btn('detect',icon('book')+'証言 '+witnesses().filter(Boolean).length+'/2','factnav','aria-label="証言手帳を開く"')
 }
 const cards=[
   ['芹','「赤いランプがついてた。小窓から見たよ」'],
   ['芹','「持ってたのは黄色い紙の右半分」'],
   ['香澄','「私の手に残ったのは左半分だよ」'],
   ['香澄','「赤いランプ？　消えてたよ。だから、ドアを開けた」']
 ];
 let selected=[];
 function evidence(j){
   if(!vol(3)||!opened(2))return;
   if(j===undefined)selected=[];
   const ready=witnesses();
   if(Number.isInteger(j)&&cards[j]&&ready[Math.floor(j/2)]){
     if(selected.includes(j))selected=selected.filter(x=>x!==j);
     else selected=[...selected.slice(-1),j]
   }
   const rows=cards.map(([name,text],i)=>ready[Math.floor(i/2)]?
      btn('evidence:'+i,'<b>'+name+'</b>'+text,'fact','aria-pressed="'+selected.includes(i)+'"'):
      '<div class="fact missing">'+icon('lock')+name+'の証言を聞こう</div>').join('');
   pop('証言手帳　放送室の小窓','<p>'+sideStories.lamp.pages[0].replaceAll('／','<br>')+'</p><p>食い違う証言を芹と香澄から一つずつ選ぼう。</p><div class="evidencegrid">'+rows+'</div>'+
     (ready.every(Boolean)?btn('confront','この二つを照らし合わせる　'+selected.length+' / 2','connectfacts',
       selected.length===2&&Math.floor(selected[0]/2)!==Math.floor(selected[1]/2)?'':'disabled'):
       '<p class="profilehint">最初の選択で二人の話を別々に聞いてみよう。前の周で聞いた証言も残ります。</p>'),'detective');
   pen.still(panel.querySelector('.scroll'),sideStories.lamp)
 }
 function compare(){
   if(!allowed('lamp')||selected.length!==2||Math.floor(selected[0]/2)===Math.floor(selected[1]/2))return;
   const correct=selected.includes(0)&&selected.includes(3);
   const prompt=correct?'点いてた。消えてた。赤い光が、見る位置で変わるとしたら？':
    '私はノートに「どっちかがうそをついてる」と書いた。芹の右手が机の下でぎゅっと丸まる。／本当に、この二つは同時に起きない？';
   show('lamp',-1,0,{prompt,options:correct?[0,1]:[2]})
 }
 let timer,session;
 function cancel(){clearTimeout(timer);timer=null}
 function leave(){cancel();session=null}
 function tick(){
   cancel();
   if(document.hidden||!panel.open||!session?.waiting)return;
   const message=panel.querySelector('.silence'),area=panel.querySelector('.scroll');
   if(!message||!area)return;
   const visible=()=>{
     const r=area.getBoundingClientRect();
     return [message,...panel.querySelectorAll('.answer')].every(el=>{
       const box=el.getBoundingClientRect();
       return box.height>0&&box.top>=Math.max(0,r.top)-1&&box.bottom<=Math.min(innerHeight,r.bottom)+1
     })
   };
   if(!visible()){
     message.firstChild.textContent='自動進行を一時停止中　残り ';
     timer=setTimeout(tick,350);return
   }
   message.firstChild.textContent='そのまま待つと、沈黙の続きへ　';
   timer=setTimeout(()=>{
     if(!panel.open||!session?.waiting||document.hidden||!panel.querySelector('.silence'))return;
     if(!visible()){tick();return}
     if(--session.left<=0){if(session.key==='quiet')chooseAnswer(3);else show('sleeve');return}
     panel.querySelector('.silence b').textContent=session.left;tick()
   },1000)
 }
 function waitLine(){return '<p class="silence">そのまま待つと、沈黙の続きへ　<b>12</b> 秒</p>'}
 function show(key,choice=-1,p=0,compareState=null){
   const s=sideStories[key];if(!s||!allowed(key))return;
   if(key==='lamp'&&choice===-1&&!compareState)return evidence();
   cancel();stopFoley();
   if(key.startsWith('h')){mark(key);persist()}
   const ans=s.choices[choice],pages=compareState?[compareState.prompt]:ans?ans[3].split('~'):s.pages;
   if(!pages[p])return;
   const last=p===pages.length-1,end=!!ans&&last,ask=last&&!ans;
   if(end)readingActivity.event(ans[4]?'incomplete':'clear',ans[2]);
   const waiting=ask&&key==='quiet';
   session={key,choice,p,waiting,left:12,compareState};
   const controls=[];
   if(ask){
     for(const i of compareState?.options||s.choices.map((_,i)=>i)){
       controls.push(btn('answer:'+i,s.choices[i][1]+(found(key).includes(i)?'<small>既読</small>':''),'answer'))
     }
     if(compareState)controls.push(btn('detect','証言を選び直す','backstory'))
   }else if(end){
     const r=record(vol(s.v));
     const a=(r.sideSeen??={})[key]??=[];
     if(!a.includes(choice)){a.push(choice);persist()}
     controls.push(btn('side:'+key,key==='lamp'?'もう一度推理する':'別の道を読む','primary'),
      btn('close','寄り道を終える'))
   }else controls.push(btn('sideNext','次へ '+icon('next'),'primary'))
   if(p>0&&!end)controls.push(btn('sidePrev','前へ','backstory'))
   if(!ans&&!compareState&&!p)cue(s.sound);
   else if(end)cue(ans[4]?'bad':'ok');
   else cue('paper');
   const tag=key.startsWith('link')?'本の間から':key.startsWith('h')?'履歴にない声':'もうひとつの放課後';
   const content='<div class="sideimage" style="--pic:url('+asset(s.pic)+')">'+
     ((key.startsWith('link')||extras.linked(s.v))?bookArt.ink(links[s.v].motif):'')+'<small>第'+s.v+'巻　'+tag+'</small><h3>'+s.title+'</h3></div>'+
     '<article class="sidebody"><small>'+(end?(ans[4]?'未完　BAD END':'完　CLEAR')+'　✦　'+ans[2]:
       (ans?'選んだ先で':'寄り道')+'　'+pad(p+1)+' / '+pad(pages.length))+'</small><p>'+pages[p].replaceAll('／','<br>')+'</p>'+
     (ask&&!compareState?'<h4>'+s.ask+'</h4>':'')+(waiting?waitLine():'')+
     (end?'<small>この短編の結末　'+found(key).length+' / '+s.choices.length+'</small>':'')+'</article>';
   pop('巻末の寄り道',content+'<div class="actions sideactions">'+controls.join('')+'</div>','sideread'+(waiting?' timed':'')+(end?' sideend':''));
   panel.dataset.volume=s.v;
   if(!end){activitySync();readingActivity.page('side:'+key+':'+choice+':'+p)}
   if(ask&&!compareState)pen.still(panel.querySelector('.sidebody'),s);
   if(waiting){panel.querySelector('.scroll').addEventListener('scroll',tick);tick()}
 }
 function chooseAnswer(i){
   if(!session||!panel.open||!panel.classList.contains('sideread')||session.choice!==-1)return;
   const {key,compareState}=session,s=sideStories[key];
   if(!s.choices[i]||compareState&&!compareState.options.includes(i))return;
   if(!compareState&&session.p!==s.pages.length-1)return;
   readingActivity.event('choice',s.choices[i][1]);
   (record(vol(s.v)).bonusPicks??={})[key]=i;persist();
   show(key,i)
 }
 function turn(dir){if(session)show(session.key,session.choice,session.p+dir,session.compareState)}
 function input(a,v){
   switch(a){
     case 'side':show(v);break;
     case 'sideindex':index(+v);break;
     case 'sideNext':turn(1);break;
     case 'sidePrev':turn(-1);break;
     case 'answer':chooseAnswer(+v);break;
     case 'detect':evidence();break;
     case 'evidence':evidence(+v);break;
     case 'confront':compare();break;
     default:return false
   }
   return true
 }
 function newsAtEnd(){
   const v=bookNo();return v===1?news(1):news(v-1)
 }
 return {found,hiddenHistory,pageKeyFor,input,option,history,historyMark,linked,insert,extraPage,pagePrompt,allowed,indexButton,caseButton,deliveries,newsAtEnd,leave,tick}
})()
