const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const source=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(f=>!['reader.js','sound.js'].includes(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {library,nodes,ends,shownOptions}=vm.runInNewContext(source+'\n;({library,nodes,ends,shownOptions})');
const used=new Set(),got=new Set();
for(const b of library){
  const seen=new Set(),counts=new Set();
  const extra=b.list.filter(n=>n>10000);
  assert.equal(extra.length,library.indexOf(b)<3?6:4,b.title+' extra endings');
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
  assert(extra.some(x=>first.has(x))&&extra.some(x=>!first.has(x)),b.title+' new first-read and replay endings');
  // Incomplete endings alone must not open the cleared-book options.
  for(const x of first)if(!ends[x].ok)seen.add(x);
  if(extra.length===4)assert(!visit(b.start).includes(extra.at(-1)),b.title+' premature secret');
  for(let i=0;i<5;i++)for(const x of visit(b.start))seen.add(x);
  assert.equal(seen.size,b.list.length,b.title);assert(fs.existsSync('assets/'+b.cover+'.webp'));
  assert.equal(counts.size,3,b.title+' should support 2,3,4 options');console.log(b.title,first.size,'->',seen.size,[...counts].sort().join('/'))
}
assert.equal(got.size,Object.keys(ends).length);assert.equal(used.size,Object.keys(nodes).length);
const points=Object.values(nodes).filter(n=>n.next.a).length;
const good=Object.values(ends).filter(e=>e.ok).length;
assert.deepEqual([library.length,points,got.size,good],[28,346,291,223],'update the catalog totals when changing the collection');
console.log(points,'decisions',good,'complete',got.size-good,'incomplete');
console.log('OK',library.length,'books',used.size,'scenes',got.size,'endings');
