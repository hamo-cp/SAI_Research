const P=.15, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), patterns=Array.from({length:32},(_,i)=>Array.from({length:5},(_,j)=>2*((i>>j)&1)-1));
const prob=(x,t,s)=>(1+x*t*s)/2;
function likelihood(row,t,s,c,g=0){
 const terms=row.map((x,j)=>prob(x,t,s[j]));
 const all=terms.reduce((a,b)=>a*b,1);
 const copy=row[0]===row[1]&&row[0]===row[2]?terms[0]*terms[3]*terms[4]:0;
 const shock=row.every(x=>x===row[0])?terms[0]:0;
 return (1-g)*((1-c)*all+c*copy)+g*shock;
}
function population(c,s,g=0){
 return [-1,1].map(t=>patterns.map(x=>(t===1?P:1-P)*likelihood(x,t,s,c,g)));
}
function estimate(weights){
 const corr=(j,k)=>weights.reduce((s,w,i)=>s+w*patterns[i][j]*patterns[i][k],0);
 const R=corr(0,3),D=corr(0,4),F=corr(3,4);
 const sr=clamp(Math.sqrt(R*D/F),.05,.98);
 const sd=clamp(R/sr,.05,.98), sf=clamp(D/sr,.05,.98);
 const marg=[1,2].map(j=>(corr(3,j)/sd+corr(4,j)/sf)/2);
 const cs=marg.map((x,i)=>(corr(0,i+1)-sr*x)/(1-sr*sr));
 const c=clamp((cs[0]+cs[1])/2,0,.98);
 const sa=marg.map(x=>clamp((x-c*sr)/(1-c),.05,.98));
 return {c,s:[sr,...sa,sd,sf]};
}
function performance(pop,s,c,g=0,grouped=false){
 let err=0,loss=0;
 patterns.forEach((row,i)=>{
  const w0=pop[0][i], w1=pop[1][i];
  if(grouped) row=[row[0],row[0],row[0],row[3],row[4]];
  const a=(1-P)*likelihood(row,-1,s,c,g), b=P*likelihood(row,1,s,c,g);
  const q=clamp((b+1e-14)/(a+b+2e-14),1e-12,1-1e-12);
  err+=q>.5?w0:w1;loss-=w0*Math.log1p(-q)+w1*Math.log(q);
 });
 return [err,loss];
}
function diagnostic(w,N){
 const cor=(j,k)=>w.reduce((acc,p,i)=>acc+p*patterns[i][j]*patterns[i][k],0);
 const a=cor(0,1), b=cor(3,4);
 const z=w.reduce((acc,p,i)=>acc+p*(patterns[i][0]*patterns[i][1]-a)*(patterns[i][3]*patterns[i][4]-b),0);
 return [z,z*Math.sqrt(N/Math.max(1e-20,(1-a*a)*(1-b*b)))];
}
function draw(weights,N,seed){
 let z=seed>>>0;
 const ps=weights.map((_,i)=>weights.slice(0,i+1).reduce((a,b)=>a+b,0)), emp=weights.map(()=>0);
 for(let i=0;i<N;i++){
  z=(Math.imul(1664525,z)+1013904223)>>>0;
  const u=z/4294967296;let j=ps.findIndex(p=>p>u); if(j<0)j=31;emp[j]+=1/N;
 }
 return emp;
}
const equal=[.64,.64,.64,.64,.64], strong=[.64,.96,.96,.64,.64], out={};
for(const [id,c,s,g] of [["equal independent",0,equal,0],["equal mixed",.5,equal,0],["equal copy",1,equal,0],["strong independent",0,strong,0],["strong mixed",.5,strong,0],["weak shared shock",0,equal,.05],["medium shared shock",0,equal,.1],["anchors fail",0,equal,.4]]){
 const pop=population(c,s,g), w=pop[0].map((a,i)=>a+pop[1][i]);
 const fit=estimate(w);
 const runs=Array.from({length:24},(_,i)=>{const f=estimate(draw(w,2000,8911+i*7507));return [f.c,...performance(pop,f.s,f.c)]});
 const alerts=Array.from({length:100},(_,i)=>Math.abs(diagnostic(draw(w,2000,7831+i*4327),2000)[1])>3).filter(Boolean).length;
 out[id]={delta:diagnostic(w,2000)[0],alerts,blind:performance(pop,equal,0),grouped:performance(pop,equal,1,0,true),marginalInd:performance(pop,[fit.s[0],...fit.s.slice(1,3).map(x=>fit.c*fit.s[0]+(1-fit.c)*x),...fit.s.slice(3)],0),oracle:performance(pop,s,c,g),inferredExact:[fit.c,...performance(pop,fit.s,fit.c)],inferred2k:runs[0].map((_,i)=>runs.reduce((a,r)=>a+r[i],0)/runs.length),rangeError:[Math.min(...runs.map(x=>x[1])),Math.max(...runs.map(x=>x[1]))]};
}
console.log(JSON.stringify(out,null,2));
