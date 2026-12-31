import fs from 'node:fs';import assert from 'node:assert/strict';
const base=new URL('../dist/',import.meta.url).href;
globalThis.window={};await import(base+'pdf-redactor.js');const redact=await window.securePdfRedactorReady;
const pageState={pdfViewport:{convertToPdfPoint:(x,y)=>[x,842-y]}};
const out=await redact(fs.readFileSync(new URL('./fixtures/redaction-fixture.pdf',import.meta.url)),[pageState],[{selected:true,page:pageState,x:49,y:67,w:190,h:17}]);
const mupdf=await import(base+'vendor/mupdf/mupdf.js');const doc=mupdf.Document.openDocument(out,'application/pdf');const page=doc.loadPage(0),structured=page.toStructuredText();const text=structured.asText();assert(!text.includes('person@example.test'));assert(text.includes('PUBLIC retain this sentence'));assert(!String(doc.getMetaData('info:Author')).includes('Sensitive test author'));structured.destroy();page.destroy();doc.destroy();
console.log('PASS: original MuPDF export removes selected email/text, retains unselected searchable text and clears author metadata.');
