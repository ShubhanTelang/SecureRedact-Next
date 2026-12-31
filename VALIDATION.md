> **Archive note:** The following validation record describes the original Next delivery. A new browser smoke test and fresh regression run were completed for this GitHub package. See [current verification](docs/results/README.md) for the new evidence.

# Validation of the delivered upgrade

## Executed successfully

- **12 privacy-engine regression tests:** consistent placeholders, Indian identifiers, strict-vs-balanced residual gating, custom phrases, Hindi/Marathi names, Devanagari digits, secret exclusion, repeated names/secrets, one-pass restoration, encrypted-vault round trip, wrong-passphrase rejection, tampered-ciphertext rejection, vault-format/KDF validation and input limits.
- **2 verifier regression tests:** image-only pages require human review; extractable pages receive six scoped checks and a SHA-256 fingerprint.
- **DOM-based interface smoke test:** application startup without CDN libraries, view switching, fictional demo protection, residual-gate state, local response restoration, stale-result invalidation, balanced-policy blocking, session clearing and empty-document import handling.
- **Actual MuPDF export fixture:** the existing bundled WASM redactor removed selected email/text, retained an unselected searchable sentence and cleared author metadata.
- JavaScript syntax checks and duplicate-HTML-ID checks.

## Limits of this validation

The available cloud browser could not connect to the local development server, and the local browser binary download was unavailable. Consequently, no rendered-browser screenshot, visual layout approval, browser clipboard/download test, OCR end-to-end test, or PDF.js browser verification result is claimed. The DOM smoke test does not simulate layout. Check the app in current Edge/Chrome after extraction, including mobile width and your own representative PDFs.

The two verifier regression tests use a small PDF.js mock to isolate extraction-coverage logic. The MuPDF fixture test uses actual PDF bytes and the bundled WASM engine. Neither is a production security assessment or a real-world detection-accuracy benchmark.

## Reproduce tests

From the project root, with Node.js 22+:

```powershell
npm test
npm run test:pdf
```

These tests need no npm installation. The PDF test may print Node's harmless automatic-ES-module-detection warning for the bundled vendor file.

To run the DOM smoke test as well:

```powershell
npm install
npm run test:ui
```

The only development dependency is pinned `linkedom`. It is not needed to serve or use the app.

## Manual checklist

1. Open both tabs at desktop and mobile widths; confirm no unwanted page-level horizontal overflow.
2. Load the fictional gateway example, protect, copy/download and restore exact placeholders.
3. Save/reload a vault with a new passphrase, then test a wrong passphrase.
4. Edit input/policy after protection and confirm copy/download stay disabled until re-protection.
5. Open a searchable PDF, select a unique marker, redact and inspect the exported file in a separate reader. Confirm the marker cannot be copied/searched and unaffected text remains.
6. Test image and DOCX/TXT conversions. Verify image-only output is explicitly flagged for human review.
7. Test OCR on English/Hindi/Marathi samples and add manual regions where needed. Inspect images, headers, annotations and metadata independently before sensitive sharing.
