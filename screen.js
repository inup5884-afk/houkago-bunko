// Visual accents only affect the illustration layer. Nothing covers the reader controls.
const sceneVisuals=(()=>{
 const skipMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:true};
 const film={};
 function assign(key,names){for(const k of names.split(' '))film[k]=key}
 assign('message','msg buzz ring phone call typing flood broken signal');
 assign('rings','busy busyIce ice drop splash drip');
 assign('shadow','behind shadow lost inside stretch reverse fifth');
 assign('grain','static cutBird broadcast whirr');
 assign('shutter','camera');
 assign('beats','heart');
 assign('gleam','glint jingle ding twinkle coin chain');
 assign('snow','snow');
 assign('rain','rain umbrella');
 assign('petals','petals');
 assign('stage','sweep');
 assign('light','doorbell switch');
 const places={
   open:'petals',pencil:'petals',long:'petals',pressLast:'petals',fin10012:'petals',
   relay:'rain',trustK:'rain',night3_yard:'rain',night4_start:'rain',night22_start:'rain',
   night22_a:'rain',v22_z:'rain',v22_p2:'rain',v22_p3:'rain',v12_z:'snow',v16_1:'snow',night16_start:'snow',
   night16_b:'snow',v25_z:'snow',v25_p1:'snow',night25_start:'snow'
 };
 const ghost={red:8,double:2,forget:2,autoB:5,night2_start:9,night2_call:6,night16_start:2,night26_start:2,v8_z:2};
 function clear(){
   const stage=document.querySelector('#effects');
   stage.replaceChildren();stage.removeAttribute('data-weather');
   document.querySelector('#art').removeAttribute('data-double')
 }
 function motes(stage,kind){
   const wrap=document.createElement('div');wrap.className='weather '+kind;
   const amount=kind==='rain'?52:kind==='snow'?38:20;
   for(let j=0;j<amount;j++){
     const m=document.createElement('i'),z=(j*23%17)/17;
     const seconds=kind==='rain'?.74+.82*z:kind==='snow'?5+z*6:6+z*5;
     m.style.cssText='left:'+((j*37+6)%115-4)+'%;--alpha:'+(kind==='rain'?.34:.76)*(.54+.46*z)+';--z:'+(.51+z*.64)+';animation-duration:'+seconds+'s;animation-delay:-'+(j*3%19)*seconds/19+'s';
     wrap.append(m)
   }
   stage.append(wrap)
 }
 function draw(){
   const stage=document.querySelector('#effects'),artwork=document.querySelector('#art');
   document.body.dataset.visuals=opts.visual;
   if(skipMotion.matches||opts.visual==='off'||mode!=='read'){clear();return}
   const n=currentNode(),page=here(),id=n.id;
   const kind=state.p+1===ghost[id]?'shadow':id==='v27_z'&&!state.p?'stage':film[page.sfx]||'';
   let weather=places[id]||'';
   if(id==='relay'&&state.p<5||id==='v12_z'&&state.p===0||id==='open'&&page.pic==='phone')weather='';
   if(!['snow','petals','rain'].includes(weather))weather='';
   if(!weather&&['snow','petals','rain'].includes(kind))weather=kind;
   if(stage.dataset.weather!==weather){
     clear();stage.dataset.weather=weather;
     if(weather)motes(stage,weather)
   }
   stage.querySelector('.accent')?.remove();artwork.removeAttribute('data-double');
   if(!kind||kind===weather||['petals','rain','snow'].includes(kind))return;
   const veil=document.createElement('div');veil.className='accent '+kind;
   if(page.sfx)veil.dataset.cue=page.sfx;
   if(kind==='rings'&&page.sfx==='busyIce')veil.append(document.createElement('span'));
   if(kind==='shadow'&&opts.visual==='full')artwork.dataset.double='yes';
   stage.append(veil)
 }
 skipMotion.addEventListener?.('change',draw);
 return {clear,draw}
})();
function visualOptions(){
 return '<div class="fear visual" role="group" aria-label="画面効果"><span>画面効果</span>'+[['full','標準'],['soft','控えめ'],['off','オフ']].map(([key,label])=>
   btn('visual:'+key,label,'','aria-pressed="'+(opts.visual===key)+'"')).join('')+'</div>'+
   (matchMedia('(prefers-reduced-motion: reduce)').matches?'<small>端末の設定に合わせて動きを止めています。</small>':'')
}
function setVisual(level){
 if(!['full','soft','off'].includes(level))return;
 opts.visual=level;persist();sceneVisuals.clear();sceneVisuals.draw();
 document.querySelectorAll('[data-do^="visual:"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.do==='visual:'+level)))
}
