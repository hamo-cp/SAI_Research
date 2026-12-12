from pathlib import Path
from html import escape as h
from statistics import median as med
import json,re,shutil,sys,subprocess
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
ROOT=Path(__file__).resolve().parent
D=ROOT.parent
FIG=D/'figures'; FIG.mkdir(exist_ok=True); (D/'papers').mkdir(exist_ok=True)
papers=json.loads((ROOT/'papers.json').read_text())
def read(k): return json.loads((D/'data'/f'{k}.json').read_text())
navy='#162b32'; muted='#4c6468'; teal='#27746b'; gold='#aa6119'; colors=[navy,'#7c8b91',teal,gold]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':navy,'axes.labelcolor':navy,'axes.edgecolor':'#cbd9d9','axes.spines.top':False,'axes.spines.right':False,'xtick.color':muted,'ytick.color':muted,'svg.fonttype':'none','svg.hashsalt':'fieldnotes-3','savefig.facecolor':'white'})
def save(fig,k):
 fig.tight_layout()
 fig.savefig(FIG/f'{k}.svg',metadata={'Date':None})
 fig.savefig(FIG/f'{k}.png',dpi=180,metadata={'Software':'Fieldnotes'})
 plt.close(fig)
fig,ax=plt.subplots(figsize=(8,3.4))
rows=read('prefix')
for b in range(1,5):
 a,z=[next(r['wall_ms']/1000 for r in rows if r['block']==b and r['reuse']==f) for f in (True,False)]
 ax.plot([a,z],[b,b],color='#aab9ba');ax.scatter([a,z],[b,b],c=[teal,navy],zorder=3)
ax.set(yticks=range(1,5),yticklabels=[f'Pair {b}' for b in range(1,5)],xlim=(0,28),xlabel='Full request latency (seconds)')
ax.grid(axis='x',alpha=.22); ax.scatter([],[],color=teal,label='Prefix reused');ax.scatter([],[],color=navy,label='Fresh prefill')
ax.legend(frameon=False,loc='upper center',bbox_to_anchor=(.5,1.15),ncol=2)
save(fig,'prefix-reuse')
fig,ax=plt.subplots(figsize=(8,3.6))
for i,cfg in enumerate(('base','ngram_mod_default','ngram_mod_short')):
 for j,t in enumerate(('add','copy')):
  ys=[r['wall_s'] for r in read('ngram') if (r['config'],r['task'])==(cfg,t)]
  x=j*1.2+(i-1)*.24
  ax.bar(x,med(ys),width=.2,color=colors[i],label=('No drafting','Default','Short')[i] if j==0 else None)
  ax.scatter([x-.025,x+.025],ys,c='white',edgecolors=colors[i],zorder=3,s=20)
ax.set(xticks=[0,1.2],xticklabels=['Short arithmetic','Repetitive copy'],ylabel='Full request latency (seconds)',ylim=(0,9));ax.grid(axis='y',alpha=.22)
ax.legend(frameon=False,loc='upper center',bbox_to_anchor=(.5,1.12),ncol=3)
save(fig,'ngram-drafting')
fig,ax=plt.subplots(figsize=(8,4))
g=read('gateway'); vals=[sum(t[2] for t in g['tasks']),sum(t[3] for t in g['tasks']),sum(r[1] for r in g['e04']),sum(r[2] for r in g['e04']),g['guard'][0][1],g['guard'][1][1]]
den=[4,4,4,4,24,24]
labels=['Gateway: correct meaning','Gateway: exact format','Arithmetic: valid schema','Arithmetic: correct values','Guard: false accepts (schema)','Guard: false accepts (+state)']
coords=list(range(6))[::-1];ax.barh(coords,[a/b for a,b in zip(vals,den)],color=[teal]*2+[navy]*2+[gold]*2)
for x,y,a,b in zip([a/b for a,b in zip(vals,den)],coords,vals,den):ax.text(x+.025,y,f'{a}/{b}',va='center')
ax.xaxis.set_major_formatter(PercentFormatter(1));ax.set(xlim=(0,1.14),xticks=[0,.25,.5,.75,1],yticks=coords,yticklabels=labels,xlabel='Share of cases in each fixture set')
ax.grid(axis='x',alpha=.22);save(fig,'structured-output')
fig,ax=plt.subplots(figsize=(8,3.7))
d=json.loads(subprocess.check_output([sys.executable,str(D/'code/enumerate-evidence.py')],text=True))
(D/'data/verification-exact.json').write_text(json.dumps(d,indent=2)+'\n')
labels=['No extra check','Random, independent','Targeted, independent','Targeted, copying']
vals=[d[k]*100 for k in ['baseline','random_independent','targeted_independent','targeted_copy']]
ax.barh([3,2,1,0],vals,color=[navy,colors[1],teal,gold])
for y,x in zip([3,2,1,0],vals):ax.text(x+.1,y,f'{x:.2f}%',va='center')
ax.set(xlim=(0,9),yticks=[3,2,1,0],yticklabels=labels,xlabel='Classification error (%)')
ax.grid(axis='x',alpha=.22);save(fig,'independent-evidence')
s=read('scheduling')['6/0.1/28']; labels=['5-min polling','Change only','+ 10-min audit','+ 30-min audit']
fig,(ax,bx)=plt.subplots(1,2,figsize=(8.8,3.65),gridspec_kw={'width_ratios':[1.3,1]})
for p,(v,k) in enumerate(zip(s.values(),labels)):
 ax.scatter(v['foregroundWaitP95'],v['eventWithin10Pct'],s=42,color=colors[p])
 for_axis_offset={'5-min polling':(-7,-16),'Change only':(5,0),'+ 10-min audit':(4,7),'+ 30-min audit':(5,-13)}
 ax.annotate(k,(v['foregroundWaitP95'],v['eventWithin10Pct']),xytext=for_axis_offset[k],textcoords='offset points',ha='right' if p==0 else 'left',fontsize=8)
 bx.barh(3-p,v['meanBusyMinutes'],color=colors[p])
 bx.text(v['meanBusyMinutes']+.7,3-p,f"{v['meanBusyMinutes']:.1f}",va='center',fontsize=8)
