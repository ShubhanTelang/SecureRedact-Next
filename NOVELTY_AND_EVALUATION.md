> Original document-workspace design notes, retained for context. The Next upgrade and its limitations are documented in README.md and DEMO_AND_EVALUATION.md. Contributions below are implementation claims, not a verified literature novelty claim. VerifyLoop now includes a sixth text-extraction-coverage check and requires human review for image-only pages.

# SecureRedact VerifyLoop — Novelty and Evaluation Plan

## Proposed contribution

SecureRedact combines content-adaptive domain vocabulary selection, multilingual entity detection, quality-aware OCR, contextual quasi-identifier analysis, irreversible PDF redaction and independent post-export verification in one browser-local correction loop.

The verifier does not treat token-level accuracy as proof that a document is safe. It evaluates the generated document itself and reports a document-level safety outcome.

## Implemented novelty components

1. Direct PII detection for structured identifiers and named entities.
2. Contextual linkage suggestions across age, gender, occupation, relation and location categories.
3. Low-confidence OCR regions treated as privacy risks rather than silently ignored.
4. True PDF redaction and sanitization of author, subject and keyword metadata.
5. Independent verification of selected-text recovery, visual black-box coverage, residual PII, annotations and metadata.
6. Correction loop that returns residual-risk findings to the existing preview without repeating OCR.
7. PDF audit certificate with check results and a SHA-256 document fingerprint. Sensitive values are excluded.
8. Multi-label document-domain inference with human-overridable checkboxes and profile-specific sensitive-field vocabularies.
9. Resolution- and contrast-aware image preprocessing, plus symbol-aware OCR token boxes when character geometry is available.
10. Exact whole-token and multi-token phrase matching that keeps connected entities atomic while separating neighbouring punctuation.

## Recommended experimental evaluation

Create a consented or synthetic test set with separate English, Hindi, Marathi and code-mixed subsets. Include searchable PDFs, scanned PDFs, mobile photographs and handwriting. Annotate direct identifiers, contextual identifiers and exact bounding boxes.

Report:

- Precision, recall, F1 and critical-identifier recall.
- Bounding-box intersection over union and complete-entity coverage.
- Document leakage rate and zero-critical-leakage rate.
- Text-extraction, OCR-recovery, annotation and metadata leakage.
- Contextual re-identification success before and after VerifyLoop.
- Non-sensitive text retention and layout preservation.
- Results separately by language, input type and OCR-quality band.

## Baselines

- Regex-only detection.
- OCR plus regex detection.
- Direct PII detection without contextual analysis.
- SecureRedact without VerifyLoop.
- SecureRedact with the complete VerifyLoop pipeline.

## Important limitation

The browser implementation provides risk-reduction and automated verification, not an absolute legal guarantee of anonymity. Derived identity based on external knowledge can never be exhaustively ruled out. Final human inspection is therefore retained as part of the workflow.
