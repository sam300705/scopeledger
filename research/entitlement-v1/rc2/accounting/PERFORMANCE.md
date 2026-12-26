# Local synthetic measurements

Node v24.22.3 Linux x64. Run node --expose-gc --max-old-space-size=8192 benchmark.mjs. One grant then alternating +1 and −1 amendments, one source, all visible, ordered, final G=3 checked. A checkpoint covers the first 90%. Exclude input and checkpoint creation. Warm once, force GC before each of three measurements. Cells are median [min–max] milliseconds / largest observed heapUsed delta MiB, rounded. Deltas include temporary garbage, exclude retained inputs and native allocations and do not measure peak RSS. Three samples give no reliable tail percentile.

| Events | Full | Trusted incremental | Verified resume | History | Oracle |
|---:|---|---|---|---|---|
|100|0.99 [0.87–1.13] / 0.36|0.30 [0.27–0.46] / 0.09|1.40 [1.26–1.96] / 0.71|1.26 [0.96–1.41] / 0.31|0.58 [0.50–0.59] / 0.23|
|1,000|4.75 [4.57–4.86] / 2.20|1.27 [1.06–1.50] / 0.64|7.66 [7.43–7.72] / 2.60|7.54 [6.95–8.39] / 2.69|4.85 [4.18–5.11] / 2.15|
|10,000|48.74 [48.39–51.02] / 6.55|11.81 [8.62–13.23] / 6.41|72.43 [71.36–75.75] / 32.31|75.48 [69.95–77.72] / 26.35|45.96 [40.66–47.12] / 20.62|
|100,000|508.77 [463.87–516.90] / 31.97|94.68 [94.64–107.16] / 62.09|867.91 [804.99–932.29] / 62.40|812.98 [779.68–923.74] / 68.01|536.19 [494.94–546.74] / 58.88|
|250,000|1536.27 [1430.60–1600.49] / 108.27|290.85 [280.98–342.85] / 81.07|2457.12 [2391.69–2482.40] / 89.77|2074.51 [1984.53–2111.40] / 97.18|1461.62 [1225.61–1626.48] / 98.81|

250,000 was the largest attempted and completed. No capacity limit inferred. Initial whole-state structuredClone cost 1865.57 ms median and 217.95 MiB delta for that trusted replay. Copying maps around private immutable inputs and explicitly copying returned step lots reduced that cost. Cloning the live graph still scales with stored state. Verified resume adds sorting and canonical equality of every prefix event. Historical review builds a source set and scans input.

General sorting O(n log n). Automatic draws and expiries use heaps with logarithmic updates per bucket insertion or removal. Explicit lists scale with supplied selections. Correction cursors skip exhausted lots, though repeated undo can reintroduce scans. Keep all steps, indexes and lots in memory. Allocation output itself can grow quadratically if many large draws and releases touch all buckets. Oracle scans buckets and all claim parts every step and can grow superlinearly. This benchmark has constant bucket count and no growing claim list. It gives no many-bucket latency guarantee.

Two temporary WAL connections, zero busy timeout, one held write lock. All 100 competing attempts failed busy, median 0.0103 ms, nearest-rank p95 0.0341 ms, max 0.820 ms including exception assertion. This measures local rejection latency only. Appends recheck the whole stream inside the transaction. Repeated singleton appends incur at least quadratic aggregate scanning.