ax.set(xlim=(0,18),ylim=(86,103),xlabel='Foreground wait P95 (seconds)',ylabel='Events processed within 10 min (%)')
ax.grid(alpha=.23)
bx.set(xlim=(0,52),yticks=[3,2,1,0],yticklabels=labels,xlabel='Background model time (min / 8 h)')
bx.grid(axis='x',alpha=.22);save(fig,'agent-scheduling')
def tab(headers, rows):
 return '<div class="table-wrap" tabindex="0"><table><thead><tr>'+''.join(f'<th scope="col">{h(x)}</th>' for x in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{h(str(x))}</td>' for x in row)+'</tr>' for row in rows)+'</tbody></table></div>'
tables={
'prefix-reuse': tab(['Pair','Cache','Processed / reused','Prefill (ms)','Decode (ms)','Wall (ms)'],[(r['block'],'Reused' if r['reuse'] else 'Fresh',f"{r['processed']} / {r['cached']}",r['prompt_ms'],r['gen_ms'],r['wall_ms']) for r in rows]),
'ngram-drafting':tab(['Task','Configuration','Median (s)','Observed range (s)','Accepted / drafted'],[(t,c,f'{med(v):.3f}',f'{min(v):.3f}–{max(v):.3f}',f'{a} / {b}' if b else 'No drafts') for t in ('add','copy') for c in ('base','ngram_mod_default','ngram_mod_short') for sub in [[r for r in read('ngram') if r['task']==t and r['config']==c]] for v,a,b in [([r['wall_s'] for r in sub],sum(r['draft_ok'] or 0 for r in sub),sum(r['draft_n'] or 0 for r in sub))]]),
'structured-output':tab(['Task','Meaning','Exact format','Wall (s)'],[(t,'Pass' if m else 'Fail','Pass' if f else 'Fail',s) for t,s,m,f in g['tasks']]),
'independent-evidence':tab(['Condition','Exact E01 error'],[(k,f'{v:.4f}%') for k,v in zip(['No verifying source','Random independent','Targeted independent','Targeted copying'],vals)])+tab(['E02 shared shock','Alerts / 100 runs'],[(k,read('dependence')[k]['alerts']) for k in ['equal independent','weak shared shock','medium shared shock','anchors fail']]),
'agent-scheduling':tab(['Policy','Calls','Busy min','Wait P95 / P99 (s)','≤10 min (%)'],[(l,v['meanCalls'],v['meanBusyMinutes'],f"{v['foregroundWaitP95']} / {v['foregroundWaitP99']}",v['eventWithin10Pct']) for l,v in zip(['5-min polling','Change only','+10-min audit','+30-min audit'],s.values())])
}
def shell(title,html,prefix=''):
 return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{h(title)} · Mohamed Kafafy Fieldnotes</title><link rel="stylesheet" href="{prefix}research.css"></head><body><a class="skip" href="#main">Skip to content</a><header class="mast"><a href="{prefix}index.html">Mohamed Kafafy Fieldnotes / Research Library</a><span>DECEMBER 2026 · v1.0</span></header><main id="main">{html}</main><footer>Independent student technical reports · Not peer-reviewed</footer></body></html>"""
def anchors(pathnames,prefix):return ''.join(f'<li><a href="{prefix}{h(p)}" download>{h(Path(p).name)}</a></li>' for p in pathnames)
for i,p in enumerate(papers,1):
 slug=p['id']; n=f'R{i:02}'; fig=f'figures/{slug}.svg'
 dat=[f'data/{x}.json' for x in p['data']]+(['data/verification-exact.json'] if i==4 else [])
 code=[f'code/{x}' for x in p['code']]+(['code/enumerate-evidence.py'] if i==4 else [])
 refs=''.join(f'<li><a href="{url}">{h(label)}</a></li>' for label,url in p['refs'])
 def aid(j): return f'section-{j}'
 title=f'<p class="kicker">{n} / {h(p["kind"])}</p><h1>{h(p["title"])}</h1>'
 header=f'<header class="intro">{title}<p class="metric">{h(p["metric"])}</p><p class="abstract">{h(p["abstract"])}</p><p class="mark">Technical report • v1.0 • Mohamed Kafafy Fieldnotes</p></header>'
 items=''.join(f'<li><a href="#{aid(j)}">{h(name)}</a></li>' for j,(name,_) in enumerate(p['sections']))
 section=''.join(f'<section id="{aid(j)}"><h2>{h(name)}</h2><p>{h(body)}</p></section>' for j,(name,body) in enumerate(p['sections']))
 evidence=f'<figure><img src="../{fig}" alt="{h(p["figure"])}"><figcaption>Figure 1. {h(p["figure"])} <a href="../figures/{slug}.png" download>Download PNG</a>.</figcaption></figure><section id="measurements"><h2>Recorded measurements</h2>{tables[slug]}</section><section id="artifacts"><h2>Data and code</h2><p><a href="../pdf/{slug}.pdf" download>Download this report as PDF</a></p><ul class="downloads">{anchors(dat+code,"../")}</ul></section>'
 content=header+f'<nav class="toc" aria-label="In this report"><strong>In this report</strong><ol>{items}<li><a href="#measurements">Recorded measurements</a></li><li><a href="#artifacts">Data and code</a></li></ol></nav>'+section+evidence+(f'<section><h2>References</h2><ul>{refs}</ul></section>' if refs else '')
 (D/'papers'/f'{slug}.html').write_text(shell(p['title'],content,'../'))
 m=f'# {p["title"]}\n\n**{n} · {p["kind"]} · v1.0 · December 2026**\n\n> Independent student technical report; not peer-reviewed.\n\n## Abstract\n\n{p["abstract"]}\n\n'
 m+=''.join(f'## {name}\n\n{body}\n\n' for name,body in p['sections'])
 m+=f'## Figure and evidence\n\n![{p["figure"]}](../{fig})\n\n'+f'- [Download report PDF](../pdf/{slug}.pdf)\n'+''.join(f'- [{Path(f).name}](../{f})\n' for f in dat+code)
 if refs:m+='\n## References\n\n'+''.join(f'- [{label}]({url})\n' for label,url in p['refs'])
 (D/'papers'/f'{slug}.md').write_text(m)
cards=''.join(f'<article class="card"><p class="kicker">R{i:02} · {h(p["kind"])}</p><h2><a href="papers/{p["id"]}.html">{h(p["title"])}</a></h2><p class="metric">{h(p["metric"])}</p><p>{h(p["abstract"])}</p><a class="read" href="papers/{p["id"]}.html">Read technical report →</a></article>' for i,p in enumerate(papers,1))
(D/'index.html').write_text(shell('Research Library','<header class="intro"><p class="kicker">Technical reports / Issue 01</p><h1>Research you can inspect.</h1><p class="abstract">Five reports from a local AI research notebook: what was measured, what was only simulated, and how to check each claim.</p><p class="mark">Local measurements are not simulations. None of these reports is peer-reviewed.</p></header><div class="catalog">'+cards+'</div><section><h2>Review the evidence</h2><p>Every report links to its measurements or simulation, figures and applicable code. <a href="README.md">Repository guide</a></p></section>'))
readme='# Fieldnotes Research Library\n\nFive independent technical reports. Local measurements, deterministic checks and simulations are labeled separately. No peer review or deployment validation is claimed.\n\n## Reports\n\n'
readme+=''.join(f'{i}. [{p["title"]}](papers/{p["id"]}.md) · {p["kind"]}\n' for i,p in enumerate(papers,1))
readme+='\nOpen index.html locally to read the designed edition. The Markdown versions render on GitHub. See [provenance and exclusions](PROVENANCE.md) and [verification commands](VERIFY.md). Figures are available in SVG and PNG for publication.\n'
(D/'README.md').write_text(readme)
