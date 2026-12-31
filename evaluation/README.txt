REPRODUCIBLE TEXT DIAGNOSTIC STUDY

All examples are fictional. No real personal or patient data is included.
The snapshot matches privacy-engine.js in the supplied SecureRedact-Next
project at the time of this evaluation. The application code was not changed
for this diagnostic study.

Requirements: Node.js 22 or newer. No npm dependencies are required.
From this evidence folder run:

node run-evaluation.mjs

The script rewrites Diagnostic_Evaluation.json and
Synthetic_Diagnostic_Corpus.json in this folder. Session placeholders are
randomized but the reported span metrics and literal-leak counts are stable.
The scorer compares exact character start/end offsets, ignoring category.
Per-document classification errors are not separately measured.

Configurations:
- Minimal baseline: four regex families (email, Indian mobile, PAN-like and
  12-digit identifier). No digit normalization or custom phrases.
- Balanced gateway: supported direct identifiers, credentials and phrases.
- Strict gateway: balanced coverage plus supported dates, addresses and ages.

All configurations use the same comprehensive 40-span ground truth. The
balanced policy intentionally retains six contextual spans, so its lower recall
partly reflects policy choice. Both gateway modes receive the explicit phrase
lists in the two custom cases. The narrow baseline is not a reproduction of the
complete original Document studio detector and is not a competitive comparison
with Presidio, NER models or commercial redaction products.

Summary:
Baseline: TP 8, FP 0, FN 32; recall 20.0%; F1 33.3%; 26 leaking documents.
Balanced: TP 30, FP 0, FN 10; recall 75.0%; F1 85.7%; 9 leaking documents,
          of which 5 are blocked and 4 are not blocked.
Strict:   TP 36, FP 0, FN 4; recall 90.0%; F1 94.7%; 4 leaking documents,
          none blocked.

Observed precision is 100% on these designed cases, with only two negative
controls. This is not general 100% accuracy. There is no independent holdout,
random sampling, OCR benchmark, real LLM experiment or significance claim.
A literal leak is a gold original value remaining verbatim in transformed text
before application export blocking. Contextual re-identification is not measured.
