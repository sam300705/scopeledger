import re
from collections import defaultdict
from itertools import groupby


def margins(rows, out, add):
    pages = defaultdict(list)
    for c in rows:
        if c["page"] is not None:
            pages[c["page"]].append(c)
    repeated = set()
    for index, name in [(0, "repeatedHeader"), (-1, "repeatedFooter")]:
        groups = defaultdict(list)
        for page in pages.values():
            if len(page) < 2:
                continue
            c = page[index]
            key = re.sub(r"^(page|página)\s+\d+(\s+of\s+\d+)?$", "page #",
                         c["quote"].strip().casefold())
            groups[key].append(c)
        for group in groups.values():
            if len(group) > 1:
                add(out, "warnings", name, group, "uncertain")
                repeated.update(c["startByte"] for c in group)
    return repeated


def grid(rows, out, add):
    def key(c):
        text = c["quote"]
        return c["page"], "|" if "|" in text else "\t" if "\t" in text else None

    table = 0
    for (_, sep), group in groupby(rows, key):
        if not sep:
            continue
        lines = list(group)
        matrix = []
        for line in lines:
            fields = line["quote"].split(sep)
            cursor = line["startByte"]
            row = []
            for i, field in enumerate(fields):
                begin = cursor
                cursor += len(field.encode())+1
                if sep == "|" and not field.strip() and i in (0, len(fields)-1):
                    continue
                row.append(dict(line, startByte=begin, endByte=cursor-1, quote=field))
            matrix.append(row)
        width = len(matrix[0])
        if (len(lines) < 2 or not 2 <= width <= 64 or any(len(row) != width for row in matrix)
                or any(not c["quote"].strip() for row in matrix for c in row)):
            add(out, "warnings", "ambiguousGrid", lines, "uncertain")
            continue
        for r, row in enumerate(matrix):
            for col, c in enumerate(row):
                add(out, "tables", "delimitedCell", [c], table=table, row=r, column=col)
        table += 1


def references(rows, out, add):
    lookup = defaultdict(list)
    for index, clause in enumerate(out["clauses"]):
        lookup[clause["attributes"]["number"]].append(index)
    for line in rows:
        text = line["quote"]
        for m in re.finditer(r"(?:\bclause|\bcláusula|§)\s*(\d+(?:\.\d+)*)", text, re.I):
            if not text[:m.start()].strip() and not m[0].startswith("§"):
                continue
            hits = lookup[m[1]]
            add(out, "references", "clause", [line], "candidate" if len(hits)==1 else "uncertain",
                number=m[1], target=hits[0] if len(hits)==1 else None)
            if len(hits) != 1:
                add(out, "warnings", "ambiguousTarget" if hits else "missingTarget", [line], "uncertain")
        for m in re.finditer(r"\b(?:amendment|enmienda|avenant)\s+(?:No\.\s*)?([A-Za-z0-9_-]+)", text, re.I):
            add(out, "references", "amendment", [line], label=m[1])
