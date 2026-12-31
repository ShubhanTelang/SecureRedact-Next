/* UI controller. No fetch, analytics, localStorage or external AI integration. */
(function(){
'use strict';
const $=id=>document.getElementById(id), engine=window.PrivacyEngine;
let current=null, mappings=[];
const demo=`Summarize this fictional case for a colleague without changing the clinical recommendation.

Name: Aarav Mehta
Email: aarav.mehta@example.test
Phone: +91 98765 43210
PAN: ABCDE1234F
Patient ID: PT-49281
Date: 14/10/2026
Address: Flat 12, Example Road, Mumbai
Age: 42 years

Dr. Kavya Rao recommends a follow-up hearing assessment. Contact aarav.mehta@example.test to arrange it.
API key: sk-demo_0123456789abcdefghijklmnop

Please draft a brief follow-up message.`;
function notify(s){const el=$('toast');el.textContent=s;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),4500);}
function view(name){document.querySelectorAll('.nav-tab').forEach(b=>{const on=b.dataset.view===name;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});$('documentsView').classList.toggle('hidden',name!=='documents');$('gatewayView').classList.toggle('hidden',name!=='gateway');}
document.querySelectorAll('.nav-tab').forEach(b=>b.addEventListener('click',()=>view(b.dataset.view)));
function invalidate(){current=null;['copyPrompt','downloadPrompt','downloadReport'].forEach(id=>$(id).disabled=true);$('safeOutput').value='';$('gateStatus').textContent='REQUIRES PROTECTION';$('gateStatus').className='status-tag';$('inputCount').textContent=`${$('promptInput').value.length.toLocaleString()} characters`;$('protectedCount').textContent='—';$('retainedCount').textContent='—';$('findingList').replaceChildren();$('gateWarnings').replaceChildren();$('outputSummary').textContent='Source or policy changed. Protect this text again.';}
$('promptInput').addEventListener('input',invalidate);$('customPhrases').addEventListener('input',invalidate);document.querySelectorAll('[name=policy]').forEach(r=>r.addEventListener('change',invalidate));
$('loadDemo').addEventListener('click',()=>{$('promptInput').value=demo;invalidate();notify('Fictional example loaded. Click Protect this text.');});
$('importDocument').addEventListener('click',()=>{
const d=window.SecureRedactDocumentBridge?.getText();if(!d?.ready||!d.text.trim())return notify('Open a document in Document studio and wait for processing to finish first.');
if(d.text.length>300000)return notify('The document exceeds the 300,000-character prompt limit. Paste a smaller section.');
$('promptInput').value=d.text;invalidate();notify(d.manualAreas?'Text imported. Drawn image regions are not text; manually add any sensitive phrases they contain.':'Recognized text imported. Gateway detection runs separately from PDF selections; review it again.');
});
$('protectPrompt').addEventListener('click',()=>{
try{
const text=$('promptInput').value;if(!text.trim())return notify('Paste text or load the fictional example first.');
current=engine.sanitize(text,document.querySelector('[name=policy]:checked').value,$('customPhrases').value.split('\n'));
mappings=current.mappings; $('saveVault').disabled=!mappings.length;$('restoredOutput').value='';$('copyRestored').disabled=true;
$('safeOutput').value=current.output;$('gateStatus').textContent=current.blocked?'BLOCKED · RESIDUAL MATCHES':'CHECKED · REVIEW CONTEXT';$('gateStatus').className='status-tag '+(current.blocked?'blocked':'ready');
$('protectedCount').textContent=current.hits.length;$('retainedCount').textContent=current.retained+'%';$('findingList').replaceChildren();
const categories={};current.hits.forEach(h=>categories[h.type]=(categories[h.type]||0)+1);for(const [category,count]of Object.entries(categories)){const row=document.createElement('div');row.className='finding-row';const label=document.createElement('span'),n=document.createElement('b');label.textContent=category;n.textContent=count;row.append(label,n);$('findingList').append(row);}
if(!current.hits.length){const p=document.createElement('p');p.className='card-help';p.textContent='No supported patterns matched. Add custom phrases for bare names, locations or confidential information.';$('findingList').append(p);}
$('gateWarnings').replaceChildren();const warnings=[...current.warnings];if(current.blocked)warnings.unshift(`${current.residual.length} residual strict-pattern match(es). Use Strict privacy or add protected phrases, then run protection again.`);
warnings.push('Review meaning and context before sharing. A pattern scan cannot establish anonymity.');for(const w of warnings){const p=document.createElement('p');p.textContent=w;$('gateWarnings').append(p);}
$('copyPrompt').disabled=current.blocked;$('downloadPrompt').disabled=current.blocked;$('downloadReport').disabled=false;
$('outputSummary').textContent=`${current.hits.length} replacements · ${mappings.length} restorable mappings · ${current.hits.filter(h=>h.type==='SECRET').length} credential occurrences excluded from vault`;
notify(current.blocked?'Residual scan blocked copying. Review the policy and warnings.':'Protected text prepared. Review it before copying.');
}catch(e){invalidate();notify(e.message);}
});
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
async function copy(value){try{await navigator.clipboard.writeText(value);notify('Copied to clipboard.');}catch{notify('Clipboard unavailable. Select the text and copy it manually.');}}
$('copyPrompt').addEventListener('click',()=>{if(current&&!current.blocked)copy(current.output);});
$('downloadPrompt').addEventListener('click',()=>{if(current&&!current.blocked)download(current.output,'protected-prompt.txt','text/plain;charset=utf-8');});
$('downloadReport').addEventListener('click',()=>{if(!current)return;const categories={};current.hits.forEach(h=>categories[h.type]=(categories[h.type]||0)+1);download(JSON.stringify({tool:'SecureRedact Next / AI Privacy Gateway',version:1,createdAt:new Date().toISOString(),policy:current.policy,replacements:current.hits.length,categories,sourceCharactersRetainedPercent:current.retained,strictResidualCount:current.residual.length,exportBlocked:current.blocked,restorableMappings:current.mappings.length,limitations:'Rule-based assistance. Not proof of anonymity, compliance, or prompt-injection safety. Contains no source text, original values or mappings.'},null,2),'privacy-report.json','application/json');});
$('responseInput').addEventListener('input',()=>{$('restoredOutput').value='';$('copyRestored').disabled=true;});
$('restoreResponse').addEventListener('click',()=>{if(!mappings.length)return notify('Protect text containing an identifier, or open a mapping vault first.');if(!$('responseInput').value.trim())return notify('Paste an AI response containing the exact placeholders first.');$('restoredOutput').value=engine.restore($('responseInput').value,mappings);$('copyRestored').disabled=false;notify('Response restored locally. This output can contain private identities.');});
$('copyRestored').addEventListener('click',()=>copy($('restoredOutput').value));
$('saveVault').addEventListener('click',async()=>{const button=$('saveVault');button.disabled=true;try{if(!mappings.length)return notify('There are no identity mappings to save.');const vault=await engine.seal(mappings,$('vaultPassword').value);download(JSON.stringify(vault),'private-mapping-vault.json','application/json');$('vaultPassword').value='';notify('Encrypted vault saved. Keep your passphrase separately.');}catch(e){notify(e.message);}finally{button.disabled=!mappings.length;}});
$('openVault').addEventListener('click',()=>{$('vaultFile').value='';$('vaultFile').click();});
$('vaultFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const button=$('openVault');button.disabled=true;try{if(file.size>4000000)throw Error('Vault must be smaller than 4 MB.');const opened=await engine.unseal(JSON.parse(await file.text()),$('vaultPassword').value);mappings=opened;$('saveVault').disabled=!mappings.length;$('vaultPassword').value='';$('restoredOutput').value='';$('copyRestored').disabled=true;notify(`${mappings.length} mappings loaded for response restoration. New protection will replace these mappings.`);}catch{notify('Vault could not be opened. Check the passphrase and vault file.');}finally{button.disabled=false;}});
$('clearSession').addEventListener('click',()=>{mappings=[];current=null;['promptInput','safeOutput','customPhrases','responseInput','restoredOutput','vaultPassword','vaultFile'].forEach(id=>$(id).value='');document.querySelector('[name=policy][value=strict]').checked=true;invalidate();$('gateStatus').textContent='AWAITING TEXT';$('saveVault').disabled=true;$('copyRestored').disabled=true;notify('Gateway text and mappings cleared. Previously downloaded files and clipboard contents are unchanged.');});
})();
