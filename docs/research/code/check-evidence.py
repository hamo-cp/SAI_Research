"""Check published values without model or network access."""
from pathlib import Path
from statistics import median
import json,math,subprocess,sys
ROOT=Path(__file__).resolve().parent.parent
C=ROOT/'code'
def data(s):return json.loads((ROOT/'data'/f'{s}.json').read_text())
def run(*p):return subprocess.check_output([str(i) for i in p],text=True,cwd=ROOT)
def closer(x,y):
 if isinstance(x,dict):return isinstance(y,dict) and x.keys()==y.keys() and all(closer(v,y[k]) for k,v in x.items())
 if isinstance(x,list):return isinstance(y,list) and len(x)==len(y) and all(closer(i,j) for i,j in zip(x,y))
 if isinstance(x,(int,float)):return math.isclose(x,y,abs_tol=1e-10,rel_tol=1e-9)
 return x==y
for k in ('verification','dependence','scheduling'):
 assert closer(json.loads(run('node',C/f'{k}.cjs')),data(k)),k
assert closer(json.loads(run(sys.executable,C/'enumerate-evidence.py')),data('verification-exact'))
s=json.loads(run('node',C/'prefix-simulation.cjs'))
assert [r['savingPct'] for r in s if r['length']==512 and r['block']==4]==[70.46,42.28]
p=data('prefix')
assert len(p)==8 and set(r['block'] for r in p)==set(range(1,5))
assert all(sum(r['block']==b and r['reuse']==f for r in p)==1 for b in range(1,5) for f in (False,True))
assert [median(r['wall_ms'] for r in p if r['reuse']==f) for f in (False,True)]==[24643.5,1896]
assert not any(r['exact'] for r in p)
n=data('ngram');assert len(n)==12 and all(r['correct'] for r in n)
for task,expected in [('copy',[7.622,8.099,6.070]),('add',[2.941,2.908,3.248])]:
 for cfg,value in zip(('base','ngram_mod_default','ngram_mod_short'),expected):
  wall=[r['wall_s'] for r in n if (r['task'],r['config'])==(task,cfg)]
  assert len(wall)==2 and round(median(wall),3)==value,(task,cfg,wall)
g=data('gateway');assert (sum(t[2] for t in g['tasks']),sum(t[3] for t in g['tasks']))==(4,2)
assert (sum(t[1] for t in g['e04']),sum(t[2] for t in g['e04']))==(2,0)
assert '25 validation fixtures passed.' in run('node',C/'verify-json.mjs')
d=json.loads(run('node',C/'verify-totals.mjs'))
assert (d['fixtures'],d['generatedInputs'],d['orderedChecks'])==(25,500,1000)
z=list(map(json.loads,run('node',C/'zero-event-calibration.cjs').splitlines()))
assert [v['zero'] for v in z[:2]]==[29423,73791]
assert 'selftest OK' in run(sys.executable,C/'ngram-pilot.py','--selftest')
print('3 simulations match archived JSON; exact enumeration, timing rows, guard denominators, schema and arithmetic fixtures verified.')
