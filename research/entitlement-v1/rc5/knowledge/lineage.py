"""Resolve only explicit visible revision claims. No transitive replacement."""
import re
from collections import defaultdict

TARGET = r"([A-Za-z0-9_-]{1,64})(?:@|\s+revision\s+)([A-Za-z0-9_-]{1,64})"
REL = re.compile(r"(?:Amendment\s+[\w-]+\s+)?(amends|replaces|modifies|supplements|incorporates)"
                 r"[: ]+\s*"+TARGET+r"(?:\s+clause\s+(\d+(?:\.\d+)*))?\.?", re.I)


def cycles(g, arcs):
    # Iterative depth first traversal. A gray destination witnesses a cycle.
    state = {}
    for start in sorted(arcs):
        if state.get(start):
            continue
        stack = [(start, iter(arcs[start]))]
        state[start] = 1
        while stack:
            node, children = stack[-1]
            edge = next(children, None)
            if edge is None:
                stack.pop()
                state[node] = 2
                continue
            target, c = edge
            if state.get(target) == 1:
                g.warn("replacementCycle", "Which replacement claims should be corrected?", c)
            elif target not in state:
                state[target] = 1
                stack.append((target, iter(arcs.get(target, ()))))


def connect(g, docs, timestamp):
    from operations import operations
    neighbors, replacements = defaultdict(set), defaultdict(list)
    first = {}
    for key, doc in docs.items():
        other = first.setdefault(key[0], key)
        neighbors[key].add(other)
        neighbors[other].add(key)
        for i, text in enumerate(doc.body):
            if text.lower().startswith(("agreement:", "amendment:")):
                doc.fact(i, text.split(":")[0].lower(), title=text.split(":", 1)[1].strip())
            m = REL.fullmatch(text)
            if not m:
                if re.match(r"^(?:amends|replaces|modifies|supplements|incorporates)\b", text, re.I):
                    g.warn("unresolvedRelation", "Which document ID and revision are intended?", doc.cites[i])
                continue
            kind, name, revision, number = m.groups()
            kind = kind.lower()
            claim = doc.fact(i, "relation", verb=kind, target=name, revision=revision, clause=number)
            target = docs.get((name, revision))
            if not target:
                g.warn("missingDocument", f"Can you supply {name}@{revision}?", doc.cites[i])
                continue
            neighbors[key].add(target.key)
            neighbors[target.key].add(key)
            g.edge(
                kind, doc.rev, target.rev, doc.cites[i], target.cites[0])
            doc.link("targets", claim, target.rev)
            if kind == "replaces":
                replacements[key].append((target.key, doc.cites[i]))
            if number:
                src = doc.clause_at.get(i, claim)
                doc.resolve(target.labels.get(("clause", number), []), src, "clauseLineage", f"{name}@{revision} clause {number}")
    operations(docs, neighbors, timestamp)
    cycles(g, replacements)
    seen = set()
    for key in docs:
        if key in seen:
            continue
        if seen:
            g.warn("disconnected", "Which explicit document link connects this component?", docs[key].cites[0])
        todo = [key]
        seen.add(key)
        while todo:
            for neighbor in neighbors[todo.pop()]:
                if neighbor not in seen:
                    seen.add(neighbor)
                    todo.append(neighbor)
    return neighbors
