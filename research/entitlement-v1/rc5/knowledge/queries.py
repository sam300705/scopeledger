"""Historical graph selection and shortest undirected evidence paths."""
from collections import defaultdict, deque

from build_graph import build, check

FAMILIES = {
    "people": {"person","organization","alias"},
    "terms": {"definition","serviceLimit","quantity","deliverable","deadline","obligation",
              "permission","prohibition","effectiveDate","revisionAllowance"},
    "amendments": {"amendment","relation","revision"},
    "evidence": {"evidence","cell"},
}


def historical(request, T, K, family, text=""):
    check(family in FAMILIES)
    graph = build(dict(request, T=T, K=K))
    return [n for n in graph["nodes"] if n["kind"] in FAMILIES[family] and
            any(text.casefold() in c["quote"].casefold() for c in n["citations"])]


def path(graph, start, end):
    ids = {n["id"] for n in graph["nodes"]}
    check(start in ids and end in ids)
    links = defaultdict(list)
    for e in graph["edges"]:
        a, b = e["from"], e["to"]
        links[a].append((b,e))
        links[b].append((a,e))
    back = {start: None}
    queue = deque([start])
    while queue:
        i = queue.popleft()
        if i == end:
            steps = []
            while i != start:
                i, edge = back[i]
                steps.append(edge)
            return steps[::-1]
        for j, edge in links[i]:
            if j not in back:
                back[j] = i, edge
                queue.append(j)
    return None
