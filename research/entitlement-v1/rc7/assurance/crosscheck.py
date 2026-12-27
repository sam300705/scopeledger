"""Independent checks and readable stratification of the frozen report."""
import json
from collections import Counter
from pathlib import Path

def read(name):
    return json.loads(Path(name+'.json').read_bytes())

questions, labels, sources, report = map(read,['queries','labels','sources','results/report'])
assert len(questions)==len(labels)==2880 and not report['incidents']
ports=['rc3','rc5','rc6','rc7']
runs={k:read('results/'+k+'.1') for k in ports}
traces=read('results/trace.1')
probes=read('results/inspect.1')
counts={k:Counter() for k in ports}
stages=Counter()
for i,(q,l) in enumerate(zip(questions,labels,strict=True)):
    pool={p['id']:p for p in q['passages']}
    gold={h['id'] for s in l['sets'] for h in s}
    def resolve(row,limit=3):
        assert len(row)<=limit
        ids=[h['id'] for h in row]
        assert len(ids)==len(set(ids))
        for h in row:
            text=sources[h['id']].encode()[h['startByte']:h['endByte']].decode()
            assert 'text' not in h and dict(h,text=text)==pool[h['id']]
        return ids
    for k in ports:
        row=runs[k][i]
        assert set(row)=={'value'}
        ids=resolve(row['value'])
        c=counts[k]
        c['citations']+=len(ids)
        c['abstain']+=not ids
        c['falseHits']+=bool(ids and not gold)
        c['complete']+=len(gold)>1 and gold.issubset(ids)
        rank=next((r for r,h in enumerate(ids,1) if h in gold),0)
        c['recall']+=bool(rank)
        c['sixths']+=6//rank if rank else 0
    trace=traces[i]['value']
    shortlist=resolve(trace['shortlist'],12)
    assert set(shortlist)==set(pool)
    assert trace['hits']==runs['rc7'][i]['value']==trace['inspection']['selected']==[]
    assert trace['inspection']['status']=='insufficient'
    assert trace['reasons']==trace['inspection']['reasons']==['UNSUPPORTED_QUERY']
    stages['shortlist citations']+=len(shortlist)
    stages['covered']+=bool(gold)
    stages['first three complete']+=bool(gold and gold.issubset(shortlist[:3]))
    stages['first three any']+=bool(gold.intersection(shortlist[:3]))
    assert len(probes[i])==1+len(gold)
    for j,row in enumerate(probes[i]):
        assert set(row)=={'value'}
        v=row['value']
        assert v['selected']==[] and v['status']=='insufficient'
        assert v['reasons']==(['NO_HITS'] if j and len(gold)==1 else ['UNSUPPORTED_QUERY'])
        stages['withheld' if j else 'sufficient' if gold else 'unsupported']+=1
for k in ports:
    assert all(report[k]['all'][key]==value for key,value in counts[k].items())
assert stages['covered']==2160
assert [stages[x] for x in ['sufficient','withheld','unsupported']]==[2160,3168,720]

print('# Independent count checks\n')
print('Each replay pair matched byte for byte. Counts below use the first run.\n')
for k,c in counts.items():
    print('-',k.upper(),', '.join(f'{name} {value}' for name,value in c.items()))
print('\n## RC7 trace and direct inspection\n')
for name,value in stages.items():
    print('-',name,value)
print('\nThe first three shortlist positions are descriptive only. Selection may use all eight records.\n')
for group in ['languages','evidence','topics','reasons']:
    print('## '+group.capitalize()+'\n')
    print('Each port cell gives recalled questions / unsupported hits. Coverage and sufficient-set recognition are RC7 counts. A dash means no supported questions.\n')
    print('| Group | Supported | Unsupported | Covered | Recognized | RC3 | RC5 | RC6 | RC7 |')
    print('|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    for name,x in sorted(report['rc7'][group].items()):
        rows=[report[k][group][name] for k in ports]
        cells=[str(y['recall'])+' / '+str(y['falseHits']) for y in rows]
        known=x['probes'].get('sufficient',{}).get('correct','–')
        print('|', ' | '.join(map(str,[name,x['positive'],x['negative'],x['shortlistFull'] if x['positive'] else '–',known,*cells])), '|')
    if group!='reasons': print()
