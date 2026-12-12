// One or two touches of colour at the word where the voice changes.
// Each phrase is scoped to a scene. Repeated words elsewhere stay unmarked.
const voiceScore={
 open:'hesitate 好きでもない子|flutter 『明日も話したい』|uneasy ……湊？|shy ちょっと恥ずい|flutter 明日も話したい。|brave ……よし|quiet ……そこか|joy 座高',
 pencil:'brave 好きなやつにしか|joy やった|flutter 好きかも|lonely ……そっか|warm ひざを曲げている',
 basket:'shy みづ……|joy 二人で吹き出した|brave 美月から手紙ほしい|shy 呼んだわ、名前|flutter 小声で「湊」',
 later:'lonely 葉っぱになっていた',joke:'regret さっきの、なし',sun:'joy 次の角で',moon:'quiet ほんとに|warm 二人ぶん',
 hina:'joy ずっと楽しみ',forget:'chill 誰だっけ',double:'chill 出席、代わっといたよ',third:'warm 相手の音',fish:'shy 真っ赤',loop:'uneasy 全員ぶん',
 ritsu:'lonely 桜が一日ぶん|uneasy 名前を書けない|ache 自分が押してほしかった|warm 横にいるから|brave 震えた字で|relief 俺も少しだけ',
 truthA:'relief よかった|uneasy 私の席、まだある|brave 私の話も聞いてよ',
 fin10011:'warm 小さく花丸',fin10012:'flutter 何度も思い出した',fin10013:'hesitate これ、もらってくれる',fin10014:'joy 永久保存',fin10017:'brave 私のほうから',fin10019:'warm 初めて二人とも',
 blue:'hesitate わたしの代わりに|lonely へこむ笑|joy そっちかあ|uneasy ずっと「ん」|hesitate ずるいんだけどさ|flutter 半分ずつ|warm 紬にだから|uneasy 断りにくい',
 dent:'warm 今日はへこんどこ|relief 笑わせてくれるんだな|joy うれしかった|ache 最初は。',
 essay:'regret ごめんね|hesitate 打ってから消した|brave 読ませて|lonely わたし持ってないんだ',
 foam:'uneasy 来なくていいって|quiet 体育館の前通れない',
 kanon:'flutter 景色の見え方が好き|regret 送っちゃうんだ|ache 少しだけ、甘い',
 forever:'lonely 困ったみたいに',erase:'regret まだ机に入っている',
 talk:'brave 私が書いたの|regret ……ごめんね|relief 話してくれてよかった|ache 悔しい|joy ああ、うれしい|flutter 両手で抱きしめた',
 bff:'relief 言ってくれたの、うれしかった|joy 本気でやだったの|ache 聞かない。',
 author:'brave かっこいい',autoB:'chill 私が私より',tide:'warm 隣で海を',sota:'quiet ちゃんと待った',
 aside:'ache 紬の言葉まで|angry 脇役は、ごめんだ|warm 大事に思ってくれて',own:'relief 自分でいられた',truthB:'joy もっとかわいく|warm 同じ瞬間',
 fin10022:'lonely ひとり、体育館',fin10023:'brave 私が聞く番',fin10024:'warm 花音の好き',fin10028:'joy 楽しみで仕方がない',fin10020:'chill 青く染まって',
 rainy:'uneasy 私の名前、消して|quiet 何も言わなかった|angry そんなことするって思う|hesitate 黙ってたっけ',
 seri:'regret うそついた|warm あの子にしか|quiet 握れないもの',
 kasumi:'brave もっと前から|uneasy 質問に聞こえない|regret 私が先に決めていた|hesitate 最初から話せる',
 trustS:'uneasy 知らないまま',trustK:'quiet 同じ場面を見た気',blame:'regret ２になった',split:'angry みんなのものなの',tear:'brave 自分の声を聞く番',tape:'quiet しずくのほうの椅子',
 ownvoice:'relief ちょっと安心した|regret それがいやで|warm 二人ぶん、入って|relief 消さないでね',
 fin10031:'regret 謝り方',fin10032:'brave 訂正したのは、私',fin10035:'lonely 待てなかった八秒',fin10036:'warm 二人で聞いた',fin10030:'relief ふたりでやり直す',
 v4_z:'surprise 頭ごとない|warm 自分のせいにしてくれてた|hesitate ……いるんなら|warm 右足も出してよ',
 v4_1:'ache 陸くんだけ',v4_2:'lonely 一人も思い浮かばない',
 v5_z:'hesitate これ一つ目|surprise なんで知ってんの|shy 私のだと思ってた',
 v5_1:'ache うらやましい',v5_2:'uneasy 明日また同じ質問',
 v6_z:'joy せんべいくさい|warm 笑わせようとして|brave ごまかさずに言える',v6_1:'relief 許す。',v6_2:'warm また二人で',
 v7_z:'uneasy 握りしめていた|joy くすっと笑った|lonely あとで」までの切符',v7_1:'relief もう、いらなかった',v7_2:'joy 初めての高さ',
 v8_z:'warm 自慢したそうに|lonely もう三か月',v8_1:'relief 好きなものは増えていく',v8_2:'joy 私の中だけで二十点',
 v9_z:'joy 誰かに言いたくて|hesitate あのね。|brave 私も頼みたいことが',v9_1:'quiet 元気は残ってなかった',v9_2:'relief 大きな息|brave 私が決める',
 v10_z:'warm 上手になったね|regret からかわれたと思って|quiet いちばん好きなところ',v10_1:'lonely ここにはいない',v10_2:'angry まだ怒ってる|warm でも絵、見てって',
 v11_z:'warm 半分こしたんだった|hesitate ほんとに思ったこと。|warm 取ってあげたい',v11_1:'uneasy 見えそうなやつ',v11_2:'lonely 灰色に見えた',
 v12_z:'lonely もう一緒に滑らない|warm 二人とも。|regret ほめられる準備',v12_1:'relief 昔の顔で笑った',v12_2:'surprise 私の知らないくらい',
 v13_z:'uneasy 銀色の針|hesitate しんとして',v13_2:'brave 私からも',fin10135:'joy 手を振り返した',
 v14_z:'shy 恥ずかしかった|warm 私のために一生懸命|uneasy 誰に道を聞いてる',v14_1:'lonely 泣くのを我慢',v14_2:'relief 門を開けてくれた',
 v15_z:'warm ずっと残してた|joy せーので交換',v15_1:'quiet 思い出せなかった',v15_2:'warm 足元で鳴いてる',
 v16_z:'lonely 何が残るんだろう|surprise 『つづき』',v16_1:'regret 言い訳を考えた',v16_2:'joy 三杯おかわり',
 v17_z:'surprise 私が昨日こぼしたのと同じ色|hesitate 誰だっけ|shy 聞かなかったことにして',v17_1:'regret 言い方、ごめん',v17_2:'flutter 真壁くんも笑った',
 v18_z:'brave どうしても知りたくなった|quiet まだ知らない',v18_1:'lonely 消しゴムで白くした',v18_2:'brave 私が先に',
 v19_z:'uneasy 昨日と同じ夏服|surprise つっかえないで|quiet いちばんに|lonely 気づいてほしかった',v19_1:'lonely 一緒に笑った回数も',v19_2:'relief その声に追いついた',
 v20_z:'lonely 最後まで誰にも言えなかった|warm 見てた子がいる|surprise 私の分？',v20_1:'chill ゆっくり白くなる',v20_2:'relief 聞き慣れた',
 v21_z:'regret 私のせいで|warm ……今も|relief 自分の分も',v21_1:'uneasy どうしてもう放課後',v21_2:'brave 私も手を出した',
 v22_z:'uneasy ゆび、はなして|warm お母さんに話したいこと|quiet 雨で一つ',v22_1:'regret 私が言った言葉',v22_2:'relief 乾いた猫',
 v23_z:'chill 起こさないで|regret うるさいよ|uneasy 少しずつ冷たく',v23_1:'chill こつこつたたいてる',v23_2:'warm また会おう',
 v24_z:'uneasy 本人に聞かないまま|surprise からあげだったよ|regret 勝手に開けた日',v24_1:'lonely 手が動かない',v24_2:'quiet 叱られるより',
 v25_z:'regret 断るたび|brave 会いたいから|hesitate もう一回。|uneasy こんな感じだったら',v25_1:'lonely 連絡先を知らない',v25_2:'warm 一番高い枝',
 v26_z:'surprise 足、あったんだ|joy こよみちゃーん|lonely 三十年もひとり|joy へい、親分！',v26_1:'chill 君、今、足ある',v26_2:'joy 赤いはなまる',
 v27_z:'ache 悔しかったこと|warm 隣にいた姉|quiet 困ったな|warm 好きな人が入ってくる',v27_1:'chill そっくりな指',v27_2:'quiet 机の上に残った',
 v28_z:'uneasy 三十一人だった|warm なつかしい、これ|regret 決めようって|chill ずっと消えない',v28_1:'chill あなたから',v28_2:'relief 三年遅い約束',
 lastPage:'warm 今、二人で決めた|lonely 終わっちゃうのがいやで|quiet ほんの少し前',closeLast:'shy お風呂のとこ',bestLast:'regret 私が書かなきゃ',lastInk:'brave 明日も、一緒に読まない？'
};

