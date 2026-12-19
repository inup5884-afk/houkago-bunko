// A position is a stable page id, or an explicit question. A page number
// alone stopped being unambiguous when 1.1 and 1.3 appended new scenes.
function placeInBook(pos){
 const n=pos?.path&&routeScene(pos.path);
 if(!n)return;
 return pos.p===n.pages.length?'question':pageKey(n,pos.p)
}
function restorePosition(pos,r){
 const n=pos?.path&&routeScene(pos.path);
 if(!n||pos.end)return;
 if(pos.at==='question')pos.p=n.pages.length;
 else if(pos.at){
   const j=n.pages.findIndex((_,i)=>pageKey(n,i)===pos.at);
   if(j!==-1)pos.p=j
 }else{
   const old=n.pages.filter(p=>!p.interlude);
   const oldPage=old[pos.p],plain=n.id+':'+pos.p;
   const appended=oldPage&&(oldPage.added||oldPage.deep);
   const oldKey=plain.replace(/:\d+$/,':'+(oldPage?.deep?'deep:':oldPage?.added?'added:':'')+pos.p);
   if(pos.p===old.length||appended&&r.read.includes(plain)&&!r.read.includes(oldKey))pos.p=n.pages.length;
   else if(oldPage)pos.p=n.pages.indexOf(oldPage)
 }
 pos.at=placeInBook(pos)
}
function stamp(pos){
 if(pos)pos.at=placeInBook(pos);
 return pos
}
function readingStore(key,db){
 let raw=null,dirty=false,failed=false,invalid=false;
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const union=(a=[],b=[])=>[...new Set([...a,...b])];
 function parse(value){
   if(!value)return {books:{},opts:{}};
   const data=JSON.parse(value);
   if(!data?.books||typeof data.books!=='object'||Array.isArray(data.books))throw Error('book data');
   data.opts??={};
   for(const r of Object.values(data.books)){
     for(const k of ['read','finished','visited','seen'])r[k]??=[];
     for(const k of ['read','finished','visited','seen','views','discovered','postscript','pictures']){
       if(r[k]!=null&&!Array.isArray(r[k]))throw Error('reading list')
     }
     r.routes??={};
     if(!Object.values(r.routes).every(path=>Array.isArray(path)&&path.length&&path.every(id=>nodes[id])))throw Error('branch');
     for(const pos of [r.save,r.mark]){
       if(pos&&(!Array.isArray(pos.path)||!pos.path.length||!pos.path.every(id=>nodes[id])||
          !Number.isInteger(pos.p)||pos.p<0||pos.p>nodes[pos.path.at(-1)].pages.length))throw Error('reading position')
     }
     restorePosition(r.save,r);restorePosition(r.mark,r)
   }
   return data
 }
 function status(bad){
   failed=bad;
   const bar=document.getElementById('savewarning');
   if(!bar)return;
   bar.hidden=!bad;
   bar.querySelector('span').textContent=invalid?'読書記録を開けません。元の記録は上書きしません。':'保存できません。閉じると今回の進みが消えます。';
   document.body.classList.toggle('unwritten',bad);
   document.querySelectorAll('.savestatus').forEach(el=>el.textContent=label())
 }
 function label(){return failed?'保存できていません。閉じる前にもう一度保存してください。':'ここまでの進み具合は保存されます。'}
 function read(){
   let data;
   try{raw=localStorage.getItem(key)}catch{status(true);return}
   try{data=parse(raw)}catch{invalid=true;status(true);return}
   Object.assign(db.opts,data.opts);
   db.books=data.books;db.last=data.last;db.lastNight=data.lastNight
 }
 // Only use the other tab's values for fields we did not edit. Permanent
 // discoveries grow by union; conflicting route IDs retain both trails.
 function merge(remote,base,moved){
   function take(local,next,old={}){
     for(const [k,v] of Object.entries(next))if(equal(local[k],old[k]))local[k]=v
   }
   take(db.opts,remote.opts,base.opts);
   if(!moved&&db.last===base.last&&db.lastNight===base.lastNight){
     db.last=remote.last;db.lastNight=remote.lastNight
   }
   for(const [id,other] of Object.entries(remote.books)){
     const r=db.books[id],prev=base.books[id]||{};
     if(!r){db.books[id]=other;continue}
     for(const k of ['finished','seen','visited','read','views','postscript','discovered','pictures']){
       if(other[k])r[k]=union(r[k],other[k])
     }
     for(const [k,items] of Object.entries(other.sideSeen||{})){
       const seen=r.sideSeen??={};
       seen[k]=union(seen[k],items)
     }
     for(const k of ['trails','picks','bonusPicks']){
       if(other[k])take(r[k]??={},other[k],prev[k])
     }
     for(const path of Object.values(other.routes)){
       const stem=path.at(-1);let k=stem,j=1;
       while(r.routes[k]&&!equal(r.routes[k],path))k=stem+'~'+(++j);
       r.routes[k]=path
     }
     if(other.extraSave&&equal(r.extraSave,prev.extraSave))r.extraSave=other.extraSave;
     if(other.comic&&equal(r.comic,prev.comic))r.comic=other.comic;
     if(other.mark&&equal(r.mark,prev.mark))r.mark=other.mark;
     if(other.save&&!(moved&&r===log)&&equal(r.save,prev.save))r.save=other.save
   }
   revealLastBook()
 }
 function sync(moved=false){
   const disk=localStorage.getItem(key);
   if(disk===raw)return false;
   let remote;
   try{remote=parse(disk)}catch(e){invalid=true;throw e}
   const base=parse(raw);
   merge(remote,base,moved);
   raw=disk;return true
 }
 function write(moved=false){
   dirty=true;
   try{
     if(invalid){
       // Never discard an unreadable save on retry. If the stored copy was
       // restored externally, merge the readable data before trying again.
       const disk=localStorage.getItem(key);
       if(!disk||disk===raw)throw Error('Unreadable');
       const fixed=parse(disk);
       merge(fixed,{opts:{},books:{}},moved);
       raw=disk;invalid=false
     }
     sync(moved);
     const value=JSON.stringify(db);
     if(value!==raw)localStorage.setItem(key,value);
     raw=value;dirty=false;
     if(failed)status(false);
     return true
   }catch{status(true);return false}
 }
 function refresh(){
   if(invalid||failed)return;
   try{
     if(!sync())return;
     // A nearly simultaneous write can have committed without our events.
     const disk=parse(raw);
     const missing=Object.entries(db.books).some(([id,r])=>{
       const old=disk.books[id]||{};
       return ['finished','visited','read','views','postscript','discovered','pictures'].some(k=>r[k]?.some(x=>!old[k]?.includes(x)))||
         Object.entries(r.sideSeen||{}).some(([k,list])=>list.some(x=>!old.sideSeen?.[k]?.includes(x)))
     });
     if(missing||dirty)write();
     if(mode==='shelf'&&!panel.open)shelf()
   }catch{status(true)}
 }
 function otherMark(r){
   if(invalid)return;
   try{
     const fresh=parse(localStorage.getItem(key)).books[readingBook().id]?.mark;
     if(fresh&&!equal(fresh,r.mark))return fresh
   }catch{status(true)}
 }
 function backup(){
   const link=document.createElement('a');
   const url=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));
   link.href=url;link.download='放課後文庫-読書記録.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 return {read,write,label,otherMark,backup,refresh,ok:()=>!failed}
}
