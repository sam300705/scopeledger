"""Test-only SIMULATED exports, never populated from reference answers."""
import sys
from pathlib import Path
from openpyxl import load_workbook
from sheets import feasibility


def fill(path, dest, slot):
    book=load_workbook(path)
    s=book.active
    project=s["A1"].value.split("•")[-1].strip()
    split=project=="Checkout" or (project=="Brochure" and slot=="A")
    for k,v in dict(B13="complete" if split else "uncertain",B14="separate" if project=="Checkout" else "rounds",
                    B15="split" if split else "unknown",B16="register" if split else "trigger",
                    B17="medium",E7="yes",B26="2026-04-01T00:00:00.000Z",D26=5 if slot=="A" else 6).items():
        s[k]=v
    if split:
        # Scripted assumptions, including intentionally missed adjustments.
        numbers=[4,0,2,0,0,0] if project=="Checkout" else [5,0,4,0,1,0]
        for i,v in enumerate(numbers,19):
            s[f"B{i}"]=v
    book.save(dest)


def formula_tests(root):
    book=load_workbook(next((root/"returns/A").glob("*.xlsx")))
    s=book.active
    s.title="Split"
    s["B13"],s["B14"],s["B15"],s["B16"]="complete","rounds","split","register"
    for i,v in enumerate([5,2,4,0,1,0],19):
        s[f"B{i}"]=v
    for name,patch in {"Blank":{"B19":None},"Over":{"B22":5},"Fraction":{"B23":1.5},
                       "Unknown":{"B15":"unknown",**{f"B{i}":None for i in range(19,25)}},
                       "Deficit":{"B20":-2},"Released":{"B24":1},"Reversed":{"B22":1}}.items():
        test=book.copy_worksheet(s)
        test.title=name
        for k,v in patch.items():
            test[k]=v
    # Copy only formulas and constants, avoiding cross-workbook style references.
    f=book.create_sheet("Feasibility")
    for row in feasibility().active:
        for c in row:
            f[c.coordinate]=c.value
    for col in "BC":
        for i,v in enumerate([90,90,5,5,4,4],28):
            f[col+str(i)]=v
    book.save(root/"SIMULATED-formula-tests.xlsx")


def check(path):
    book=load_workbook(path,data_only=True)
    for name in ["Blank","Over","Fraction","Unknown"]:
        s=book[name]
        assert s["D20"].value==("UNKNOWN" if name=="Unknown" else "CHECK"),name
        assert all(s[f"D{i}"].value in ("",None) for i in range(21,25)),name
    for name,balance,deficit in [("Split",2,0),("Deficit",0,2),("Released",3,0),("Reversed",3,0)]:
        s=book[name]
        assert [s[f"D{i}"].value for i in range(20,25)]==["READY",balance,balance,s["D19"].value-balance,deficit],name
    f=book["Feasibility"]
    assert [f[f"{c}22"].value for c in "BCD"]==[-1350,-200,5350]
    assert [f[f"{c}23"].value for c in "BCD"]==["Stop","Investigate","Investigate"]
    assert [f[f"{c}34"].value for c in "BCD"]==["Stop","Prefer sheet","Insufficient"]
    print("Recalculated split, abstention, correction, deficit and feasibility checks passed")


if __name__=="__main__":
    cmd,root=sys.argv[1:]
    root=Path(root)
    if cmd=="check":
        check(root)
    else:
        for slot in "AB":
            folder=root/"returns"/slot
            folder.mkdir(parents=True)
            for path in (root/"packets"/slot).glob("*.xlsx"):
                fill(path,folder/path.name,slot)
        formula_tests(root)
