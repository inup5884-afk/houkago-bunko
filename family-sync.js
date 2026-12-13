// Opt-in. The book never receives a parent session or a copy of cloud data.
const familySync=(()=>{
 const home='https://houkago-reading-notes.inup5884.chatgpt.site/';
 const linkName='houkago.family.writer.v1',ackName='houkago.family.sent.v1';
 let sending=false,connecting=false,lastError='',stopped=false,retry=false;
 function get(name){try{return JSON.parse(localStorage.getItem(name))}catch{return null}}
 function link(){const v=get(linkName);return v?.key&&/^[a-f0-9]{64}$/.test(v.key)?v:null}
 function remove(key){
   if(link()?.key!==key)return;
   try{localStorage.removeItem(linkName);localStorage.removeItem(ackName)}catch{}
 }
 function badge(){
   if(!link())return '';
   return btn('family',lastError?'連携を確認':'親と共有中','version sharing','aria-label="保護者と連携中。共有の設定"')
 }
 function updateBadge(){
   if(mode!=='shelf')return;
   const el=app.querySelector('.tools .version');
   if(el)el.outerHTML=badge()||versionButton()
 }
 async function post(data,leaving=false){
   const body=JSON.stringify(data);
   if(leaving&&new Blob([body]).size>59000)throw Error('offline');
   const timer=new AbortController(),timeout=setTimeout(()=>timer.abort(),16000);
   try{
     const r=await fetch(home+'api/reader',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'text/plain;charset=UTF-8'},cache:'no-store',redirect:'error',
        keepalive:leaving,signal:timer.signal,body});
     if(r.status===401)return false;
     if(!r.ok||!(await r.json()).ok)throw Error('offline');
     return true
   }finally{clearTimeout(timeout)}
 }
 // Send only daily totals that changed. A retry replaces the day on the
 // server, so reconnecting cannot count the same page or time twice.
 function byDay(rows){
   const map=new Map();
   for(const r of rows){
     if(!map.has(r.day))map.set(r.day,[]);
     map.get(r.day).push({start:r.start,end:r.end,volume:r.volume,kind:r.kind,ms:r.ms,pages:r.pages,
       words:r.words,right:r.right,wrong:r.wrong,events:r.events})
   }
   return [...map].reverse()
 }
 function compact(rows){
   if(new Blob([JSON.stringify(rows)]).size<570000)return rows;
   const group=new Map();
   for(const r of rows){
     const id=r.volume+'-'+r.kind;
     if(!group.has(id))group.set(id,{...r,events:[]});
     else{
       const a=group.get(id);a.end=Math.max(a.end,r.end);
       for(const k of ['ms','pages','words','right','wrong'])a[k]+=r[k]
     }
   }
   for(const r of rows.slice(-50)){
     const a=group.get(r.volume+'-'+r.kind);a.events=a.events.concat(r.events).slice(-14)
   }
   return [...group.values()]
 }
 async function fingerprint(day){
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(day)));
   return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')
 }
 async function sync(force=false,leaving=false){
   const device=link();if(!device||stopped)return;
   if(sending){if(force||leaving)retry=true;return}
   sending=true;
   try{
     const {key}=device,{rows,enabled,failed}=readingTime.read();
     const ack=get(ackName)||{},status=String(enabled)+String(failed);
     const days=byDay(rows),now=Date.now();
     const pending=[];
     for(const [day,group] of days){
       const hash=await fingerprint(group);
       if(ack[day]!==hash)pending.push({day,rows:compact(group),hash})
     }
     if(!pending.length&&(force||ack.state!==status||now-(ack.at||0)>600000))pending.push({});
     for(const {day,rows,hash} of pending){
       if(link()?.key!==key||stopped)return;
       const ok=await post({op:'sync',key,day,rows,enabled,failed,revision:now},leaving);
       if(!ok){
         remove(key);lastError='連携が解除されました。必要な場合は、新しいコードで連携してください。';
         updateBadge();if(!document.hidden)toast('保護者との連携が解除されました');break
       }
       if(link()?.key!==key)return;
       const fresh=get(ackName)||{};
       if(day)fresh[day]=hash;
       for(const d of Object.keys(fresh))if(d.includes('-')&&!days.some(x=>x[0]===d))delete fresh[d];
       fresh.at=Date.now();fresh.state=status;
       localStorage.setItem(ackName,JSON.stringify(fresh));lastError='';
       if(leaving)break
     }
   }catch{lastError='まだ送っていない記録があります。通信が戻ると自動で送ります。'}
   finally{
     sending=false;updateBadge();stamp();
     if(retry){retry=false;void sync(true,document.hidden)}
   }
 }
 function stamp(){
   const label=panel.querySelector('.family-status');if(!label)return;
   const at=get(ackName)?.at;
   label.textContent=lastError||(link()?(at?'最終同期　'+new Date(at).toLocaleString('ja-JP'):'記録を送っています…'):'この端末だけに保存しています。')
 }
 function open(message=''){
   const paired=link(),info=readingTime.read();
   const settings=btn('toggleTime',info.enabled?'計測を休止する':'計測を再開する','slim');
   const connect='<section class="pairbox"><h3>保護者の端末と連携する</h3>'+
     '<p>保護者の端末で読書ノートにログインし、コードを発行してください。共有する内容を一緒に確認してから入力してください。</p>'+
     '<label for="family-code">連携コード（英数字12文字）</label>'+
     '<input id="family-code" placeholder="ABCD EFGH 2345" type="text" autocomplete="off" autocapitalize="characters" maxlength="22" spellcheck="false">'+
     '<label class="consent"><input id="share-agree" type="checkbox">この端末に残っている最長90日分と、これからの記録を保護者に共有します。</label>'+
     '<div class="actions">'+btn('connectFamily','確認して連携する','primary')+'</div></section>';
   const actions='<div class="actions">'+btn('syncFamily','今すぐ同期する','primary')+btn('stopFamily','この端末の連携を解除する')+'</div>';
   pop('読書の記録と保護者連携','<div class="timeintro"><b>'+(info.enabled?'読書時間を計測中':'計測を休止中')+'</b>'+settings+'</div>'+
    '<p>読書と復習の時間、表示ページ数、選んだ答え、結末、調べた言葉、復習の正誤を日時・巻ごとに記録します。ほかの画面に移った間や、操作が止まって2分を過ぎた分は数えません。</p>'+
    (info.failed?'<p class="family-error">記録を保存できません。ブラウザの保存設定と空き容量を確認してください。</p>':'')+
    '<h3>'+(paired?'保護者と連携中':'連携していません')+'</h3><p class="family-status"></p>'+
    (paired?'<p>記録を保護者の読書ノートに自動で送ります。共有を止めたいときはここで解除できます。</p>'+actions:connect)+
    '<p class="pair-message" role="status"></p><a class="parent-site" target="_blank" rel="noopener noreferrer" href="'+home+'">保護者用の読書ノートを開く</a>'+
    '<p class="timehelp">保護者の端末でログインしてください。読書の記録は最長90日分です。容量に応じて古い履歴から整理します。計測を休止しても、しおりや結末の保存は続きます。</p>'+
    btn('options','設定に戻る','slim'),'family');
   stamp();say(message)
 }
 function say(s){const el=panel.querySelector('.pair-message');if(el)el.textContent=s}
 async function connect(){
   if(connecting||link())return;
   const code=$('#family-code')?.value.normalize('NFKC').replace(/[\s-]/g,'').toUpperCase()||'';
   if(!/^[A-HJ-NP-Z2-9]{12}$/.test(code))return say('英数字12文字のコードを確認してください。');
   if(!$('#share-agree')?.checked)return say('共有する内容を確認し、チェックを入れてください。');
   if(readingTime.read().failed)return say('この端末に記録を保存できないため、連携できません。');
   const node=$('#family-code');
   connecting=true;node.disabled=true;say('連携を確認しています…');
   try{
     const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
     const ok=await post({op:'pair',code,key});
     if(!ok)return say('コードが違うか、有効期限が切れています。新しいコードを発行してください。');
     try{
       localStorage.removeItem(ackName);
       localStorage.setItem(linkName,JSON.stringify({key}))
     }catch{
       void post({op:'unlink',key}).catch(()=>{});
       return say('連携を保存できません。端末の空き容量を確認してください。')
     }
     lastError='';stopped=false;updateBadge();
     if(node.isConnected)open('連携しました。');else toast('保護者との連携を開始しました');
     void sync(true)
   }catch{say('連携できませんでした。通信を確認してから、もう一度お試しください。')}
   finally{connecting=false;node.disabled=false}
 }
 function unlink(){
   const device=link();if(!device)return open();
   stopped=true;remove(device.key);lastError='';updateBadge();
   void post({op:'unlink',key:device.key}).catch(()=>{});
   open('この端末からの共有を停止しました。送信済みの記録は保護者の画面から削除できます。')
 }
 function install(){
   window.addEventListener('storage',e=>{
     if(e.key===linkName){stopped=false;lastError='';updateBadge();if(panel.open&&panel.classList.contains('family'))open()}
     if(e.key===ackName)stamp()
   });
   document.addEventListener('visibilitychange',()=>{void sync(false,document.hidden)});
   window.addEventListener('online',()=>{void sync(true)});
   window.addEventListener('pagehide',()=>{void sync(false,true)});
   setInterval(()=>{if(!document.hidden)void sync()},20000);
   void sync(true)
 }
 function action(a){
   switch(a){
     case 'family':open();break;
     case 'toggleTime':readingTime.enable(!readingTime.read().enabled);open();void sync(true);break;
     case 'connectFamily':void connect();break;
     case 'syncFamily':void sync(true).then(()=>{if(panel.open&&panel.classList.contains('family'))open(lastError||'同期しました。')});break;
     case 'stopFamily':pop('保護者との連携を解除','<p>今後の共有を停止します。送信済みの記録は保護者の画面に残ります。</p><div class="actions">'+btn('family','戻る')+btn('unlinkFamily','連携を解除する','primary')+'</div>','family');break;
     case 'unlinkFamily':unlink();break;
     default:return false
   }
   return true
 }
 return {install,action,badge}
})();
