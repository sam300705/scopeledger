# Independent review • synthetic v1

Evaluated e6d04969fc035a48d634f7ab4ae517445673fe5a from a local archive, after publishing freeze 46398150807080b0b0e2a0d2afc6ddf8d23bb257. No lead fixture imports. No label changes. This assessment does not cover subsequent revisions.

## Frozen findings

178 of 181 normative cases matched. Three P1 disposition mismatches, zero automated P0 or P2 flags. All three public anchors matched, including full hidden-versus-omitted equality. All eight properties passed 640/640 each with zero invalid bases. Five of eight exploratory probes disagreed. Three capabilities remain unsupported by the schema.

| Reproduce with node compare.mjs followed by ID | Minimal change to one grant | Expected | Observed | Assessment |
|---|---|---|---|---|
| authority-project | mandate.scope.project = other | clarify | unavailable | P1 shared ambiguity |
| authority-service | mandate.scope.service = other | clarify | unavailable | P1 shared ambiguity |
| authority-revision | mandate.scope.revision = other | clarify | unavailable | P1 shared ambiguity |
| access-source, access-event, access-power, access-notice | change only indicated row tenant to SECRET | clarify | unavailable | exploratory scope ambiguity |
| evidence-repeated | repeat one identical evidence span | review 8/6/0 | clarify BAD_SPAN | exploratory duplicate policy |

Protocol 1 requires all scope dimensions to match and failed permission paths to clarify. It does not resolve whether a foreign row invalidates access to the entire envelope. Intake rejects before authority evaluation. No quantities or identifiers escaped here. Retain the more conservative behavior until the captain specifies envelope rejection versus failed proof. Specify reference multiplicity separately. A repeated citation supplies no independent support. The remaining exploratory cases matched (limited prohibition, incomplete review with prohibition, withdrawn prohibition).

## Post-freeze P0 • scope-order

Confirmed diagnostic disclosure in local intake for an invalid packet outside the typed v1 domain. The exposure is one distinction about version support. No source text, amounts or tenant identifiers were observed. Exploitability in a host is untested. Treat as a release blocker for any adapter that could load mismatched packets.

Run `node compare.mjs scope-order`. Start with packet() and change only access.scope.tenant to other. With version 1 the result is unavailable. With version 2 it changes to clarify, UNSUPPORTED_VERSION, null cutoffs and a custodian question. The restricted caller anchor in contracts/README.md requires only unavailable. integration/intake.mjs tests shape and version before comparing scope. Bind the loader to trusted scope before retrieval and reject unreadable or mismatched envelope scope opaquely before version or schema diagnostics. Add the paired probe at that boundary. This follow-up is outside the frozen denominator. For allowed=false the frozen loader checks passed. A zero-argument loader cannot establish packet identity before it runs.

## P2 • explanation specificity

Run `node compare.mjs ledger-withheld`. Both releases have unknown findings, yet the question mentions only event a. The public B1 pair asks about both March 3 and 4. Prefer grouping unresolved releases by mandate and referencing both visible acts. This is a manual usability observation, outside automatic failures. The frozen port does not prescribe wording.

## Interpretation

No confirmed arithmetic disagreement, unsupported numeric recommendation or unstable result in the frozen suite. The pre-freeze consumeHold arithmetic transcription was a benchmark defect corrected before lead access. No post-freeze rescoring. Resolve scope precedence and diagnostic ordering before expanding integration. Keep unsupported aggregate caps, conversion and continuity out of any coverage claim.
