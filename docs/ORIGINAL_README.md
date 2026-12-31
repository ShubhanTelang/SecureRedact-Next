# SecureRedact Next

**A local document privacy workspace with an AI Privacy Gateway.**

This upgrade retains the supplied document redaction implementation and adds a separate workflow for preparing text before using an external AI tool. No model is invoked and no AI-provider account is needed. This is a working rule-based software prototype, not a trained NER model or a claim of a new cryptographic algorithm.

## Quick start (Windows / VS Code)

Extract the archive, open the `SecureRedact-Next` folder in VS Code, then run in its terminal:

```powershell
py -m http.server 5500 --bind 127.0.0.1 --directory dist
```

Open **http://localhost:5500** in Chrome or Edge. Keep the terminal running; Ctrl+C stops it. No pip install, npm install, API key, database or build step is required. If `py` is unavailable but Python is installed, use `python` instead. Full steps and alternatives are in `RUN_IN_VSCODE.md`.

## What changed

- A warm green, ivory and olive interface with clearer hierarchy, a responsive workspace, distinct review controls and keyboard focus indicators.
- Separate **Document studio** and **AI Privacy Gateway** tabs.
- Local text pseudonymization using consistent session placeholders for repeated exact sensitive values.
- Pattern rules for emails, Indian mobile numbers, PAN/Aadhaar-like identifiers, UPI handles, labelled names, title-prefixed names, labelled account/patient/employee/student IDs, credential formats and custom exact phrases.
- Strict policy additionally handles date formats, labelled addresses and ages. A strict residual scan runs for both policies and blocks the gateway's copy/download controls on detectable leftovers.
- Hindi/Marathi title and name-label rules and Devanagari-digit normalization. This is not comprehensive multilingual entity recognition.
- Return path: paste a model's response and restore exact placeholders locally.
- Password-encrypted mapping vault with AES-256-GCM, a fresh 96-bit IV and 128-bit salt, and PBKDF2-SHA256 (310,000 iterations). The browser Web Crypto API performs encryption. At least 12 passphrase characters are required.
- Credentials are removed from restorable mappings and never restored. The engine still temporarily holds the source and detected values in memory until cleared.
- Privacy report JSON with category counts and policy results, excluding source text and identity mappings.
- Explicit import of recognized text from an open document. PDF selections and drawn boxes do not transfer as gateway detection rules; review the imported text separately.
- Fictional sample, automated privacy-engine tests and an end-to-end demo guide.

## Why add a gateway?

Redaction remains useful for releasing documents. Pseudonymization addresses a different need: sharing useful text with an AI tool while replacing identities, then restoring them only inside the user's trusted workspace. For example, a follow-up letter can refer to the same patient placeholder throughout without the AI provider receiving the patient's name.

OWASP's LLM02:2025 guidance addresses sensitive information disclosure and recommends input sanitization:
https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/

The project combines existing techniques into an integrated local workflow. Do not present the combination as proven research novelty without a literature review and comparative evaluation.

## Workflow

**Document studio:** upload → review multilingual suggestions and domains → add manual selections → redact → inspect VerifyLoop checks → visually inspect and download PDF. The supplied MuPDF true-redaction path is preserved for uploaded PDFs. TXT, DOCX and image inputs are converted into raster PDF pages, so unaffected text in these conversions is not searchable.

**AI Privacy Gateway:** paste text / import recognized text → choose policy → add missing names or confidential phrases → protect → inspect output → copy to an AI tool of your choice → paste its response → restore locally. Only the user's manual copy/paste connects the workflow to an AI provider. The app itself never sends a model request.

Use **Save vault** to retain mappings across sessions. To restore later, enter the passphrase, use **Open vault**, select that vault, paste the AI response and choose **Restore response locally**. Protecting new text replaces the active mappings; save a vault first if needed.

## Practical limits

- Pseudonymization is reversible and does not guarantee anonymity. Locations, rare events, relationships and clinical facts can still identify someone.
- Detection uses regex patterns and field labels. Bare names, international IDs, spelling variations, arbitrary secrets and obfuscated data may be missed. Add custom phrases and review every result.
- ID formats are candidates, not official validity checks. Replacement counts and source-character retention are not accuracy, risk probability, anonymity or compliance scores.
- A strict residual scan uses the same rule family; it cannot catch everything missed by those rules. Balanced policy may be blocked because it intentionally retains dates/ages/addresses that the strict scanner detects.
- The gateway handles recognized **text**, not hidden PDF attachments, images, signatures or PDF metadata. Manual rectangle selections are not interpreted as text. Use Document studio when releasing actual files.
- Exact placeholder strings must be preserved by the external AI. Altered, partial or unknown tokens remain unchanged during restoration.
- Heuristic prompt-injection warnings only flag two common instruction patterns. This is not a prompt-injection defense, firewall, DLP network interceptor or enterprise security boundary.
- There is no permanent session storage, telemetry or automatic upload in the application code. Third-party scripts and OCR models are downloaded over the internet. Dependencies execute in the page; offline deployment and supply-chain hardening require bundling and reviewing them.
- Text and mappings remain in browser memory until cleared or the tab is closed. Clearing does not overwrite browser memory, erase downloads or clear clipboard contents.
- PDF VerifyLoop checks are automated assistance. Extraction checks cannot prove the absence of text in scans, hidden structures or arbitrary metadata. Image-only output requires human inspection; a review flag is intentional. The original PDF path should be independently tested on your own documents before sensitive production use.
- Existing document OCR may be slow on large files. Input limit: 25 MB documents; 300,000 characters per gateway prompt; 4 MB encrypted vault import.
- Web Crypto and clipboard APIs require localhost or HTTPS. Do not open the HTML with `file://`.

## Source map

| File | Purpose |
| --- | --- |
| `dist/index.html`, `dist/next.css` | Upgraded interface |
| `dist/privacy-engine.js` | Detection, transformation, restoration and encrypted vaults |
| `dist/gateway.js` | Gateway UI and document import wiring |
| `dist/app.js` | Existing document workspace, plus a read-only text bridge |
| `dist/domain-intelligence.js` | Existing domain vocabulary rules |
| `dist/pdf-redactor.js` | Existing MuPDF object-redaction path |
| `dist/verify-loop.js` | Existing PDF checks with explicit raster-review handling |
| `tests/privacy-engine.test.cjs` | Privacy behavior and cryptographic rejection tests |

Optional tests require **Node.js 22 or newer**:

```powershell
node --test tests/privacy-engine.test.cjs
```

## License

The supplied project bundles MuPDF.js under **GNU AGPL v3 or later**, with the original license retained at `dist/vendor/mupdf/LICENSE`. These modifications retain that dependency and its licensing obligations. No additional original-project license or ownership is asserted here. Review dependency licenses before redistribution or hosted deployment.
