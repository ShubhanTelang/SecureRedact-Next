import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';const HERE=path.dirname(fileURLToPath(import.meta.url));import {createRequire} from 'node:module';const require=createRequire(import.meta.url);require(path.join(HERE,'privacy-engine-snapshot.cjs'));
const cases=[
 ['E01','email','Contact [[EMAIL|aarav@example.test]] for the report.'],
 ['E02','email','Email [[EMAIL|user+lab@example.org]] twice: [[EMAIL|user+lab@example.org]].'],
 ['E03','phone','Call [[PHONE|9876543210]] tomorrow.'],
 ['E04','phone','Phone: [[PHONE|+91 98765 43210]]'],
 ['E05','phone','Call [[PHONE|९८७६५४३२१०]]'],
 ['E06','id','PAN: [[PAN|ABCDE1234F]]'],
 ['E07','id','Aadhaar: [[AADHAAR|1234 5678 9012]]'],
 ['E08','id','ID: [[AADHAAR|१२३४ ५६७८ ९०१२]]'],
 ['E09','id','Account: [[ACCOUNT|1234567890123456]]'],
 ['E10','id','Patient ID: [[ACCOUNT|PT-49281]]'],
 ['E11','id','Employee ID: [[ACCOUNT|EMP-00821]]'],
 ['E12','id','Pay [[UPI|fictional@ybl]]'],
 ['E13','name','Name: [[PERSON|Aarav Mehta]]'],
 ['E14','name','[[PERSON|Dr. Kavya Rao]] recommends review.'],
 ['E15','name','[[PERSON|श्री अरुण पाटील]]'],
 ['E16','name','नाव: [[PERSON|अरुण पाटील]]'],
 ['E17','name','नाम: [[PERSON|अनिल शर्मा]]'],
 ['E18','name','Name: [[PERSON|Aarav Mehta]]\n[[PERSON|Aarav Mehta]] returned.'],
 ['E19','context','Date: [[DATE|14/10/2026]]'],
 ['E20','context','Review on [[DATE|2026-10-14]]'],
 ['E21','context','Age: [[CONTEXT|42]] years'],
 ['E22','context','Address: [[ADDRESS|Flat 12, Example Road, Mumbai]]'],
 ['E23','secret','password: [[SECRET|confidential123]]'],
 ['E24','secret','API key: [[SECRET|sk-demo_0123456789abcdefghijklmnop]]'],
 ['E25','secret','password: [[SECRET|confidential123]]\nRepeat [[SECRET|confidential123]]'],
 ['E26','custom','Discuss [[CUSTOM|Project Orchid]]. [[CUSTOM|Project Orchid]] remains internal.',['Project Orchid']],
 ['E27','custom','Contact [[PERSON|Aarav Mehta]] about [[CUSTOM|Project Cedar]].',['Aarav Mehta','Project Cedar']],
 ['E28','challenge','[[PERSON|Aarav Mehta]] submitted the form.'],
 ['E29','challenge','Contact [[PERSON|KAVYA RAO]] for approval.'],
 ['E30','challenge','Phone: [[PHONE|98765.43210]]'],
 ['E31','challenge','Secret value [[SECRET|opaqueTokenXYZ]] appears without a known label.'],
 ['E32','negative','The public notice discusses a meeting and has no private fields.'],
 ['E33','negative','The sum of 12 and 15 is 27.'],
 ['E34','mixed','Name: [[PERSON|Aarav Mehta]]\nEmail: [[EMAIL|aarav@example.test]]\nDate: [[DATE|14/10/2026]]\nAge: [[CONTEXT|42]] years']
];
function parse(entry){let [id,group,marked,custom=[]]=entry;let text='',gold=[],pos=0;for(const m of marked.matchAll(/\[\[([A-Z]+)\|([^\]]+)\]\]/g)){text+=marked.slice(pos,m.index);const start=text.length;text+=m[2];gold.push({start,end:text.length,type:m[1],value:m[2]});pos=m.index+m[0].length;}text+=marked.slice(pos);return{id,group,text,gold,custom};}
const data=cases.map(parse);
function baseline(text){const hits=[];for(const re of [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,/(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g,/\b[A-Z]{5}\d{4}[A-Z]\b/g,/(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/g])for(const m of text.matchAll(re))hits.push({start:m.index,end:m.index+m[0].length});hits.sort((a,b)=>a.start-b.start||b.end-a.end);const merged=[];for(const h of hits){const p=merged.at(-1);if(p&&h.start<p.end)p.end=Math.max(p.end,h.end);else merged.push({...h});}let output=text;for(const h of [...merged].reverse())output=output.slice(0,h.start)+'[MASK]'+output.slice(h.end);return{hits:merged,output,blocked:null};}
const detail=[],summary=[];
for(const mode of ['minimal-baseline','balanced','strict']){let tp=0,fp=0,fn=0,leaking=0,blocked=0,missedLeak=0;for(const d of data){const r=mode==='minimal-baseline'?baseline(d.text):PrivacyEngine.sanitize(d.text,mode,d.custom);const pred=new Set(r.hits.map(h=>h.start+':'+h.end)),truth=new Set(d.gold.map(h=>h.start+':'+h.end));const t=[...pred].filter(k=>truth.has(k)).length,f=pred.size-t,n=truth.size-t;const leaks=d.gold.filter(h=>r.output.includes(h.value));tp+=t;fp+=f;fn+=n;if(leaks.length)leaking++;if(r.blocked)blocked++;if(leaks.length&&!r.blocked&&mode!=='minimal-baseline')missedLeak++;detail.push({id:d.id,group:d.group,mode,tp:t,fp:f,fn:n,leakingValues:leaks.map(h=>h.type),blocked:r.blocked,replacements:r.hits.length});}const precision=tp/(tp+fp)||0,recall=tp/(tp+fn)||0;summary.push({mode,documents:data.length,goldSpans:data.reduce((s,d)=>s+d.gold.length,0),tp,fp,fn,precision,recall,f1:2*precision*recall/(precision+recall)||0,documentsWithLiteralLeak:leaking,blockedDocuments:blocked,leakingButNotBlocked:mode==='minimal-baseline'?null:missedLeak});}
const results={design:'Authored synthetic diagnostic corpus; exact-span, type-agnostic matching; no tuning or independent holdout claim; values fictional',summary,detail};fs.writeFileSync(path.join(HERE,'Diagnostic_Evaluation.json'),JSON.stringify(results,null,2));fs.writeFileSync(path.join(HERE,'Synthetic_Diagnostic_Corpus.json'),JSON.stringify(data,null,2));console.log(JSON.stringify(summary,null,2));
