"""Surface forms only. Never convert units, bind identities or infer precedence."""
import re
from datetime import date

REVISION = re.compile(r"(?<![\w-])([A-Za-z0-9_-]{1,64})\s+(?:revision|rev\.?|revisión|version)\s+([A-Za-z0-9_-]{1,64})(?![\w-])", re.I)
EFFECTIVE = re.compile(r"\b(?:effective(?: date| as of)?|vigente desde|fecha efectiva|date d’effet|gültig ab)\s*:?\s*(\d{4}-\d\d-\d\d|\d{1,2}/\d{1,2}/\d{4})(?!\d)", re.I)
ROLE = re.compile(r"^(client|provider|supplier|customer|vendor|cliente|proveedor|prestataire|kunde|anbieter|客户|供应商)\s*[:：]\s*(.+)$", re.I)
QUANTITY = re.compile(r"(?<![\w.,/+-])(\d{1,15}(?:[.,]\d{1,6})?)\s*(revision rounds?|rounds?|hours?|days?|minutes?|revisions?|rondas?|horas?|jours?|heures?|stunden|小时|天)(?!\w)", re.I)
ACTION = re.compile(r"^(allow|deny)\s+(.{1,160})$", re.I)


def proposals(rows, out, add):
    seen = {}

    def compare(key, value, line):
        if key not in seen:
            seen[key] = value, line
        elif seen[key][0] != value:
            add(out, "warnings", "possibleContradiction", [seen[key][1], line],
                "uncertain", basis=key[0])

    for line in rows:
        text = line["quote"].strip()
        for m in REVISION.finditer(text):
            add(out, "references", "revision", [line], document=m[1], revision=m[2])
        for m in EFFECTIVE.finditer(text):
            try:
                date.fromisoformat(m[1])
            except ValueError:
                add(out, "warnings", "ambiguousOrInvalidDate", [line], "uncertain", literal=m[1])
            else:
                add(out, "proposals", "effectiveDate", [line], literal=m[1])
                compare(("date",), m[1], line)
        body = re.sub(r"^\d+(?:\.\d+)*[.)]?\s+", "", text)
        role = ROLE.match(body)
        if role:
            add(out, "proposals", "party", [line], role=role[1], name=role[2])
        act = ACTION.match(body)
        if act:
            compare(("polarity", act[2].casefold().rstrip(".")), act[1].lower(), line)
        if QUANTITY.match(text):
            body = text
        for m in QUANTITY.finditer(body):
            add(out, "proposals", "quantity", [line],
                "uncertain" if "," in m[1] else "candidate", literal=m[1], unit=m[2])
            if body[:m.start()].strip().casefold() in ("includes", "limit:", "incluye"):
                compare(("quantity", body[:m.start()].strip().casefold(), m[2].casefold()), m[1], line)
