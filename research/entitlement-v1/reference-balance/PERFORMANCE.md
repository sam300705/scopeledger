# Local synthetic performance

Run node --expose-gc benchmark.mjs. Node v24.22.3 Linux x64, AMD EPYC 9V74 80-Core Processor, shared host, 32 GiB cgroup limit. Two warmups then five measured runs per size and operation, monotonic wall time with GC requested before each run outside timing. Ordered inputs. Target workload starts with one grant then alternates one-unit reserves and conversions on distinct reservations. Retries and hidden rows add 10% to input length. Every invocation checks output length. Excludes input generation, authority, I/O and serialization.

Milliseconds, median [min,max]. Last column gives median heapUsed change in MiB in the same operation order. Heap delta includes transient allocations and GC effects. It is neither peak nor retained memory.

| Visible | Grants only | With targets | Admit | Admit + retries | History | History + future | Heap deltas |
|---:|---|---|---|---|---|---|---|
| 100 | 0.96 [0.80,1.44] | 0.86 [0.76,1.01] | 0.78 [0.71,0.95] | 1.25 [1.18,1.80] | 2.33 [1.52,3.00] | 1.69 [1.51,2.19] | 0.21, 0.19, 0.17, 0.35, 0.40, 0.40 |
| 1000 | 9.41 [7.46,16.94] | 7.56 [6.76,12.97] | 10.35 [6.69,21.61] | 7.62 [7.36,9.13] | 17.81 [14.84,21.91] | 14.59 [13.27,22.64] | 1.84, 1.86, 1.63, 1.44, 1.87, 3.76 |
| 10000 | 56.62 [53.44,58.36] | 69.72 [62.30,85.08] | 79.03 [72.32,83.89] | 92.75 [84.49,103.24] | 160.10 [150.15,242.84] | 156.92 [134.67,174.29] | 1.49, 2.08, 16.45, 0.91, 5.23, 5.33 |
| 100000 | 650.32 [622.42,758.05] | 675.07 [615.03,714.78] | 643.07 [607.36,744.25] | 831.61 [812.71,910.88] | 1550.74 [1463.15,1846.83] | 1569.75 [1450.32,1657.94] | 47.46, 52.36, 29.51, 68.21, 54.88, 57.07 |

The largest target replay took about 9.7× the median time at one tenth the size. Map lookup avoids scanning earlier acts per correction. General cost includes sorting (typically O(n log n) on disordered events), linear journal storage and proof payload processing. At 100k visible, 10% retries added about 189 ms median for canonical comparisons. Hidden rows added about 19 ms to full history within run variability. Smaller inversions in measured timings preclude precise marginal estimates.

History validates and orders twice at separate trust boundaries. Profile reusing a validated internal representation before considering removing duplicate work. Preserve public input checks, snapshot isolation and full traces. The stream simulator replays from scratch on each write and is intentionally unsuitable for throughput measurement. Five samples cannot establish tail latency or production capacity.
