<h1 align="center">SecureRedact Next</h1>
<p align="center"><strong>Local Document Redaction and Reversible Pseudonymization for AI Workflows</strong></p>
<p align="center">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-Local%20Processing-F7DF1E?logo=javascript&amp;logoColor=black">
  <img alt="WebAssembly" src="https://img.shields.io/badge/WebAssembly-MuPDF-654FF0?logo=webassembly&amp;logoColor=white">
  <img alt="OCR" src="https://img.shields.io/badge/OCR-English%20%7C%20Hindi%20%7C%20Marathi-327B63">
  <img alt="Web Crypto" src="https://img.shields.io/badge/Web%20Crypto-AES--256--GCM-1F604B">
  <img alt="Prototype" src="https://img.shields.io/badge/Status-Research%20Prototype-D7B56D">
</p>

<p align="center"><img src="docs/images/document-studio.png" width="100%" alt="Actual SecureRedact Next Document Studio homepage"></p>

## Overview

**SecureRedact Next** is a browser-based document privacy research prototype that combines two related but distinct tasks: preparing redacted documents for release and preparing pseudonymized text for external AI-assisted workflows. It provides local processing, explicit human review, and scoped post-export checks.

The original SecureRedact document studio detects candidate sensitive information, supports manual review and applies redactions to a PDF. The Next upgrade adds an **AI Privacy Gateway** that replaces supported identifiers with consistent session placeholders, checks for detectable residual patterns, and permits exact restoration of identities in the returned text. Credential values are excluded from the restorable mapping.

The app itself invokes no AI model and makes no automatic request to an AI provider. It is a rule-based privacy prototype, not a trained entity recognition system, a network DLP interceptor, or a guarantee of security or anonymity.

> **Important:** Do not assume redacted or pseudonymized outputs are safe merely because a check passed. This tool has known detector blind spots and is not certified for handling actual sensitive or regulated documents. Users must review the complete output independently.

## Research objectives

- Reduce accidental disclosure of supported identifiers during document sharing.
- Assist multilingual document review through OCR and domain-aware vocabulary suggestions.
- Remove selected PDF content, rather than only drawing a visual overlay, on the original PDF path.
- Inspect the resulting artifact with VerifyLoop and explicitly flag text-extraction limitations.
- Preserve useful repeated references in text through reversible pseudonymization.
- Store optional identity mappings using browser-authenticated encryption without restoring credentials.
- Evaluate the implementation with reproducible fictional inputs, disclose misses, and retain human control.

## System architecture

<p align="center"><img src="docs/images/architecture.png" width="100%" alt="Document Studio and AI Privacy Gateway workflow architecture"></p>

### 1. Document Studio

| Stage | Implementation |
| --- | --- |
| Upload | Searchable or scanned PDF, DOCX, TXT, PNG, JPG, WebP, BMP; maximum 25 MB |
| Extraction and OCR | PDF.js extraction/rendering; Tesseract.js OCR for English, Hindi and Marathi; quality-aware image enhancement |
| Domain vocabulary | Legal/court, housing society, medical, banking, education, HR/employment, government/identity |
| Human review | Rule-based entity candidates, contextual suggestions, whole-token/phrase matching, manual rectangle selection |
| Export | Bundled MuPDF.js/WASM object redaction on original PDF; converted input types may become raster PDF pages |
| Verification | Six scoped VerifyLoop checks, risk feedback, human-review flag, SHA-256 fingerprint and downloadable audit certificate |

**VerifyLoop** checks text-extraction coverage, selected-text recovery, visual coverage, residual sensitive patterns, selected annotation subtypes, and selected metadata fields in the exported artifact. Image-only/empty pages require human review rather than being treated as certified leak-free. The application's numeric score is a heuristic penalty indicator, not the probability that a document is safe.

The actual bundled MuPDF fixture produced the following output:

| Original fictional PDF | Redacted output |
| --- | --- |
| ![Original fixture showing fictional email and public text](docs/images/fixture-before.png) | ![Redacted fixture removes selected line but retains public text](docs/images/fixture-after.png) |

The test also reopened the output, inspected extractable text, and verified that the selected email was absent while the unselected public sentence remained searchable. This validates one controlled fixture, not every possible PDF structure.

[PDF evidence files and current verification](docs/results/README.md)

### 2. AI Privacy Gateway

The gateway prepares text using an explicitly reversible approach, rather than destructively removing every relevant reference.

