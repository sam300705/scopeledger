# B1 pilot operations checkpoint

Base e3878ac1b46a8f3f61618572750176cdb1049dbc. Output research/sl-pilotops-b1. No shared files or production changes.

Completed five deterministic role kits, frozen public input verification, readiness review and aggregate consistency checks. Run the commands in README.md. Public blanks remain HOLD / INCONCLUSIVE. No real results collected.

Verification in this campaign:
- 11 new tests including isolated packages, no overwrite, modified files, links, header-only forms, redacted errors, mixed safety outcomes and invalid counts.
- B1 campaign Python discovery 25 and Node baseline 3. B2 Python discovery 5 and browser.py. P1 check.sh 42 including 5 timing tests already in B1. Browser and print checks passed.
- Repository root node --test tests/integration.cjs tests/restore.cjs tests/annotation-store.test.mjs tests/release-config.mjs (71) and pnpm exec tsx --test tests/linked-*.test.mjs (17). pnpm exec tsc --noEmit, pnpm run lint --max-warnings=0 and pnpm run build passed. Existing dynamic-route warning remains.
- No hosted authentication, participant study, real custody or external release tested.

Next verify B2 and P1 pilotops SHAs against the shared base when published. Check packet and schedule compatibility, redaction and independent clock semantics on disposable public inputs. Owner retains the human staffing, approval and private isolation decisions. Roll back by reverting to the shared base on a fresh review branch and retiring any unapproved public kit versions.
