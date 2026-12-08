const run=(seed,c,rho)=> {
  let st=seed>>>0; const rng=()=>{st=(Math.imul(1664525,st)+1013904223)>>>0;return st/4294967296;}; // U[0,1)
  const N=40000, budget=N/10, p=.15, e=.18, v=.05;
  const k=Math.log((1-e)/e), base=Math.log(p/(1-p)), probe=Math.log((1-v)/v);
  const nll=(x,t)=>Math.log1p(Math.exp(t?-x:x));
  const rows=Array.from({length:N}, (_,i)=>{
    const t=+(rng()<p), read=()=>t^+(rng()<e), root=read(), copy=rng()<c;
    const a=copy?root:read(), b=copy?root:read(), d=read(), f=read();
    const measured=rng()<rho?root:t^+(rng()<v);
    const logInd=base+k*(2*(root+a+b+d+f)-5);
    const logGrouped=base+k*(2*(root+d+f)-3);
    return {i,t,vote:+(root+a+b+d+f>=3),logInd,logGrouped,measured,s:rng()};
  });
  const modes=[['vote',null],['flat','logInd'],['group','logGrouped'],['flat+probe','logInd','risk'],['group+probe','logGrouped','risk'],['group+random','logGrouped','random']];
  return Object.fromEntries(modes.map(([mode,key,choose])=>{
    const checks=new Set(choose?[...rows].sort((a,b)=>choose==='risk'?Math.abs(a[key])-Math.abs(b[key])||a.s-b.s:a.s-b.s).slice(0,budget).map(r=>r.i):[]);
    let error=0, stale=0, falseUpdate=0,T=0,L=0;
    for(const r of rows){const x=key?r[key]+(checks.has(r.i)?(2*r.measured-1)*probe:0):0; const guess=key?+(x>0):r.vote; error+=+(guess!==r.t); stale+=+(r.t&&!guess); falseUpdate+=+(!r.t&&guess); T+=r.t;if(key)L+=nll(x,r.t);}
    return [mode,[error/N,stale/T,falseUpdate/(N-T),key?L/N:null]];
  }));
};
const k=Object.keys(run(4,1,0));
const results={};
for(const c of [0,.5,1]) for(const rho of [0,.5,1]){
 const out=Array.from({length:8},(_,i)=>run(9041+i*12357,c,rho));
 results[c+','+rho]=Object.fromEntries(k.map(m=>[m,out[0][m].map((x,j)=>x===null?null:+(out.reduce((s,o)=>s+o[m][j],0)/out.length).toFixed(5))]));
}
console.log(JSON.stringify(results,null,2));
