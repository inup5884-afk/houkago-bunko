const release='1.14.0';
function versionButton(source='shelf'){
 return btn('release:'+source,'Ver. '+release,'version','aria-label="バージョン '+release+' と更新内容"')
}
function releaseNotes(from){
 pop('放課後文庫　Ver. '+release,
  '<article class="edition"><small>漫画の分岐帳</small><h3>あのセリフを、もう一度</h3><p>「未選択あり」で、試していないセリフがある場面を探せます。読みかけの漫画は、しおりを挟んだコマから再開。『ベルと海底郵便局』には16コマを描き足しました。</p><h3>ベルと海底郵便局</h3><p>明日のぼくは、何を言いかけたの？　夏の海で、貝殻に残った声をたどります。ホームの「漫画編」から、好きな一冊を選んでね。</p><h3>ベルと星くず駅</h3><p>夜行列車に乗る？　それとも、駅で忘れ物係をする？　子猫のベルが主人公の新しいお話。描き下ろし60コマ、結末は12種類。二つの道で「完」を集めてね。</p><h3>漫画の本棚</h3><p>以前のシンプル絵版の記録は、モノクロの『写真にいない私』に残っています。新作のしおりと結末は別に保存します。</p><h3>セレナとソルとベル</h3>'+
  '<p>本編と番外編、それぞれの棚を左右にめくれます。気になる表紙を押してみてね。下の「番外編」からは七冊をまとめて見られます。</p><p>雨の日の図書室、時計塔の五分間、パン屋のかご。好きな主人公から読み始めてね。六つの手がかりを集めたら、温室の扉が開きます。</p>'+
  '<p>新しい挿絵16場面と、全部で35種類の結末を用意しました。本編のしおりやクリア率はそのままです。</p>'+
  '<details><summary>Ver. 1.8.0　物語の中で、ひとことを引く</summary>'+
  '<p>本文と「読み返す」で、点線のある言葉をタップしてみてね。読み方と意味、使い方がわかります。「見抜いた」なら、辞書で引くときの「見抜く」も一緒に出ます。</p>'+
  '<p>全巻にわたって、本編と夜の章に計172ページを追加しました。ことば帳も200語に。読んだ言葉で、読み方の問題にも挑戦できます。</p>'+
  '</details><details><summary>Ver. 1.7.0　読書の記録と保護者連携</summary>'+
  '<p>読書時間や選んだ道、ことばの復習をこの端末に記録します。設定で計測を休止できます。保護者と連携すると、端末の記録を保護者の読書ノートに届けます。共有前に一緒に内容を確認してください。</p>'+
  '</details><details><summary>Ver. 1.6.0　物語の中の一枚</summary>'+
  '<p>新しい挿絵が70枚、全巻に加わりました。本文の「挿絵」から原画を開いて、絵をタップすると文字が消えます。左右にスワイプして見比べてみてね。</p>'+
  '<p>出会った絵は、各巻の「挿絵帳」に残ります。「結果」からは、本棚全体で何枚集まったかもわかります。</p>'+
  '<p>物語で出会う100語を「ことば帳」に集めよう。本文の「ことば」を押すと、読み方や使い方がわかります。メニューと結果画面から短い復習問題にも挑戦できます。</p>'+
  '<p>同じ回想が繰り返されていた道に、選んだあとのお話を書き足しました。別のタブで遊んだときの選択や、夜の章の履歴も直しました。</p>'+
  '</details><details><summary>Ver. 1.5.0　あの日のもう一枚</summary>'+
  '<p>第4〜28巻に物語と挿絵を追加しました。第10巻には真の結末の目印も。第2巻の夜の章は、もうひとつの金曜日のお話です。</p>'+
  '<p>しおりや読書記録を守る仕組みを見直しました。保存できないときはお知らせします。小さな画面での選択や、本棚・分岐・性格診断の表示も直しました。</p>'+
  '</details><details><summary>Ver. 1.4.0　言葉の温度</summary>'+
  '<p>ふと気持ちが動いたとき、名前やひと言に、ほんの少し色が差します。声に出す前の短い間も、一文字ずつ読むときに感じられます。</p>'+
  '<p>「履歴」でも言葉の色を読み返せます。設定の「画面効果」で「控えめ」や「オフ」に切り替えられます。</p>'+
  '</details><details><summary>Ver. 1.3.0　本と本のあいだで</summary>'+
  '<p>全巻の本編に会話や思い出を加えました。次の巻をクリアしたら、前の巻の「巻末の寄り道」を開いてみてください。短編や挿絵に小さな変化が届きます。</p>'+
  '<h4>絵の中の忘れ物</h4><p>選んだ道や隣の巻での出来事で、光の色や景色が少しずつ変わります。たとえば、教室の窓の外には何羽いる？</p>'+
  '<h4>選択から見る性格診断</h4><p>本棚の「結果を見る」では今までの選択を、結末の画面では今回の選択を振り返れます。</p>'+
  '<h4>見慣れない一行</h4><p>最初の一秒、沈黙の続き、二つの証言。怖さが星三つの夜は履歴も気にしてみてください。寄り道は別に記録されます。</p>'+
  '</details><details><summary>Ver. 1.2.0　読書カードと手紙</summary>'+
  '<p>「結果を見る」を開くと、クリアした巻の色が小さな本棚に並びます。次の一冊も、ここから選べます。</p>'+
  '<h4>「未完」のあとに、手紙が一通</h4><p>第1巻で、寄り道をせず帰った人へ。月曜日の机の中をのぞいてみてください。すでにこの結末を見つけた人にも届いています。</p>'+
  '</details><details><summary>Ver. 1.1.0　もう一度、あの音を</summary>'+
  '<p>名前の横に波形が出たら、押してみてください。そのページにとどまったまま、気になる音を何度でも聞けます。</p>'+
  '<h4>二つの録音を見比べる</h4><p>夜の章にある八つの「音の謎」で、録音の波形を見られるようになりました。音の数や間の長さを、音を消したままでも比べられます。</p>'+
  '<h4>自分のペースで読む</h4><p>句読点や「……」で、文字が少しだけ間をおいて現れます。設定の「文字表示」で一括表示も選べます。ほかのアプリへ移ると自動送りが止まります。</p>'+
  '</details><details><summary>Ver. 1.0.0　耳をすませる放課後</summary>'+
  '<p>受話器の向こうの「プー、プー」。ガラスのコップに二度当たる氷。何気ない音が、別の場所でもう一度鳴ったら……。</p>'+
  '<h4>夜の章に「音の謎」が登場</h4><p>第2・3・5・12・14・16・20・27巻では、調査を進めると音を聞き比べる道が開きます。音の違いは文章でも読めます。</p>'+
  '<h4>各巻の音と音楽</h4><p>本文の「履歴」と夜の章の「手がかり帳」から音を聞き直せます。「設定」で音楽と効果音を別々に調節できます。</p>'+
  '<h4>場面ごとの画面効果</h4><p>桜や雨、着信の光、怪談で重なる影を加えました。動きは「設定」から調節できます。</p><h4>読書記録はそのまま</h4><p>これまでに読んだ結末やしおりは、同じブラウザに残ります。追加した結末は夜の章に記録します。</p></details></article>'+
  '<div class="actions">'+btn(from==='settings'?'options':'close',from==='settings'?'設定に戻る':'本棚に戻る','primary')+'</div>','editionlog')
}
function slider(key,name,max=100){
 return '<label class="mix" for="'+key+'">'+name+'<input id="'+key+'" type="range" min="0" max="'+max+'" value="'+opts[key]+'"><output for="'+key+'">'+opts[key]+'</output></label>'
}
function audioOptions(){
 return '<section class="mixpanel">'+
   btn('toggle',icon(opts.sound?'on':'off')+'<b>音楽と効果音</b><span>'+(opts.sound?'オン':'オフ')+'</span>','mixswitch','aria-pressed="'+opts.sound+'"')+
   slider('vol','全体',70)+slider('bgm','音楽')+slider('fx','効果音')+
   '<div class="samples" role="group" aria-label="効果音の試聴">'+replayButton('busy','通話終了')+replayButton('ice','氷の音')+replayButton('behind','足音')+'</div>'+
   '<div class="fear" role="group" aria-label="怖い音"><span>怖い音</span>'+[['normal','標準'],['soft','控えめ'],['off','オフ']].map(([key,label])=>btn('fear:'+key,label,'','aria-pressed="'+(opts.fear===key)+'"')).join('')+'</div>'+
   '<small>オフにすると、怖い音は消え、曲は穏やかになります。</small>'+
   visualOptions()+'</section>'
}
function readingOptions(){
 function row(key,label,items,active){
   return '<div class="fear type-setting" role="group" aria-label="'+label+'"><span>'+label+'</span>'+
     items.map(([value,text])=>btn(key+':'+value,text,'','aria-pressed="'+(value===active)+'"')).join('')+'</div>'
 }
 return '<section class="typepanel">'+
   row('speed','文字表示',[['step','一文字ずつ'],['all','一括']],opts.instant?'all':'step')+
   row('size','文字の大きさ',[['normal','標準'],['big','大きめ']],opts.size===1?'normal':'big')+
   '</section>'
}
function refreshPreferences(){
 const toggle=panel.querySelector('.mixswitch');
 if(!toggle)return;
 toggle.setAttribute('aria-pressed',String(opts.sound));
 toggle.querySelector('span').textContent=opts.sound?'オン':'オフ';
 toggle.querySelector('svg').outerHTML=icon(opts.sound?'on':'off');
 const selected=['speed:'+(opts.instant?'all':'step'),'size:'+(opts.size===1?'normal':'big')];
 panel.querySelectorAll('.type-setting button').forEach(b=>b.setAttribute('aria-pressed',String(selected.includes(b.dataset.do))))
}
function changeVolume(e){
 const input=e.target;
 if(!['vol','fx','bgm'].includes(input.id))return;
 opts[input.id]=Number(input.value);
 input.nextElementSibling.value=input.value;
 volume();persist()
}
function setFear(option){
 if(!['normal','soft','off'].includes(option))return;
 opts.fear=option;
 document.querySelectorAll('[data-do^="fear:"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.do==='fear:'+option)));
 stopFoley();volume();persist()
}
function replayButton(key,title,question=false){
 if(!effects.bank[key])return '';
 const text=title||effects.bank[key].name;
 return btn('listen:'+key,icon('play')+' '+text,'listen'+(question?' caseclues':''),'aria-label="'+text+'を聞く"')
}
// Both recordings share one time scale. The visible envelope also works
// without an AudioContext, so silencing the game never hides a clue.
const envelopes=new Map();
function waveform(k,span){
 const id=k+'/'+span;
 if(envelopes.has(id))return envelopes.get(id);
 const pcm=effects.render(k),count=78,step=span*effects.rate/count;
 let bars=[],peak=.0001;
 for(let i=0;i<count;i++){
   const start=Math.round(i*step),end=Math.min(pcm.length,Math.round((i+1)*step));
   let value=0;
   for(let j=start;j<end;j++)value=Math.max(value,Math.abs(pcm[j]));
   bars.push(value);peak=Math.max(peak,value)
 }
 const path=bars.map((v,i)=>{
   if(!v)return '';
   const height=Math.max(1,Math.round(15*Math.pow(v/peak,.54)));
   return 'M'+(2+i*4)+' '+(16-height)+'v'+height*2
 }).join('');
 const svg='<svg class="waveform" aria-hidden="true" viewBox="0 0 312 32" preserveAspectRatio="none"><path d="'+path+'"/></svg>';
 envelopes.set(id,svg);return svg
}
function compareClips(n){
 if(!n.clips)return '';
 const span=Math.max(...n.clips.map(([k])=>effects.bank[k].length));
 return '<div class="comparison" role="group" aria-label="二つの音を聞き比べる">'+n.clips.map(([k,s])=>{
   const sec=effects.bank[k].length;
   return btn('listen:'+k,icon('play')+'<span>'+s+'</span><span class="timeline">'+waveform(k,span)+'<span class="cursor"></span></span><small>'+sec.toFixed(2)+'秒</small>',
   'listen caseclues clip','style="--end:'+sec*100/span+'%" aria-label="'+s+'を聞く、'+sec.toFixed(2)+'秒"')
 }).join('')+'</div>'
}
function pageReplay(k){
 if(!effects.bank[k])return '';
 return btn('listen:'+k,icon('play')+'<svg viewBox="0 0 32 20" aria-hidden="true"><path d="M2 8v4M6 5v10M10 2v16M14 7v6M18 4v12M22 6v8M26 3v14M30 8v4"/></svg>',
   'listen inline-replay','title="このページの音を聞き直す" aria-label="このページの音を聞き直す"')
}
function markPlayback(k,source){
 const root=panel.open?panel:app;
 const button=root.querySelector('[data-do="listen:'+k+'"]');
 if(!button)return;
 button.style.setProperty('--duration',source.src.buffer.duration+'s');
 // Restart even if the same clip is selected twice in quick succession.
 button.getBoundingClientRect();
 button.classList.add('playing');
 source.clearIndicator=()=>button.classList.remove('playing')
}
function clueAudio(id){
 const sounds=[...new Set(nodes[id].pages.map(p=>p.sfx).filter(Boolean))];
 return sounds.map(k=>replayButton(k)).join('')
}
function listenTo(key){
 const spec=effects.bank[key];if(!spec)return;
 const root=panel.open?panel:app;
 if(mode==='read'&&!panel.open)stop();
 const muted=!opts.sound||!opts.vol||!opts.fx;
 const error=muted?'消音中です':spec.spooky&&opts.fear==='off'?'怖い音はオフです':
   cue(key)?'':'音声を再生できません';
 root.querySelector('.soundstatus')?.remove();
 if(!error){
   if(mode==='read'&&!panel.open&&key===here().sfx)sceneVisuals.draw();
   return
 }
 const indicator=document.createElement('div');
 indicator.className='soundstatus';indicator.setAttribute('role','status');root.append(indicator);
 indicator.textContent=error;
 setTimeout(()=>indicator.remove(),1450)
}
