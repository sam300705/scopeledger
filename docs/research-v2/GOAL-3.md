# Goal 3 • Offline spreadsheet baseline

**Decision: insufficient evidence.** Both workflows are manual. Scripted examples verify arithmetic, evidence matching and collection. They cannot tell us which workflow a human prefers, whether usage histories are recoverable, or how much an agency might save. No real submissions, pricing measurements or customer data are included.

[Coordinator workbook bundle](Goal-3-Workbooks.zip) · [Comparison protocol](../../research/baseline/PROTOCOL.md) · [Simulated comparison](Goal-3-SIMULATED.md)

## Begin with one file

The coordinator ZIP contains two sets of 12 individual XLSX files, release.txt and a hypothetical Feasibility.xlsx. **Never distribute the entire ZIP to a reviewer.** It contains later evidence. Keep the coordinator guide, code, fictional references and simulation reports separate. Reviewers should get only the assigned workbook at the appropriate time. This is a fictional development set with public source, unsuitable for a secret final evaluation.

Use an offline spreadsheet editor with automatic recalculation. Record start time before opening. Read the March rule, effective cutoff T and knowledge cutoff K. Cite the visible rows used by selecting yes. Complete the blue fields. For a numeric split, enter the six accounting inputs, including explicit zeros. Grant must be positive. Allow a signed amendment, nonnegative whole quantities up to one million each and no release or reversal above its parent total. The limit is a rehearsal guard. The reviewer must verify the individual links and decide whether delivery actually means acceptance. Leave all six quantities empty if unknown. Never treat absent history as zero. A warranty repair is separate from demand for revision rounds.

The formula uses grant plus amendments minus accepted use plus reversals minus reservations plus releases. Balance and deficit are opposite nonnegative parts of that net. Covered is the smaller of balance and demand. Excess is the remainder, never authorization to charge. The spreadsheet checks totals. It cannot authenticate provenance, detect an omitted event or establish legal priority. A READY calculation still requires citations, confidence and timing for import.

Enter the actual UTC review timestamp in canonical text form with milliseconds and Z, and whole elapsed seconds including review, entry and corrections. Save a local copy as XLSX with the original filename. Preserve the blank template separately. The collector rejects edited fixed cells, including changed formulas. Editor rewrites can therefore fail even for equivalent formulas. Retain the original return for private inspection. Never silently correct a first pass.

## Coordinator replay

Start a fresh private checkout per exercise. Use repository dependencies from the frozen install, Python 3 with openpyxl 3.1.5 and optionally LibreOffice soffice for formula checks. Once installed, no network or cloud application is needed. Run from the repository root.

~~~sh
pnpm run baseline generate
pnpm run reviewer generate
# Example only. Replace paths with private copies. Use a different person for each arm and role.
pnpm run baseline collect A /private/sheet/ORIGINAL_ID.xlsx
pnpm run reviewer collect A /private/html/response.json
# Repeat per role and case in the specified order, then lock both sets.
pnpm run baseline compare outputs/reviewer/responses
~~~

Use outputs/baseline/packets/release.txt for spreadsheet order. Keep the original HTML release procedure in GOAL-1.md. Store separate originals securely outside Git. The baseline collector regenerates the assignment from the current source, checks its fixed cells and derives the split from the raw inputs without evaluating submitted formulas or trusting cached results. It invokes the existing strict response validator and exclusive collector. The accepted normalized JSON under outputs/baseline/responses is the first pass. A repeated import cannot replace it. The original workbook with six inputs is retained by the coordinator separately. The worksheet lock prevents accidental edits only. Neither submission nor role codes authenticate identity. Process only trusted fictional files. Do not use cloud sync or commit filled files.

A comparison creates a private UNVERIFIED directory under outputs/baseline/coordinator. Summary and matched.json contain separate slot comparisons, missing counts and linked family counts. Same-role matches mean equivalent assignments across arms, not that one person should see the same case twice. Cases absent in either arm are excluded from matched metrics and shown in missing counts. Invalid inputs stop comparison. Keep the two response trees separate. Their common JSON format does not independently establish collection method. For all denominator definitions read GOAL-2.md. Avoid treating abstentions as errors or successes by themselves.

## Reproduce simulated checks

~~~sh
pnpm run test:baseline
pnpm run baseline:simulate --recalculate
~~~

The simulation generates a new outputs/SIMULATED-baseline-* folder, writes 24 scripted workbook returns, imports them, rehearses the HTML arm using the existing Goal 2 JSON generator, and writes a labelled report. It does not time real reviewers. The CLI prints the report directory. The separate recalculation step uses only synthetic test workbooks and requires soffice. Omit --recalculate for a rehearsal without a spreadsheet engine. Openpyxl alone does not evaluate formulas.

## Feasibility decision

Feasibility.xlsx contains editable hypothetical low, base and high cases. Count all consecutive changes including qualitative and missing records, then count material quantity or date disputes and the recoverable subset. Divide recoverable by all changes. The illustrative screen uses 30–40 changes, at least one third recoverable and three contributing agencies. Investigate why histories are missing before assuming capture is worthwhile.

Monthly workflow cost = direct expenses + (onboarding minutes + monthly cases × minutes per case) × hourly rate / 60. At the base assumptions spreadsheet labor costs INR 5,100 and HTML costs INR 5,300 including INR 500 of hypothetical direct costs. The one-minute saving per case breaks even at 80 monthly decisions with these setup assumptions. This is sensitivity analysis only.

Rows 28–33 take percentage points from 0 to 100 for a matched slot. Leave them blank when the measure is undefined. Never substitute zeros for unavailable denominators. The optional screen checks demand, the proposed five-point coverage and miss margins and 10% effort margin. Review deferrals, unsupported splits, agency differences and uncertainty separately. A lower observed wrongful rate is insufficient to establish credible benefit. Prefer the simpler sheet if quality is equivalent and it costs less. If setup or data capture is unworkable, narrow the research to an evidence checklist.

Independent agreement, real demand and explicit migration permission remain open. Do not proceed to customer storage. The next separate goal can design a fresh family-separated benchmark protocol without using these public assignments as unseen examples.

## Verification

All 24 simulated spreadsheet returns imported. LibreOffice recalculation passed split, abstention, correction, deficit and feasibility checks. The baseline (4), reviewer (8), browser (1), preview and retrieval (10), and extended regression (74) tests passed, along with TypeScript, the production build and G19 reproducibility. These checks establish software behavior only.
