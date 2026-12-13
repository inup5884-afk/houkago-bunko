// Optional, small bridge to the reading-time engine.
const readingActivity=(()=>{
 let ready=false,lastSet='';
 let lastPage='';
 function set(volume,kind){
   if(!ready||typeof readingTime==='undefined'||typeof readingTime.set!=='function')return;
   const key=volume+'|'+kind;if(key===lastSet)return;lastSet=key;
   try{readingTime.set(volume,kind)}catch{}
 }
 function event(type,label){
   if(!ready||typeof readingTime==='undefined'||typeof readingTime.event!=='function')return;
   try{readingTime.event(type,String(label??''))}catch{}
 }
 function install(){ready=true}
 function page(key){if(!ready||lastPage===key)return;lastPage=key;event('page','')}
 return {install,set,event,page,newVisit(){lastPage=''}}
})();
