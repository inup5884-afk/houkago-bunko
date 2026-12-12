// Eligibility uses only this volume's completed endings and the current path.
// Rewinding a choice therefore also rewinds any time, promise or clue it consumed.
const special={keyA:[15,18],keyB:[23,24],keyC:[32,33]};
function canPick(g,done,path){
 if(!g)return true;
 if(g==='more')return done.some(i=>ends[i].ok);
 if(typeof g==='string')return special[g].every(i=>done.includes(i));
 return (!g.feel||(feelings(path)[g.feel[0]]||0)>=g.feel[1])&&
 (!g.all||g.all.every(id=>path.includes(id)))&&
 (!g.have||g.have.some(id=>path.includes(id)))&&
 (!g.lost||!g.lost.some(id=>path.includes(id)))&&
 (!g.after||g.after.every(x=>done.includes(x)))&&(!g.clear||done.some(i=>ends[i].ok))
}
function shownOptions(n,done,path){return n.next.a.filter(a=>canPick(a.gate,done,path))}
function add(id,label,to,gate){nodes[id].next.a.push({label,to,gate})}
const why={},desc=(id,line)=>{why[id]=line};
function blockUnless(id,to,g){const a=nodes[id].next.a.find(x=>x.to===to);if(!a)throw Error(id+' '+to);a.gate=g}
function reason(n,path){
 const msgs=why[n.id];if(typeof msgs==='string')return msgs;
 if(msgs)for(const k of Object.keys(msgs))if(path.includes(k))return msgs[k];
 return ''
}
blockUnless('box','how',{have:['pencil']})
blockUnless('box','hina',{have:['basket']})
desc('box',{pencil:'律に相談したので、言葉の由来を尋ねられる。陽菜はもう部活へ。',basket:'湊くんに直接会えた。階段にはまだ陽菜がいる。'})
add('box','折れた芯のことを、律にそっと聞く','hintR',{have:['pencil'],after:[5]})
add('box','湊くんに、もう一本だけ投げてもらう','hintM',{have:['basket'],after:[4]})
S('hintR','芯の先の、ほんの少し','図書室の前','notes','night',`
「ね、芯が折れたのって、私があんなこと聞いたから？」／律がシャーペンを胸ポケットにしまった。
「お前、気づくの遅い。……いや、気づかなくてよかったのに」
@library 図書室
「だったら今度は、私が相談に乗る。好きな子、どんな子？」／「うるさい。鈍い。あと、俺の返事を聞く前に走ってく」
私は座った。今度は、最後までちゃんと聞く。
`,'how')
S('hintM','フリースロー、二投目','体育館','court','spring',`
「今度は私がお願いする。入ったら一緒に帰って」／湊くんがボールを受け取る。「それ、入らなかったら？」
「私が入れるまで投げる」／「あはは。じゃ、電気消えるまで付き合うよ」
!ball
二投目。今度は、私たちのコートで、すこん。／二人で拾いに行って、おでこをぶつけた。
`,'long')
desc('truth',{how:'差出人を確かめた。律の本の裏が気になる。',long:'遠回りの約束が残ってる。湊くんが返事を待ってる。'})
blockUnless('truth','moon',{have:['how','pencil']})
blockUnless('truth','sun',{have:['long','basket']})
add('truth','二人の前で、連絡先を交換し直す','againA',{after:[4,5]})
S('againA','名前と名前','旧校舎・廊下','post','spring',`
「今日は、いったん三人で帰ろ。自分で考えた言葉しかしゃべっちゃだめね」／湊くんと律が、同じタイミングで口を閉じた。
あんまり静かで、おなかが鳴る音まで聞こえた。／誰が最初に笑ったのかは、もう、覚えてない。
@phone 金曜・夜
その夜、新しい連絡先に、左右から同時に『おなか、大丈夫？』。／……自分の言葉でも、かぶること、あるんだね。
@friend 翌週の昼休み
陽菜が、二人と私をモデルに漫画を描いた。／猫探偵と、恋に悩む金魚と、やたらおなかが鳴る助手。
「私、助手？」「ううん。共同作者！」。私たちは次の事件を、給食の時間いっぱい、二人で考えた。
`,6)
desc('relay',{dent:'軽く励ました日の続き。まだ花音と、本音を話していない。',essay:'作文の話をして、書きたい気持ちを思い出した。'})
blockUnless('relay','author',{have:['essay']})
blockUnless('relay','erase',{have:['dent']})
add('relay','送信する前に、花音にも下書きを読んでもらう','shareB',{after:[10]})
S('shareB','二人だけの下書き','いつもの席','cafe2','night',`
「花音。私が自分に書いた文章、読んでくれる？」／画面を回して見せた。最後の一行だけ、指で隠した。
花音は黙って読んだあとで、私の指をそっと持ち上げた。／「そこ、声に出して言ってほしい」
`,'cafe')
add('cafe','自分たちの下書きを二人で読み上げる','readB',{have:['essay','shareB']})
add('cafe','今日は三人とも、結論を出さない','breakB',{after:[11]})
desc('cafe',{shareB:'花音と下書きを共有した。二人で話せる。',essay:'最初の返事に、私の作文の話が残っている。'})
S('readB','雨のない部屋','バス停','rain','night',`
「言いたいこと、私たち二人で書いてきた。先に、勝手に読んだことを謝らせて」
颯太くんは、バスを一台見送ってからうなずいた。／あのときの話を他の人にされたくなかった、と言った。
二人で傘をたたんで頭を下げた。／そのあと、花音は下書きをしまった。「最後だけは、自分で言いたい」
`,'bff')
S('breakB','続きは、いつか','汐見駅','station','love',`
三人で、本当のことを話した。ごめんね、も、好きだった、も。／返事は急がないでおこう、と決めた。
無人駅のベンチに一席ずつ間を空けて座った。それぞれ別のことを考えながら、次の電車を待った。
`,25)
blockUnless('both','lock',{lost:['journal']})
blockUnless('both','split',{lost:['journal']})
add('both','放送室の録音も聴き直す','tape',{have:['journal']})
add('both','本人に、傘の印のページを届ける','ownvoice',{after:[32,33]})
desc('both',{journal:'日誌を開いた。放送の時間は過ぎたけど、部内の録音を確認できる。',seri:'二人の証言がそろった。紙を重ねられる。',kasumi:'小窓と廊下の両方を見た。紙を重ねられる。'})
add('seri','香澄と二人だけで話し直す','kasumi',{after:[28]})
add('kasumi','録音を頼りに、私の言葉を確かめる','tape',{after:[29]})
// A prior discovery may change a later visit, even on the same page.
add('v4_peach','声を出さずモモの横を通り抜ける','v4_glass',{after:[404]})
add('v4_pink','用紙を置き、放送委員に立候補する','v4_7',{after:[403]})
add('v5_rank','親友に願いを一つ任せる','v5_friend',{after:[505]})
S('v5_friend','三つの鈴','梢の練習場','art5','spring','二個目の鈴を梢に手渡した。「千草ともう一度、帰り道でテストの答え合わせができますように」\n百点の答案が、九十九点になった。やった！　ひとつ、一緒に悩める。','v5_6')
add('v5_couple','今度は和真くんにも願いを一つ渡す','v5_invite',{after:[502]})
S('v5_invite','三つの鈴','帰り道','art5','spring','彼は鈴を鳴らして、「今と同じ気持ちで、もう一度、自分から告白できますように」と言った。\nじゃあ、最後の願いは、私じゃなくて梢に使おう。','v5_6')
add('v6_real','星のレシートを希に見せる','v6_tag',{after:[605]})
add('v7_past','ベンチの切符で終点へ','v7_now',{after:[704]})
add('v8_diary','鏡の私にも、日記を回す','v8_join',{after:[803]})
add('v9_study','残り時間を黒板に書く','v9_rest',{after:[905]})
add('v10_secret','あのキツネを描き足す','v10_fox',{after:[1003]})
add('v11_one','一緒に投票箱を作る','v11_vote',{after:[1103]})
add('v12_red','糸に絡んだ氷を拾う','v12_ice',{after:[1205],clear:true})
desc('v6_lie','箱に戻したと言ったので、「なくした」と言い出せない。')
desc('v9_track','走ったあとは残り20分。もう時計台には寄り道できない。')
for(const [k,info] of Object.entries(week)){
 if(k==='z'||k==='back')continue;
 let id='v13_'+k,count=k.split('a').length-1;
 if(k.length>=4&&count>=3){
 add(id,'照明と衣装を組み合わせた試演をする','v13_test',{after:[1307]})
 desc(id,'魔法を三度以上使った。使い方がわかってきた。')
 }
 if(k.length===6&&k[0]+k[2]+k[4]==='bbb'){
 add(id,'千秋に開演の合図を頼む','v13_3')
 desc(id,'千秋と過ごした三日間。今なら一緒に舞台を作れる。')
 }
 if(k.length===6&&k[5]==='b'&&count>0)add(id,'伊吹に、魔法が解けるまで待ってもらう','v13_5')
}
S('v13_test','光の仕込み','演劇部・試演の日','anime','love','千秋の衣装を光が通る。星空の模様を、今度こそ自分たちの手で。\n二人で照明の色を少しずつ変えながら、本番の幕が上がるのを待った。','v13_7')
// A second discovery on a replay opens one more path, independently for each title.
add('v5_z','梢と二人で一つずつ願う','v5_pair',{after:[506]})
S('v5_pair','三つの鈴','石段・梢と二人','art5','spring','「一個目は、梢が明日ベストを出すこと！」／「待って、タイムは自分で出したい。そっちの願い、戻せる？」\n私は二つ目の鈴を鳴らして、記録の願いを消した。三つ目なら、いい使い方を知ってる。','v5_6')
add('v6_z','箱の中の、もう一つの包みを探す','v6_double',{after:[606]})
S('v6_double','嘘と星の値段','洋菓子店のテラス','jewel','love','袋の底に星が二つ。驚く私を見て、希のほっぺがみるみる赤くなった。\n「待って、まだそれ、見てほしくなかった！」／二個目の星には小さなバースデーカードが添えてあった。','v6_6')
add('v7_z','体育館の天井の星を数える','v7_sky',{after:[704]})
S('v7_sky','切符の行き先','夜の体育館','paper','night','一つ、二つ。星に見えたのは、天井に引っかかった銀色の風船だった。\nベンチで真琴が同じものを数えてた。赤い切符を二枚、私に差し出す。','v7_now')
add('v8_z','白紙の日記に二人の名前を書く','v8_names',{after:[805]})
S('v8_names','裏返しの順位表','鏡の向こう側','art8','night','文と仁美の名前を続けて書くと、すぐに「私も入れて」って、鏡の向こうから私の声がした。','v8_join')
add('v9_z','三脚を一緒に持ってくれる人を募る','v9_5',{after:[903]})
add('v10_z','返事のいらない手紙を、先に書く','v10_6',{after:[1002]})
add('v11_z','一票だけの色を、定規で探す','v11_lens',{after:[1106]})
S('v11_lens','空っぽの流行','窓のそば','art11','spring','定規の端に、小さな本物の虹が見えた。\n「芽依には、どう見える？」。私は定規をひっくり返して、そっと本人に渡した。','v11_5')
add('v12_z','二人ぶんの手袋を縫う','v12_mend',{after:[1204]})
S('v12_mend','記憶のかけら','冬の記憶','art12','night','針を通すたびに、白い手袋から小さな氷がこぼれる。\n「寒かったね」。誰にともなくつぶやいた。手の中の氷が、頷いた気がした。','v12_ice')
add('v13_z','去年の衣装のポケットを探す','v13_pocket',{after:[1303]})
S('v13_pocket','文化祭カレンダー','衣装倉庫','art13','night','衣装の内ポケットに、七色のセロハン。千秋のメモが挟まっていた。／「これに光を通したら、きっときれいだよ」\n私は一週間の予定を書き直した。七日間を全部、照明の研究に使う。','v13_test')
add('v4_z','水野先輩に相談しに行く','v4_talk',{after:[405]})
S('v4_talk','ガラスの放課後','紫陽花の通学路','art4','spring','「見られなくてもやりたいこと、ひとつある？」／水野先輩の声を聞いたら、ふっと答えが出た。\nこの声で、お昼の放送をやってみたい。','v4_7')
