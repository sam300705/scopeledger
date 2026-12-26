# RC3 ingestion verification

Linux CPython 3.12.14, pypdf 6.21.4, zlib 1.3.2. Run bash ingestion/verify.sh from rc3. No downloaded corpus or package resolution. The script runs unittest then measure.py. The standalone suite passed 30 tests. The three generated examples are also checked in five fresh CLI processes each.

| Synthetic input | Raw bytes | Canonical bytes | Blocks | Min / median / max ms | Max child RSS KiB |
|---|---:|---:|---:|---|---:|
| TXT | 31 | 28 | 3 | 111.79 / 175.68 / 353.78 | 12800 |
| PDF | 1738 | 36 | 4 | 544.14 / 555.46 / 592.28 | 28020 |
| DOCX | 847 | 34 | 4 | 174.51 / 218.34 / 232.28 | 12928 |

One recorded five-run sample per format. Time includes startup of both processes and pipe I/O, excluding generation and output verification. Each format gets a fresh measurement parent. Linux RUSAGE_CHILDREN ru_maxrss is the largest observed child high-water mark, excluding simultaneous aggregate memory. Timings vary. These tiny fixtures do not estimate throughput at limits.

Independent reader.py imports no worker logic. It recomputes hashes, checks exact keys and types, decodes every byte range, verifies expected pages and text, and consumes each separator and the final byte. Repeated paragraphs and cells must occupy distinct positions. The PDF has five pages with the second blank. DOCX includes two repeated cells between paragraphs. TXT includes a combining mark, emoji and mixed newlines.

Boundary pairs include 8 MiB wire and one byte over, 5 MiB raw and one and two bytes over (including base64 expansion), 32 MiB aggregate ZIP and one byte over, 1 MiB joined UTF-8 and one byte over, 200/201 PDF pages and 10,000/10,001 blocks. Compact deflated padding tests aggregate ZIP limits. Child tests verify configured ceilings, a refused allocation, a reduced one-second CPU cap and a forced immediate wall timeout followed by a successful request. Exact scheduler timing is not asserted.

Malformed JSON and duplicate fields, noncanonical pad bits, invalid UTF-8, unsupported formats, empty inputs, encrypted PDF, malformed ZIP and XML, action dictionaries, links and unsupported body elements are covered. Late failures produce no partial content. Five cases compare three fresh runs each across success and failure. Benchmark checks are additional. A supervisor newline defect found during development was fixed before the third checkpoint.
