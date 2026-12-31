# Source provenance and packaging changes

| Artifact | Source / status |
| --- | --- |
| Original application | SecureRedact-Next.zip, archived November 2026, version 2.0.0. All files in dist/ preserved byte-for-byte. The older SecureRedact-Source-Code.zip is an earlier document-only release. |
| Academic materials | SecureRedact_Next_Academic_Bundle.zip, original project report, poster and IEEE-style manuscript PDFs. No publication status or venue is asserted. |
| Evaluation dataset and code | Same academic bundle's evidence/ folder. The 34 cases, engine snapshot, scoring script and result JSON retained unchanged. |
| Screenshots | Newly captured real Chromium session on localhost, using fictional demo data and blocked external CDNs. |
| PDF output example | Generated directly from the supplied fictional regression fixture using the same MuPDF module. |
| Architecture diagram | Newly drawn from the two implemented workflows; source in architecture.dot. |
| Results chart | Generated directly from reproduced diagnostic JSON. |
| Tests | Original tests rerun and new test logs collected. |
| Authors and guide | Shubhan, Arnav Kadam, Parth Boke and Dr. Nayana Mahajan (as credited in the archived project report). |

The new package adds a lockfile, Windows launcher, curated README, Git ignore patterns and documentation/evidence. It does not change the original web UI, redaction logic, rule engine, or encryption routine. The former README and validation record are retained for original context.

The bundled MuPDF.js license has been retained; it is an AGPL-licensed dependency. There is no additional project-wide licensing claim. Keep this repository private until contributor, institutional and third-party licensing requirements (including any corresponding-source obligations) are reviewed. All included examples are synthetic; never commit private user inputs, restored prompts, real documents, vaults or passphrases.
