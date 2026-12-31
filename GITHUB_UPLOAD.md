# SecureRedact Next — GitHub upload from Windows / VS Code

The app is fully static and runs directly from dist/. This ZIP includes the actual original source plus new academic and test documentation. Do not upload the ZIP itself.

## 1. Create an empty repository

On GitHub, select **New repository**:

- Repository name: `secureredact-next`
- Recommended visibility: Private initially.
- Description: Browser-based document redaction and reversible AI-workflow pseudonymization with VerifyLoop, multilingual OCR and encrypted mapping vaults.
- Do not initialize with a README, .gitignore or license; the extracted source already has its README and Git rules.

Click **Create repository before pushing**. Use the actual repository URL if your username differs from ShubhanTelang.

## 2. Extract and open

Save the ZIP in Downloads. In PowerShell run:

```powershell
cd "$HOME\Downloads"
Expand-Archive -LiteralPath ".\SecureRedact_GitHub_Complete.zip" -DestinationPath ".\SecureRedact_GitHub"
cd ".\SecureRedact_GitHub\secureredact-next"
code .
```

If the folder has already been extracted with Windows Extract All, navigate to the inner folder containing README.md, package.json and dist/ rather than extracting again. Choose a new destination if a previous folder is present.

## 3. Run locally

From the VS Code PowerShell terminal:

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:5500. Click AI Privacy Gateway, load the fictional example and protect it. For Document Studio, use samples/fictional-case.txt. If the server command does not recognize python, try py instead. If port 5500 is already in use, substitute 5501 in both server command and URL.

Stop with Ctrl+C.

## 4. Optional regression and evaluation tests

Node.js 22+ (only needed for developer tests):

```powershell
npm ci
npm test
npm run test:pdf
npm run test:ui
```

## 5. Commit and push

For your new **empty** GitHub repository:

```powershell
git init -b main
git add .
git status
git commit -m "Add SecureRedact Next privacy workspace and reproducible evaluation"
git remote add origin https://github.com/ShubhanTelang/secureredact-next.git
git push -u origin main
git status
```

Check that your staged files include dist/ (actual site source) and the bundled local MuPDF WASM files. The package intentionally excludes node_modules/ and private inputs/exports. Never add the extracted ZIP or a private mapping vault.

Refresh GitHub and confirm the README images and documentation display.

## 6. Clone later onto another computer

```powershell
cd "$HOME\Downloads"
git clone https://github.com/ShubhanTelang/secureredact-next.git
cd secureredact-next
code .
python -m http.server 5500 --bind 127.0.0.1 --directory dist
```

If you already initialized your online repo with an initial README, clone it first into a fresh folder, then copy the extracted project files into the clone after reviewing conflicts. Do not overwrite genuine project work or run a force-push.

## 7. About and topics

Suggested topics: cybersecurity, document-redaction, pseudonymization, privacy, javascript, webassembly, ocr, pdf, mupdf, web-crypto, data-privacy, ai-workflows, research-project.

GitHub hosting the source is not the same as publishing the website. Static hosting can serve dist/, but private repo and project/license review are recommended before publishing. No automatic deployment workflow is included.
