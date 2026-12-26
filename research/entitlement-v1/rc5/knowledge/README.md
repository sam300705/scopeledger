# ScopeLedger RC5 knowledge graph

Offline synthetic evidence review. The caller must authorize one scope and supply successful RC3 documents. This layer has no access policy, entitlement calculation, operational approval, model download or network dependency.

From research/entitlement-v1/rc5 on research/sl-rc5-p1 run

~~~sh
python3 -B knowledge/examples.py | python3 -B knowledge/build_graph.py
bash knowledge/verify.sh
~~~

The CLI uses Python 3.12.14, standard library and read-only sibling RC4 modules in this checkout. Verification dependencies are pinned in requirements.txt and were already installed locally. Browser tests use Linux /proc and /usr/bin/chromium 156.0.8078.79. No installation needed on the measured machine. For another offline environment provision the same packages from local wheels and the same browser separately.

## Integration

The planning contract is stored in Git at commit 2668bb6eebe4f1ebdec7dc6800a249723b348272 under research/entitlement-v1/rc5/contracts/. The assigned base predates those files. Read them using git show. The public example emits a complete request. Pass one UTF-8 JSON object, close stdin and read one compact JSON line. Check version rc5.knowledge.1 and ok before reading the graph. False responses have only version, ok and reason. True responses have authority false, nodes, edges and warnings. See schema.json for the response schema, attribute dictionary, codes and limits. The JSON object key order has no semantics. Use the arrays as emitted for reproducible comparisons.

A document record consists of document, effectiveAt and recordedAt. The root has version, documents, T and K. Times require canonical millisecond UTC with Z. ID and revision remain separate. Validate the original bytes and access permissions upstream and retain the exact canonical text. Citations are canonical UTF-8 slices in that named revision. Metadata such as asserted effective time is supplied by the caller. The first line anchors a document or revision to its source without proving metadata authenticity.

## Inspection

Open explorer.html in an offline HTML viewer for the public Atlas example. It embeds 36 nodes, 57 relationships and one opposed-quantity question. Use Nodes to search names, source IDs, revisions and quotes. Select Links for directed endpoints, History for revision records and claims, Conflicts for possible opposition and Questions for missing evidence. Trace from here picks a starting node. Choose another endpoint under Path to inspect a shortest undirected connection with original directed edge labels. Native inputs and buttons support Tab, arrow keys and Enter. The file contains source excerpts. Treat any generated page as sensitive to its input scope.

To generate a standalone page on stdout use

~~~sh
python3 -B knowledge/examples.py | python3 -B knowledge/explorer.py
~~~

From inside knowledge, use the local API with a fresh index per authorized scope.

~~~python
from examples import demo, at
from build_graph import Index
from queries import historical, path

q = demo()
index = Index()
graph = index.snapshot(q)
earlier = historical(q, at(10), at(5), "terms", "rounds")
nodes = graph["nodes"]
links = path(graph, nodes[0]["id"], nodes[1]["id"])
~~~

Historical families are people, terms, amendments and evidence. Supply explicit cutoffs for every historical read. Path returns None if disconnected and an empty array for the same endpoint. No path proves an implication. Python APIs raise on invalid requests. Use the CLI for protocol failures.

See ARCHITECTURE.md for evidence and parsing rules, QA.md for executed tests, LIMITATIONS.md for captain decisions and STATUS.md for checkpoints.
