const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const source=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>!['reader.js','sound.js'].includes(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {library,nodes,ends,shownOptions}=vm.runInNewContext(source+'\n;({library,nodes,ends,shownOptions})');
const used=new Set(),got=new Set();
for(const b of library){
  const seen=new Set(),counts=new Set();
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
  for(let i=0;i<5;i++)for(const x of visit(b.start))seen.add(x);
  assert.equal(seen.size,b.list.length,b.title);assert(fs.existsSync('assets/'+b.cover+'.webp'));
  assert.equal(counts.size,3,b.title+' should support 2,3,4 options');console.log(b.title,first.size,'->',seen.size,[...counts].sort().join('/'))
}
assert.equal(got.size,Object.keys(ends).length);assert.equal(used.size,Object.keys(nodes).length);
console.log('OK',library.length,'books',used.size,'scenes',got.size,'endings');