const nightScore=[
 'uneasy うちの前にいる','hesitate 自分が言ったと思う','chill 貸してくれるって','surprise 金色の小さな舌','uneasy 誰にも言わないで',
 'lonely 帰りはお一人','chill 本人と交代','uneasy 私のジャージ','uneasy 一日ぶん消える','chill 開けたのも私','lonely 一本ずつ消えていく',
 'uneasy 誰かを隠すように','hesitate お忘れ物はありませんか','chill 家で熱を出してた','lonely 昔の私','surprise 着ぐるみが二体',
 'uneasy 誰かが私を呼んでる','surprise 目の前の圭','chill 先頭の私','chill 私の名前が増えた','uneasy 貸出簿にも同じ二人',
 'chill 私の声で言った','surprise 私がやった','uneasy たしかに私の字','chill 下からこっちを','lonely 楽譜から消えていく',
 'chill 私の卒業証書','hesitate 答えを先に言わないで'
];
nightScore.forEach((s,i)=>voiceScore['night'+(i+2)+'_start']=s);

const lastLines={
 again:'uneasy ゆっくり下がる',quiet:'brave 今、聞く',sleeve:'warm 仲直りする日',lamp:'hesitate あとで消せるように',
 page2:'uneasy 花音にも見せてない',page3:'chill 去年の私の声',h2:'chill 机の下でも',h4:'shy 照れくさそうに',h5:'surprise くしゃくしゃの紙',
 h8:'chill 青いインク',h12:'quiet ちょうちょの形',h16:'uneasy 小さな私',h20:'hesitate もう一回',h23:'lonely 最後まで読んでない',
 h27:'quiet つま先のはげた',h28:'chill いつまでも、いつまでも'
};
[
 'brave 私、返事したい','hesitate 読まないで','surprise 赤ペンを取った','uneasy 消えちゃうのかな','warm 誰かの大事なやつ',
 'surprise 二人ぶんの切符','relief 席を立たなくていい','quiet バツをひとつ','surprise 丸い豆がひとつ','regret 今ごろ気づいた',
 'warm 赤い毛糸','warm そっとスケート靴','relief ここにいるよ','uneasy 私の班の子の声','surprise 一人芝居の小さな看板',
 'surprise お祭りのポスター','hesitate 誰の足で','quiet 今日で百回目','warm ずっと取っておいた','lonely しょっぱかった',
 'uneasy もう、雨が','surprise 雨の音を取り出した','hesitate 何回も練習した','brave 教えてください','shy 二人なら',
 'joy お辞儀が深すぎて','brave 弾き間違えた曲','hesitate まだ読みたい？','warm 隣の席だった'
].forEach((s,i)=>lastLines['link'+(i+1)]=s);

