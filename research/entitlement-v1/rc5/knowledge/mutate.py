"""One source edit per disposable copy. Reject syntax errors and failed harnesses."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys

CHANGES = {
    "build_graph": [
        ('q["version"] == V','True'),
        ('datetime.fromisoformat(value)','pass'),
        ('check(re.fullmatch(STAMP, value))','pass'),
        ('if e > T or k > K:', 'if e >= T or k > K:'),
        ('if e > T or k > K:', 'if e > T or k >= K:'),
        ('if e > T or k > K:', 'if e > T and k > K:'),
        ('if e > T or k > K:', 'if e > K or k > T:'),
        ('rows[key] == r','True'),
        ('rc4.validate(d)','pass'),
        ('object_pairs_hook=rc4.unique','object_pairs_hook=dict'),
        ('sourceId=key[0], revision=key[1], startByte','sourceId="X", revision=key[1], startByte'),
        ('revision=key[1], startByte','revision="r0", startByte'),
        ('startByte=line["startByte"]','startByte=line["startByte"]+1'),
        ('endByte=line["endByte"]','endByte=line["endByte"]-1'),
        ('quote=line["quote"]','quote=line["quote"].upper()'),
        ('authority=False','authority=True'),
        ('a in self.nodes and b in self.nodes','True'),
        ('"to": b','"to": a'),
        ('uid(kind, a, b, cs)','uid(kind, b, a, cs)'),
        ('sorted(self.nodes)','sorted(self.nodes, reverse=True)'),
        ('sorted(self.edges)','sorted(self.edges, reverse=True)'),
        ('g.node("revision", c, key,','g.node("revision", c, key[0],'),
        ('recordedAt=r["recordedAt"]','recordedAt=r["effectiveAt"]'),
        ('len(raw) <= WIRE','len(raw) < WIRE'),
        ('len(line["quote"]) <= 8192','len(line["quote"]) < 8192'),
        ('fingerprint = uid("record", row)','fingerprint = uid("record", key)'),
        ('copy.deepcopy(assemble(visible(q), obtain))','assemble(visible(q), obtain)'),
    ],
    "structure_graph":[('if len(targets) == 1:', 'if len(targets) >= 1:'),
                       ('if r:', 'if False:'), ('if col:', 'if False:')],
    "reasoning":[('if prior != value:', 'if prior == value:')],
    "lineage":[('cycles(g, replacements)','pass'), ('if seen:', 'if False:')],
    "operations":[('if len(clauses)>1:', 'if True:')],
}


def main():
    root = Path(__file__).resolve().parent
    sources = {p.stem:p.read_text().replace('parents[2]/"rc4"', 'parents[3]/"rc4"')
               for p in root.glob("*.py") if p.stem != "mutate"}
    with TemporaryDirectory(dir=root) as tmp:
        (Path(tmp)/"schema.json").write_bytes((root/"schema.json").read_bytes())
        def write(name, src):
            compile(src, name, "exec")
            (Path(tmp)/(name+".py")).write_text(src)

        def run():
            return subprocess.run([sys.executable,"-B","-m","unittest","-q","test_graph"],
                                  cwd=tmp, text=True, capture_output=True, timeout=10)

        for name, src in sources.items():
            write(name,src)
        clean = run()
        assert clean.returncode == 0, clean.stderr
        survivors = []
        total = 0
        for name, edits in CHANGES.items():
            for before, after in edits:
                total += 1
                assert before in sources[name], before
                write(name,sources[name].replace(before,after,1))
                result = run()
                if result.returncode != 1 or "FAILED (" not in result.stderr or "Ran " not in result.stderr:
                    survivors.append((name,before))
                write(name,sources[name])
        print("mutations",total,"survivors",survivors)
        assert not survivors


if __name__ == "__main__":
    main()
