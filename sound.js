// The master feeds two independently adjustable busses. One music phrase at
// a time owns its own gain so already scheduled notes fade with their scene.
let ctx,master,musicBus,fxBus,duck,phrase,musicTimer,current='',requested='night',beat=0;
let activeSample,activeTap;
const samples=new Map();
const scaryTracks=new Set(['trace','haunt','pulse','dark','hush']);
function awaken(){
 if(!opts.sound)return;
 try{
   if(!ctx){
     const Audio=window.AudioContext||window.webkitAudioContext;
     if(!Audio)return;
     ctx=new Audio();
     master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
     duck=ctx.createGain();musicBus=ctx.createGain();fxBus=ctx.createGain();
     duck.connect(musicBus);musicBus.connect(master);fxBus.connect(master);
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
   volume()
 }catch{}
}
function fade(g,value,duration=.035){
 const a=ctx.currentTime;
 g.gain.cancelScheduledValues(a);g.gain.setTargetAtTime(value,a,duration)
}
function stopSample(s){
 if(!s)return;
 s.clearIndicator?.();
 fade(s.gain,0,.008);s.src.stop(ctx.currentTime+.052)
}
function stopFoley(){
 if(!ctx)return;
 stopSample(activeSample);stopSample(activeTap);activeSample=activeTap=null;
 fade(duck,1,.16)
}
function volume(){
 if(!ctx||!master)return;
 const listen=opts.sound&&!document.hidden&&opts.vol>0;
 fade(master,listen?opts.vol/100:0);
 fade(fxBus,opts.fx/100);
 if(!listen||!opts.fx)stopFoley();
 score(requested)
}
const music={
 spring:[[50,57,64,66,69],[45,52,61,64,76],[47,54,62,66,73],[43,50,59,62,69]],
 love:[[48,55,64,71,74],[47,55,62,67,76],[45,52,60,67,71],[41,48,60,64,72]],
 night:[[45,52,60,64,71],[41,48,60,67,69],[48,55,62,64,67],[43,50,59,62,69]],
 trace:[[47,54,62,73,78],[43,50,59,66,74],[40,47,55,62,66],[42,49,58,64,73]],
 haunt:[[38,45,53,64,65],[34,41,52,57,64],[38,45,55,62,69],[33,45,52,58,64]],
 pulse:[[40,47,55,59,66],[41,48,56,60,67],[40,47,54,58,67],[39,46,53,59,65]]
};
function musicBar(track,index,out,start){
 const c=music[track][index%4],t=({trace:.65,haunt:1.04,pulse:.47,spring:.48})[track]||.62;
 const notes=[];
 function sound(n,offset,len,amp,attack=.012,detune=0,glide=0){
   let o=ctx.createOscillator(),g=ctx.createGain(),a=start+offset,f=440*2**((n-69)/12)+detune;
   o.frequency.setValueAtTime(f,a);
   if(glide)o.frequency.linearRampToValueAtTime(f+glide,a+len);
   o.connect(g);g.connect(out);
   g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(amp,a+attack);
   g.gain.exponentialRampToValueAtTime(.00008,a+len);
   o.start(a);o.stop(a+len+.018);notes.push(o)
 }
 function piano(n,d,v){
   sound(n,d,2.87,v);sound(n+12,d,1.13,v*.36);sound(n+19,d,.57,v*.108);
   sound(n,d+.318,1.95,v*.18,.034,.45)
 }
 function bass(n,v){
   sound(n,0,t*7.8,v,.63);sound(n+12,.12,t*7.45,v*.46,.66,-.7,1.4)
 }
 if(track==='haunt'){
   bass(c[0],.092);sound(c[1],.35,6.2,.038,2.28,-.55,1.41);
   sound(c[2],.44,6.4,.029,2.14,.5,-1.9);
   sound(c[3],1.61,4.2,.022,2.44,1.8,-2.7);
   if(index%2===0){sound(c[4]+12,3.95,2.36,.018,.027);sound(c[4]+12,4.47,1.8,.011,.038,-2)}
 }else if(track==='trace'){
   bass(c[0],.062);
   for(let j of [0,1,3,4])sound(c[1]+(j===3?7:0),t*j,.81,j%3?.029:.049);
   piano(c[index%2?3:4],t*.5,.037);
   sound(c[2]+12,t*2.5,2.93,.019,.54)
 }else if(track==='pulse'){
   bass(c[0],.063);
   for(let j=0;j<3;j++){
     sound(c[0],j*t*2,.34,.113,.023,0,-15);
     sound(c[0]+12,j*t*2+.164,.28,.046,.015,0,-14)
   }
   sound(c[2],.2,3.44,.037,1.58,1.3,-2);
   sound(c[3],.38,3.08,.018,1.67,-1,1.1);
   if(index%2)sound(c[4],t*4.33,1.07,.023)
 }else{
   piano(c[0],0,.086);piano(c[1],t,.044);piano(c[2],t*2,.048);
   piano(c[index%2?3:4],.04,.072);piano(c[index%2?4:3],t*3,.06);
   if(index%3)piano(c[2]+12,t*4,.03)
 }
 return {notes,duration:t*6}
}
function score(m){
 requested=m;
 if(!ctx||!musicBus)return;
 let track=m==='dark'?'haunt':m;
 if(scaryTracks.has(track)&&opts.fear==='off')track='night';
 if(!opts.sound||document.hidden||!opts.vol||!opts.bgm)track='silent';
 const level=scaryTracks.has(track)&&opts.fear==='soft'?.49:1;
 fade(musicBus,opts.bgm/100*level);
 if(track===current)return;
 current=track;clearTimeout(musicTimer);musicTimer=null;beat=0;
 if(phrase){
   const p=phrase,short=track==='hush'||track==='silent';
   fade(p.out,0,short?.028:.087);
   for(const o of p.voices)o.stop(ctx.currentTime+(short?.16:.44));
   phrase=null
 }
 if(track==='hush'||track==='silent')return;
 const out=ctx.createGain();out.gain.value=0;out.connect(duck);
 const p=phrase={out,voices:new Set()};
 function play(){
   if(phrase!==p)return;
   if(!beat)fade(out,1,.093);
   const bar=musicBar(track,beat++,out,ctx.currentTime+.016);
   for(const osc of bar.notes){
     p.voices.add(osc);
     osc.onended=()=>{p.voices.delete(osc);osc.disconnect();if(p!==phrase&&!p.voices.size)out.disconnect()}
   }
   musicTimer=setTimeout(play,bar.duration*1000)
 }
 // Coalesce rapid page flips and skip-to-unread without producing stacked music.
 musicTimer=setTimeout(play,55)
}
function cue(k){
 const info=effects.bank[k];
 if(!info||!ctx||!opts.sound||!opts.vol||!opts.fx||document.hidden)return false;
 if(info.spooky&&opts.fear==='off')return false;
 if(!samples.has(k)){
   const pcm=effects.render(k),buf=ctx.createBuffer(1,pcm.length,effects.rate);
   buf.getChannelData(0).set(pcm);samples.set(k,buf)
 }
 const tap=k==='touch',gain=ctx.createGain(),src=ctx.createBufferSource();
 gain.gain.value=info.spooky&&opts.fear==='soft'?.38:1;
 src.buffer=samples.get(k);src.connect(gain);gain.connect(fxBus);
 const item={gain,src,until:ctx.currentTime+src.buffer.duration};
 if(tap){stopSample(activeTap);activeTap=item}
 else{
   stopSample(activeSample);activeSample=item;
   const g=duck.gain,a=ctx.currentTime;
   g.cancelScheduledValues(a);
   g.setTargetAtTime(.34,a,.02);
   g.setTargetAtTime(1,a+src.buffer.duration*.87,.23)
 }
 src.onended=()=>{
   if(activeSample===item){activeSample=null;item.clearIndicator?.()}
   if(activeTap===item)activeTap=null;
   gain.disconnect();src.disconnect()
 };
 src.start();if(!tap)markPlayback(k,item);return true
}
document.addEventListener('visibilitychange',volume);
window.addEventListener('pagehide',stopFoley);
window.addEventListener('pageshow',volume);
