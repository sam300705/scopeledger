"""Local-only structure parsing and exact-name indexes."""
from collections import defaultdict
import re

TITLE = re.compile(r"(Article|Section|Schedule|Annex)\s+([\w-]+(?:\.[\w-]+)*)(?=[.:\s]|$)", re.I)
NUMBER = re.compile(r"(?:Clause\s+)?(\d+(?:\.\d+)*)[.)]?\s+(.+)", re.I)
LINK = re.compile(r"\b(Clause|Section|Article|Schedule|Annex)\s+([\w-]+(?:\.[\w-]+)*)", re.I)
DEFINE = re.compile(r'["“]([^”"]{1,80})["”]\s+(?:means|shall mean)\s+(.+)', re.I)


class Document:
    def __init__(self, graph, key, rev, lines, cite):
        self.g, self.key, self.rev = graph, key, rev
        self.lines = lines
        self.cites = [cite(key, line) for line in lines]
        self.evidence = []
        self.labels = defaultdict(list)
        self.claims = defaultdict(list)
        self.clause_at = {}
        self.body = []
        self.scope = []
        for line, c in zip(lines, self.cites):
            ev = graph.node("evidence", c, page=line["page"], block=line["block"])
            self.evidence.append(ev)
            graph.edge("contains", rev, ev, c)

    def fact(self, i, kind, **attrs):
        c = self.cites[i]
        node = self.g.node(kind, c, **attrs)
        self.g.edge("states", self.evidence[i], node, c)
        return node

    def link(self, kind, a, b):
        self.g.edge(kind, a, b, *(self.g.nodes[n]["citations"][0] for n in (a, b)))

    def resolve(self, targets, origin, relation, label):
        if len(targets) == 1:
            self.link(relation, origin, targets[0])
        else:
            self.g.warn("ambiguous" if targets else "missingTarget",
                        f"Which exact source and location establish {label}?",
                        self.g.nodes[origin]["citations"][0])

    def structure(self):
        stack, refs = [], []
        definitions = defaultdict(list)
        for i, c in enumerate(self.cites):
            text = c["quote"].strip()
            title, number = TITLE.match(text), NUMBER.match(text)
            if title or number:
                kind = title[1].lower() if title else "clause"
                label = title[2] if title else number[1]
                if kind in ("schedule", "annex"):
                    stack.clear()
                elif kind == "article":
                    while stack and stack[-1][0] not in ("schedule", "annex"):
                        stack.pop()
                else:
                    while stack and (stack[-1][0] == kind or
                                     (kind == "section" and stack[-1][0] == "clause")):
                        if stack[-1][0] == kind and label.startswith(stack[-1][1]+"."):
                            break
                        stack.pop()
                if "." in label and (not stack or stack[-1][:2] != (kind, label.rsplit(".", 1)[0])):
                    self.g.warn("hierarchyGap", "Where is the immediate parent heading?", c)
                node = self.fact(i, kind, number=label)
                self.labels[kind, label].append(node)
                self.link("partOf", node, stack[-1][2] if stack else self.rev)
                stack.append((kind, label, node))
                text = text[title.end():].lstrip(".: ") if title else number[2]
            if stack and stack[-1][0] == "clause":
                self.clause_at[i] = stack[-1][2]
            self.body.append(text)
            scope = tuple(row[2] for row in stack if row[0] != "clause")
            self.scope.append(scope)
            if stack:
                self.g.edge("within", self.evidence[i], stack[-1][2], c)
            for m in LINK.finditer(text):
                if re.search(r"(@[\w-]+|revision\s+[\w-]+)\s+$", text[:m.start()], re.I):
                    continue
                refs.append((i, m[1].lower(), m[2]))
            term = DEFINE.fullmatch(text)
            if term:
                n = self.fact(i, "definition", term=term[1], meaning=term[2])
                definitions[scope, term[1]].append(n)
            else:
                if not definitions:
                    continue
                # Check literal spans starting at word boundaries, nearest enclosing scope first.
                for m in re.finditer(r"(?<!\w)\w", text):
                    fragment = text[m.start():m.start()+81]
                    for end in re.finditer(r"\b", fragment):
                        if not 0 < end.start() <= 80:
                            continue
                        name = fragment[:end.start()]
                        for depth in range(len(scope), -1, -1):
                            matches = definitions.get((scope[:depth], name))
                            if matches:
                                self.resolve(matches, self.evidence[i], "uses", name)
                                break
        for i, kind, label in refs:
            self.resolve(self.labels[kind, label], self.evidence[i], "references", kind+" "+label)

    def tables(self, analysis, cite):
        grid = {}
        for item in analysis["tables"]:
            a = item["attributes"]
            c = cite(self.key, item["citations"][0])
            t, r, col = a["table"], a["row"], a["column"]
            cell = self.g.node("cell", c, **a)
            grid[t, r, col] = cell
            self.g.edge("contains", self.rev, cell, c)
            if r:
                self.link("underHeader", cell, grid[t, 0, col])
            if col:
                self.link("rowLabel", cell, grid[t, r, 0])
        for warning in analysis["warnings"]:
            self.g.warn("unsupportedLayout", "Can you supply a rectangular labelled table?",
                        cite(self.key, warning["citations"][0]))
        for i, line in enumerate(self.lines):
            if any(ch in line["quote"] for ch in ("\ufffc", "\ufffd", "\u202e")):
                self.g.warn("unsupportedLayout", "Can you verify the original layout?", self.cites[i])
