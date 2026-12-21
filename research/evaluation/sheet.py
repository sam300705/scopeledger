"""Single projected A0 sheet. No macros, formulas, computed suggestions or reference labels."""
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile
from xml.etree import ElementTree

from openpyxl import load_workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from baseline.sheets import NAVY, TEAL, PALE, page, put, band, choice


def template(p):
    book, s = page("Decision", [35, 30, 26, 62, 16, 10, 10])
    band(s, 1, "SCOPELEDGER   /   FICTIONAL PRACTICE   /   Manual spreadsheet   •   Start a timer", NAVY)
    band(s, 2, f'{p["id"]}   •   {p["version"]}   •   {p["schema"]}   •   {p["slot"]}', PALE)
    band(s, 3, f'{p["contract"]}   •   {p["obligation"]}   •   {p["period"]}   •   {p["language"]}   •   Effective through {p["T"]}   •   Known through {p["K"]}')
    band(s, 4, p["rule"], PALE)
    band(s, 5, "Original request   /   " + p["request"], NAVY)
    demand = "Non-countable" if p["demand"] is None else f'{p["demand"]} ({p["unit"]})'
    band(s, 6, f'Action [{p["start"]}, {p["end"]})   /   {p["action"]}   •   {demand}', PALE)
    for col, name in zip("ABCDEFG", ["Source", "Effective UTC", "Recorded UTC", "Evidence", "Cite as", "Start", "End"]):
        put(s, col+"7", name, TEAL)
    for i, e in enumerate(p["evidence"], 8):
        for col, key in zip("ABCD", ["id", "effective", "recorded", "text"]):
            put(s, col+str(i), e[key], PALE if i % 2 else "FFFFFF")
        choice(s, "E"+str(i), "support,oppose")
        for col in "FG":
            put(s, col+str(i), None, edit=True)
        s.row_dimensions[i].height = 104
    band(s, 15, "Blue cells only. Cite at least one source. Blank bounds quote the entire source. For a shorter quote count Unicode code points from zero, excluding the end.", NAVY)
    for i, (name, options, note) in enumerate([
        ("Scope", ",".join(p["labels"]), "Judge the requested action using only the visible evidence."),
        ("Historical completeness", "complete,incomplete,uncertain", "Check both UTC cutoffs."),
        ("Work", "new,defect,unclear", "Separate defect correction from ordinary consumption."),
        ("Confidence", "low,medium,high", "Rate your confidence in the decision."),
        ("Covered", None, "Enter whole units totaling current demand with additional units. Do not add previous deficits."),
        ("Additional for review", None, "For unknown or non-countable decisions leave both quantities blank. No charge is authorized."),
        ("Exception", None, "Write none if absent."),
        ("Rationale", None, "Explain your citations and allocation."),
        ("Question", None, "Required for ambiguity or missing evidence."),
        ("Next action", None, "Recommend a next step."),
        ("Submitted UTC", None, "Enter as text, e.g. 2026-06-30T13:00:00.000Z."),
        ("Elapsed seconds", None, "Enter whole seconds since opening. Save privately as XLSX.")
    ], 16):
        put(s, "A"+str(i), name, PALE)
        if options:
            choice(s, "B"+str(i), options)
        else:
            put(s, "B"+str(i), None, edit=True)
        if i in range(22, 26):
            s.merge_cells(f"B{i}:D{i}")
            s.merge_cells(f"E{i}:G{i}")
            put(s, f"E{i}", note)
            s.row_dimensions[i].height = 60
        else:
            s.merge_cells(f"C{i}:G{i}")
            put(s, f"C{i}", note)
    s["B26"].number_format = "@"
    return book


def workbook(data):
    with ZipFile(BytesIO(data)) as z:
        files = z.infolist()
        names = set(z.namelist())
        if len(files) > 48 or len(names) != len(files) or sum(f.file_size for f in files) > 3000000:
            raise ValueError("Workbook exceeds limits")
        for name in names:
            if not name.endswith((".xml", ".rels")):
                raise ValueError("Unexpected attachment")
            xml = z.read(name)
            if b"<!DOCTYPE" in xml.replace(b"\x00", b""):
                raise ValueError("Unexpected declaration")
            if name.endswith(".rels"):
                for rel in ElementTree.fromstring(xml):
                    if rel.get("TargetMode") == "External":
                        raise ValueError("External reference")
    return load_workbook(BytesIO(data), read_only=True, keep_links=False)


def read(p, data):
    book = workbook(data)
    if book.sheetnames != ["Decision"]:
        raise ValueError("Unexpected sheet")
    s = book.active
    expected = template(p).active
    if s.max_column != expected.max_column or s.max_row != expected.max_row:
        raise ValueError("Changed dimensions")
    inputs = {}
    for row, source in zip(s.rows, expected.rows, strict=True):
        for cell, original in zip(row, source, strict=True):
            if cell.data_type in ("f", "e"):
                raise ValueError("Formulas and error cells are forbidden")
            if original.protection.locked:
                if cell.value != original.value:
                    raise ValueError("Modified assignment")
            else:
                inputs[original.coordinate] = cell.value
    response = {k: p[k] for k in ("id", "version", "schema", "unit", "slot")}
    fields = ["label", "completeness", "work", "confidence", "covered", "excess",
              "exception", "rationale", "question", "next", "submittedAt"]
    for i, key in enumerate(fields, 16):
        response[key] = inputs[f"B{i}"]
    if response["question"] is None:
        response["question"] = ""
    seconds = inputs["B27"]
    if type(seconds) is not int or seconds < 0:
        raise ValueError("Invalid duration")
    citations = []
    for i, e in enumerate(p["evidence"], 8):
        side, start, end = (inputs[col+str(i)] for col in "EFG")
        if side is None and start is None and end is None:
            continue
        if start is None and end is None:
            start, end = 0, len(e["text"])
        if type(start) is not int or type(end) is not int or not 0 <= start < end <= len(e["text"]):
            raise ValueError("Invalid bounds")
        citations.append(dict(id=e["id"], side=side, start=start, end=end, quote=e["text"][start:end]))
    return dict(response, revision=1, citations=citations, elapsedMs=seconds*1000)


if __name__ == "__main__":
    payload = json.loads(sys.stdin.buffer.readline())
    if sys.argv[1] == "generate":
        out = BytesIO()
        template(payload).save(out)
        sys.stdout.buffer.write(out.getvalue())
    elif sys.argv[1] == "accept":
        try:
            print(json.dumps(read(payload, sys.stdin.buffer.read())))
        except Exception:
            sys.exit("Rejected workbook. Check assignment, fields and file format.")
