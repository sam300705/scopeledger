# Offline challenge annotation • Goal 11

Coordinator use only. All examples are exposed fictional material. No roles have been filled by independent reviewers. Commands below show a local rehearsal, without inviting participants. Keep the coordinator directory, source, reference material, other assignments and reports private from each role. Never distribute the whole folder.

## Issue, return and verify

From the repository root with the locked dependencies, use a fresh outputs/challenge-annotation directory. Commands refuse to overwrite existing assignments or receipts. Use one challenge ID from q01 through q10.

```sh
pnpm exec tsx research/challenge/annotate.mjs issue q01 A
pnpm exec tsx research/challenge/annotate.mjs issue q01 B
```

Copy only the printed JSON file for the assigned role. Leave the original in place. Read the permitted records at T and K. Save a separate UTF-8 JSON file containing only the completed response object. Retain the assignment fields and revision. Choose a label from the supplied list. Use whole quantities totaling demand for numeric decisions with complete history. Use two nulls for uncertainty or non-countable work. Select confidence (low, medium, high), work (new, defect, unclear) and completeness (complete, incomplete, uncertain). State the exception or its absence, rationale and next step. A question is required for uncertainty. Enter elapsedMs as whole milliseconds and submittedAt as UTC ISO time including milliseconds.

Cite at least one visible record. Each citation has id, side (support or oppose), start, end and quote. Copy the displayed opaque record ID. Count Unicode code points from zero, excluding the end position. Exact quotes must match. Use each record at most once. Include opposing evidence when relevant. Never infer excluded work from silence.

```sh
pnpm exec tsx research/challenge/annotate.mjs collect q01 A /private/a.json
pnpm exec tsx research/challenge/annotate.mjs collect q01 B /private/b.json
pnpm exec tsx research/challenge/annotate.mjs summary
pnpm exec tsx research/challenge/annotate.mjs adjudicate q01
pnpm exec tsx research/challenge/annotate.mjs collect q01 J /private/j.json
pnpm exec tsx research/challenge/annotate.mjs verify q01 J
```

Adjudication requires two valid receipts. Only J receives both original opinions. Explain disagreements and record a separate evidence-based decision, including unresolved questions. Summary counts original first passes only. Each receipt retains the exact original response text and its form hash. Verification checks the projection, role, original form and receipt chain. Hashes and exclusive writes detect accidental changes and overwrites. They cannot authenticate reviewers or prevent someone with filesystem control from rewriting the chain. Use an isolated trusted local filesystem. Never commit local returns.
