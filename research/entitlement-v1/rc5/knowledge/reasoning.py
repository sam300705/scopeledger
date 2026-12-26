"""Limited review signals. Compare representative observations without quadratic fanout."""
import re
from decimal import Decimal
from datetime import date

from claims import UNIT


def reason(g, docs, neighbors):
    components = {}
    for root in docs:
        if root in components:
            continue
        pending = [root]
        components[root] = root
        while pending:
            for other in neighbors[pending.pop()]:
                if other not in components:
                    pending.append(other)
                    components[other] = root
    first = {}

    def compare(group, basis, slot, value, node):
        key = group, basis, slot
        prior, old = first.setdefault(key, (value, node))
        if prior != value:
            a, b = [g.nodes[x]["citations"][0] for x in (old, node)]
            g.edge("possibleConflict", old, node, a, b)
            g.warn("opposed"+basis, f"How do the two {basis.lower()} statements differ in scope or precedence?", a, b)

    for node in list(g.nodes.values()):
        kind, attrs = node["kind"], node["attributes"]
        c = node["citations"][0]
        key = c["sourceId"], c["revision"]
        group = components[key]
        if kind in ("permission", "prohibition", "obligation"):
            slot = attrs["actor"], attrs["action"], attrs["object"]
            compare(group, "Modality", slot, kind=="prohibition", node["id"])
            for cue, literal in zip(attrs["qualifiers"][::2], attrs["qualifiers"][1::2]):
                if cue.lower() == "by":
                    compare(group, "Date", slot, literal, node["id"])
        elif kind in ("serviceLimit","revisionAllowance"):
            for m in UNIT.finditer(attrs["value"]):
                compare(group, "Quantity", (kind, m[2].lower().removesuffix("s")),
                        Decimal(m[1]), node["id"])
        elif kind in ("deadline", "effectiveDate") and "cue" not in attrs:
            try:
                date.fromisoformat(attrs["value"])
            except ValueError:
                g.warn("uncertainDate", "Which ISO calendar date is intended?", c)
            else:
                compare(group, "Date", kind, attrs["value"], node["id"])
        elif kind in ("condition","exception","dependency"):
            doc = docs[key]
            match = re.fullmatch(r"clause\s+(\d+(?:\.\d+)*)", attrs["value"], re.I)
            if match:
                doc.resolve(doc.labels.get(("clause", match[1]), []), node["id"], "requiresReviewOf", attrs["value"])
            else:
                g.warn("conditionEvidence", "Which record establishes whether this condition applies?", c)
