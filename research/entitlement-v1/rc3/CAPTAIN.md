# RC3 captain backlog

Branch research/sl-rc3-lead. Start from the same verified protocol commit as both Plus accounts. Own rc3 except ingestion/ and assurance/. Preserve RC2. Work offline on synthetic inputs. Use local doubles until submissions are ready. Follow contracts/README.md. No gold data in retrieval development. Previous retrieval experiments and proposal export do not establish import fidelity.

## Intake and provenance

01. Build protocol conformance vectors and a fake ingestion worker.
02. Implement bounded stdin, timeout, exit and stderr handling.
03. Verify raw and extracted hashes before accepting output.
04. Validate block order, joins, byte boundaries and exact slices.
05. Detect duplicate delivery and conflicting revision identities.
06. Store immutable original and extracted synthetic artifacts separately.
07. Add a review queue for unsupported or incomplete documents.
08. Generate source maps from block spans to exact citations.
09. Test Unicode, repeated passages and multi-page provenance.
10. Compare the Plus 1 worker against the independent conformance vectors.

## Storage and access

11. Design a versioned local SQLite schema with migration tests.
12. Bind documents to tenant, project, contract and revision.
13. Publish document and source indexes in one transaction.
14. Reject competing expected-version writes and conflicting retries.
15. Bind reviews to source hashes, policy, effective and knowledge cutoffs.
16. Invalidate stale reviews on inventory changes.
17. Recheck access epoch before disclosing results.
18. Cover revocation, cache isolation and hidden-source noninterference.
19. Test interrupted commits, reopen and verified reconstruction.
20. Provide a synthetic reset and export round-trip check.

## Retrieval

21. Build a scope-filtered passage generator before scoring.
22. Implement the frozen query validator and identity mapper.
23. Establish a reproducible lexical ranking baseline.
24. Benchmark RC2 glossary coverage on captain-only development queries.
25. Evaluate an offline semantic alternative with documented provenance.
26. Implement deterministic fusion and stable tie resolution.
27. Implement abstention and evaluate it on development negatives.
28. Freeze retrieval code, settings and development results before blind scoring.
29. Run the Plus 2 harness once on the frozen candidate and retain raw results.
30. Analyze misses by family and keep subsequent experiments separate.

## Terms and decisions

31. Extract proposed parties, actions and units with exact citations.
32. Identify amendment references and missing predecessors.
33. Reject supersession cycles and unmatched revisions.
34. Resolve effective dates separately from knowledge dates.
35. Preserve contradictory provisions with both references.
36. Require explicit synthetic verification before constructing authority terms.
37. Map validated terms to RC2 inputs with no silent policy defaults.
38. Bind advanced accounting policy to a reviewed manifest.
39. Compare replay, trusted append and verified resume on approved slices.
40. Block balances when authority or accounting evidence is incomplete.

## Review workspace

41. Build offline project and revision navigation.
42. Add import status and actionable failure details.
43. Display source text with page and paragraph provenance.
44. Connect ranked hits to precise highlights and keyboard navigation.
45. Separate proposed clauses from verified decisions visually and in state.
46. Trace amendment and mandate paths to supporting and adverse passages.
47. Explain available, held, expired and consumed units by lot.
48. Compare two independently authorized snapshots.
49. Support isolated what-if scenarios without mutating history.
50. Export a redacted evidence bundle with reproducible hashes.

## Verification and release

51. Run end-to-end TXT, PDF and DOCX golden journeys.
52. Check malformed inputs, resource limits and offline operation.
53. Audit role boundaries across storage, search and export.
54. Exercise concurrency and deterministic replay across seeded histories.
55. Profile latency and memory with reproducible workload definitions.
56. Run browser checks across keyboard, mobile and desktop flows.
57. Reproduce both independent deliveries and review discrepancies.
58. Run the full RC2 regression suite and pin RC3 artifacts.
59. Document research limitations and prerequisites for separate pilot approval.
60. Publish verified candidate SHA, test evidence and open decisions.

Push verified checkpoints after each section. Use git ls-remote for exact equality. Escalate policy ambiguity without modifying frozen expectations. Human studies, real data, deployment and main remain out of scope.