const voiceInk=(()=>{
 // The colour is carried by a phrase and the speaker. The second number
 // is a single hesitation before the first letter, in milliseconds.
 const shades={
   flutter:['#ff9fbc',58],shy:['#ffad9a',82],warm:['#ffd6a0',18],
   joy:['#ffe080',0],brave:['#ffb17c',64],surprise:['#fff0ab',16],
   hesitate:['#d0c1ee',100],quiet:['#bbcbdc',54],uneasy:['#b3b8f2',80],
   lonely:['#92c5e8',100],ache:['#d7a7db',114],angry:['#ff9185',12],
   relief:['#99e4ce',54],chill:['#91d6e4',104],regret:['#cbafbe',68]
 };
 const pages=new WeakMap(),problems=[];
 function cue(text){
   const split=text.indexOf(' '),key=text.slice(0,split),phrase=text.slice(split+1);
   if(!shades[key]||!phrase||phrase.includes('\n'))problems.push(text);
   return {key,phrase}
 }
 function add(p,item){
   if(!pages.has(p))pages.set(p,[]);
   pages.get(p).push(item)
 }
 for(const [id,line] of Object.entries(voiceScore)){
   for(const part of line.split('|')){
     const item=cue(part),matches=nodes[id]?.pages.filter(p=>p.line.includes(item.phrase));
     if(matches?.length===1)add(matches[0],item);
     else problems.push(id+' '+part)
   }
 }
 for(const [id,line] of Object.entries(lastLines)){
   const item=cue(line),s=sideStories[id];
   if(s?.pages.at(-1).includes(item.phrase))add(s,item);
   else problems.push(id+' '+line)
 }
 const margin={page2:cue('chill 昨日の私'),page3:cue('uneasy 九秒目')};
 function score(p){
   if(p.accent&&!pages.has(p))add(p,cue(p.accent));
   return pages.get(p)||(margin[p.ink]?[margin[p.ink]]:[])}
 // Partition the original text without changing its characters, spacing or line breaks.
 function pieces(text,items){
   const runs=[],matches=[];
   for(const {phrase,key} of items){
     const at=text.indexOf(phrase);
     if(at>=0)matches.push({at,key,text:phrase})
   }
   let offset=0;
   for(const m of matches.sort((a,b)=>a.at-b.at)){
     if(m.at<offset)continue;
     if(offset<m.at)runs.push({text:text.slice(offset,m.at)});
     runs.push(m);offset=m.at+m.text.length
   }
   if(offset<text.length)runs.push({text:text.slice(offset)});
   return runs
 }
 function tint(el,key){
   if(!el||!key||!shades[key])return;
   el.dataset.tone=key;el.style.setProperty('--ink',shades[key][0])
 }
 function mount(row,run){
   const part=document.createElement('span');
   if(run.key){part.className='inkword';tint(part,run.key)}
   part.textContent=run.text;
   row.append(part);
   return part
 }
 function pause(key){return opts.visual==='full'&&key?shades[key][1]:0}
 function still(container,p){
   const items=score(p);
   if(!container||!items.length)return;
   const body=container.querySelector('p'),walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
   const texts=[];while(walker.nextNode())texts.push(walker.currentNode);
   for(const node of texts){
     const runs=pieces(node.data,items);
     if(!runs.some(r=>r.key))continue;
     const fragment=document.createDocumentFragment();
     for(const run of runs){mount(fragment,run);tint(container,run.key)}
     node.replaceWith(fragment)
   }
 }
 return {score,pieces,tint,mount,pause,still,problems}
})();
