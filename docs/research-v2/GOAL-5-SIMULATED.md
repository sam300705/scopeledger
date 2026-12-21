# SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE

The two public practice families contributed six linked decisions each. All 24 scripted responses passed validation. No first pass was omitted or invalid in this complete run. Separate negative tests cover those conditions. All 12 adjudications were stored separately.

|First-pass measure|Result|
|---|---|
|Classification|8/12, κ = 63/111 ≈ 0.568|
|Joint numeric split|4/8|
|Abstention status|11/12, A alone abstained once|
|Exact citation sets|8/12|
|Span IoU|4483/4740|
|Supporting span IoU|3056/3922|
|Opposing span IoU|818/1427|

Both families agreed on four of six labels. The combined label, split and citation review queue contains p1, p3, p4, l1 and l6. In p1 the two proposals covered zero and two pickups respectively. J covered one after excluding the unsigned delivery and accounting for the booking. In l1 one simulated reviewer assumed a missing register meant zero use. These designed mistakes test the software. They reveal nothing about real reviewer agreement.

Reproduce with `node research/annotation/tool.mjs simulate`. The returned JSON includes the full matrix, per-family differences and per-anchor overlaps.
