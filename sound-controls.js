const release='1.0.0';
function versionButton(source='shelf'){
 return btn('release:'+source,'Ver. '+release,'version','aria-label="バージョン '+release+' と更新内容"')
}
function releaseNotes(from){
 pop('放課後文庫　Ver. '+release,
  '<article class="edition"><small>2026年12月12日　公開</small><h3>耳をすませる放課後</h3>'+
  '<p>受話器の向こうの「プー、プー」。ガラスのコップに二度当たる氷。何気ない音が、別の場所でもう一度鳴ったら……。</p>'+
  '<h4>夜の章に「音の謎」が登場</h4><p>第2・3・5・12・14・16・20・27巻では、調査を進めると音を聞き比べる道が開きます。音の違いは文章でも読めます。</p>'+
  '<h4>各巻の音と音楽</h4><p>本文の「履歴」と夜の章の「手がかり帳」から音を聞き直せます。「設定」で音楽と効果音を別々に調節できます。</p>'+
  '<h4>場面ごとの画面効果</h4><p>桜や雨、着信の光、怪談で重なる影を加えました。動きは「設定」から調節できます。</p><h4>読書記録はそのまま</h4><p>これまでに読んだ結末やしおりは、同じブラウザに残ります。追加した結末は夜の章に記録します。</p></article>'+
  '<div class="actions">'+btn(from==='settings'?'options':'close',from==='settings'?'設定に戻る':'本棚に戻る','primary')+'</div>','editionlog')
}
function slider(key,name,max=100){
 return '<label class="mix" for="'+key+'">'+name+'<input id="'+key+'" type="range" min="0" max="'+max+'" value="'+opts[key]+'"><output for="'+key+'">'+opts[key]+'</output></label>'
}
function audioOptions(){
 return '<div class="mixpanel">'+slider('vol','全体',70)+slider('bgm','音楽')+slider('fx','効果音')+
 '<div class="fear"><span>怖い音</span>'+[['normal','標準'],['soft','控えめ'],['off','オフ']].map(([key,label])=>btn('fear:'+key,label,'','aria-pressed="'+(opts.fear===key)+'"')).join('')+'</div>'+
 '<small>オフにすると怖い曲は穏やかな曲に変わり、怖い効果音は消えます。</small>'+
 visualOptions()+'<div class="samples">'+replayButton('busy','通話終了')+replayButton('ice','氷の音')+replayButton('behind','足音')+'</div></div>'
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
function compareClips(n){
 if(!n.clips)return '';
 return '<div class="comparison">'+n.clips.map(([k,s])=>replayButton(k,s,true)).join('')+'</div>'
}
function clueAudio(id){
 const sounds=[...new Set(nodes[id].pages.map(p=>p.sfx).filter(Boolean))];
 return sounds.map(k=>replayButton(k)).join('')
}
function listenTo(key){
 const spec=effects.bank[key];if(!spec)return;
 const root=panel.open?panel:app;
 const message=(!opts.sound||!opts.vol||!opts.fx)?'消音中です':spec.spooky&&opts.fear==='off'?'怖い音はオフです':
   cue(key)?spec.name+'　再生中':'音声を再生できません';
 let indicator=root.querySelector('.soundstatus');
 if(!indicator){
   indicator=document.createElement('div');indicator.className='soundstatus';indicator.setAttribute('role','status');root.append(indicator)
 }
 clearTimeout(indicator.timeout);
 indicator.textContent=message;
 indicator.timeout=setTimeout(()=>indicator.remove(),Math.max(1250,spec.length*1000))
}
