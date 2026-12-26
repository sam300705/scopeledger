# Allocation research profile accounting-2

Public preauthorized synthetic facts only. All policies must be explicitly supplied. One homogeneous ledger and dimension per run. Times are UTC instants with millisecond precision. Use [start,end) for each grant. No default continuity, legal entitlement, billing, exchange, implied time equivalence or right to carry.

For each grant i, principal P is original plus signed amendments (or a carry credit), X expired, O transferred out, A free, H held, C consumed. Define live-accounted G=P−X−O. Require P=A+H+C+X+O per bucket, G=A+H+C globally and each bucket and aggregate component nonnegative and safe. Aggregate gross original plus net amendments excludes internal transfers. Consumed and stranded holds remain accounted even after free units expire. Expose cumulative expired separately. Never count the same transfer twice. Use exact integer operations, reject overflow and invalid prefixes without returning partials.

| Movement q | Preconditions and effect |
|---|---|
| grant | Fresh identity, end strictly after effective instant. Increase P, G and A by q. |
| amend | Signed nonzero q on an open named bucket. Add q to P, G and A. No debit of encumbered units. |
| reserve or consume | Draw q free units atomically across eligible buckets. A decreases, H or C increases. Record ordered lots identified by event and grant, associated with one explicit owner. |
| release | Spend residual of that owner's reservation. H decreases and A increases while open. After expiry increase X and decrease G instead. |
| convert | Move reservation H to C on the same lots. A unchanged. Late conversion requires explicit honor policy. |
| reverse | Direct consumption only. C decreases, credit A or X as for release. |
| undoConversion | Separate opt-in action only. Return remaining converted units from C to H on the original reservation. Respect crossing policy and restore original lot identity. No new free capacity. |
| end boundary | Before ordinary events at that instant expire free units, except transfer min(free, explicitly specified cap) once to a new child with its own exclusive end. O increases on parent and child opens with the same principal. No other units carry. |

For each movement ΔG=ΔA+ΔH+ΔC, including losses on closed lots. Each transfer adds as much child principal as parent outflow. Induction from zero and nonnegative bounded residuals exclude overdraft. Grant amendments cannot revive expired credit. A late-known event effective before expiry causes reconstruction from its actual position, including recomputation of transfers.

FIFO ranks by opening instant and trusted opening sequence. FEFO ranks by earliest end first then FIFO. Simultaneous carry children use parent order before new grants. Explicit selection uses only the supplied ordered list. Each draw consumes as much as possible from each successive eligible bucket. Partial corrections restore or move the original lots in their allocation order, skipping exhausted lots. Owner must match, never pool unrelated targets. Period crossing options are honor (late conversion allowed), releaseOnly (hold remains releasable but cannot convert) and block (unresolved crossing prevents publication). No policy implies fresh spending of expired amounts.
