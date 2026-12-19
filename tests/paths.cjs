const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const source=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(f=>!['reader.js','sound.js'].includes(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {library,nodes,ends,shownOptions,gallery,keepsakes,viewpoints,sideStories,signals,links,whispers,voiceInk,routeScene,pictureNames,pictureAlbum,returnsByEdge,schoolTales,ribbonComic,starComic,tideComic,wordList,wordBook}=vm.runInNewContext(source+'\n;({library:[...library,lastBook],nodes,ends,shownOptions,gallery,keepsakes,viewpoints,sideStories,signals,links,whispers,voiceInk,routeScene,pictureNames,pictureAlbum,returnsByEdge,schoolTales,ribbonComic,starComic,tideComic,wordList,wordBook})');
const used=new Set(),got=new Set();
assert.equal(keepsakes.length,library.length);
for(const [i,b] of library.entries()){
  assert(keepsakes[i].length===7&&keepsakes[i].every(Boolean),b.id+' bonus text');
  for(const pic of gallery(b,i))assert(fs.existsSync('assets/'+pic+'.webp'),b.id+' gallery '+pic)
}
const nights=library.flatMap(b=>b.night?[b.night]:[]);
for(const b of [...library,...nights]){
  const seen=new Set(),counts=new Set();
  const side=nights.includes(b);
  const special=side||b.id==='lastreader';
  const extra=b.list.filter(n=>n>10000);
  if(!special)assert.equal(extra.length,([9,8,8][library.indexOf(b)]||5)+(b.inspired?2:0),b.title+' extra endings');
  assert.equal(new Set(b.list).size,b.list.length);
  for(const x of b.list)assert(ends[x]?.hint&&ends[x].title&&ends[x].quote,'ending details '+x);
  function visit(id,path=[]){
    const n=nodes[id]; assert(n,'missing '+id);assert(!path.includes(id),'cycle '+id);used.add(id);
    assert(n.pages.length>0);for(const p of n.pages) assert(p.line&&fs.existsSync('assets/'+p.pic+'.webp'),p.pic);
    const next=n.next;
    if(typeof next==='number'){assert(ends[next]&&b.list.includes(next),'unknown ending '+next);got.add(next);return [next]}
    if(typeof next==='string')return visit(next,[...path,id]);
    const options=shownOptions(n,[...seen],[...path,id]);assert(options.length>=2 && options.length<=4,'choices '+id+' path '+path+' count '+options.length);
    counts.add(options.length);assert.equal(new Set(options.map(o=>o.to)).size,options.length,'duplicate target '+id);
    assert.equal(new Set(options.map(o=>o.label)).size,options.length,'duplicate action '+id);
    return options.flatMap(a=>visit(a.to,[...path,id]))
  }
  const first=new Set(visit(b.start));assert([...first].some(x=>ends[x].ok));assert([...first].some(x=>!ends[x].ok));
  if(!special)assert(extra.some(x=>first.has(x))&&extra.some(x=>!first.has(x)),b.title+' new first-read and replay endings');
  // Incomplete endings alone must not open the cleared-book options.
  for(const x of first)if(!ends[x].ok)seen.add(x);
  if(!side&&library.indexOf(b)>=3&&!special)assert(!visit(b.start).includes(extra[3]),b.title+' premature secret');
  for(let i=0;i<5;i++)for(const x of visit(b.start))seen.add(x);
  assert.equal(seen.size,b.list.length,b.title);assert(fs.existsSync('assets/'+b.cover+'.webp'));
  if(!side)assert.equal(counts.size,3,b.title+' should support 2,3,4 options');else assert(counts.size>=2);console.log(b.title,first.size,'->',seen.size,[...counts].sort().join('/'))
}
assert.equal(got.size,Object.keys(ends).length);assert.equal(used.size,Object.keys(nodes).length);
const points=Object.values(nodes).filter(n=>n.next.a).length;
const good=Object.values(ends).filter(e=>e.ok).length;
assert.equal(nights.length,28);
assert.deepEqual([library.length,points,got.size,good],[29,547,441,328]);
assert.equal(library.slice(0,28).flatMap(b=>b.list).filter(x=>ends[x].ok).length,261);
assert(nodes.tear.pages.some(p=>p.line.includes('返さないとって')));
assert(nodes.photoWhy.pages.some(p=>p.line.includes('……え？')));
const pages=Object.values(nodes).flatMap(n=>n.pages);
assert(library.every(b=>nodes[b.start].pages.filter(p=>p.added).length>=3));
assert.equal(pages.filter(p=>p.added).length,110);
assert.equal(pages.filter(p=>!p.interlude).length,3064);
assert.equal(pages.length,4807);
for(const [i,b] of library.entries()){
  assert(b.list.some(id=>ends[id].kind==='true'),b.id+' missing true ending');
  if(i<3)continue;
  const root=nodes[b.start];
  assert(root.pages.some(p=>p.accent)&&root.next.a.every(a=>nodes[a.to].pages.some(p=>p.interlude)));
  if(i<28)assert(root.pages.some(p=>p.pic==='memory'+(i+1)));
}
for(const n of Object.values(nodes)){
  const keys=n.pages.flatMap(p=>p.uid?[p.uid]:[]);
  assert.equal(keys.length,new Set(keys).size,n.id+' reused page key');
}
assert.equal(pages.filter(p=>p.deep).length,137);
const bank=Function(fs.readFileSync('effects.js','utf8')+';return effects')();
const scored=pages.filter(p=>p.sfx);
assert.equal(scored.length,624);
assert.equal(new Set(scored.map(p=>p.sfx)).size,112);
for(const page of scored)assert(bank.bank[page.sfx],page.sfx);
for(const [k,v] of Object.entries(bank.bank)){
  const pcm=bank.render(k);
  assert(v.name&&pcm.length>10&&pcm.every(x=>Math.abs(x)<=.361),k+' invalid sample');
  assert(pcm.some(x=>Math.abs(x)>.002),k+' empty');
}
const listening=Object.values(nodes).filter(n=>n.clips);
assert.equal(listening.length,8);
for(const n of listening){
  assert(n.clips.length===2&&n.next.a.length===2);
  for(const [k,label] of n.clips)assert(label&&n.pages.some(p=>p.sfx===k),k+' missing evidence')
}
assert.equal(nights.flatMap(b=>b.list).filter(x=>ends[x].ok).length,64);
console.log(Object.keys(bank.bank).length,'sample checks,',scored.length,'pages with sound effects');
for(const b of library)assert(viewpoints[b.start]?.length,'missing viewpoint '+b.title);
for(const [id,views] of Object.entries(viewpoints)){
  const n=nodes[id];assert(n.next.a);
  const lines=n.pages.map(p=>p.line).join('');
  for(const v of views){
    assert(v.name&&v.title&&v.echo&&v.first&&v.action&&v.last&&fs.existsSync('assets/'+v.pic+'.webp'),v.title);
    assert(lines.includes(v.echo),id+' missing scene quote '+v.echo)
  }
}
const views=Object.values(viewpoints).flat().length;
assert.equal(views,33);
console.log(pages.length,'pages,',nights.length,'night chapters,',views,'viewpoints');
console.log(points,'decisions',good,'complete',got.size-good,'incomplete');
console.log('OK',library.length,'books',used.size,'scenes',got.size,'endings');

const sides=Object.values(sideStories);
assert.equal(sides.length,45);assert.equal(Object.keys(links).length,29);assert.equal(Object.keys(whispers).length,10);
for(const n of Object.values(nodes))if(n.next.a){
 assert.equal(signals[n.id].length,n.next.a.length,n.id);
 assert.match(signals[n.id],/^[flbqc-]+$/);
}
for(const s of sides){
 assert(bank.bank[s.sound]&&s.pages.every(Boolean)&&s.choices.length>=2&&s.choices.length<=4,s.key);
 assert(fs.existsSync('assets/'+s.pic+'.webp'),s.pic);
 for(const a of s.choices)assert(a[1]&&a[2]&&a[3]&&/^[flbqc-]$/.test(a[0]))
}
assert.equal(Object.values(signals).join('').replaceAll('-','').length,1588);
assert.equal(sides.flatMap(s=>s.choices).length,95);
assert.equal(sides.reduce((sum,s)=>sum+s.pages.length+s.choices.reduce((m,x)=>m+x[3].split('~').length,0),0),338);
assert.equal(voiceInk.problems.length,0,voiceInk.problems.join(', '));
const tinted=pages.filter(p=>voiceInk.score(p).length);
assert.equal(tinted.length,313);
assert.equal(tinted.flatMap(p=>voiceInk.score(p)).length,331);
for(const b of library){
 assert(nodes[b.start].pages.some(p=>voiceInk.score(p).length),b.id);
 if(b.night)assert(nodes[b.night.start].pages.some(p=>voiceInk.score(p).length),b.night.id)
}
for(const p of [...tinted,...sides]){
 const original=p.line||p.pages.at(-1);
 const runs=original.split(/[／\n]/).flatMap(t=>voiceInk.pieces(t,voiceInk.score(p)));
 assert.equal(runs.map(r=>r.text).join(''),original.replace(/[／\n]/g,''));
 assert(voiceInk.score(p).length>0);
 assert.equal(runs.filter(r=>r.key).length,voiceInk.score(p).length,original)
}
console.log(sides.length,'side stories,',sides.flatMap(s=>s.choices).length,'side endings')

const vocab=new Set(),originals=new Set(),actualText=new Set(),revisited=new Set();
let routes=0;
for(const b of [...library,...nights]){
  const album=new Set();
  function follow(id,prev=[]){
    const path=[...prev,id],n=routeScene(path);
    if(n!==nodes[id]){
      revisited.add(n);
      assert.equal(n.pages.length,nodes[id].pages.length);
      assert.equal(n.next,nodes[id].next)
    }
    for(const p of n.pages){
      assert(p.line&&fs.existsSync('assets/'+p.pic+'.webp'),id+' '+p.pic);
      actualText.add(p.line);
      album.add(p.pic);originals.add(p.pic)
    }
    if(typeof n.next==='number'){
      const rows=path.flatMap((k,j)=>routeScene(path,j).pages);
      const terms=rows.flatMap(p=>wordBook.onPage(p));
      assert(terms.length,'no words on '+path);
      terms.forEach(w=>vocab.add(w));
      const memories=rows.filter(p=>/:(turn|return):/.test(':'+p.uid)).map(p=>p.line);
      assert.equal(memories.length,new Set(memories).size,'repeated memory '+path);
      routes++;return
    }
    if(typeof n.next==='string')return follow(n.next,path);
    for(const o of shownOptions(n,b.list,path))follow(o.to,path)
  }
  follow(b.start);
  assert.deepEqual(new Set(pictureAlbum.items(b)),album,b.id+' art');
  assert([...album].some(k=>pictureNames[k]),b.id+' new art')
}
assert.equal(revisited.size,17);
assert.equal(revisited.size,returnsByEdge.size);
assert.equal(routes,2116);
assert.equal(actualText.size,3745);
assert.equal(originals.size,180);
assert.deepEqual(originals,new Set(pictureAlbum.total));
assert.equal(Object.keys(pictureNames).length,70);
assert(Object.keys(pictureNames).every(k=>originals.has(k)));
console.log(routes,'routes,',revisited.size,'continuations,',originals.size,'story illustrations')

const additions=pages.filter(p=>p.uid?.includes(':reading:'));
assert.equal(additions.length,172);
assert.equal(new Set(additions.map(p=>p.uid)).size,additions.length);
assert.equal(new Set(wordList.map(w=>w.kana)).size,wordList.length);
assert(wordList.slice(0,200).every(w=>vocab.has(w)));
const extras=schoolTales.scenes.flatMap(n=>n.pages);
assert.equal(extras.length,252);
assert.equal(new Set(extras.map(p=>p.uid)).size,extras.length);
assert.equal(schoolTales.list.length,7);
assert.equal(new Set(schoolTales.scenes.map(n=>n.art)).size,16);
for(const b of schoolTales.list){
  assert.equal(b.endings.length,5);
  const used=new Set();
  function walk(key){
    const n=b.parts[key];
    assert(n&&n.pages.length,key);
    if(used.has(key))return;
    used.add(key);
    if(n.kind)return;
    assert(n.choices.length>=2&&n.choices.length<=4);
    for(const [,dest] of n.choices)walk(dest)
  }
  walk('start');
  assert.equal(used.size,Object.keys(b.parts).length)
}
for(const p of extras){
  assert(schoolTales.artNames[p.art]);
  if(p.sfx)assert(bank.bank[p.sfx],p.sfx);
  for(const w of wordBook.onPage(p))vocab.add(w)
}
assert(vocab.size>=228);
for(const comic of [ribbonComic,starComic,tideComic]){
 for(const scene of Object.values(comic.scenes)){
   for(const w of wordBook.onPage(scene))vocab.add(w);
   for(const [key,,,,,,sfx] of scene.frames){
     assert(comic.art[key],key);
     if(sfx)assert(bank.bank[sfx],sfx)
   }
 }
}
assert.equal(vocab.size,240);
assert.equal(new Set(wordList.map(w=>w.word)).size,240);
for(const w of wordList)assert(w.kana&&w.meaning&&w.example.includes(w.form),w.word);
for(const p of pages)if(p.line.includes('一文字')&&!/一文(?!字)/.test(p.line)){
  assert(!wordBook.onPage(p).some(w=>w.word==='一文'))
}
console.log(vocab.size,'vocabulary entries with readings, meanings and examples')
