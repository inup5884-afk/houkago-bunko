// Use the actual option, not its onscreen A/B/C position. Some are gated.
const personality=(()=>{
 const dimensions={
   f:['友情','誰かの隣を空けておく人','友達と相談したり、ひとりになった子に声をかけたり。誰と一緒に進むかを大切にしていたね。','一緒にいるうちに、自分の話をする番も忘れずに。','#ffb0ab'],
   l:['恋愛','恋の一行を見つける人','名前を呼ぶ声や、短いメッセージの続きを知りたい。そんな気持ちを大切にしていたね。','同じ場面で、恋を応援している子のほうを見てみると？','#e9addf'],
   b:['勇気','最初に手を挙げる人','緊張する場面でも、言葉にしたり自分から動いたりする道を選んだね。','誰かが話し始めるまで、ちょっとだけ待つと何が変わるかな。','#ffce86'],
   q:['好奇心','秘密を見逃さない名探偵','何げない一言や、見過ごしそうな物に立ち止まったね。最初の答えの先にも、何かを探していたみたい。','謎の答えがわかったら、いちばん聞いてほしい相手を探してみよう。','#89d9e9'],
   c:['慎重さ','静かな作戦家','一度持ち帰ったり、もう少し様子を見たり。すぐに答えを決めず、考える時間を作る選び方だったね。','やり直せる物語の中で、一度だけ先に声をかけてみるのはどう？','#c2b6fc']
 };
 const pairs={bf:'友達のために一歩踏み出す人',bl:'恋の一番乗り',bq:'放課後の冒険家',bc:'準備してから飛び込む人',
   cf:'そっと待てる相談相手',cl:'下書きを大切にする恋文作家',cq:'二度たしかめる探偵',fl:'恋と友情の橋渡し',fq:'小さな変化に気づく相棒',lq:'恋の暗号を読む人'};
 function rememberPick(r,id,to){
   const picks=r.picks??={};
   delete picks[id];picks[id]=to
 }
 function option(id,to){
   const a=nodes[id]?.next?.a;if(!a)return;
   const j=a.findIndex(x=>x.to===to||x.legacy===to);
   if(j<0)return;
   return {name:a[j].label,code:signals[id][j]}
 }
 function report(now=false){
   const entries=[];
   function add(label,item){
     if(item&&dimensions[item.code])entries.push({...item,label})
   }
   if(now&&state){
     const path=state.path;
     for(let j=0;j+1<path.length;j++)add(nodes[path[j]].title,option(path[j],path[j+1]))
   }else{
     library.forEach((b,i)=>{
       for(const vol of [b,b.night]){
         const r=vol&&db.books[vol.id];if(!r)continue;
         const label='第'+(i+1)+'巻'+(vol===b?'':'・夜の章');
         const byScene=new Map();
         for(const key of r.visited||[]){
           const [id,to]=key.split('-');byScene.set(id,to)
         }
         // Older saves only have unique visits and a path. Prefer the path.
         const path=r.save?.path||[];
         for(let j=0;j+1<path.length;j++)if(nodes[path[j]]?.next?.a)byScene.set(path[j],path[j+1]);
         for(const [id,to] of Object.entries(r.picks||{})){
           byScene.delete(id);byScene.set(id,to)
         }
         // The seven-day story creates a node per route. Its two daily
         // actions are shared. A special route still has its own choice.
         const latest=new Map();
         for(const [id,to] of byScene){
           const day=id.match(/^v13_([ab]{1,6})$/);
           const shared=day&&nodes[id]?.next?.a?.slice(0,2).some(x=>x.to===to||x.legacy===to);
           const slot=shared?'day'+(day[1].length+1):id;
           latest.set(slot,[day?label+'・'+(day[1].length+1)+'日目':label,option(id,to)])
         }
         for(const entry of latest.values())add(...entry);
         if(vol===b)for(const [key,j] of Object.entries(r.bonusPicks||{})){
           const answer=extras.option(key,j);if(answer)add(label+'・寄り道',answer)
         }
       }
     })
   }
   const list=Object.entries(dimensions).map(([id,meta])=>({id,meta,items:entries.filter(e=>e.code===id)}));
   const top=[...list].sort((a,b)=>b.items.length-a.items.length);
   const [one,two]=top,draw=top.filter(x=>x.items.length===one.items.length).length;
   const pair=draw===2?pairs[[one.id,two.id].sort().join('')]:null;
   const title=!entries.length?'白紙の読書ノート':entries.length<3?'最初の数ページ':draw>2?'いろんな道を歩く人':pair||one.meta[1];
   return {list,entries,title,one,two,draw}
 }
 function link(origin){
   return btn('profile:'+origin,icon('heart')+'<span>選択から見る性格診断<small>'+(origin==='run'?'今回の選択を振り返る':'今までの選び方と、あなたの称号')+'</small></span>'+icon('next'),'personlink')
 }
 let offset=0,expanded=false;
 function show(origin,tab){
   const now=tab?tab==='run':origin==='run';
   if(origin==='shelf'&&panel.classList.contains('results')){
     offset=$('.scroll').scrollTop;expanded=$('.collection').open
   }
   const {list,entries,title,one,two,draw}=report(now);
   const n=entries.length;
   const message=n===0?'まだ手がかりがありません。物語で行動を選ぶと、このページに記録されます。':
     n<3?'あと'+(3-n)+'場面で称号がつきます。今のところ、'+list.filter(x=>x.items.length).map(x=>x.meta[0]).join('と')+'にまつわる選択がありました。':
     draw>2?'場面によって、いろいろな選び方を試しているみたい。何をいちばん大切にしたか、選んだ言葉を読み返してみよう。':
     one.meta[2]+(draw===2?two.meta[2]:'');
   const tabs=origin==='run'?'<nav class="switchread">'+['run','all'].map((k,i)=>btn('profile:run:'+k,i?'本棚全体':'今回の物語','','aria-pressed="'+(now===!i)+'"')).join('')+'</nav>':'';
   const card='<div class="typetitle" style="--hue:'+(n?one.meta[4]:'#ffdbab')+'"><small>'+icon('book')+'　'+(now?'この道で選んだ':'これまでに選んだ')+' '+n+' 場面</small><h3>'+title+'</h3><p>'+message+'</p></div>';
   const bars=list.map(({id,meta,items})=>{
     const count=items.length,pct=n?Math.round(100*count/n):0;
     const label='<b>'+meta[0]+'</b><span class="choicebar"><i style="width:'+pct+'%"></i></span><span>'+count+'回</span>';
     const cl=' class="dimension" style="--hue:'+meta[4]+'" data-axis="'+id+'"';
     if(!count)return '<div'+cl+'>'+label+'</div>';
     return '<details'+cl+'><summary>'+label+'</summary>'+items.slice().reverse().map(x=>'<p><small>'+x.label+'</small>'+x.name+'</p>').join('')+'</details>'
   }).join('');
   const tip=n>=3&&draw<=2?'<p class="readingtip"><b>次の周回で</b>　'+one.meta[3]+'</p>':'';
   pop('選択から見る性格診断',tabs+card+'<p class="profilehint">項目を押すと、選んだ行動を読めます。</p>'+bars+tip+
    '<p class="profilehint">'+(now?'今の結末までに通った選択だけを集計します。':'各場面で最後に選んだ行動を一度ずつ数えます。以前の記録は残っている履歴から集計します。')+'暗号の答えなどは除きます。ゲームの中での選び方を楽しむおまけです。</p>'+
    btn(origin==='run'?'close':'returnProfile',icon('back')+(origin==='run'?'結末に戻る':'結果に戻る'),'slim'),'profile')
 }
 function back(){results();$('.collection').open=expanded;$('.scroll').scrollTop=offset}
 return {show,report,link,rememberPick,back}
})()
