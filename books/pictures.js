// New full-page plates. One key follows a motif across scene changes.
function portraitArt(k){return /^(?:v|art|memory|folio|turn|dusk)\d+$/.test(k)}
const pictureNames=(()=>{
 const names={};
 function label(pic,title){names[pic]=title;return pic}
 function frame(p,pic){
   if(!p||!pic)throw Error('Missing illustration');
   p.originalPic??=p.pic;p.pic=pic
 }
 function group(prefix,first,titles){
   titles.split('／').forEach((t,i)=>label(prefix+(i+first),t))
 }
 group('folio',1,'折れた芯／机の脚の下／律の窓／湊のフリースロー／夕暮れの赤いポスト／グラスの水滴／定期入れのお守り／青い封筒／内緒の作戦会議／切ったあとの七秒／黄色い封筒／八秒の沈黙／階段の手すり／消えたランプ／放課後の呼び出し／小さな紙の角／背表紙の向こう／二人で開く本／放課後がほどける／返却箱の底')
 group('turn',4,'雨粒のかたつむり／願いの忘れ物／星のプレゼント／八点目の車窓／取っ手の百円玉／巣立ち観覧席／投票箱の前で／レモン色の翼／氷の向こうから／あの日の舞台日誌／地図係のしおり／姉のレンズ／靴下の役者／クマの道案内／バスの消える坂／百日ぶんのボタン／石畳の写真／六つ目の机／雨やどり／波を聴く／今日の色／交差点のもう一周／月明かりの黒板／最前列の袖／昇降口の青い蝶')
 group('dusk',4,'水面の出席番号／四つ目の鈴／二枚の写真／終点のその先／向こう側の私／十秒先の影／額縁から出た足跡／一枚ぶんの月／氷の下の拍手／消えた台詞／トンネルの影／二人の姉／空室からの内線／最後尾のクマ／赤い窓／二つの百日目／対岸の行列／六人目の声／雨にほどける名前／赤鉛筆の夜／紫の指紋／同じ日の消印／階段下の私／五本目の弓／誰もいない教室')
 function plates(id,from,to,index){
   for(let j=from;j<=to;j++)frame(nodes[id].pages[j-1],'folio'+index)
 }
 plates('open',10,12,3);plates('open',13,16,1);plates('open',17,20,2);
 plates('pencil',4,6,1);plates('basket',4,7,4);plates('red',3,5,5);
 plates('blue',9,11,6);plates('blue',14,14,6);plates('blue',15,17,9);plates('blue',18,19,7);
 plates('dent',4,6,9);plates('cyan',1,2,8);plates('night2_start',8,11,10);
 plates('rainy',3,3,11);plates('rainy',6,7,12);plates('rainy',10,12,13);
 plates('kasumi',6,9,14);plates('kasumi',11,12,14);plates('night3_start',3,7,15);
 plates('lastPage',3,9,16);plates('lastPage',12,14,17);plates('lastPage',18,22,17);
 plates('lastInk',1,3,19);plates('lastInk',nodes.lastInk.pages.length-1,nodes.lastInk.pages.length,18);
 const volumes=[...library,lastBook];
 for(const [j,b] of volumes.entries()){
   const v=j+1;
   if(v>1){
     const pic=v===2?'folio10':v===3?'folio15':v===29?'folio20':'dusk'+v;
     b.night.pic=pic;
     if(v>=4)for(const key of ['start','solve','bad']){
       for(const p of nodes['night'+v+'_'+key].pages)frame(p,pic)
     }
   }
   if(v<4)continue;
   for(const a of nodes[b.start].next.a){
     const n=nodes[a.to];
     const set=n.pages.filter(p=>p.uid?.includes(':turn:'));
     for(let k=0;k<set.length;k++){
       // Wait until the story actually mentions the kitten or the puppet.
       if(v===6||v===22||v===16&&k<2)continue;
       frame(set[k],v===29?'folio19':'turn'+v)
     }
   }
 }
 for(const n of Object.values(nodes)){
   for(const p of n.pages){
     if(p.uid?.includes(':diary:'))frame(p,'turn13')
   }
 }
 // In the birthday story the second star is a reveal. Show the detail
 // at the reveal, not while the friends are still looking under the table.
 for(const p of nodes.v22_p1.pages)if(!p.interlude)frame(p,'turn22');
 for(const p of nodes.v22_3.pages)frame(p,'turn22');
 for(const p of nodes.v6_6.pages)if(!p.interlude||p.uid?.includes(':after:'))frame(p,'turn6');
 return names
})()
