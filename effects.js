// Short mono Foley. A fixed seed makes clues sound the same on every listen.
// Synthesis is lazy. Only the effects the reader encounters are rendered.
const effects=(()=>{
 const rate=24000,pi=Math.PI,tau=pi*2,bank={};
 function define(key,name,length,make,spooky=false){
   bank[key]={name,length,make,spooky}
 }
 let buf,seed;
 function random(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 function wave(t,d,f,vol,fall=3,attack=.006,end=f,wobble=0){
   let start=Math.round(rate*t),count=Math.min(buf.length-start,Math.round(rate*d));
   let phase=0;
   for(let i=0;i<count;i++){
     const x=i/rate,u=x/d;
     phase+=tau*(f+(end-f)*u+wobble*Math.sin(32*x))/rate;
     buf[start+i]+=vol*Math.sin(phase)*Math.min(1,x/attack,(d-x)/.018)*Math.exp(-fall*u)
   }
 }
 // One-pole high- and low-pass pair, with a soft attack and release.
 function air(t,d,lo,hi,vol,attack=.004,fall=3){
   const start=Math.round(t*rate),count=Math.min(buf.length-start,Math.round(rate*d));
   const a=1-Math.exp(-tau*hi/rate),b=1-Math.exp(-tau*lo/rate);
   let h=0,l=0;
   for(let i=0;i<count;i++){
     h+=a*(random()-h);l+=b*(h-l);
     const x=i/rate;
     buf[start+i]+=vol*(h-l)*Math.min(1,x/attack,(d-x)/Math.min(.08,d*.32))*Math.exp(-fall*x/d)
   }
 }
 function hit(t,f,v=1,d=.18){
   air(t,.045,420,6400,.12*v,.001,6);
   wave(t,d,f,.15*v,7,.001,f*.82);
   wave(t,d*.6,f*2.3,.047*v,6,.001,f*2)
 }
 function metal(t,f,d,v=1){
   for(const [ratio,a,b] of [[1,1,1],[2.04,.32,.7],[2.74,.16,.5],[4.12,.1,.34]]){
     wave(t,d*b,f*ratio,v*a*.105,6,.002)
   }
   air(t,.05,1300,8200,.04*v,.001,5)
 }
 function note(t,f,d=1,v=1){
   wave(t,d,f,.13*v,4,.008);
   wave(t,d*.8,2*f,.04*v,5,.005);
   wave(t,d*.5,3.01*f,.018*v,5,.004)
 }
 function ice(t=0){
   metal(t,1174,.265,.77);metal(t+.035,1670,.105,.47);
   air(t+.11,.07,480,2600,.09);
   metal(t+.21,1174,.225,.64);metal(t+.23,1810,.16,.5)
 }
 function ring(t,f=680){
   for(let j=0;j<9;j++){
     const at=t+.051*j,base=f*(j%2?1.057:1);
     metal(at,base*1.48,.29,.36);
     wave(at,.18,base*2.56,.009,3,.001);
     hit(at,167,.22)
   }
 }
 function busy(t=0){
   hit(t,850,.36,.07);
   for(let i=0;i<2;i++){
     let at=t+.095+.59*i;
     wave(at,.32,400,.085,0,.014);
     wave(at,.32,800,.009,0,.014);
     air(at,.32,420,1700,.008,.021,0)
   }
 }
 function paper(t,v=1){
   air(t,.16,740,5500,.18*v,.06,1.2);
   air(t+.1,.22,200,3300,.16*v,.065,1.6);
   for(let j=0;j<9;j++)air(t+.035+j*.023,.034,980,7600,.075*v,.001,3)
 }
 function steps(n,gap=.34,v=1,start=0){
   for(let j=0;j<n;j++){
     let t=start+j*gap,weight=(j%2?.76:1)*v;
     hit(t,145+random()*14,.57*weight,.2);
     air(t+.02,.155,80,670,.18*weight,.013);
     air(t+.065,.11,1800,5100,.025*weight,.023);
     hit(t+.094,228,.22*weight)
   }
 }
 function clap(t,v=1){
   for(let dt of [0,.012,.026])air(t+dt,.089,730,4700,.18*v,.001,5);
   air(t+.018,.17,270,1700,.28*v,.009,4);
   wave(t,.068,814,.056*v,5,.002,665);
   wave(t,.103,469,.107*v,7,.002,384);
   air(t+.06,.24,280,2600,.065*v,.01,3)
 }
 function ripple(t,f,v){
   wave(t,.12,f,.082*v,4,.003,1.52*f);
   wave(t+.04,.16,f*.62,.06*v,4,.005,.96*f);
   air(t,.15,1200,6100,.065*v)
 }
 function bird(t=0){
   for(let dt of [0,.238]){
     wave(t+dt,.112,1510,.046,1,.028,2210,90);
     wave(t+dt+.072,.085,1995,.025,2,.02,1395)
   }
 }
 function wind(t,d,v){
   air(t,d,48,276,.29*v,d*.43,.77);
   air(t+.14,d*.72,215,780,.079*v,d*.38,.4);
   wave(t,d,153,.011*v,.7,d*.43,136,2)
 }
 function flute(t,f,d,v=1){
   wave(t,d,f,.103*v,1,.08,f*1.002,3);
   wave(t,d,f*2,.019*v,1.5,.05,f*2.005,4);
   air(t,d,1000,3700,.02*v,.05,1)
 }
 function strings(t,f,d,v=1){
   for(let j=1;j<=8;j++){
     wave(t,d,f*j,v*.09/(j**1.35),.55,.19,(f-1)*j,2.3*j);
   }
   air(t,d,830,3100,.027*v,.09,1.1)
 }
 function pulse(t,v=1){
   wave(t,.16,90,.19*v,4,.015,47);
   wave(t,.16,162,.072*v,4,.021,105);
   wave(t+.163,.15,102,.155*v,5,.017,60)
 }
 function signal(t=0){note(t,784,.32,.49);note(t+.099,1046.5,.5,.43)}
 function chime(t=0){[659,523,587,392].forEach((f,j)=>metal(t+.333*j,f,1.65,.71))}
 function door(t,v=1){
   hit(t,350,.39*v);hit(t+.063,170,.73*v);
   air(t+.08,.33,38,740,.25*v,.064,1.8);
   wave(t+.08,.266,366,.032*v,1.3,.055,429,5)
 }
 define('touch','操作音',.14,()=>wave(0,.11,830,.029,5,.006));
 define('msg','メッセージの通知',.72,()=>signal());
 define('buzz','ポケットの振動',1,()=>{for(let t of [0,.34]){
   wave(t,.23,138,.068,.45,.035,151,3);wave(t,.24,276,.031,.2,.031,298);air(t,.22,64,820,.129,.083,.4)
 }});
 define('ring','スマホの着信',1.94,()=>{for(let i of [0,.88]){signal(i);note(i+.25,988,.44,.5);note(i+.41,659,.48,.55)}});
 define('phone','内線電話のベル',1.94,()=>{ring(0);ring(1.06)});
 define('busy','通話終了　プー、プー',1.1,()=>busy());
 define('busyIce','通話終了と氷の音',1.84,()=>{busy();ice(1.22)});
 define('call','発信と呼び出し音',1.22,()=>{note(0,622,.095,.35);note(.082,880,.127,.35);for(let f of [384,400,416])wave(.275,.69,f,.035,0,.03)});
 define('lift','受話器を取る音',.68,()=>{hit(0,246,.68);hit(.067,430,.55);air(.14,.49,460,3000,.054,.04,1.3)});
 define('typing','文字を打つ指',.87,()=>[0,.11,.19,.32,.57,.69].forEach((t,i)=>hit(t,760+i%3*120,.27,.047)));
 define('undo','送信取り消し',.33,()=>{wave(0,.17,740,.044,3,.008,375);hit(.14,260,.3)});
 define('flood','重なる通知',1.72,()=>[0,.38,.55,.82,.917,1.025].forEach((t,i)=>note(t,784*(i%2?1.33:1),.46,.43)));
 define('ice','氷がグラスに二度当たる音',.52,()=>ice());
 define('glock','同じ高さの鉄琴　二音',2.45,()=>{metal(0,1174,1.9,.74);metal(.21,1174,2,.67)});
 define('cup','グラスを置く音',.56,()=>{hit(0,220,.61);metal(.035,960,.39,.52)});
 define('snap','シャーペンの芯が折れる音',.23,()=>{hit(0,1250,.63,.055);air(.01,.053,2200,8900,.31,.001,6);hit(.073,1770,.27,.04)});
 define('click','シャーペンのノック',.27,()=>{hit(0,725,.51,.065);hit(.087,1087,.68,.07)});
 define('pencil','鉛筆が紙を走る音',1.34,()=>[0,.113,.24,.46,.58,.78,.96,1.07].forEach(t=>air(t,.075+.02*random(),1640,6800,.088,.024,.71)));
 define('rub','消しゴムでこする音',1.1,()=>{for(let i=0;i<6;i++)air(.148*i,.115,410,2440,.19,.051,.73)});
 define('paper','紙をめくる音',.42,()=>paper(0));
 define('letter','封筒を開く音',.88,()=>{paper(0,.73);paper(.245,.77);hit(.61,290,.21)});
 define('tear','紙が裂ける音',.68,()=>{for(let j=0;j<27;j++)air(j*.013,.042,380,2500+random()*1700,.17,.002,2.9);paper(.29,.6)});
 define('book','本を閉じる音',.74,()=>{paper(0);hit(.24,100,.72,.32);air(.24,.28,160,1500,.33)});
 define('stamp','はんこを押す音',.43,()=>{hit(0,220,.88);hit(.126,370,.3)});
 define('scissors','はさみの刃',.7,()=>{for(let t of [0,.34]){air(t,.18,1730,7690,.117,.093,1);hit(t+.15,890,.35)}});
 define('bell','学校のチャイム',2.77,()=>chime());
 define('ding','小さなベル',1.64,()=>metal(0,928,1.63,.78));
 define('doorbell','玄関のチャイム',2.16,()=>{metal(0,784,1,.68);metal(.47,622,1.57,.74)});
 define('keys','鍵を回す音',.79,()=>{for(let i of [0,.044,.126,.23])metal(i,1900+random()*440,.23,.34);hit(.325,680,.6);hit(.423,255,.53)});
 define('door','扉のノブ',.7,()=>door(0));
 define('knock','三度のノック',1.1,()=>{for(let t of [0,.24,.56]){hit(t,230,.89,.24);wave(t,.22,121,.097,5,.002)}});
 define('glass','窓を軽くたたく音',.87,()=>{for(let t of [0,.25]){hit(t,457,.45);metal(t,1183,.22,.28)}});
 define('chair','椅子が床をこする音',.82,()=>{air(0,.51,150,1200,.21,.066,1.01);wave(.05,.39,256,.029,.72,.08,176,25);hit(.435,167,.5)});
 define('foot','廊下の足音',1.62,()=>steps(4));
 define('run','走っていく足音',1.68,()=>steps(7,.197,.87));
 define('seven','トンネルの七つの靴音',2.63,()=>{steps(6,.31,.89);steps(1,0,.62,2.167)});
 define('camera','シャッター',.44,()=>{hit(0,460,.58,.07);air(.045,.11,620,4880,.25,.02);hit(.116,250,.67,.078);hit(.152,730,.45,.09)});
 define('tick','時計の秒針',2.19,()=>[0,1,2].forEach((t,i)=>hit(t,i===1?1550:1280,.48,.051)));
 define('eight','八秒を数える指',7.25,()=>{for(let i=0;i<8;i++)hit(i,343,.43,.1)});
 define('alarm','目覚まし時計',1.38,()=>{ring(0,867);ring(.57,867)});
 define('ball','体育館のバウンド',1.68,()=>{for(let [t,v] of [[0,1],[.55,.82],[.97,.58],[1.28,.45]]){hit(t,201,v*.64,.21);wave(t,.22,140,.14*v,5,.004,80);wave(t+.088,.26,174,.038*v,5,.015,146);air(t+.06,.27,80,720,.054*v)}});
 define('clap','拍手ひとつ',.25,()=>clap(0));
 define('applause','客席の拍手',2.23,()=>{for(let i=0;i<85;i++){let t=(random()+1)*.934;clap(t,.186*(1.05-t*.4))}});
 define('three','最後の三拍だけ速い拍手',1.98,()=>[0,.49,.97,1.176,1.389].forEach(t=>clap(t,.84)));
 define('fourth','靴で答える四拍目',1.4,()=>{[0,.206,.418].forEach(t=>clap(t,.72));hit(.646,162,.96,.28)});
 define('skate','氷を滑る刃',1.48,()=>{air(0,.71,1100,6700,.24,.25,1.3);air(.63,.66,460,4000,.17,.17,1.1)});
 define('crack','氷のひび',.74,()=>{for(let t of [0,.14,.2]){hit(t,660,.69,.15);metal(t+.016,1642+random()*240,.4,.35)}});
 define('jingle','小さな鈴',1.38,()=>{for(let t of [0,.095,.23]){metal(t,1476+random()*75,.94,.43);metal(t+.08,1970,.45,.31)}});
 define('drums','祭りの太鼓',1.8,()=>[0,.28,.84,1.12].forEach(t=>{hit(t,186,.51,.25);wave(t,.48,94,.142,4,.008,66)}));
 define('twinkle','星の曲の最初の三音',1.64,()=>[392,392,587].forEach((f,j)=>note(.366*j,f,.91,.67)));
 define('piano','音楽室のピアノ',2.31,()=>[330,392,494,587].forEach((f,i)=>note(i*.28,f,1.42,.72)));
 define('miss','弾き直した三つの和音',2.22,()=>[0,.62,1.22].forEach((t,j)=>[261,330,370+j*4].forEach(f=>note(t,f,.92,.42))));
 define('bow','弓を引く音',1.8,()=>{strings(0,392,.69,.78);strings(.66,523.25,1.06,.83)});
 define('flute','遠くの笛',1.97,()=>[587,659,784].forEach((f,j)=>flute(.41*j,f,j===2?.89:.411,.68)));
 define('echo3','川から三度戻る笛',2.55,()=>[0,.72,1.44].forEach((t,i)=>{flute(t,587,.245,.81-i*.23);flute(t+.21,784,.377,.73-i*.2)}));
 define('whistle','口笛',1.92,()=>{flute(0,880,.39,.59);flute(.37,784,.32,.58);flute(.73,659,.73,.59)});
 define('bird','二度鳴く鳥',.61,()=>bird());
 define('broadcast','校内放送の合図',1.69,()=>{air(0,1.44,390,2780,.041,.035,.86);[554,440,494].forEach((f,j)=>note(.32*j,f,.73,.49))});
 define('static','途切れた放送',.82,()=>{air(0,.39,590,4150,.158,.013,1.8);hit(.245,435,.31);air(.47,.157,770,6600,.095)});
 define('cutBird','雑音のあとの二声',1.39,()=>{air(0,.36,390,3310,.186,.041,1.72);hit(.215,290,.31);bird(.62)});
 define('wind','風の通り道',2.77,()=>wind(0,2.61,.77));
 define('waves','波打ち際',3.37,()=>{wind(0,2.85,1);air(.47,2.55,520,3200,.057,.64,1.1);air(.2,2.7,40,320,.21,.74,.69)});
 define('drop','落ちるしずく',.55,()=>ripple(0,814,.89));
 define('splash','水たまりを踏む音',1.08,()=>{hit(0,145,.69);air(.016,.44,380,4200,.27,.06,2.7);for(let j=0;j<13;j++)ripple(.03+j*.041,490+random()*364,.35)});
 define('rain','傘を打つ雨',3.13,()=>{air(0,3,220,2800,.043,.22,.1);for(let j=0;j<84;j++){let t=.07+(random()+1)*1.39;hit(t,840+random()*580,.115+.095*random(),.065)}});
 define('train','線路の継ぎ目',2.83,()=>{air(0,2.7,38,372,.44,.29,.48);for(let t of [.15,.94,1.73])for(let k of [t,t+.165]){hit(k,149,.63,.29);wave(k,.4,355,.029,4,.022,349)}});
 define('steam','夜汽車の汽笛',2.54,()=>{wind(0,2.22,.45);for(let f of [370,463,556])wave(.085,1.96,f,.039,.78,.32,f*.963,1.13)});
 define('breath','すきまから漏れる息',1.43,()=>{air(.05,.86,352,1567,.167,.24,1.4);air(.34,.61,654,3600,.062,.15,2)},true);
 define('heart','重なる鼓動',1.72,()=>{pulse(.04);pulse(.977,.83)},true);
 define('behind','一拍遅れる足音',2.3,()=>{steps(3,.37,.74);steps(1,.37,.53,1.62);wind(.23,1.91,.51)},true);
 define('reverse','裏返る鏡',2.28,()=>{for(let f of [288,576,581])wave(0,1.1,f,.035,0,1.03,f+.9);metal(1.078,579,1.17,.61);air(.52,.91,510,5100,.098,.45,.2)},true);
 define('shadow','影が近づく音',2.37,()=>{wind(0,1.94,.81);wave(.012,1.73,182,.059,.3,1.03,81);wave(.253,1.58,187,.051,.7,.86,85);hit(1.66,121,.5,.55)},true);
 define('fifth','五人目の弦',2.14,()=>{strings(.01,392,1.59,.6);strings(.41,389,1.64,.58)},true);
 define('broken','ずれた着信',1.84,()=>{for(let t of [0,.263,.73,1.12]){note(t,830-t*77,.58,.49);note(t+.057,847-t*74,.53,.32)}},true);
 define('ok','読了',2.85,()=>[392,494,587,784,988].forEach((f,j)=>note(.226*j,f,1.84,.83)));
 define('bad','未完',2.39,()=>[440,330,220].forEach((f,j)=>note(.32*j,f,1.5,.7)));
 define('tumble','ほうきが転がる音',1.37,()=>{air(.02,.24,180,2380,.12);hit(.23,153,.8,.33);hit(.48,211,.54);hit(.65,215,.42);hit(.77,219,.31);hit(.856,222,.24)});
 define('twin','二度のカチッと鈴',1.8,()=>{for(let t of [0,.42]){hit(t,725,.51,.065);hit(t+.087,1087,.68,.07)}metal(.76,1476,.98,.68);metal(.851,1970,.56,.31)});
 define('lateStar','少し遅れた四音目',2.64,()=>{[392,392,587].forEach((f,j)=>note(.366*j,f,.91,.67));air(1.23,.18,540,2740,.06,.06,.76);note(1.56,587,1,.61)});
 // Smaller sounds distinguish a classroom, gym, station and street even when
 // their background music is the same.
 define('post','ポストのふた',.92,()=>{hit(0,323,.57);paper(.087,.66);hit(.39,170,.69);metal(.408,620,.34,.34)});
 define('rubber','消しゴムが机で跳ねる音',.8,()=>[0,.267,.409,.485].forEach((t,j)=>hit(t,270-j*6,.74-j*.17,.1)));
 define('swoosh','ゴールネットを通る音',.88,()=>{air(.02,.29,650,3800,.19,.092,1.37);for(let i=0;i<8;i++)hit(.08+.018*i,560+random()*110,.151,.04);hit(.53,167,.72,.21)});
 define('pouch','筆箱のファスナー',.6,()=>{for(let i=0;i<26;i++)hit(.012*i+i*i*.00012,480+i*29,.161,.036);hit(.38,490,.42)});
 define('slide','教室の引き戸',1.26,()=>{hit(0,181,.48);air(.07,.66,42,600,.256,.17,1.04);for(let i=0;i<8;i++)hit(.1+.063*i,156,.114);hit(.691,171,.64,.32);hit(.769,320,.24)});
 define('coin','賽銭箱の十円玉',.84,()=>{[0,.116,.269,.357].forEach((t,i)=>{metal(t,1814+i*89,.23,.48);hit(t,253,.5-i*.084)})});
 define('bike','自転車のベル',1.752,()=>{hit(0,731,.28);metal(.024,1342,1.65,.49);metal(.161,1336,1.22,.46)});
 define('gate','改札を抜ける音',.84,()=>{note(.03,1320,.17,.33);hit(.11,274,.52);steps(2,.26,.57,.21)});
 define('latch','ロッカーの金具',.8,()=>{hit(0,450,.6);metal(.066,1140,.226,.31);hit(.214,159,.62);wave(.21,.4,340,.018,4)});
 define('chalk','黒板にチョーク',1.45,()=>{for(let t of [0,.28,.53,.882,1.12]){hit(t,550,.211,.071);air(t,.173,1760,5100,.096,.049,1.09);wave(t,.16,1553+random()*96,.009,.7,.061,1455,47)}});
 define('switch','放送卓のスイッチ',.258,()=>{hit(.012,626,.515,.045);hit(.058,363,.71,.089);air(.08,.138,380,3320,.061)});
 define('drawer','引き出しの開閉',1.27,()=>{air(0,.64,126,440,.372,.17,1.27);wave(.054,.516,213,.026,.64,.12,172,12);hit(.596,146,.87,.31);hit(.707,370,.22)});
 define('pin','画びょうの丸い頭',.64,()=>{hit(0,1408,.31,.043);metal(.045,2114,.369,.42)});
 define('umbrella','傘を開く音',1,()=>{hit(0,771,.46);air(.051,.297,410,2600,.19,.16,.34);hit(.246,166,.651);air(.24,.326,95,754,.205)});
 define('drip','傘から落ちるしずく',1.37,()=>[0,.31,.71,.965].forEach(t=>ripple(t,746+random()*139,.6)));
 define('chest','食器のふれあう音',1.1,()=>{hit(.002,284,.39);metal(.012,729,.36,.41);metal(.308,1242,.49,.42);metal(.453,1370,.27,.3)});
 define('blow','ろうそくを吹き消す音',1.07,()=>{air(0,.61,70,640,.316,.131,1.02);air(.05,.479,740,3540,.109,.17,1.44);hit(.487,950,.121,.041)});
 define('chain','ネックレスの鎖',.89,()=>{for(let j=0;j<16;j++)metal(.031*j,1811+random()*441,.129,.195);metal(.512,1351,.29,.35)});
 define('birdflight','すぐそばの羽ばたき',1.5,()=>{for(let j=0;j<5;j++){let t=j*.201;air(t,.17,200,1580,.24-.027*j,.056,1);air(t+.086,.13,1360,3300,.087-.01*j,.035,1)}});
 define('sweep','舞台の幕が開く音',1.66,()=>{air(0,1.25,166,2364,.14,.31,1.4);for(let j=0;j<12;j++)hit(.062*j,650+random()*160,.104,.059);hit(.889,296,.192)});
 define('turn','車輪が動き出す音',1.7,()=>{for(let j=0;j<4;j++){const t=j*.373;hit(t,135,.41,.32);air(t,.28,120,650,.186);wave(t,.19,439,.018,.8,.072,369,9)}});
 define('snow','積もった雪を踏む音',1.67,()=>{for(let t of [0,.628]){air(t,.35,310,3810,.126,.071,1.8);air(t+.13,.35,90,720,.198,.072,1.4);hit(t,122,.36,.26)}});
 define('brush','筆を水で洗う音',1.19,()=>{for(let i=0;i<6;i++){ripple(i*.123,484+i*31,.43);air(i*.14,.136,620,3880,.066,.039,1.5)}metal(.82,957,.207,.28)});
 define('paint','絵筆が紙をなぞる音',1.21,()=>{air(0,.42,400,1400,.133,.115,1);air(.51,.58,710,2750,.106,.18,1.35)});
 define('easel','額縁を掛ける音',.831,()=>{hit(.003,225,.65);air(.072,.225,244,1017,.128);hit(.303,272,.39);metal(.33,643,.404,.206)});
 define('sharpener','鉛筆を削る音',1.456,()=>{for(let j=0;j<4;j++){let t=j*.318;air(t,.24,459,3622,.177,.116,.73);air(t+.039,.18,110,710,.168,.092,.76);hit(t+.211,650,.157)}});
 define('kitten','小さな猫の鳴き声',1.051,()=>{for(let j=1;j<=5;j++){wave(.01,.209,471*j,.035/j,.39,.088,735*j,6*j);wave(.189,.6,732*j,.06/j,1.61,.037,452*j,5*j)}});
 define('whirr','古い録音機',1.76,()=>{hit(0,327,.429);air(.085,1.54,550,4010,.046,.03,1);for(let i=0;i<10;i++)wave(.112+i*.134,.139,156,.013,.66,.042,175,3)});
 define('tower','時計台の鐘',3.33,()=>{metal(0,349,3.14,.79);metal(.055,350,2.88,.45);metal(1.31,277,1.98,.77)});
 define('signal','短く二回、長く一回',1.59,()=>{for(let t of [0,.27])wave(t,.119,826,.047,.17,.009);wave(.69,.544,826,.043,.19,.009)});
 define('glint','七日間の魔法',1.659,()=>[0,4,7,11,14].forEach((k,i)=>metal(.087*i,659*2**(k/12),1.146,.43)));
 define('petals','桜並木のそよ風',2.24,()=>{wind(0,2.21,.69);for(let t of [.17,.48,.773,1.314])air(t,.363,1700,5240,.036,.086,1.42)});
 define('doorChime','喫茶店のドアベル',1.74,()=>{door(0,.43);metal(.215,1108,1.313,.43);metal(.349,1318,1.06,.4)});
 define('lost','遠くで軋む扉',1.97,()=>{door(0,.71);for(let n=1;n<4;n++)wave(.3,1.09,237*n,.035/n,.44,.41,371*n,7*n);hit(1.5,137,.43,.34)},true);
 define('inside','壁の向こうから二回',1.58,()=>{for(let t of [.06,.677]){wave(t,.34,156,.096,6,.017,110);wave(t+.026,.36,369,.023,4,.024,320);air(t,.21,42,610,.256)}} ,true);
 define('stretch','止まりかけのテープ',2.04,()=>{for(let n of [1,2,3])wave(.039,1.755,n*329,.043/n,.93,.32,n*118,4*n);air(.02,1.87,430,3900,.029,.04,1.2);hit(1.81,399,.316)},true);
 define('locked','鍵のかかった本',.51,()=>{hit(.008,377,.38,.08);hit(.13,270,.47,.123);metal(.158,1108,.29,.18)});
 define('bookmark','しおりを挟む音',.68,()=>{paper(.01,.6);metal(.167,1047,.436,.27)});
 define('unlock','新しい巻の解放',2.91,()=>{paper(0,.46);[392,494,659,784,988,1319].forEach((f,j)=>note(.17+.196*j,f,1.61,.58));metal(1.113,1568,1.65,.31)});
 function render(key){
   const spec=bank[key];if(!spec)return;
   seed=1234567;buf=new Float32Array(Math.ceil(rate*spec.length));spec.make();
   let peak=.001;
   for(let i=0;i<buf.length;i++)peak=Math.max(peak,Math.abs(buf[i]));
   const level=Math.min(1,.36/peak);
   for(let i=0;i<buf.length;i++)buf[i]*=level*Math.min(1,i/18,(buf.length-i-1)/300);
   const result=buf;buf=null;return result
 }
 return {bank,rate,render}
})();
