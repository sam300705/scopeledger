"""Generate a static inspection artifact from the public two-page sample."""
from html import escape
import sys
from pathlib import Path

from analyze import analyze, GROUPS
from fixtures import sample
from audit import audit


def render():
    d = sample()
    result = analyze(d)
    count = audit(d, result)
    sections = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atlas · Evidence inspection</title>
<style>
body{margin:auto;max-width:1040px;padding:4vw;background:#f6f5ee;color:#18332e;font:16px/1.55 system-ui}
header{border-top:5px solid #116951}h1{font:2.8rem Georgia;margin:.4em 0}
h2{text-transform:capitalize}small,code{overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:1em}
a{color:#075e62}article,details{background:white;border:1px solid #d2ded7;padding:1em;margin:.6em 0}
pre,q{white-space:pre-wrap;overflow-wrap:anywhere}summary{cursor:pointer}article:target{outline:3px solid #e79b42}
#visions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:1em}
#warnings details{border-left:5px solid #bb631b}small{display:block;color:#455f59}
</style><header id="top"><p>ScopeLedger &nbsp; / &nbsp; RC4 &nbsp; / &nbsp; Synthetic review</p>
<h1>Atlas · revision r3</h1><p>Candidate findings only. No authority or approval. Expand a finding to inspect its exact source and UTF-8 byte interval.</p>''']
    sections.append(f'<small>{count} verified citation occurrences including blocks · Text SHA-256 {d["textSha256"]}</small></header>')
    sections.append("<nav>"+"".join(f'<a href="#{k}">{k.title()} ({len(result[k])})</a>' for k in GROUPS)+"</nav>")
    sections.append('<div id="visions">')
    for c in result["blocks"]:
        sections.append(f'<article id="b{c["block"]}"><strong>Page {c["page"]}</strong>'
                        f'<pre>{escape(c["quote"])}</pre><a href="#top">Index</a></article>')
    sections.append("</div>")
    for group in GROUPS:
        sections.append(f'<section id="{group}"><h2>{group}</h2>')
        for f in result[group]:
            attrs = " · ".join(f"{k}={v}" for k, v in f["attributes"].items())
            sections.append(f'<details open><summary><strong>{escape(f["kind"])}</strong> · '
                            f'{escape(f["certainty"])}<small>{escape(attrs)}</small></summary>')
            for c in f["citations"]:
                sections.append(f'<p><a href="#b{c["block"]}">Page {c["page"]} '
                                f'[{c["startByte"]}, {c["endByte"]})</a> <q>{escape(c["quote"])}</q></p>')
            sections.append("</details>")
        sections.append('<a href="#top">Index</a></section>')
    return "\n".join(sections)+"\n"


if __name__ == "__main__":
    output = render()
    if sys.argv[1:] == ["--check"]:
        assert Path("inspection.html").read_bytes() == output.encode()
    else:
        sys.stdout.buffer.write(output.encode())
