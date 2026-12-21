"""Generate isolated workbooks and read only the fixed fictional input schema."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill, Protection
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

NAVY, TEAL, PALE, BLUE = "16334B", "06655D", "E5F5F1", "E8F2FF"


def page(title, widths):
    book = Workbook()
    sheet = book.active
    sheet.title = title
    sheet.sheet_view.showGridLines = False
    for i, width in enumerate(widths, 1):
        sheet.column_dimensions[get_column_letter(i)].width = width
    sheet.freeze_panes = "B4"
    sheet.sheet_properties.pageSetUpPr.fitToPage = True
    sheet.page_setup.fitToWidth = 1
    sheet.page_setup.fitToHeight = 1
    sheet.page_setup.orientation = "landscape"
    sheet.protection.sheet = True
    return book, sheet


def put(s, pos, value, color="FFFFFF", edit=False):
    c = s[pos]
    c.value = value
    c.fill = PatternFill("solid", fgColor=BLUE if edit else color)
    c.font = Font(name="Calibri", size=11, bold=color != "FFFFFF",
                  color="FFFFFF" if color in (NAVY, TEAL) else ("174A85" if edit else NAVY))
    c.alignment = Alignment(vertical="center", wrap_text=True)
    c.protection = Protection(locked=not edit)
    s.row_dimensions[c.row].height = max(31, s.row_dimensions[c.row].height or 0)


def band(s, row, text, color=TEAL):
    s.merge_cells(start_row=row, end_row=row, start_column=1, end_column=len(s.column_dimensions))
    put(s, "A"+str(row), text, color)


def choice(s, pos, options):
    put(s, pos, None, edit=True)
    dv = DataValidation(type="list", formula1='"'+options+'"', showErrorMessage=True)
    dv.error = "Select one of the listed values."
    s.add_data_validation(dv)
    dv.add(pos)


def packet(p):
    book, s = page("Review", [24, 25, 25, 54, 18])
    band(s, 1, "SCOPELEDGER    /    FICTIONAL REVIEW     •     "+p["project"], NAVY)
    for col, text in zip("ABCDE", ["Reviewer "+p["reviewer"], p["id"], "Packet version", p["version"], "March 2026"]):
        put(s, col+"2", text, PALE)
    band(s, 3, "Effective through "+p["effective"]+"     /     Known through "+p["known"]+"     •     UTC")
    band(s, 4, p["rule"], PALE)
    band(s, 5, p["request"], NAVY)
    for col, label in zip("ABCDE", ["Anchor", "Effective UTC", "Recorded UTC", "Visible evidence", "Cite?"]):
        put(s, col+"6", label, TEAL)
    for i, r in enumerate(p["records"], 7):
        for col, key in zip("ABCD", ["anchor", "effective", "recorded", "text"]):
            put(s, col+str(i), r[key], PALE if i%2 else "FFFFFF")
        choice(s, f"E{i}", "yes,no")
        s.row_dimensions[i].height = 54
    band(s, 12, "Fill blue cells. Cite at least one record. Review whether completion proves acceptance. Exclude warranty repairs.", NAVY)
    for i, (label, options, note) in enumerate([
        ("Completeness", "complete,incomplete,uncertain", "Consider both cutoffs and missing usage records."),
        ("Work treatment", "rounds,separate,unclear", "Separate means a warranty repair plus revision demand."),
        ("Decision", "split,unknown", "For unknown leave all six accounting inputs blank."),
        ("Reason", "register,adjustment,warranty,missing,conflict,identity,unit,trigger,correction,other",
         "For a split choose register, adjustment or warranty. Otherwise select the unresolved issue."),
        ("Confidence", "low,medium,high", "Confidence in your decision, including a deliberate unknown.")
    ], 13):
        put(s, f"A{i}", label)
        choice(s, f"B{i}", options)
        s.merge_cells(f"C{i}:E{i}")
        put(s, f"C{i}", note)
    band(s, 18, "Whole rounds only. For a split enter every input, including explicit zeros. Only amendments can be negative.", TEAL)
    for i, label in enumerate(["Grant", "Net amendments", "Accepted use", "Linked reversals", "Reserved", "Linked releases"], 19):
        put(s, f"A{i}", label)
        put(s, f"B{i}", None, edit=True)
    # Numeric output requires explicit complete input. Zero is a legitimate answer.
    checks = [f"INT(B{i})=B{i}" for i in range(19,25)]
    checks += [f"ABS(B{i})<=1000000" for i in range(19,25)]
    checks += ['B13="complete"', 'OR(B14="rounds",B14="separate")',
               'OR(B16="register",B16="adjustment",B16="warranty")',
               'COUNT(B19:B24)=6', 'B19>0','B19+B20>=0','B21>=B22','B22>=0','B23>=B24','B24>=0']
    status = '=IF(B15="unknown",IF(COUNTA(B19:B24)=0,"UNKNOWN","CHECK"),IFERROR(IF(AND(B15="split",'+','.join(checks)+'),"READY","CHECK"),"CHECK"))'
    for i, (name, value) in enumerate([
        ("Demand", p["demand"]), ("Input status", status),
        ("Balance", '=IF(D20="READY",MAX(0,B19+B20-B21+B22-B23+B24),"")'),
        ("Covered", '=IF(D20="READY",MIN(D19,D21),"")'),
        ("Excess for review", '=IF(D20="READY",D19-D22,"")'),
        ("Existing deficit", '=IF(D20="READY",MAX(0,B21-B22+B23-B24-B19-B20),"")')
    ], 19):
        put(s, f"C{i}", name, PALE)
        put(s, f"D{i}", value, PALE)
    band(s, 25, "Use your timer from opening to decision. Enter UTC as text, e.g. 2026-04-01T12:15:00.000Z. Save as XLSX.", NAVY)
    put(s, "A26", "Review UTC")
    put(s, "B26", None, edit=True)
    s["B26"].number_format = "@"
    put(s, "C26", "Elapsed seconds")
    put(s, "D26", None, edit=True)
    band(s, 27, "Input status checks arithmetic only. Unknown is never zero. No result approves a fee. Return privately.", PALE)
    return book


def read_response(path, p):
    with ZipFile(path) as z:
        if sum(f.file_size for f in z.infolist()) > 3000000:
            raise ValueError("Oversized workbook")
    book = load_workbook(path, keep_links=False)
    if book.sheetnames != ["Review"]:
        raise ValueError("Invalid sheets")
    s = book.active
    template = packet(p).active
    # Reject edited evidence and formulas in response fields. Never execute submitted formulas.
    for row in template:
        for c in row:
            got = s[c.coordinate]
            if c.protection.locked:
                if got.value != c.value:
                    raise ValueError("Changed template or evidence")
            elif got.data_type in ("f","e"):
                raise ValueError("Invalid input type")
    values = [s[f"B{i}"].value for i in range(19,25)]
    complete, work, decision, reason, confidence = [s[f"B{i}"].value for i in range(13,18)]
    covered = excess = None
    if decision == "split":
        if not all(type(v) is int and abs(v)<=1000000 for v in values):
            raise ValueError("Enter six whole numbers")
        grant, amend, used, reverse, held, release = values
        if grant<=0 or grant+amend<0 or not used>=reverse>=0 or not held>=release>=0:
            raise ValueError("Invalid allowance or correction")
        covered = min(p["demand"], max(0, grant+amend-used+reverse-held+release))
        excess = p["demand"]-covered
    elif any(v is not None for v in values):
        raise ValueError("Unknown cannot include quantities")
    seconds = s["D26"].value
    if type(seconds) is not int or seconds<0:
        raise ValueError("Use whole seconds")
    refs = []
    for i, rec in enumerate(p["records"],7):
        cite = s[f"E{i}"].value
        if cite not in (None, "yes", "no"):
            raise ValueError("Invalid citation selector")
        if cite == "yes":
            refs.append(rec["anchor"])
    return dict(id=p["id"], reviewer=p["reviewer"], version=p["version"], references=refs,
                completeness=complete, work=work, decision=decision, reason=reason, confidence=confidence,
                covered=covered, excess=excess, reviewedAt=s["B26"].value, elapsedMs=seconds*1000)


def feasibility():
    book, s = page("Feasibility", [32,19,19,19,58])
    band(s,1,"SCOPELEDGER    /    HYPOTHETICAL ONLY    •    No observations or approval",NAVY)
    band(s,2,"Edit blue assumptions. Counts refer to the same consecutive sample. Costs and effort cover one month.",TEAL)
    rows = [
        ("Input", "Low", "Base", "High", "Definitions"),
        ("All changes", 30, 36, 40, "Include qualitative cases and missing histories."),
        ("Countable disputes", 8, 18, 30, "Changes materially dependent on quantity or timing."),
        ("Recoverable cases", 4, 14, 22, "Subset with sufficient reviewed history."),
        ("Contributing agencies", 2, 4, 6, "Agencies with at least one recoverable case."),
        ("Monthly decisions", 20, 60, 120, "Projected volume, separate from feasibility sample."),
        ("Reviewer INR/hour", 600, 600, 600, "Illustrative labor value."),
        ("Sheet minutes per case", 6, 8, 10, "Include entry and review."),
        ("HTML minutes per case", 8, 7, 5, "Manual workflow, not autonomous advice."),
        ("Sheet setup minutes", 15, 30, 45, "First month onboarding."),
        ("HTML setup minutes", 60, 60, 60, "First month onboarding."),
        ("Sheet direct INR", 0, 0, 0, "Monthly cost excluding labor."),
        ("HTML direct INR", 500, 500, 500, "Hypothetical incremental cost, not product pricing.")
    ]
    for i,row in enumerate(rows,3):
        for col,v in zip("ABCDE",row):
            put(s,col+str(i),v,TEAL if i==3 else "FFFFFF",i>3 and col in "BCD")
    band(s,16,"Sensitivity only    /    An illustrative pass cannot establish demand, safety or permission.",NAVY)
    for i,(name,expr) in enumerate([
        ("Countable share","@5/@4"),("Recoverable / all","@6/@4"),("Recoverable / countable",'IF(@5=0,"N/A",@6/@5)'),
        ("Sheet total INR","@14+@9*(@12+@8*@10)/60"),("HTML total INR","@15+@9*(@13+@8*@11)/60"),
        ("Savings vs sheet INR","@20-@21"),
        ("Demand screen",'IF(OR(@4<30,@4>40),"Insufficient",IF(AND(@6*3>=@4,@7>=3),"Investigate","Stop"))'),
        ("If quality equivalent",'IF(@20<=@21,"Prefer sheet","Check effort")')
    ],17):
        put(s,f"A{i}",name,PALE)
        for col in "BCD":
            valid='AND(COUNT(@4:@15)=12,MIN(@4:@15)>=0,@4>0,@4>=@5,@5>=@6,@6>=@7,INT(@4)=@4,INT(@5)=@5,INT(@6)=@6,INT(@7)=@7,INT(@8)=@8,OR(@6=0,@7>0))'
            put(s,col+str(i),('=IFERROR(IF('+valid+','+expr+',"Check inputs"),"Check inputs")').replace('@',col),PALE)
            if i<=19:s[col+str(i)].number_format='0.0%'
    band(s,25,"Insufficient evidence. Stop if capture is impractical. Prefer the simpler sheet when quality is equivalent and it costs less.",TEAL)
    band(s,26,"Review harm, unsupported answers and deferrals. Proposed limits: 5 percentage points worse coverage or misses, 10% slower.",NAVY)
    band(s,27,"Optional scenario stress test   /   Enter percentages as 0 to 100. Leave blank when evidence is unavailable.",TEAL)
    inputs=[
        ("Sheet numeric coverage", "Answered / eligible numeric cases"),
        ("HTML numeric coverage", "Same matched cases"),
        ("Sheet missed units %", "Missed / answered reference excess"),
        ("HTML missed units %", "Use unavailable if denominator is zero"),
        ("Sheet wrongful units %", "Wrongful / answered covered units"),
        ("HTML wrongful units %", "Compare only with similar deferrals")
    ]
    for i,(metric,note) in enumerate(inputs,28):
        put(s,f"A{i}",metric)
        put(s,f"E{i}",note)
        for col in "BCD":
            put(s,col+str(i),None,edit=True)
    put(s,"A34","Illustrative screen",NAVY)
    put(s,"E34","Review uncertainty separately. Never an approval.",PALE)
    for col in "BCD":
        formula=('=IFERROR(IF(OR(COUNT(@28:@33)<>6,MIN(@28:@33)<0,MAX(@28:@33)>100,'
                 '@23="Insufficient",@23="Check inputs",@10<=0,@11<=0),"Insufficient",'
                 'IF(OR(@23="Stop",@28-@29>5,@31-@30>5,@11>1.1*@10),"Stop",'
                 'IF(@33<@32,"Review further",IF(@20<=@21,"Prefer sheet","Inconclusive")))),"Insufficient")')
        put(s,col+"34",formula.replace("@",col),PALE)
    return book


if __name__ == "__main__":
    cmd, path = sys.argv[1:]
    if cmd == "generate":
        base=Path(path)
        for p in json.load(sys.stdin):
            folder=base/p["reviewer"]
            folder.mkdir(parents=True,exist_ok=True)
            packet(p).save(folder/(p["id"]+".xlsx"))
        feasibility().save(base/"Feasibility.xlsx")
    elif cmd == "read":
        try:
            print(json.dumps(read_response(path,json.load(sys.stdin))))
        except Exception:
            sys.exit("Workbook rejected. Check evidence, template, version and entries.")
    else:
        sys.exit("Unknown operation")
