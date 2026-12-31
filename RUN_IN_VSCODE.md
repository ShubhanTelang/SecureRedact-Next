# Run SecureRedact Next in VS Code

## Recommended: Windows with Python

1. Extract `SecureRedact-Next.zip` using **Extract All**. Do not run from inside the ZIP.
2. Open VS Code → **File → Open Folder** → select the folder containing `README.md` and `dist`.
3. Open **Terminal → New Terminal**. It should already be in `SecureRedact-Next`.
4. Run:

```powershell
py -m http.server 5500 --bind 127.0.0.1 --directory dist
```

5. Open **http://localhost:5500** in Edge or Chrome. Leave the terminal open.
6. Stop with **Ctrl+C** when finished.

If your terminal is in the extracted archive's parent folder, first run:

```powershell
cd .\SecureRedact-Next
code .
py -m http.server 5500 --bind 127.0.0.1 --directory dist
```

`code .` is optional if VS Code is already open. It requires VS Code's command on PATH. Do not run `cd SecureRedact-Next` again if the terminal is already inside that folder.

### If `py` is not recognized

If Python is installed as `python`, use:

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory dist
```

### Alternative: Node.js

From the project root, with Node.js installed and internet available:

```powershell
npx --yes http-server@14.1.1 dist -p 5500 -a 127.0.0.1 -c-1
```

Open **http://localhost:5500**. This first downloads a development server; it is not required if using Python.

### Alternative: Live Server

Install **Live Server** by Ritwick Dey in VS Code. Right-click `dist/index.html` → **Open with Live Server**. Use the URL it opens (often `http://127.0.0.1:5500/dist/index.html`).

## First demonstration

1. Select **AI Privacy Gateway** at the top.
2. Choose **Try a fictional example**.
3. Leave **Strict privacy** selected; click **Protect this text**.
4. Inspect category counts, the replaced names/IDs and repeated email placeholders.
5. Copy the protected text to your chosen AI tool yourself.
6. Paste the AI response in **Bring the identities back** and click **Restore response locally**.
7. To test restoration without an AI account, simply copy the protected output into the response box. Identifiers should return; credentials stay as placeholders.
8. Enter a passphrase of at least 12 characters and **Save vault** if you want to resume later.

## Troubleshooting

- **Address already in use:** replace `5500` with `5501`, then open `http://localhost:5501`.
- **File listing instead of app:** make sure the command includes `--directory dist` and runs from the project root.
- **PDF/OCR libraries fail:** internet is needed for PDF.js, PDF-Lib, Mammoth, Tesseract and language models. Reload after connectivity returns. The new text gateway has no runtime CDN dependency of its own.
- **Copy/encryption fails:** use localhost or HTTPS, not `file://`. When browser clipboard permission is unavailable, select the text and press Ctrl+C manually.
- **Gateway says blocked:** read its warning. Balanced mode may retain dates, ages or addresses; switch to Strict privacy or add exact custom phrases and protect again.
- **Restoration does not work:** use exact, unmodified placeholders from this session or open the matching vault. Protecting another text replaces the active mappings.
- **PDF export marked review:** inspect the flagged checks and the actual PDF. Converted/image-only pages cannot pass text-extraction assurance and intentionally require human review.
- **Interface appears old:** press Ctrl+F5 while the server is running.

## Optional developer checks

Node.js 22+ is needed only for tests, not to run the app:

```powershell
node --test tests/privacy-engine.test.cjs
```
