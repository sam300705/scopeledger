# RC3 ingestion progress

Base daa05c88516e2e7e07657e4e419c2ee228a8e13e verified ancestor of fetched captain2. Branch research/sl-rc3-p1. 01–06 intake complete. python3 -B -m unittest -q passed 6 tests. Success path awaits extractors.

07–12 complete. python3 -B -m unittest -q passed 11 tests including original PDF page numbers, 200/201 pages, protected and empty cases and ordered DOCX tables. Next restrict layouts and isolate parsers.

13–18 complete. Restricted archive and layout subset, child process limits, independent span reader. Initial supervisor treated the LF as two characters and returned LIMIT for valid results. Corrected and reran python3 -B -m unittest -q with 17 passing tests. Next exercise remaining boundaries and measure fresh CLI processes.

19–23 complete. python3 -B -m unittest -q passed 30 tests and python3 -B measure.py passed 15 fresh CLI checks. See QA.md for counts, boundaries and measured resources. 24 verification target is bash ingestion/verify.sh from a clean rc3 checkout followed by exclusive diff and remote identity verification.

24 complete. Clean checkout at be9ea31 passed bash ingestion/verify.sh from rc3 with 30 tests, zero failures or skips and 15 matching benchmark responses. Clean status retained. Final status-only commit follows with identical executable files. All 24 milestones complete for synthetic captain review.
