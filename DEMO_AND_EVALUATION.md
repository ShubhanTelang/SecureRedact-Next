# Demonstration and evaluation

Suggested project title: **SecureRedact Next: Local Document Redaction and Reversible Pseudonymization for AI Workflows**.

## Two-minute explanation

A normal redaction tool removes information from a document. This system also prepares text for an AI-assisted workflow. It identifies supported sensitive patterns, replaces them with repeatable session tokens, checks the output for detectable leftovers, and lets the user restore identities after the AI response returns. The mapping can be saved in an encrypted vault. Original credentials are not restored. The document studio remains available for releasing redacted PDFs.

Example:

- Private: `Email aarav@example.test. Send the reply to aarav@example.test.`
- Protected: `Email [SR<session>_EMAIL_001]. Send the reply to [SR<session>_EMAIL_001].`
- AI response: `I will send the follow-up to [SR<session>_EMAIL_001].`
- Local restoration: `I will send the follow-up to aarav@example.test.`

The real session portion is eight random hexadecimal characters. Pseudonymized text still requires human contextual review.

## Demo sequence

1. Open the gateway and load the fictional example. Protect under Strict privacy.
2. Show consistent email replacement and category counts.
3. Copy output into the response box to simulate an AI response. Restore. Show that secrets remain placeholders.
4. Save an encrypted vault with a 12+ character passphrase; clear the gateway; import that vault with the passphrase; restore an unchanged saved response.
5. Switch to Balanced on a prompt containing a date. The strict residual scan blocks copy/download until dates are protected.
6. Enter a bare name with no title and show the rule-based limitation. Add it as a custom phrase and protect again.
7. Upload `samples/fictional-case.txt` in Document studio. Review and redact, then inspect the PDF and the automated report. Converted raster PDFs require human review.

## Completed automated checks

The supplied `node:test` suite checks consistent placeholders, original-value removal for supported patterns, secret exclusion, strict/balanced behavior, Indian IDs, Devanagari digits and names, literal custom terms, repeated values, one-pass restoration, encrypted-vault round trips, wrong-passphrase rejection, tamper rejection, KDF-format validation and input limits.

These are regression checks on designed examples. They are not measured real-world precision/recall or a security audit. See `VALIDATION.md` for the checks performed on this delivered version and remaining manual checks.

## Proposed research evaluation (not performed)

Build a consented or synthetic labelled corpus with separate development/test sets, varied layouts and English/Hindi/Marathi content. Compare the original redactor against the gateway on:

- Entity precision, recall and F1 by category and language.
- Sensitive-value leakage rate after transformation.
- Exact restoration rate when a model preserves vs changes placeholders.
- Task utility before/after transformation, rated blind by reviewers.
- Local latency, browser memory use and document/OCR size limits.
- False-block rate of strict residual checking.
- Human-detected contextual re-identification risk.

A fair comparison would distinguish regex-only, regex plus custom phrases and an independently evaluated NER-based method. Avoid claiming a trained AI detector, certified compliance, differential privacy or proven anonymity.
