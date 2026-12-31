# Reproducible evaluation and verification

All test inputs and the paper's diagnostic examples are fictional or authored test fixtures. Do not use this prototype to release real sensitive documents without independent review.

## Detection experiment

The original academic bundle includes 34 fictional documents, 40 labelled spans, a minimal four-regex reference and a copy of the actual privacy engine. The snapshot's SHA-256 matches `dist/privacy-engine.js` exactly. We reran the supplied evaluation and reproduced the archived numerical results and JSON checksums.

| Configuration | TP | FP | FN | Precision | Recall | F1 | Documents with literal leakage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Minimal baseline | 8 | 0 | 32 | 100% | 20% | 33.3% | 26 |
| Balanced gateway | 30 | 0 | 10 | 100% | 75% | 85.7% | 9 |
| Strict gateway | 36 | 0 | 4 | 100% | 90% | 94.7% | 4 |

The designed corpus contains only two negative controls, and the precision is not a general accuracy claim. Balanced deliberately retains six contextual spans, so its lower recall also reflects policy choice. Five of its nine leaking outputs were blocked. The four unsupported strict cases were **not blocked**: two unlabelled/unsupported name formats, a dot-separated phone and an opaque credential lacking a known label. A strict residual scan can miss the same unsupported information as the original detector.

Exact character offsets are scored, ignoring category. The reference is not the original Document Studio detector or a fair comparison against a modern learned NER model. No independent holdout, OCR field benchmark, real LLM utility test or contextual re-identification experiment was performed.

![Recall and F1 on the synthetic corpus](../images/diagnostic-results.png)

- [Corpus JSON](../../evaluation/Synthetic_Diagnostic_Corpus.json)
- [Full evaluation JSON](../../evaluation/Diagnostic_Evaluation.json)
- [Evaluation README](../../evaluation/README.txt)
- [Fresh run output](corpus-rerun.txt)

## Engineering verification (rerun for this package)

| Test | Result |
| --- | --- |
| Privacy engine and VerifyLoop regressions | 14 passed, 0 failed |
| Actual bundled MuPDF WASM fixture | Passed: selected email/text removed, unaffected public sentence retained, author metadata cleared |
| DOM interface smoke suite | Passed |
| Headless Chromium UI | Passed: document home, gateway demo protection, exact restoration with credential token retained, encrypted vault download, 390 px mobile width, no page JavaScript errors |
| Original browser source integrity | All files under dist/ match the recovered Next source |
| JavaScript syntax and HTML ID checks | Passed |

The browser test intentionally blocked external CDN requests. The gateway was exercised using **fictional data only**; it did not interact with any live AI provider. Actual browser PDF.js verification, end-to-end OCR and export clipboard operations were not retested. The fixture is a direct WASM export test, not a complete browser PDF workflow. The VerifyLoop unit tests use a PDF.js mock, not a full extraction/rendering integration.

- [Regression output](regression-test.txt)
- [MuPDF fixture output](pdf-test.txt)
- [DOM smoke output](dom-smoke.txt)
- [Browser smoke output](browser-smoke.txt)
- [Original validation record](../../VALIDATION.md)

## Actual PDF fixture example

| Before (fictional source) | After (actual bundled redactor output) |
| --- | --- |
| ![Before](../images/fixture-before.png) | ![After](../images/fixture-after.png) |

[Original test PDF](fictional-pdf-original.pdf) · [Result PDF](fictional-pdf-redacted.pdf)

The selected line disappears from the extracted output, and the unselected line remains searchable. These images are direct rendered crops of the PDFs, not a mockup of a black overlay. The output is a single controlled fixture; it cannot prove security for arbitrary PDFs.

## Reproduce

Requires Node.js 22+:

```powershell
npm ci
npm test
npm run test:pdf
npm run test:ui
node scripts/create-pdf-example.mjs
cd evaluation
node run-evaluation.mjs
```

For `npm test`, `npm run test:pdf` and the standalone evaluation, installation is not required. `npm ci` is only needed for the Linkedom interface test. Browser screenshot artifacts were recorded separately; the Playwright/Chromium tooling is not a runtime dependency of this repo.
