// E06: illustrative zero-failure calibration, not data from a model.
let seed = 48319 >>> 0;
function rand() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}
const trials=100000, p=0.05, modes=[["independent rows",24],["perfect correlation within each of 6 independent worlds",6]];
for(const [mode,n] of modes) {
  let zero=0;
  for(let r=0;r<trials;r++){
    let any=false;
    for(let j=0;j<n;j++){ if(rand()<p)any=true; }
    if(!any)zero++;
  }
  const expected=(1-p)**n, observed=zero/trials;
  if(Math.abs(observed-expected)>0.01) throw Error("calibration outside predeclared 1 percentage-point check");
  console.log(JSON.stringify({mode,trials,p,zero,observed,expected}));
}
for(const n of [6,24,59,299]){
  console.log(JSON.stringify({independentUnits:n,upper95GivenZero:-Math.expm1(Math.log(.05)/n)}));
}
