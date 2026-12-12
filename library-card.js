// The 28-volume main shelf is a stable goal. Uncovering the secret book
// never takes away a reader's 100%. Collections count distinct catalog IDs.
function mainShelf(){return library.filter(b=>b!==lastBook)}
function shelfResult(){
 const regular=mainShelf(),clear=regular.filter(b=>tally(b).count>0).length;
 const number=clear+' / '+regular.length;
 return btn('results',icon('stats')+'<span>結果を見る<small>'+number+' 巻クリア</small></span>','slim report',
   'aria-label="結果を見る　本編 '+number+' 巻クリア"')
}
function libraryProgress(){
 const regular=mainShelf(),stats=regular.map(tally),bonus=tally(lastBook);
 const main=[...stats,bonus],night=[...regular,lastBook].filter(b=>b.night).map(b=>tally(b.night));
 function sum(list,key){return list.reduce((n,item)=>n+item[key],0)}
 const combined=[...main,...night];
 const seenViews=new Set([...regular,lastBook].flatMap(b=>db.books[b.id]?.views||[]));
 const viewKeys=Object.entries(viewpoints).flatMap(([id,set])=>set.map((_,i)=>id+'#'+i));
 const cleared=stats.filter(s=>s.count>0).length;
 return {
   regular,stats,bonus,cleared,books:regular.length,full:stats.filter(s=>s.count===s.total).length,
   good:sum(stats,'count'),target:sum(stats,'total'),
   night:sum(night,'count'),nightTotal:sum(night,'total'),
   bad:sum(combined,'bad'),badTotal:sum(combined,'others'),
   collected:sum(combined,'count')+sum(combined,'bad'),total:sum(combined,'total')+sum(combined,'others'),
   views:viewKeys.filter(k=>seenViews.has(k)).length,viewTotal:viewKeys.length
 }
}
function nextReading(s){
 let i=s.stats.findIndex(row=>!row.count),action='choose',label='次の一冊',text='';
 if(i<0&&s.good<s.target){
   // Recommend the nearest unfinished book, with the earlier book as tiebreaker.
   const gaps=s.stats.map(row=>row.total-row.count||Infinity);
   i=gaps.indexOf(Math.min(...gaps));action='volume';
   label='隠し巻まで「完」あと'+(s.target-s.good)+'種類';
   text='第'+(i+1)+'巻のヒントを見る'
 }else if(i<0&&s.bonus.count<s.bonus.total){
   i=library.indexOf(lastBook);label='隠し巻が開きました';
   if(s.bonus.count){action='volume';label='隠し巻の「完」まであと'+(s.bonus.total-s.bonus.count)+'種類';text='第'+(i+1)+'巻のヒントを見る'}
 }else if(i<0){
   i=library.findIndex(b=>b.night&&tally(b.night).count<tally(b.night).total);
   label='もっと読みたいときは';action='visitNight';text='第'+(i+1)+'巻の「夜の章」へ'
 }
 if(i<0)return '<p class="congrats">✦　'+(s.collected===s.total?'すべての結末を見つけました':'すべての「完」にたどり着きました')+'　✦</p>';
 const b=library[i];
 return btn(action+':'+i,'<img alt="" src="'+asset(b.cover)+'"><span><small>'+label+'</small><b>'+
    (text||'第'+(i+1)+'巻　'+b.title)+'</b></span>'+icon('next'),'nextread')
}
function fraction(n,total){
 if(n===total)return '100';
 // 100% is reserved for actually complete records.
 return String(Math.min(99.9,Math.round(1000*n/total)/10))
}
function collectionLine(label,n,total){
 return '<div><span>'+label+'</span><span>'+n+' / '+total+'</span><b>'+fraction(n,total)+'%</b></div>'
}
function readingCard(){
 const s=libraryProgress(),pct=fraction(s.cleared,s.books),all=s.cleared===s.books;
 const hint=s.cleared===0?'ひとつ「完」を見つけよう':all?'全巻クリア！':'あと'+(s.books-s.cleared)+'巻で全巻クリア';
 const spines=s.stats.map((row,i)=>'<i class="'+(row.count===row.total?'gold':row.count?'readbook':'')+
    '" style="--spine:'+s.regular[i].color+';height:'+([87,97,80,91,100,85,95][i%7])+'%"></i>').join('');
 const heading='<div class="cardlead"><div class="ring" style="--fill:'+pct+'%"><span>'+pct+'<small>%</small></span></div>'+
   '<div class="booktotal"><span>本編クリア</span><b>'+s.cleared+' <small>/ '+s.books+' 巻</small></b><small>'+hint+'</small></div></div>';
 const pocket='<details class="collection"><summary>すべての結末 <b>'+s.collected+' / '+s.total+'</b> <span>'+fraction(s.collected,s.total)+'%</span></summary>'+
   collectionLine('本編の「完」',s.good,s.target)+
   collectionLine('隠し巻の「完」',s.bonus.count,s.bonus.total)+
   collectionLine('夜の章の「完」',s.night,s.nightTotal)+
   collectionLine('未完',s.bad,s.badTotal)+
   '<p>本編・隠し巻・夜の章を合わせた結末の数です。同じ結末は一度だけ数えます。</p>'+
   collectionLine('もうひとつの視点',s.views,s.viewTotal)+'<p>別視点は最後まで読んだ数です。結末とは別に記録します。</p></details>';
 return '<section class="reader-card'+(all?' stamped':'')+'" aria-label="読書カード">'+heading+
   '<div aria-hidden="true" class="spines">'+spines+'</div>'+nextReading(s)+'</section>'+
   '<div class="cardstats"><div><small>本編の「完」</small><b>'+s.good+' / '+s.target+'</b><em>'+fraction(s.good,s.target)+'%</em></div>'+
   '<div><small>「完」を全種集めた巻</small><b>'+s.full+' / '+s.books+' 巻</b></div></div>'+pocket+personality.link('shelf')+extras.deliveries()+pictureAlbum.progress()+wordBook.link('results')+
   '<h3 class="volumeheading">各巻の記録</h3><p class="guide">本編で「完」を一つ見つけると、その巻はクリア。隠し巻・夜の章・未完は別集計です。巻を押すと結末とヒントを読めます。</p>'
}
