"""Operational mentions and assertions. No state transitions."""
from collections import defaultdict
import re
from lineage import TARGET

NAMES = {"statement of work":"statementOfWork", "sow":"statementOfWork",
         "purchase order":"purchaseOrder", "po":"purchaseOrder", "change request":"changeRequest",
         "invoice":"invoice", "payment":"payment", "expenditure":"expenditure", "message":"message",
         "approval":"approval", "acknowledgment":"acknowledgment", "acceptance":"acceptance",
         "rejection":"rejection", "delivery":"delivery"}
REF = re.compile(r"\b"+TARGET+r"\s+clause\s+(\d+(?:\.\d+)*)(?![\w.]\d)", re.I)
MONEY = re.compile(r"\b([A-Z]{3})\s+(\d{1,15}(?:\.\d{1,6})?)\b")


def operations(docs, neighbors, timestamp):
    by_clause = defaultdict(list)
    for doc in docs.values():
        for i, nodes in doc.claims.items():
            for n in nodes:
                if doc.g.nodes[n]["kind"] == "obligation" and i in doc.clause_at:
                    by_clause[doc.clause_at[i]].append(n)
    for key, doc in docs.items():
        for i, text in enumerate(doc.body):
            label, sep, payload = text.partition(":")
            kind = NAMES.get(label.casefold())
            if not kind or not sep:
                continue
            payload = payload.strip()
            attrs = {"literal": payload}
            if kind == "message":
                # Message: sender | UTC | body
                bits = [p.strip() for p in payload.split("|", 2)]
                if len(bits) == 3 and bits[0] and bits[2]:
                    try:
                        timestamp(bits[1])
                    except Exception:
                        pass
                    else:
                        attrs.update(sender=bits[0], sentAt=bits[1], body=bits[2])
                if "sender" not in attrs:
                    doc.g.warn("messageMetadata", "Who sent this message and at what UTC time?", doc.cites[i])
            if kind in ("payment", "invoice", "expenditure"):
                amount = MONEY.search(payload)
                if amount:
                    attrs.update(currency=amount[1], amountLiteral=amount[2])
            event = doc.fact(i, kind, **attrs)
            refs = list(REF.finditer(payload))
            if not refs:
                doc.g.warn("missingObligation", "Which document revision and clause describe this record?", doc.cites[i])
            for m in refs:
                target = docs.get((m[1], m[2]))
                if not target:
                    doc.g.warn("missingDocument", f"Can you supply {m[1]}@{m[2]}?", doc.cites[i])
                    continue
                neighbors[key].add(target.key)
                neighbors[target.key].add(key)
                clauses = target.labels.get(("clause", m[3]), [])
                matches = by_clause.get(clauses[0], []) if len(clauses)==1 else clauses
                if len(clauses)>1:
                    doc.g.warn("ambiguous", "Which occurrence of the cited clause applies?", doc.cites[i])
                else:
                    doc.resolve(matches, event, "concerns", m[0])
