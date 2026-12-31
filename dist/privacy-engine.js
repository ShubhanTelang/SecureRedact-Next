/* SecureRedact Next: deterministic local text privacy engine. No network calls. */
(function (root) {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const normalize = s => s.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d));
  const rules = [
    ['SECRET', /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{16,}|AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{20,})\b/g, 'Credential format'],
    ['SECRET', /\b(?:api[_ -]?key|password|secret|access[_ -]?token|bearer)[ \t]*[:= ][ \t]*["']?([^\s"',;]{6,})/gi, 'Credential field', 1],
    ['EMAIL', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, 'Email format'],
    ['PAN', /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, 'PAN-like format (not validated)'],
    ['AADHAAR', /(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/g, '12-digit ID format (not validated)'],
    ['PHONE', /(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g, 'Indian mobile format'],
    ['PHONE', /(?<!\w)\+\d{1,3}[ -](?:\d[ ()-]?){7,13}\d(?!\d)/g, 'International phone format'],
    ['ACCOUNT', /\b(?:account|acct|a\/c|patient[ \t]*id|employee[ \t]*id|student[ \t]*id)[ \t]*(?:number|no\.?)?[ \t]*[:#=-]?[ \t]*([A-Z0-9][A-Z0-9/-]{4,24})/gi, 'Labelled identifier', 1],
    ['PERSON', /\b(?:name|patient|customer|employee|applicant)[ \t]*[:：][ \t]*([\p{L}\p{M}][\p{L}\p{M} .’'\-]{1,64})/giu, 'Labelled person name', 1],
    ['PERSON', /(?:नाम|नाव)[ \t]*[:：][ \t]*([\p{L}\p{M}][\p{L}\p{M} .’'\-]{1,64})/gu, 'Labelled Devanagari name', 1],
    ['PERSON', /\b(?:Mr|Mrs|Ms|Dr|Prof)\.?[ \t]+[A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){0,2}\b/g, 'Title and name'],
    ['PERSON', /(?:श्री|श्रीमती|डॉ\.)[ \t]+[\p{Script=Devanagari}\p{M}]+(?:[ \t]+[\p{Script=Devanagari}\p{M}]+){0,2}/gu, 'Title and Devanagari name'],
    ['UPI', /\b[\w.-]+@(?:upi|ybl|paytm|okaxis|oksbi|okhdfcbank|ibl|axl)\b/gi, 'UPI handle'],
    ['DATE', /\b(?:\d{1,2}[/.\-]\d{1,2}[/.\-](?:19|20)?\d{2}|(?:19|20)\d{2}-\d{2}-\d{2})\b/g, 'Date format'],
    ['ADDRESS', /(?:address|पत्ता|पता)[ \t]*[:：][ \t]*([^\n;]{4,160})/giu, 'Labelled address', 1],
    ['CONTEXT', /\b(?:age|aged)[ \t]*[:=]?[ \t]*(\d{1,3})(?:[ \t]*years?)?/gi, 'Age context', 1]
  ];
  const policies = { balanced: new Set(['SECRET','EMAIL','PAN','AADHAAR','PHONE','ACCOUNT','PERSON','UPI','CUSTOM']), strict: new Set(rules.map(r=>r[0]).concat('CUSTOM')) };
  function detect(text, policy='strict', custom=[]) {
    if (!policies[policy]) throw Error('Unknown policy.');
    const norm = normalize(text), candidates=[];
    for (const [type, regex, reason, capture] of rules) {
      if (!policies[policy].has(type)) continue;
      regex.lastIndex=0; let m;
      while ((m=regex.exec(norm))) {
        const value=capture ? m[capture] : m[0];
        const offset=capture ? m[0].lastIndexOf(value) : 0;
        const start=m.index+offset, end=start+value.trimEnd().length;
        candidates.push({start,end,type,reason,value:text.slice(start,end)});
      }
    }
    for (const term of custom.map(s=>s.trim()).filter(Boolean)) {
      let pos=0;
      while ((pos=text.indexOf(term,pos))!==-1) { candidates.push({start:pos,end:pos+term.length,type:'CUSTOM',reason:'Your protected phrase',value:term}); pos+=term.length; }
    }
    // Protect every exact repetition of a discovered name, secret or custom phrase.
    // This also catches a credential repeated later without its field label.
    const uniqueCandidates = new Map(candidates.map(c => [c.type+'\0'+c.value,c]));
    for (const candidate of uniqueCandidates.values()) {
      if (!['PERSON','SECRET','CUSTOM'].includes(candidate.type)) continue;
      let position=0;
      while ((position=text.indexOf(candidate.value,position))!==-1) {
        candidates.push({...candidate,start:position,end:position+candidate.value.length});
        position+=candidate.value.length;
      }
    }
    // Resolve overlaps by span, preserving a complete address/credential over fragments.
    candidates.sort((a,b)=>a.start-b.start || b.end-a.end || (a.type==='SECRET'?-1:1));
    const merged=[];
    for (const c of candidates) {
      const prev=merged.at(-1);
      if (prev && c.start<prev.end) {
        prev.end=Math.max(prev.end,c.end); prev.value=text.slice(prev.start,prev.end);
        if(c.type==='SECRET') prev.type='SECRET';
      } else merged.push({...c});
    }
    return merged;
  }
  function sanitize(text, policy='strict', custom=[]) {
    if(text.length>300000) throw Error('Use at most 300,000 characters per prompt.');
    const hits=detect(text,policy,custom); let namespace;
    do { namespace='SR'+Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase(); } while(text.includes(namespace));
    const mappings=[], identities=new Map(), counts={}; let cursor=0, output='';
    for(const hit of hits) {
      const key=hit.type+'\0'+hit.value; let token=identities.get(key);
      if(!token) { counts[hit.type]=(counts[hit.type]||0)+1; token=`[${namespace}_${hit.type}_${String(counts[hit.type]).padStart(3,'0')}]`; identities.set(key,token); if(hit.type!=='SECRET') mappings.push({token,value:hit.value,type:hit.type}); }
      output+=text.slice(cursor,hit.start)+token; cursor=hit.end; hit.token=token;
    }
    output+=text.slice(cursor);
    const scanText=output.replace(new RegExp('\\['+namespace+'_[A-Z]+_\\d+\\]','g'),'');
    const residual=detect(scanText,'strict',custom);
    const remainingOriginal=hits.filter(h=>scanText.includes(h.value));
    const warnings=[];
    if(/ignore[ \t]+(?:all[ \t]+)?(?:previous|prior)[ \t]+instructions|reveal[ \t]+(?:the[ \t]+)?(?:system|hidden)[ \t]+prompt/gi.test(text)) warnings.push('Possible embedded instruction. Pseudonymization does not neutralize prompt injection.');
    if(policy==='balanced') warnings.push('Balanced mode retains dates, addresses and ages unless they overlap another protected match. Strict residual scanning can block export.');
    return {output,hits,mappings,namespace,policy,counts,residual,blocked:residual.length>0||remainingOriginal.length>0,warnings,retained: text.length ? Math.round(100*(text.length-hits.reduce((s,h)=>s+h.end-h.start,0))/text.length):100};
  }
  function restore(text,mappings) {
    const map=new Map(mappings.map(m=>[m.token,m.value]));
    return text.replace(/\[SR[0-9A-F]{8}_[A-Z]+_\d+\]/g,t=>map.get(t)??t);
  }
  const b64 = bytes => { let s=''; for(const b of bytes)s+=String.fromCharCode(b); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function keyFor(password,salt,usage) {
    const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,usage);
  }
  async function seal(mappings,password) {
    if(password.length<12) throw Error('Use a passphrase of at least 12 characters.');
    const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
    const key=await keyFor(password,salt,['encrypt']);
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('SecureRedact-v1')},key,enc.encode(JSON.stringify(mappings)));
    return {format:'SecureRedact-vault',version:1,kdf:'PBKDF2-SHA256',iterations:310000,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(encrypted))};
  }
  async function unseal(vault,password) {
    if(vault.format!=='SecureRedact-vault'||vault.version!==1||vault.iterations!==310000||vault.kdf!=='PBKDF2-SHA256'||vault.cipher!=='AES-256-GCM') throw Error('Unsupported vault format.');
    if(typeof vault.data!=='string'||vault.data.length>4000000)throw Error('Invalid vault size.');
    const salt=unb64(vault.salt),iv=unb64(vault.iv); if(salt.length!==16||iv.length!==12)throw Error('Invalid vault.');
    const key=await keyFor(password,salt,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode('SecureRedact-v1')},key,unb64(vault.data));
    const mappings=JSON.parse(dec.decode(plain));
    if(!Array.isArray(mappings)||mappings.length>100000||mappings.some(m=>typeof m?.token!=='string'||!/^\[SR[0-9A-F]{8}_[A-Z]+_\d+\]$/.test(m.token)||typeof m.value!=='string'||m.type==='SECRET'))throw Error('Invalid vault mappings.');
    return mappings;
  }
  root.PrivacyEngine={detect,sanitize,restore,seal,unseal};
})(typeof window!=='undefined'?window:globalThis);
