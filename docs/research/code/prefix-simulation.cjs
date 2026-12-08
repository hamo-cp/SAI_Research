function lcp(a,b) {
  let n=0;
  while (n<Math.min(a.length,b.length) && a[n]===b[n]) n++;
  return n;
}
function simulate({length, block, placement, missEvery=0, count=120}) {
  let prev=[], total=0, hits=0;
  for (let i=0;i<count;i++) {
    let group=Math.floor(i/block)%4;
    if (missEvery && i%missEvery===missEvery-1) group=4+i;
    const fixed=Array.from({length},(_,j)=>`template:${group}:${j}`);
    const request=[`request:${i}`];
    const suffix=Array.from({length:32},(_,j)=>`payload:${i}:${j}`);
    const p=placement==="head"?[...request,...fixed,...suffix]:[...fixed,...request,...suffix];
    const saved=Math.min(p.length-1,lcp(prev,p));
    total+=p.length-saved;
    hits+=Number(saved>0);
    prev=p;
  }
  return {total,hits};
}
function experiment(){
  const rows=[];
  for(const length of [64,512,2048])for(const block of [1,4,120])for(const missEvery of [0,5]){
    const common={length,block,missEvery};
    const head=simulate({...common,placement:"head"});
    const tail=simulate({...common,placement:"tail"});
    rows.push({...common,head:head.total,tail:tail.total,hits:tail.hits,
      savingPct:Math.round(10000*(1-tail.total/head.total))/100});
  }
  if(lcp([1,2,3],[1,2,4])!==2 || lcp([1],[2])!==0 || lcp([1],[1,2])!==1)throw Error("LCP");
  for(const r of rows){
    if(r.head!==120*(r.length+33)||r.head-r.tail!==r.hits*r.length)throw Error("arithmetic");
    if(r.block===1 && r.hits!==0)throw Error("alternation");
  }
  if(rows.find(r=>r.length===512&&r.block===120&&r.missEvery===0).hits!==119)throw Error("warmup");
  return rows;
}
console.log(JSON.stringify(experiment(),null,2));
