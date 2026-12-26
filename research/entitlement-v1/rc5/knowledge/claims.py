"""Explicit English candidate grammar for synthetic records."""
import re
from collections import defaultdict

ROLE = re.compile(r"(Client|Provider|Supplier|Vendor|Party|Organization|Customer):\s*(.{1,160})", re.I)
MODAL = re.compile(r"(.{1,100}?)\s+(must not|shall not|may not|must|shall|may)\s+([A-Za-z-]+)\s+(.+)", re.I)
PREFIX = re.compile(r"(Allow|Deny)\s+(\S+)\s+([A-Za-z-]+)\s+(.+)", re.I)
UNIT = re.compile(r"(?<![\w.,+-])(\d{1,12}(?:\.\d{1,4})?)\s+(revision rounds?|revisions?|rounds?|hours?|days?|minutes?|units?|copies|licenses?)\b", re.I)
DATE = re.compile(r"(\d{4}-\d{2}-\d{2})\b")
FIELDS = re.compile(r"\s+(except when|except|provided that|if|unless|after|for|by)\s+", re.I)


def extract(doc):
    people, aliases, actions = defaultdict(list), [], []
    for i, text in enumerate(doc.body):
        role = ROLE.fullmatch(text)
        alias = re.fullmatch(r"Alias:\s*(.{1,100}?)\s*=\s*(.{1,160})", text)
        representative = re.fullmatch(r"Representative:\s*(.{1,100}?)\s+for\s+(.{1,160})", text)
        if role:
            n = doc.fact(i, "organization", name=role[2], role=role[1])
            people[role[2]].append(n)
        elif alias:
            aliases.append((i, alias[1].strip(), alias[2]))
        elif representative:
            n = doc.fact(i, "person", name=representative[1], role="representative")
            people[representative[1]].append(n)
            actions.append((n, "represents", representative[2]))
        else:
            m = MODAL.fullmatch(text)
            p = PREFIX.fullmatch(text)
            parent = None
            if m or p:
                if m:
                    actor, modal, action, rest = m.groups()
                else:
                    modal, actor, action, rest = p.groups()
                modal = modal.lower()
                kind = ("prohibition" if modal.endswith("not") or modal == "deny" else
                        "permission" if modal in ("may", "allow") else "obligation")
                parts = FIELDS.split(rest.rstrip("."))
                parent = doc.fact(i, kind, actor=actor, action=action.lower(), object=parts[0],
                                  modal=modal, qualifiers=parts[1:])
                doc.claims[i].append(parent)
                actions.append((parent, "actor", actor))
                for cue, literal in zip(parts[1::2], parts[2::2]):
                    cue = cue.lower()
                    label = {"for":"beneficiary", "by":"deadline", "except":"exception",
                             "except when":"exception", "unless":"exception", "after":"dependency"}.get(cue, "condition")
                    sub = doc.fact(i, label, value=literal, cue=cue)
                    doc.link("has"+label.title(), parent, sub)
                    if label == "beneficiary":
                        actions.append((sub, "benefits", literal))
            detail = re.fullmatch(r"(Deliverable|Service limit|Limit|Deadline|Effective date|Revisions):\s*(.+)", text, re.I)
            if detail:
                label = {"deliverable":"deliverable", "deadline":"deadline",
                         "effective date":"effectiveDate", "revisions":"revisionAllowance"}.get(detail[1].lower(), "serviceLimit")
                parent = doc.fact(i, label, value=detail[2])
                doc.claims[i].append(parent)
            for unit in UNIT.finditer(text):
                quantity = doc.fact(i, "quantity", literal=unit[1], unit=unit[2])
                if parent:
                    doc.link("quantifies", quantity, parent)
    # Explicit aliases resolve only to original, unique declarations.
    declared = dict(people)
    for i, short, long in aliases:
        n = doc.fact(i, "alias", name=short, declaredName=long)
        hits = declared.get(long, [])
        if len(hits) == 1 and short not in declared:
            doc.link("aliasOf", n, hits[0])
            people[short].append(n)
        else:
            doc.g.warn("ambiguousAlias", f"Which unique party is {short} intended to identify?", doc.cites[i])
    for n, relation, name in actions:
        doc.resolve(people.get(name, []), n, relation, name)
