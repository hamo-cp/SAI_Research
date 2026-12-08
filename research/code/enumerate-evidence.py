"""Independent E01 always-copy calculation; standard library only."""
import itertools
import math
states=[]
for truth, prior in [(0,.85),(1,.15)]:
    for r,d,f in itertools.product(range(2),repeat=3):
        weight=prior*math.prod(.82 if a==truth else .18 for a in (r,d,f))
        logodds=math.log(.15/.85)+(2*(r+d+f)-3)*math.log(.82/.18)
        states.append((truth,r,weight,logodds))
depth=min(abs(s[3]) for s in states)
mass=sum(w for _,_,w,x in states if abs(x)==depth)
def error(policy,rho=0):
    value=0
    for truth,r,w,x in states:
        fraction={'none':0,'random':.1,'targeted':.1/mass if abs(x)==depth else 0}[policy]
        v=math.log(.95/.05)
        independent=sum(p*((x+(2*t-1)*v>0)!=truth) for t,p in [(truth,.95),(1-truth,.05)])
        copied=(x+(2*r-1)*v>0)!=truth
        value+=w*((1-fraction)*((x>0)!=truth)+fraction*((1-rho)*independent+rho*copied))
    return value
if __name__=='__main__':
    import json
    a,b,c,d=error('none'),error('random'),error('targeted'),error('targeted',1)
    assert all(abs(x-y)<0.000001 for x,y in zip((a,b,c,d),(.072252,.067359,.032687,.079498)))
    print(json.dumps(dict(layer_mass=mass, baseline=a,random_independent=b,targeted_independent=c,targeted_copy=d,break_even=(a-c)/(d-c)),indent=2))
