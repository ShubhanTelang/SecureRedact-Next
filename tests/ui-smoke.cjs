const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {parseHTML}=require('linkedom');
const root=require('node:path').resolve(__dirname,'..')+'/';
const {window}=parseHTML(fs.readFileSync(root+'dist/index.html','utf8'));const {document}=window;
const originalCreate=document.createElement.bind(document);document.createElement=(tag,...args)=>{const el=originalCreate(tag,...args);if(tag==='canvas')el.getContext=()=>({measureText:t=>({width:t.length*8})});return el;};
const context=vm.createContext({window,document,crypto:globalThis.crypto,TextEncoder,TextDecoder,btoa,atob,console,setTimeout:()=>0,clearTimeout:()=>{},URL,Blob,navigator:{clipboard:{writeText:async()=>{}}}});
for(const name of ['app.js','privacy-engine.js','gateway.js'])vm.runInContext(fs.readFileSync(root+'dist/'+name,'utf8'),context,{filename:name});
const $=id=>document.getElementById(id);const fire=(id,event='click')=>$(id).dispatchEvent(new window.Event(event,{bubbles:true}));
const changeView=name=>document.querySelector(`[data-view=${name}]`).dispatchEvent(new window.Event('click'));
changeView('gateway');assert(!$('gatewayView').classList.contains('hidden'));assert($('documentsView').classList.contains('hidden'));
fire('loadDemo');assert($('promptInput').value.includes('Aarav Mehta'));assert($('copyPrompt').disabled);
fire('protectPrompt');assert(!$('copyPrompt').disabled,'fictional demo must pass strict residual scan');assert(!$('safeOutput').value.includes('aarav.mehta@example.test'));assert(!$('safeOutput').value.includes('Aarav Mehta'));assert(!$('safeOutput').value.includes('sk-demo'));assert.equal($('gateStatus').textContent,'CHECKED · REVIEW CONTEXT');
$('responseInput').value=$('safeOutput').value;fire('restoreResponse');assert($('restoredOutput').value.includes('Aarav Mehta'));assert(!$('restoredOutput').value.includes('sk-demo'));assert(!$('copyRestored').disabled);
$('promptInput').value+='\nAn edit';fire('promptInput','input');assert($('copyPrompt').disabled);assert.equal($('safeOutput').value,'');assert($('downloadReport').disabled);
// linkedom does not implement native radio grouping, set both explicitly.
for(const radio of document.querySelectorAll('[name=policy]')){radio.checked=radio.value==='balanced';if(radio.checked)radio.setAttribute('checked','');else radio.removeAttribute('checked');}
fire('protectPrompt');assert($('copyPrompt').disabled);assert($('gateStatus').textContent.includes('BLOCKED'));
fire('clearSession');assert.equal($('promptInput').value,'');assert.equal($('restoredOutput').value,'');assert($('saveVault').disabled);assert($('copyRestored').disabled);
fire('importDocument');assert($('toast').textContent.includes('Open a document'));
changeView('documents');assert(!$('documentsView').classList.contains('hidden'));
assert(window.SecureRedactDocumentBridge.getText().ready===false);
console.log('PASS: application initialization without CDN dependencies; tabs; demo; strict gate; consistent redaction; restoration; stale-result invalidation; balanced blocking; session clearing; empty document import guard.');
