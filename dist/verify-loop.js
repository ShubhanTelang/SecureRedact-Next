/* SecureRedact VerifyLoop — contextual risk analysis and independent output verification. */
(function () {
  const directTypes = new Set(['EMAIL', 'PHONE', 'ID', 'DATE', 'PERSON', 'ADDRESS', 'ACCOUNT']);
  const vocab = {
    AGE: /^(?:age|aged|वय|उम्र|वर्षीय|साल)$/iu,
    GENDER: /^(?:male|female|man|woman|boy|girl|पुरुष|महिला|स्त्री|मुलगा|मुलगी|लड़का|लड़की)$/iu,
    OCCUPATION: /^(?:doctor|physician|nurse|teacher|professor|engineer|lawyer|advocate|manager|director|officer|student|डॉक्टर|शिक्षक|प्राध्यापक|अभियंता|वकील|अधिकारी|विद्यार्थी)$/iu,
    RELATION: /^(?:father|mother|husband|wife|son|daughter|guardian|वडील|आई|पती|पत्नी|मुलगा|मुलगी|पिता|माता|अभिभावक)$/iu,
    LOCATION: /^(?:village|district|taluka|city|hospital|school|college|गाव|जिल्हा|तालुका|शहर|रुग्णालय|शाळा|महाविद्यालय|गाँव|ज़िला|अस्पताल)$/iu,
  };
  const safeNormalize = (value) => String(value || '').normalize('NFKC').toLocaleLowerCase('en-IN').replace(/\s+/g, ' ').trim();

  function analyse(tokens) {
    const candidates = []; const categories = new Map(); const lowConfidence = [];
    tokens.forEach((token, index) => {
      if (token.applied) return;
      for (const [category, regex] of Object.entries(vocab)) {
        if (regex.test(token.label)) {
          candidates.push({ token, category, index });
          categories.set(category, (categories.get(category) || 0) + 1);
          break;
        }
      }
      if (token.confidence != null && token.confidence < 60 && /[\p{L}\p{N}]/u.test(token.label) && token.label.length >= 2) lowConfidence.push(token);
    });
    const contextualCombination = categories.size >= 2;
    const suggested = contextualCombination ? candidates.map((item) => ({ token: item.token, type: 'CONTEXT', reason: item.category })) : [];
    lowConfidence.slice(0, 12).forEach((token) => suggested.push({ token, type: 'OCR_RISK', reason: 'LOW_OCR_CONFIDENCE' }));
    const unresolvedDirect = tokens.filter((token) => directTypes.has(token.type) && !token.selected && !token.applied).length;
    const risk = Math.min(100, unresolvedDirect * 24 + Math.max(0, categories.size - 1) * 13 + lowConfidence.length * 4);
    const details = [];
    if (categories.size) details.push(`${categories.size} contextual identifier categor${categories.size === 1 ? 'y' : 'ies'}`);
    if (lowConfidence.length) details.push(`${lowConfidence.length} low-confidence OCR region${lowConfidence.length === 1 ? '' : 's'}`);
    if (!details.length) details.push('No contextual combination detected');
    return { risk, suggested, categories: Object.fromEntries(categories), lowConfidenceCount: lowConfidence.length, message: details.join(' · ') };
  }

  async function visualCoverage(pdf, pageIndex, pageState, regions) {
    if (!regions.length) return { checked: 0, failed: 0 };
    const page = await pdf.getPage(pageIndex + 1);
    const base = page.getViewport({ scale: 1 }); const scale = pageState.viewport.width / base.width; const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext('2d', { willReadFrequently: true }); await page.render({ canvasContext: context, viewport }).promise;
    let failed = 0;
    for (const region of regions) {
      const x = Math.max(0, Math.floor(region.x)), y = Math.max(0, Math.floor(region.y));
      const width = Math.max(1, Math.min(canvas.width - x, Math.ceil(region.w))); const height = Math.max(1, Math.min(canvas.height - y, Math.ceil(region.h)));
      const data = context.getImageData(x, y, width, height).data; let dark = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] < 45 && data[i + 1] < 45 && data[i + 2] < 45 && data[i + 3] > 220) dark += 1;
      if (dark / Math.max(1, data.length / 4) < 0.72) failed += 1;
    }
    page.cleanup(); return { checked: regions.length, failed };
  }

  async function verify(bytes, pages, tokens, detectRanges) {
    const pdf = await pdfjsLib.getDocument({ data: bytes.slice().buffer }).promise;
    const protectedTokens = tokens.filter((token) => token.selected || token.applied); const pageTexts = []; let annotationCount = 0; let coverageChecked = 0; let coverageFailed = 0;
    for (let index = 0; index < pdf.numPages; index += 1) {
      const page = await pdf.getPage(index + 1); const content = await page.getTextContent(); const text = content.items.map((item) => item.str || '').join(' '); pageTexts.push(text);
      annotationCount += (await page.getAnnotations()).filter((annotation) => /redact|square|free.?text/i.test(annotation.subtype || '')).length;
      const regions = protectedTokens.filter((token) => token.page === pages[index]); const coverage = await visualCoverage(pdf, index, pages[index], regions);
      coverageChecked += coverage.checked; coverageFailed += coverage.failed;
    }
    const joinedText = pageTexts.join('\n'); const normalizedOutput = safeNormalize(joinedText); const recovered = [];
    protectedTokens.forEach((token) => {
      const label = safeNormalize(token.label); if (label.length >= 3 && label !== 'manual area' && normalizedOutput.includes(label)) recovered.push(token.label);
    });
    const residualRanges = detectRanges(joinedText); const residualTypes = [...new Set(residualRanges.map((item) => item.type))];
    const metadata = await pdf.getMetadata().catch(() => ({ info: {} }));
    const sensitiveMetadata = ['Author', 'Subject', 'Keywords'].filter((key) => {
      const value = String(metadata?.info?.[key] || '').trim(); return value.length > 0 && !/SecureRedact|Redacted document/i.test(value);
    });
    const unsearchablePages = pageTexts.filter(text => !text.trim()).length;
    const failures = unsearchablePages + recovered.length + coverageFailed + annotationCount + sensitiveMetadata.length + residualRanges.length;
    const penalty = Math.min(100, unsearchablePages * 10 + recovered.length * 30 + coverageFailed * 25 + annotationCount * 20 + sensitiveMetadata.length * 10 + residualRanges.length * 12);
    const score = Math.max(0, 100 - penalty); const passed = failures === 0;
    const digest = await crypto.subtle.digest('SHA-256', bytes); const hash = [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, '0')).join('');
    return {
      passed, score, hash, pageCount: pdf.numPages, protectedCount: protectedTokens.length,
      unsearchablePages, recoveredCount: recovered.length, coverageChecked, coverageFailed, annotationCount,
      residualCount: residualRanges.length, residualTypes, residualLabels: residualRanges.map((item) => item.label), sensitiveMetadata,
      checks: [
        { label: 'Text-extraction coverage', passed: unsearchablePages === 0, detail: unsearchablePages ? `${unsearchablePages} image-only/empty page(s): human inspection needed` : 'Every page has extractable text; inspect images separately' },
        { label: 'Selected-text extraction test', passed: recovered.length === 0, detail: recovered.length ? `${recovered.length} possible recovery match(es)` : 'No selected text recovered by PDF text extraction' },
        { label: 'Visual redaction coverage', passed: coverageFailed === 0, detail: `${coverageChecked - coverageFailed}/${coverageChecked} regions securely covered` },
        { label: 'Residual PII scan', passed: residualRanges.length === 0, detail: residualRanges.length ? `${residualRanges.length} possible identifier(s): ${residualTypes.join(', ')}` : 'No remaining pattern-based PII detected' },
        { label: 'Annotation-layer inspection', passed: annotationCount === 0, detail: annotationCount ? `${annotationCount} suspicious annotation(s)` : 'No removable redaction annotations' },
        { label: 'Sensitive metadata inspection', passed: sensitiveMetadata.length === 0, detail: sensitiveMetadata.length ? `Review: ${sensitiveMetadata.join(', ')}` : 'No author, subject or keyword leakage' },
      ],
    };
  }

  async function certificate(audit) {
    const pdf = await PDFLib.PDFDocument.create(); const page = pdf.addPage([595, 842]); const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica); const bold = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const draw = (text, x, y, size = 10, useBold = false, color = PDFLib.rgb(0.12, 0.17, 0.27)) => page.drawText(String(text), { x, y, size, font: useBold ? bold : font, color });
    draw('SecureRedact VerifyLoop', 48, 780, 22, true, PDFLib.rgb(0.08, 0.24, 0.49)); draw('Automated Post-Redaction Review Report', 48, 752, 14, true);
    draw(audit.passed ? 'STATUS: AUTOMATED CHECKS PASSED - HUMAN REVIEW REQUIRED' : 'STATUS: REVIEW REQUIRED', 48, 712, 12, true, audit.passed ? PDFLib.rgb(0.05, 0.48, 0.32) : PDFLib.rgb(0.75, 0.2, 0.24));
    draw(`Safety score: ${audit.score}/100`, 48, 684, 11, true); draw(`Pages checked: ${audit.pageCount}`, 48, 665); draw(`Protected regions: ${audit.protectedCount}`, 48, 648); draw(`Generated: ${new Date().toISOString()}`, 48, 631);
    let y = 592; draw('Independent checks', 48, y, 13, true); y -= 25;
    audit.checks.forEach((check) => { draw(`${check.passed ? 'PASS' : 'REVIEW'}  ${check.label}`, 56, y, 10, true, check.passed ? PDFLib.rgb(0.05, 0.48, 0.32) : PDFLib.rgb(0.75, 0.2, 0.24)); y -= 16; draw(check.detail.slice(0, 88), 76, y, 9); y -= 24; });
    draw('SHA-256 document fingerprint', 48, y, 10, true); y -= 16; draw(audit.hash.slice(0, 64), 48, y, 8); y -= 12; draw(audit.hash.slice(64), 48, y, 8);
    draw('This automated certificate supplements, but does not replace, final human inspection.', 48, 62, 8);
    return pdf.save({ useObjectStreams: true });
  }

  window.SecureRedactVerifyLoop = { analyse, verify, certificate };
})();
