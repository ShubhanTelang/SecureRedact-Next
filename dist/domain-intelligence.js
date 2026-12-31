/* SecureRedact adaptive domain vocabularies. Runs entirely in the browser. */
(function domainIntelligence(global) {
  const rx = (source, flags = 'giu') => new RegExp(source, flags);
  const valueRule = (type, source) => ({ type, regex: rx(source), valueGroup: 1 });

  const profiles = {
    legal: {
      label: 'Legal / court',
      hint: 'Case, party, FIR and advocate identifiers',
      keywords: ['court', 'advocate', 'petitioner', 'respondent', 'affidavit', 'fir', 'case no', 'legal notice', 'न्यायालय', 'अधिवक्ता', 'याचिकाकर्ता', 'प्रतिवादी', 'पोलीस', 'फिर्यादी', 'वकील'],
      rules: [
        valueRule('CASE_ID', '(?:case|petition|appeal|fir|c\\.?r\\.?)\\s*(?:no\\.?|number|क्रमांक|क्र\\.?|संख्या)?\\s*[:#-]?\\s*([A-Z0-9][A-Z0-9./-]{2,})'),
        valueRule('PERSON', '(?:petitioner|respondent|complainant|accused|witness|client|appellant)\\s*[:：-]\\s*([\\p{L}\\p{M}]+(?:\\s+(?!(?:petitioner|respondent|complainant|accused|witness|client|appellant|case)\\b)[\\p{L}\\p{M}]+){0,3})'),
        valueRule('PERSON', '(?:याचिकाकर्ता|प्रतिवादी|फिर्यादी|आरोपी|साक्षीदार|अर्जदार)\\s*[:：-]\\s*([\\p{Script=Devanagari}\\p{M}]+(?:\\s+(?!(?:याचिकाकर्ता|प्रतिवादी|फिर्यादी|आरोपी|साक्षीदार|अर्जदार))[\\p{Script=Devanagari}\\p{M}]+){0,3})'),
        valueRule('ID', '(?:bar\\s*(?:council)?\\s*(?:id|no\\.?)|enrolment\\s*no\\.?)\\s*[:#-]?\\s*([A-Z0-9/-]{4,})'),
      ],
    },
    society: {
      label: 'Housing society',
      hint: 'Flat, wing, member, vehicle and parking details',
      keywords: ['society', 'maintenance', 'committee', 'member', 'flat no', 'wing', 'parking', 'apartment', 'सोसायटी', 'देखभाल', 'सभासद', 'सदस्य', 'सदनिका', 'फ्लॅट', 'इमारत'],
      rules: [
        valueRule('ADDRESS', '(?:flat|unit|room|shop)\\s*(?:no\\.?)?\\s*[:#-]?\\s*([A-Z0-9/-]{1,12})'),
        valueRule('ADDRESS', '(?:wing|building|tower|block)\\s*[:#-]?\\s*([A-Z0-9-]{1,12})'),
        valueRule('ID', '(?:member|membership|सभासद|सदस्य)\\s*(?:id|no\\.?|क्रमांक|क्र\\.?)?\\s*[:#-]?\\s*([A-Z0-9/-]{2,})'),
        valueRule('VEHICLE', '(?:vehicle|car|bike|वाहन)\\s*(?:no\\.?|number|क्रमांक)?\\s*[:#-]?\\s*([A-Z]{2}[ -]?\\d{1,2}[ -]?[A-Z]{1,3}[ -]?\\d{3,4})'),
        valueRule('ADDRESS', '(?:फ्लॅट|सदनिका|खोली|दुकान)\\s*(?:क्रमांक|क्र\\.?|नंबर)?\\s*[:#-]?\\s*([A-Z0-9०-९/-]{1,12})'),
      ],
    },
    medical: {
      label: 'Medical / health',
      hint: 'Patient, hospital, clinical and insurance identifiers',
      keywords: ['patient', 'hospital', 'diagnosis', 'prescription', 'doctor', 'uhid', 'mrn', 'medical', 'रुग्ण', 'अस्पताल', 'रुग्णालय', 'निदान', 'औषध', 'डॉक्टर'],
      rules: [
        valueRule('PATIENT_ID', '(?:uhid|mrn|patient\\s*(?:id|no\\.?|number)|रुग्ण\\s*(?:क्रमांक|आयडी))\\s*[:#-]?\\s*([A-Z0-9/-]{3,})'),
        valueRule('PERSON', '(?:patient\\s*name|name\\s*of\\s*patient|रुग्णाचे\\s*नाव|रोगी\\s*का\\s*नाम)\\s*[:：-]\\s*([\\p{L}\\p{M}]+(?:\\s+(?!(?:dob|age|gender|diagnosis|uhid|mrn|वय|निदान)\\b)[\\p{L}\\p{M}]+){0,3})'),
        valueRule('INSURANCE', '(?:policy|insurance|tpa)\\s*(?:id|no\\.?|number)?\\s*[:#-]?\\s*([A-Z0-9/-]{4,})'),
      ],
    },
    financial: {
      label: 'Banking / finance',
      hint: 'Account, IFSC, UPI and transaction identifiers',
      keywords: ['bank', 'account', 'ifsc', 'upi', 'transaction', 'invoice', 'salary', 'payment', 'बैंक', 'बँक', 'खाता', 'खाते', 'व्यवहार', 'देयक', 'पगार'],
      rules: [
        valueRule('ACCOUNT', '(?:account|a/c|acct|खाते?|खाता|अकाउंट)\\s*(?:no\\.?|number|क्रमांक|नंबर)?\\s*[:#-]?\\s*(\\d[\\d -]{5,20}\\d)'),
        valueRule('BANK_ID', '(?:ifsc|micr)\\s*(?:code)?\\s*[:#-]?\\s*([A-Z0-9]{6,14})'),
        valueRule('UPI_ID', '(?:upi\\s*(?:id)?|vpa)\\s*[:#-]?\\s*([A-Z0-9._-]+@[A-Z0-9.-]+)'),
        valueRule('TRANSACTION_ID', '(?:transaction|txn|utr|reference)\\s*(?:id|no\\.?|number)?\\s*[:#-]?\\s*([A-Z0-9/-]{5,})'),
      ],
    },
    education: {
      label: 'Education',
      hint: 'Student, roll, enrolment and guardian details',
      keywords: ['student', 'school', 'college', 'university', 'marksheet', 'roll no', 'enrolment', 'admission', 'विद्यार्थी', 'शाळा', 'विद्यालय', 'महाविद्यालय', 'गुणपत्रिका', 'प्रवेश'],
      rules: [
        valueRule('STUDENT_ID', '(?:student|roll|enrolment|enrollment|admission|prn)\\s*(?:id|no\\.?|number)?\\s*[:#-]?\\s*([A-Z0-9/-]{2,})'),
        valueRule('PERSON', '(?:student\\s*name|name\\s*of\\s*student|विद्यार्थ्याचे\\s*नाव|छात्र\\s*का\\s*नाम)\\s*[:：-]\\s*([\\p{L}\\p{M}]+(?:\\s+(?!(?:roll|enrolment|enrollment|admission|class|school|इयत्ता)\\b)[\\p{L}\\p{M}]+){0,3})'),
      ],
    },
    employment: {
      label: 'Employment / HR',
      hint: 'Employee, payroll and personnel identifiers',
      keywords: ['employee', 'employer', 'human resources', 'pay slip', 'payroll', 'designation', 'department', 'कर्मचारी', 'नियोक्ता', 'वेतन', 'पगार', 'विभाग', 'पदनाम'],
      rules: [
        valueRule('EMPLOYEE_ID', '(?:employee|emp|staff|कर्मचारी)\\s*(?:id|code|no\\.?|number|क्रमांक)?\\s*[:#-]?\\s*([A-Z0-9/-]{2,})'),
        valueRule('PERSON', '(?:employee\\s*name|name\\s*of\\s*employee|कर्मचाऱ्याचे\\s*नाव)\\s*[:：-]\\s*([\\p{L}\\p{M}]+(?:\\s+(?!(?:employee|department|designation|salary|dob|विभाग|पदनाम|वेतन)\\b)[\\p{L}\\p{M}]+){0,3})'),
      ],
    },
    government: {
      label: 'Government / identity',
      hint: 'Aadhaar, PAN, passport, voter and licence details',
      keywords: ['aadhaar', 'pan card', 'passport', 'voter', 'government', 'licence', 'license', 'आधार', 'पासपोर्ट', 'मतदाता', 'मतदार', 'शासन', 'सरकार', 'परवाना'],
      rules: [
        valueRule('ID', '(?:aadhaar|आधार)\\s*(?:no\\.?|number|क्रमांक)?\\s*[:#-]?\\s*(\\d{4}[ -]?\\d{4}[ -]?\\d{4})'),
        valueRule('ID', '(?:pan)\\s*(?:no\\.?|number)?\\s*[:#-]?\\s*([A-Z]{5}\\d{4}[A-Z])'),
        valueRule('ID', '(?:passport|voter|epic|licen[cs]e|पासपोर्ट|मतदार|मतदाता|परवाना)\\s*(?:id|no\\.?|number|क्रमांक)?\\s*[:#-]?\\s*([A-Z0-9/-]{4,})'),
      ],
    },
  };

  function occurrences(text, needle) {
    let count = 0; let index = 0;
    while ((index = text.indexOf(needle, index)) !== -1) { count += 1; index += needle.length; }
    return count;
  }

  function detect(text) {
    const haystack = String(text || '').toLocaleLowerCase('en-IN');
    const ranked = Object.entries(profiles).map(([id, profile]) => {
      const raw = profile.keywords.reduce((sum, keyword) => sum + Math.min(3, occurrences(haystack, keyword.toLocaleLowerCase('en-IN'))), 0);
      const score = Math.min(99, Math.round((raw / Math.max(4, profile.keywords.length * 0.38)) * 100));
      return { id, label: profile.label, score, raw };
    }).sort((a, b) => b.raw - a.raw || a.label.localeCompare(b.label));
    const suggested = ranked.filter((entry) => entry.raw >= 1 && entry.score >= 18).slice(0, 3).map((entry) => entry.id);
    return { ranked, suggested };
  }

  function ranges(text, activeDomains) {
    const found = [];
    for (const domainId of activeDomains || []) {
      const profile = profiles[domainId];
      if (!profile) continue;
      for (const rule of profile.rules) {
        rule.regex.lastIndex = 0; let match;
        while ((match = rule.regex.exec(text))) {
          const value = match[rule.valueGroup] || match[0];
          const relative = match[0].lastIndexOf(value);
          const start = match.index + Math.max(0, relative);
          found.push({ start, end: start + value.length, type: rule.type, label: value, domainId });
          if (match[0].length === 0) rule.regex.lastIndex += 1;
        }
      }
    }
    return found.sort((a, b) => a.start - b.start || b.end - a.end);
  }

  global.SecureRedactDomains = { profiles, detect, ranges };
})(window);
