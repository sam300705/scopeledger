"""Parents point into result arrays, never to guessed names."""
import re
from terms import QUANTITY

HEADING = re.compile(r"^(#{1,6})\s+(.+)|^(?:SECTION|ARTICLE|SECCIÓN|ABSCHNITT)\s+([\d.IVXLCDM]+)\b.*", re.I)
CLAUSE = re.compile(r"^(?:clause\s+)?([0-9]{1,5}(?:\.[0-9]{1,5}){0,8})[.)]?\s+(.+)", re.I)
TERM = re.compile(r'^(?:["“]([^"”]{1,80})["”]|([A-Z][\w -]{0,60}))\s+(?:means|shall mean|significa|désigne)\s+(.+)', re.I)


def structure(out, rows, add):
    sections, clauses = [], []
    for line in rows:
        text = line["quote"].strip()
        h = HEADING.match(text)
        if h or (text.isupper() and 2 <= len(text) <= 72 and not re.search(r"[:|.!?]", text)
                 and not CLAUSE.match(text)):
            level = len(h[1]) if h and h[1] else h[3].count(".")+1 if h else 1
            while sections and sections[-1][0] >= level:
                sections.pop()
            parent = sections[-1][1] if sections else None
            if level > (sections[-1][0] if sections else 0)+1:
                add(out, "warnings", "headingGap", [line], "uncertain")
            sections.append((level, len(out["sections"])))
            add(out, "sections", "heading", [line], "candidate" if h else "uncertain",
                level=level, parent=parent, title=h[2] if h and h[2] else text)
            clauses.clear()
            continue
        m = CLAUSE.match(text)
        if m and not QUANTITY.match(text):
            number, text = m.groups()
            prefix = number.rpartition(".")[0]
            while clauses and clauses[-1][0] != prefix:
                clauses.pop()
            parent = clauses[-1][1] if clauses else None
            if prefix and parent is None:
                add(out, "warnings", "missingParent", [line], "uncertain", expected=prefix)
            clauses.append((number, len(out["clauses"])))
            add(out, "clauses", "numbered", [line], number=number, parent=parent,
                section=sections[-1][1] if sections else None)
        term = TERM.match(text)
        if term:
            add(out, "proposals", "definition", [line], term=term[1] or term[2], meaning=term[3])