1. Paste text or import recognized text from Document Studio.
2. Choose the strict or balanced policy and supply any custom confidential phrases.
3. Apply deterministic detection and replace supported values with unique session placeholders.
4. Review pseudonymized output and residual findings; resolve detected leftovers before copying or downloading.
5. If desired, manually copy appropriate, reviewed text into an external AI tool. There is no provider integration.
6. Paste a returned response and restore exact placeholder strings inside the browser. Recognized credential values are not restored.
7. Optionally encrypt the mapping for later local restoration.

Illustrative example (fictional, simplified session token):

```text
Source:     Email aarav@example.test and notify aarav@example.test.
Protected:  Email [SR1234ABCD_EMAIL_001] and notify [SR1234ABCD_EMAIL_001].
Response:   Follow up with [SR1234ABCD_EMAIL_001].
Restored:   Follow up with aarav@example.test.
```

Repeated exact sensitive values can share a token. Modified, partial and unknown placeholders remain unchanged. Arbitrary unlabelled names, obfuscated identifiers and contextual details can remain, even when the gateway enables copy.

<p align="center"><img src="docs/images/gateway-protection.png" width="90%" alt="Actual gateway browser screenshot showing protected fictional text, category counts, review status and vault controls"></p>

[Full interface gallery, including restoration and mobile layout](docs/SCREENSHOTS.md)

## Privacy and security design

| Mechanism | Design |
| --- | --- |
| Detection | Regular expressions, domain vocabulary, field labels, literal phrases; Devanagari-digit normalization |
| Policy | Balanced emphasizes supported direct identifiers; Strict adds supported dates, labelled addresses and ages |
| Placeholder identity | Random session namespace and repeated exact-value mapping |
| Residual scan | Strict scan for both policies; controller blocks copy/download when detectable residuals remain |
| Mapping vault | AES-256-GCM through Web Crypto; PBKDF2-SHA256, 310,000 iterations; 128-bit salt and 96-bit IV |
| Passphrase | Minimum 12 characters; no recovery mechanism |
| Credential handling | Recognized secrets are excluded from the restorable mapping |
| Browser boundary | Original data, extracted text and active mappings stay in page memory in the application logic; no built-in upload or model API |

Browser-local processing is not the same as fully offline operation or a complete security boundary. The document workspace loads third-party scripts and OCR resources from CDNs; those dependencies execute in the page. The gateway's algorithm has no runtime CDN dependency of its own. Clipboard contents, browser extensions, untrusted scripts, downloads, altered placeholders and contextual re-identification are outside the claimed protections. Clearing the session is not secure memory erasure.

## Technology stack

| Technology | Role |
| --- | --- |
| HTML, CSS, vanilla JavaScript | Responsive browser workspace and logic |
| PDF.js 3.11.174 | Parse/render PDF and support verification |
| PDF-Lib 1.17.1 | PDF creation and audit output |
| MuPDF.js/WASM | Apply PDF object redactions |
| Tesseract.js 4.1.4 | Optical character recognition |
| Mammoth 1.8.0 | DOCX conversion |
| Web Crypto | Random session IDs and mapping-vault cryptographic operations |
| Node.js | Regression and evaluation tests (development only) |
| Linkedom | DOM smoke testing (development only) |

No Python framework, server-side inference, database, model checkpoint or API key is required. Python's built-in HTTP server merely serves the existing static site on localhost.

## Dataset and diagnostic evaluation

The included authored corpus contains **34 fictional text documents and 40 labelled spans**. It covers direct identifiers, contextual fields, different language/digit patterns, credential formats, custom terms, negative controls and challenge cases. The original academic evaluation script uses exact character offsets and ignores category when scoring matches.

| Configuration | TP | FP | FN | Recall | F1 | Documents with literal leakage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Minimal four-pattern baseline | 8 | 0 | 32 | 20.0% | 33.3% | 26 |
| Balanced gateway | 30 | 0 | 10 | 75.0% | 85.7% | 9 |
| Strict gateway | 36 | 0 | 4 | 90.0% | 94.7% | 4 |

<p align="center"><img src="docs/images/diagnostic-results.png" width="88%" alt="Recall and F1 for the three diagnostic configurations"></p>

These results were reproduced using the supplied evaluation script and the exact engine snapshot. The strict mode misses four annotated spans, and all four leaking documents pass through its residual gate without being blocked. This illustrates shared scanner blind spots. Balanced mode intentionally retains some contextual spans.

All three modes had observed precision of 100% on these few designed examples (only two negative controls). This does not mean 100% accuracy, and the baseline is not a reproduction of the original Document Studio or a comparative benchmark against external NER tools. There is no independent holdout, real LLM experiment or OCR accuracy measurement.

[Complete corpus and evidence](evaluation/README.txt) · [Full evaluation results](evaluation/Diagnostic_Evaluation.json)

