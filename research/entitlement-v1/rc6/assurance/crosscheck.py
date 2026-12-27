"""Independent arithmetic and source check on byte-identical saved replay pairs."""
import json
from pathlib import Path
from collections import Counter

def read(name):
    return json.loads(Path(name + '.json').read_bytes())

queries, labels, sources, report = map(read, ['queries', 'labels', 'sources', 'results/report'])
for port in ('rc3', 'rc5', 'rc6'):
    ranks, false, full = Counter(), Counter(), Counter()
    for q, label, row in zip(queries, labels, read('results/'+port+'.1'), strict=True):
        hits = row['hits']
        assert len(hits) <= 3
        assert len({h['id'] for h in hits}) == len(hits)
        for h in hits:
            excerpt = sources[h['id']].encode()[h['startByte']:h['endByte']].decode()
            assert dict(h, text=excerpt) in q['passages'] and 'text' not in h
        if not label['sets']:
            false[label['reason']] += bool(hits)
            continue
        gold, = label['sets']
        ranks[next((i for i,h in enumerate(hits,1) if h in gold),0)] += 1
        if len(gold)>1:
            full[len(gold)] += all(h in hits for h in gold)
    total = report[port]['total']
    assert sum(ranks.values()) == 2160
    assert 2160-ranks[0] == total['recalled']
    assert 6*ranks[1]+3*ranks[2]+2*ranks[3] == total['sixths']
    assert sum(full.values()) == total['complete']
    assert sum(false.values()) == total['falseHits']
    print(port, ranks, full, false)
