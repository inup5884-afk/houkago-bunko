// Soft plucked harmonics and short cues. No external audio files.
let ctx,master,echo,current='',musicTimer,beat=0;
function awaken(){
 try{
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)();
 master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 echo=ctx.createDelay();echo.delayTime.value=.31;const f=ctx.createGain();f.gain.value=.21;
 echo.connect(f);f.connect(echo);f.connect(master);
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 volume(); if(!musicTimer)score(current||'night');
 }catch{}
}
function volume(){if(ctx) master.gain.setTargetAtTime(opts.sound && !document.hidden?opts.vol/100:0,ctx.currentTime,.05)}
function tone(n,len,amp,delay=0,t='sine',reverb=true){
 if(!ctx||!opts.sound||document.hidden)return;
 const a=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=t;o.frequency.value=440*2**((n-69)/12);o.connect(g);g.connect(master);if(reverb)g.connect(echo);
 g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(amp,a+.018);g.gain.exponentialRampToValueAtTime(.0001,a+len);
 o.start(a);o.stop(a+len+.02);
}
function piano(n,d,v){tone(n,3,v,d);tone(n+12,1.2,v*.36,d);tone(n+19,.63,v*.1,d)}
const music={
 spring:[[50,57,64,66,69],[45,52,61,64,76],[47,54,62,66,73],[43,50,59,62,69]],
 love:[[48,55,64,71,74],[47,55,62,67,76],[45,52,60,67,71],[41,48,60,64,72]],
 night:[[45,52,60,64,71],[41,48,60,67,69],[48,55,62,64,67],[43,50,59,62,69]],
 dark:[[38,45,53,64,65],[34,41,52,57,64],[38,45,55,62,69],[33,45,52,58,64]]
};
function score(m){
 if(current===m&&musicTimer)return;current=m;clearTimeout(musicTimer);beat=0;
 if(!ctx)return;
 function next(){
 const c=(music[m]||music.night)[beat%4],slow=m==='dark',t=slow?.84:m==='spring'?.48:.62;
 if(opts.sound&&!document.hidden){
 piano(c[0],0,.086);piano(c[1],t,.044);piano(c[2],t*2,.048);
 if(!slow){piano(c[beat%2?3:4],.04,.072);piano(c[beat%2?4:3],t*3,.06);if(beat%3)piano(c[2]+12,t*4,.03)}
 else tone(c[4],3,.028,2);
 }beat++;musicTimer=setTimeout(next,t*6000);
 }next()
}
function cue(k){
 if(!ctx||!opts.sound)return;
 let line={msg:[76,83],bell:[76,71,72,67],ok:[67,71,74,79,83],bad:[69,64,57],touch:[82],tick:[89,89],snap:[101,83],ball:[42,39,37]}[k];
 if(line)line.forEach((n,i)=>tone(n,k==='snap'?.05:k==='touch'?.14:k==='ball'?.2:1.25,k==='touch'?.04:.105,i*(k==='snap'?.05:k==='tick'?.7:k==='msg'?.12:.26),k==='snap'?'triangle':'sine',k!=='snap'))
}
document.addEventListener('visibilitychange',volume);
