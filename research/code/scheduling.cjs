'use strict';
// E03: no network, no files, synthetic one-slot queue; Node.js.
const H=8*3600,TICK=300,TAIL=1800,N=64;
function gen(seed, rate, blind){
 let s=seed>>>0;const u=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)+0.5)/4294967296;
 const series=f=>{const x=[];for(let t=-Math.log(u())*3600/f;t<H;t-=Math.log(u())*3600/f)x.push(t);return x;};
 const users=series(24).map(t=>({t,cost:4+8*u()}));
 const events=series(rate).map(t=>({t,visible:u()>=blind}));
 return {users,events};
}
function simulate({users,events}, mode, bgSeconds, perEvent=0) {
 const actions=users.map(x=>({kind:'user',...x}));
 for(let t=TICK;t<=H+TAIL;t+=TICK)actions.push({kind:'tick',t});
 actions.sort((a,b)=>a.t-b.t);
 const fore=[],back=[],delays=[];
 let nextEvent=0,time=0,busy=null,free=0,startJobs=0,bgTime=0,nextIndex=0,waiting=[];
 const seen=new Map();
 while(nextIndex<actions.length||busy||fore.length||back.length){
  const arrival=actions[nextIndex]?.t??Infinity;
  if(busy && free<=arrival){
   time=free;if(busy.kind==='bg')for(const j of busy.ids)seen.set(j,time-events[j].t);
   busy=null;
  }else{
   const a=actions[nextIndex++];time=a.t;
   if(a.kind==='user')fore.push(a);
   else{
    while(nextEvent<events.length&&events[nextEvent].t<=time)waiting.push(nextEvent++);
    const audit=(mode==='gate+audit10'&&time%600===0)||(mode==='gate+audit30'&&time%1800===0);
    const ids=waiting.filter(i=>mode==='heartbeat'||audit||events[i].visible);
    if(mode==='heartbeat'||ids.length){
     back.push({kind:'bg',t:time,ids,cost:bgSeconds+perEvent*ids.length});
     const used=new Set(ids);waiting=waiting.filter(i=>!used.has(i));
    }
   }
  }
  if(!busy&&(fore.length||back.length)){
   busy=fore.length?fore.shift():back.shift();free=time+busy.cost;
   if(busy.kind==='user')delays.push(time-busy.t);
   else if(busy.t<=H){startJobs++;bgTime+=busy.cost;}
  }
 }
 const response=[...seen.values()], n=events.length;
 return {calls:startJobs,busyMinutes:bgTime/60,delays,events:n,within10:response.filter(x=>x<=600).length,processed:response.length};
}
function pct(x,p){x.sort((a,b)=>a-b);return x[Math.max(0,Math.ceil(x.length*p)-1)]??0;}
const round=x=>Math.round(x*1000)/1000;
const conditions=[[1,.1,28],[6,.1,28],[20,.1,28],[6,0,28],[6,.3,28],[6,.1,12],[6,.1,60],[6,.1,28,8],[20,.1,28,8]];
const modes=['heartbeat','gate','gate+audit10','gate+audit30'];
const results={};
for(const [rate,blind,seconds,perEvent=0] of conditions){
 const traces=Array.from({length:N},(_,i)=>gen(7229+19489*i,rate,blind));
 results[(perEvent?[rate,blind,seconds,perEvent]:[rate,blind,seconds]).join('/')]=Object.fromEntries(modes.map(mode=>{
  const rows=traces.map(t=>simulate(t,mode,seconds,perEvent));
  const sum=k=>rows.reduce((s,r)=>s+r[k],0);
  return [mode,{meanCalls:round(sum('calls')/N),meanBusyMinutes:round(sum('busyMinutes')/N),foregroundWaitP95:round(pct(rows.flatMap(x=>x.delays),.95)),foregroundWaitP99:round(pct(rows.flatMap(x=>x.delays),.99)),eventWithin10Pct:round(100*sum('within10')/sum('events')),eventProcessedPct:round(100*sum('processed')/sum('events'))}];
 }));
}
const assert=(v,msg)=>{if(!v)throw Error(msg);};
const toy={users:[{t:301,cost:5}],events:[{t:299,visible:true},{t:310,visible:false}]};
assert(simulate(toy,'gate',28).within10===1,'gate cannot see blind events');
assert(simulate(toy,'gate+audit10',28).within10===2,'audit recovers blind event');
assert(simulate(toy,'heartbeat',28).delays[0]===27,'foreground cannot preempt active inference');
assert(results['6/0/28'].gate.eventWithin10Pct===100,'no blind events and idle budget');
console.log(JSON.stringify(results,null,2));
