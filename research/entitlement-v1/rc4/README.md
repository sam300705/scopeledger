# ScopeLedger RC4 · Retrieval experiment 1

Use this branch for further synthetic evaluation. Keep RC3 as the historical release. No changes to its dashboard, resolver, accounting or data. The new synchronous retrieve export in retrieve.mjs is compatible with RC3's preauthorized passage interface. It supplies provisional evidence only.

## Reproduce

From research/entitlement-v1/rc4 in a full checkout with Node 24, Python Playwright and Chromium at /usr/bin/chromium run

```sh
bash check.sh
node report.mjs > ../ScopeLedger-RC4.html
```

Open the HTML locally to compare the before and after results on individual questions. It embeds only public synthetic examples. The report is deterministic and makes no network requests. Run bash ../rc3/check.sh separately with the RC3 worker dependencies to reproduce inherited checks.

## Paired results

| Visible diagnostic | RC3 | RC4 |
|---|---:|---:|
| RC3 mean recall at 3, 270 answerable | 83.33% | 100% |
| RC3 expected at rank one | 149/270 | 179/270 |
| RC3 reciprocal rank at 3 | 0.71049 | 0.82160 |
| RC3 negatives with hits | 30/60 | 0/60 |
| Captain mean recall at 3, 144 answerable | 100% | 100% |
| Captain expected at rank one | 138/144 | 144/144 |
| Captain reciprocal rank at 3 | 0.97917 | 1 |
| Captain negatives with hits | 48/48 | 0/48 |

Zero invalid calls. No measured row lost coverage or reciprocal rank. All 30 prior paraphrase misses and all 30 incomplete joint requests now include their expected evidence in the first three results. Ninety-one original questions still have an incorrect top result. No claim of generalization or safe abstention follows.

## Experiment history

- 1260fe70431b8a9bd2d5579b0300e5c655707735 froze captain questions, criteria and baseline before implementation.
- 3f8b0a0ef33fe29e167936f51cd462a82cf52e6c preserved the first model and follow-up controls. Explicit phrase normalization, matching actions and context in one passage, and prioritizing uncovered actions improved visible scores. Missing parties or assets could still be ignored. Delivery roles could be reversed.
- 89e2cb1b4b3173137c44c525e875ca8aa3adb96f froze the second model. Added filters for simple direct requests, recipient order and coordinated objects. Same results on both measured sets. Nine follow-up controls cover the additional cases. The 15 automated tests include these controls, permutation, response shape, invalid inputs, access changes and blocked decisions.

## Limitations and next gate

The synonym list and English patterns were written after observing the diagnostic language. Both sets repeat templates. Control questions were also visible. The rules are brittle for compound names, passive voice, exceptions, languages outside English, partial matches and new paraphrases. Unknown actions can fall back to lexical search. The word 'cannot' and a positive permission can both be legitimate evidence matches. This experiment does not infer legal meaning or decide which party prevails.

Before considering integration, commission an unseen, independently authored set. Include unrelated vocabulary, conflicting permission and prohibition, unseen actors and products, role swaps, partial rights, time eligibility, passive constructions, multilingual wording and hard negatives. Freeze labels, family definitions and scoring before loading this candidate. Measure rank-one errors and partial answers as well as recall. Retain raw rows and a separate ledger of corrections. Any access leak or invalid result blocks advancement. Keep the experimental port isolated pending review.