## Software validation

- **14/14** privacy-engine and verifier regression tests passed.
- Actual MuPDF fixture export passed selected-text removal, public-text preservation and author-field removal checks.
- DOM interface smoke test passed.
- Headless Chromium test rendered the actual Document Studio and verified the fictional gateway demo, restoration, encrypted vault download and responsive 390 px layout without page JavaScript errors.
- Application source under `dist/` was preserved byte-for-byte; syntactic and file integrity checks passed.

The browser smoke test intentionally blocked external CDNs. Actual browser PDF.js verification, OCR end-to-end flows, clipboard permissions and independent security evaluation remain unverified. See [current validation and test logs](docs/results/README.md).

## Quick start (Windows / VS Code)

The website is already a complete static application; no package installation or build step is required to run it. Open the project root and execute:

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:5500** in Edge or Chrome. If Python is available through the Windows launcher instead, use `py -m http.server 5500 --bind 127.0.0.1 --directory dist`. Stop with Ctrl+C. You can also double-click `RUN_WINDOWS.bat`.

Do not use `file://` because browser Web Crypto, module loading and clipboard behavior need a suitable origin. The Document Studio requires access to its pinned CDN assets and OCR model resources. For a first test, use the built-in fictional gateway example, or upload [samples/fictional-case.txt](samples/fictional-case.txt).

### Developer checks (optional)

Node.js 22+:

```powershell
npm ci
npm test
npm run test:pdf
npm run test:ui
node scripts/create-pdf-example.mjs
cd evaluation
node run-evaluation.mjs
```

The application is served as-is; the only npm development dependency is Linkedom for DOM tests. There is no need to commit `node_modules/`. **Do commit `dist/`: it contains the actual supplied application source, not disposable build output.**

[Detailed VS Code instructions](RUN_IN_VSCODE.md) · [Demo sequence](DEMO_AND_EVALUATION.md) · [GitHub upload steps](GITHUB_UPLOAD.md)

## Repository layout

```text
secureredact-next/
├── dist/
│   ├── index.html
│   ├── styles.css, polish.css, next.css
│   ├── app.js
│   ├── domain-intelligence.js
│   ├── privacy-engine.js
│   ├── gateway.js
│   ├── pdf-redactor.js
│   ├── verify-loop.js
│   └── vendor/mupdf/
├── evaluation/         # Original synthetic corpus + scorer + results
├── samples/            # Fictional demo document
├── tests/              # Privacy, verifier, DOM and PDF tests
├── scripts/            # Reproduce the fictional PDF example
├── docs/
│   ├── images/         # Actual screenshots, architecture, results
│   ├── results/        # Rerun evidence and original/redacted fixture
│   ├── academic/       # Existing project documents (PDF)
│   ├── architecture.dot
│   ├── SCREENSHOTS.md
│   └── SOURCES.md
├── package.json
├── package-lock.json
├── RUN_WINDOWS.bat
├── GITHUB_UPLOAD.md
├── .gitignore
├── .gitattributes
└── README.md
```

## Limitations and future work

- Test independently on varied consented/synthetic documents across languages, scanning conditions and layouts.
- Evaluate hidden PDF structures, attachment and metadata handling outside the existing scoped checks.
- Improve unlabelled entity and secret detection; quantify OCR errors and false blocks.
- Compare with clearly defined independent baselines and validate contextual utility and re-identification risks.
- Review runtime dependencies and bundling for offline operation and supply-chain hardening.
- Do not use the gateway as a prompt-injection defense, enterprise firewall or regulatory-compliance assurance.

## Academic project

**Contributors:** Shubhan S. Telang, Arnav Kadam, Parth Boke.  
**Project guide:** Dr. Nayana Mahajan.  
**Project documentation:** [Report](docs/academic/SecureRedact_Next_Project_Report.pdf) · [Poster](docs/academic/SecureRedact_Next_Poster.pdf) · [IEEE-style manuscript](docs/academic/SecureRedact_Next_IEEE_Research_Paper.pdf)

The files are existing academic materials, not a publication/acceptance claim. See [provenance and packaging notes](docs/SOURCES.md).

## Licenses and sharing

The source archive bundles MuPDF.js under GNU AGPL v3 or later; its original [license](dist/vendor/mupdf/LICENSE) is preserved. No additional project-wide license is asserted. Review contributor rights and third-party licensing requirements, including corresponding-source obligations where applicable, before making the repository public or hosting it.

Keep this repository private initially. Never add real documents, actual sensitive prompts, identity mappings, vaults, downloaded private responses, or passphrases to version control.
