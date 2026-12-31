const test=require('node:test'),assert=require('node:assert/strict');
globalThis.window={};let pageText='';
globalThis.pdfjsLib={getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:pageText?[{str:pageText}]:[]}),getAnnotations:async()=>[]}),getMetadata:async()=>({info:{}})})})};
require('../dist/verify-loop.js');
test('image-only page requires human review instead of passing an empty extraction',async()=>{pageText='';const audit=await window.SecureRedactVerifyLoop.verify(new Uint8Array([1,2]),[{}],[],()=>[]);assert.equal(audit.passed,false);assert.equal(audit.unsearchablePages,1);assert.equal(audit.checks[0].passed,false);});
test('extractable text receives six scoped automated checks',async()=>{pageText='Public example with extractable text.';const audit=await window.SecureRedactVerifyLoop.verify(new Uint8Array([1,2]),[{}],[],()=>[]);assert.equal(audit.passed,true);assert.equal(audit.checks.length,6);assert.equal(audit.unsearchablePages,0);assert.equal(audit.hash.length,64);});
