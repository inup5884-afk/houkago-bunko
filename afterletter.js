// A small, replayable correspondence after the first early ending.
// It never changes the story's path, bookmarks or list of endings.
const afterLetter=(()=>{
 const replies=[
   {
     choice:'塀の上の猫のことを書く',sound:'pencil',
     sent:'白い猫と、同時にあくびしたよ。あんなに大きな口のくせに、声はちいさかった。',
     text:['返事は、文字じゃなかった。','紙の左下に、青いインクの肉球がひとつ。私の指先ぐらいの、ちっちゃいの。','その横に、走り書き。'],
     answer:'帰り、一本遅いバスにした。会えた！',
     last:'窓の外。いつもの塀の上で、白い猫がこっちを見て、青い前足をなめていた。'
   },{
     choice:'アイスを半分、分けてあげる',sound:'paper',
     sent:'当たり棒だった。半分はそっちのだから、今度いっしょに交換しよ。',
     text:['ほんとは、はずれだった。ちょっとだけ自慢したくて、うそをついた。','返事が来ない。','五時間目。消しゴムを探していたら、筆箱からアイスの棒が二本、ころがり出た。'],
     answer:'私もはずれ。二本そろうと、箸になるね。',
     last:'給食のときに届いてたら、ぜったい笑って牛乳こぼしてた。……なんで、うそだってわかったの。'
   },{
     choice:'「み」の続き、そっちでは聞けた？',sound:'ball',
     sent:'体育館に行ってたら、私のこと、なんて呼んでくれたの？',
     text:['便せんのすみが、すこしずつ黒くなる。','ひらがなが二文字。消しゴムで消されて、また二文字。','三回目には、私だって読めた。でも、向こうの私が最後に残したのは、別の言葉だった。'],
     answer:'こっちで先に聞いちゃうの、もったいなくない？',
     last:'廊下の向こうに、湊くん。私は手を振った。「おはよ、湊！」\n……先に名前を呼んだって、いいよね。'
   }
 ];
 const pages=[
  ['月曜日の朝、机の奥で','湊くんと「おはよ」を交わした、すぐあと。','コン、コン、コココッ。','ボールが、だんだん低く跳ねる音。\n体育館からじゃない。私の机の、中。','手を入れると、三角に折った紙がひとつ。私が「月」を書くときの、やたら長い最後の一画が見えた。'],
  ['まっすぐ帰った美月へ','「おはよ」って、四文字だと思ったでしょ。\nたぶん、あってるよ。','私のほうの湊くんね、「み」って言ってから、あわてて「朝倉」って呼び直したの。','そっちでも聞こえてたんじゃない？\n「おはよ」の前に、ちっちゃい「み」。','金曜日、体育館へ行った美月より'],
  ['追伸が、いま増えた','紙を裏返すと、鉛筆の先で押したみたいに、一文字ずつ、紙がへこんでいく。','私もひとつだけ、教えてほしい。\n私が行かなかった帰り道、なんかいいことあった？']
 ];
 const available=()=>db.books[library[0].id]?.finished?.includes(1);
 const seen=i=>!!db.books[library[0].id]?.postscript?.includes(i);
 const count=()=>replies.filter((_,i)=>seen(i)).length;
 function button(source){
   if(!available())return '';
   return btn('mail:0:'+source,icon('mail')+'<span>選ばなかった私からの手紙<small>'+
    (count()?'見つけた返事　'+count()+' / '+replies.length:'一通、届いています')+'</small></span>'+icon('next'),'postlink')
 }
 function destination(source){
   return ({book:'choose:0',entry:'endinfo:1:0:0',results:'endinfo:1:0:1',end:'close'})[source]
 }
 function read(page,source){
   if(!available()||!destination(source)||!Number.isInteger(page)||page<0||page>=pages.length+replies.length)return;
   const atReply=page>=pages.length,idx=page-pages.length;
   const item=replies[idx],sheet=pages[page];
   let title,body,footer;
   if(atReply){
     const r=record(library[0]);
     if(!seen(idx)){(r.postscript??=[]).push(idx);persist()}
     title='折り目の向こうから';
     body='<blockquote>'+item.sent+'</blockquote>'+item.text.map(x=>'<p>'+x+'</p>').join('')+
       '<blockquote class="reply">'+item.answer+'</blockquote><p>'+item.last+'</p>';
     footer=btn('mail:2:'+source,'別の返事を書く　'+count()+' / '+replies.length)+btn(destination(source),'手紙をしまう','primary');
     cue(item.sound)
   }else{
     title=sheet[0];
     body=sheet.slice(1).map((x,j)=>'<p'+(page===1&&j===3?' class="signature"':'')+'>'+x+'</p>').join('');
     if(page===2){
       footer=replies.map((r,j)=>btn('mail:'+(pages.length+j)+':'+source,r.choice+(seen(j)?'<small>既読</small>':''),'replychoice')).join('')
     }else{
       footer=btn('mail:'+(page+1)+':'+source,(page?'裏返してみる':'三角の紙をひらく')+icon('next'),'primary')
     }
     if(page)footer+=btn('mail:'+(page-1)+':'+source,icon('back')+' 前へ','mailback');
     cue(['ball','letter','pencil'][page])
   }
   pop('選ばなかった私からの手紙','<article class="stationery"><div class="dateline">二年二組　月曜日<span>✧　'+pad(atReply?4:page+1)+' / 04</span></div>'+
     '<h3>'+title+'</h3>'+body+'</article><div class="actions mailactions">'+footer+'</div>','letterbox')
 }
 return {read,button}
})()
