/* SecureRedact — multilingual, browser-only document redaction. */
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const $ = (id) => document.getElementById(id);
const state = { file: null, pdf: null, pdfSourceBytes: null, pages: [], tokens: [], groups: new Map(), manualQueries: new Map(), activeDomains: new Set(), domainAnalysis: null, output: null, outputBlob: null, outputName: '', drawMode: false, ocrUsed: false, audit: null, enhancementNotes: [] };
const colors = { EMAIL: '#7b61d1', PHONE: '#2a8bc2', ID: '#dd7b35', DATE: '#45a078', PERSON: '#d64d68', ADDRESS: '#8e6f4d', ACCOUNT: '#5664c5', CASE_ID: '#a94d68', VEHICLE: '#087f8c', PATIENT_ID: '#bd4b78', INSURANCE: '#6e59a9', BANK_ID: '#425eb5', UPI_ID: '#6b56c5', TRANSACTION_ID: '#456e9b', STUDENT_ID: '#2d8b6f', EMPLOYEE_ID: '#8b5f2d', CONTEXT: '#a85ca9', OCR_RISK: '#b66724', OTHER: '#64748b' };
const patterns = [
  ['EMAIL', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu],
  ['PHONE', /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/gu],
  ['ID', /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/gu],
  ['ID', /\b[A-Z]{5}\d{4}[A-Z]\b/gu],
  ['ID', /\b[A-Z]{2,4}[\s-]?\d{6,12}\b/gu],
  ['ACCOUNT', /\b(?:a\/?c|account|acct)\s*(?:no\.?|number)?\s*[:#-]?\s*\d{6,18}\b/giu],
  ['ACCOUNT', /(?:खाते?|खाता|खात्याचा|अकाउंट)\s*(?:क्रमांक|नंबर|क्र\.?|संख्या)?\s*[:：-]?\s*\d{6,18}/gu],
  ['DATE', /\b(?:0?[1-9]|[12]\d|3[01])[\/.\-](?:0?[1-9]|1[0-2])[\/.\-](?:19|20)?\d{2}\b/gu],
  ['ADDRESS', /\b(?:flat|room|house|plot)\s*(?:no\.?\s*)?[A-Z0-9/-]+(?:\s*,?\s*[\p{L}\p{M}-]+){1,8}/giu],
  ['ADDRESS', /(?:पत्ता|पता|राहणार|निवास)\s*[:：-]?\s*[\p{L}\p{M}\d\s,./-]{6,80}/gu],
];

const devanagariDigits = '०१२३४५६७८९';
const normalizeDigits = (text) => text.replace(/[०-९]/g, (d) => String(devanagariDigits.indexOf(d)));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const formatBytes = (n) => n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const entityTokenPattern = /(?:https?:\/\/|www\.)[^\s<>()]+(?<![.,;:!?])|[\p{L}\p{M}\p{N}._%+-]+@[\p{L}\p{M}\p{N}.-]+\.[\p{L}\p{M}]{2,}|(?:\+?\d[\d ()-]{6,}\d)|\d+(?:[.,:/-]\d+)+|[\p{L}\p{M}]{2,8}[-/]\d{3,}(?:[-/]\d+)*/giu;
const basicTokenPattern = /[\p{L}\p{M}\p{N}]+(?:[’'-][\p{L}\p{M}\p{N}]+)*|[^\s]/gu;
function segmentsOf(text) {
  const segments = []; let cursor = 0; entityTokenPattern.lastIndex = 0; let entity;
  const addBasic = (slice, offset) => [...slice.matchAll(basicTokenPattern)].forEach((match) => segments.push({ text: match[0], index: offset + match.index }));
  while ((entity = entityTokenPattern.exec(text))) {
    addBasic(text.slice(cursor, entity.index), cursor);
    segments.push({ text: entity[0], index: entity.index, entity: true }); cursor = entity.index + entity[0].length;
  }
  addBasic(text.slice(cursor), cursor); return segments;
}
const measureContext = document.createElement('canvas').getContext('2d');
function relativeBox(text, index, length, fontSize, fontFamily = '"Nirmala UI", Arial, sans-serif') {
  measureContext.font = `${Math.max(8, fontSize)}px ${fontFamily}`;
  const total = Math.max(1, measureContext.measureText(text).width);
  return {
    start: measureContext.measureText(text.slice(0, index)).width / total,
    width: measureContext.measureText(text.slice(index, index + length)).width / total,
  };
}

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(el._timer); el._timer = setTimeout(() => el.classList.remove('show'), 3000);
}
function setStep(number) {
  document.querySelectorAll('.step').forEach((el, index) => {
    el.classList.toggle('active', index + 1 === number); el.classList.toggle('done', index + 1 < number);
  });
}
function setLoading(message, visible = true) {
  $('loadingMessage').textContent = message; $('loadingState').classList.toggle('hidden', !visible);
}
function updateOcr(progress, message) {
  state.ocrUsed = true; $('ocrCard').classList.remove('hidden');
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));
  $('ocrPercent').textContent = `${percent}%`; $('ocrBar').style.width = `${percent}%`;
  $('ocrMessage').textContent = message || 'Recognising English, Hindi and Marathi text…';
}
function reset() {
  if (state.output) URL.revokeObjectURL(state.output);
  Object.assign(state, { file: null, pdf: null, pdfSourceBytes: null, pages: [], tokens: [], groups: new Map(), manualQueries: new Map(), activeDomains: new Set(), domainAnalysis: null, output: null, outputBlob: null, outputName: '', drawMode: false, ocrUsed: false, audit: null, enhancementNotes: [] });
  $('fileInput').value = ''; $('pages').innerHTML = ''; $('ocrCard').classList.add('hidden');
  $('ocrPercent').textContent = '0%'; $('ocrBar').style.width = '0%';
  $('qualityCard').classList.add('hidden'); $('qualityMessage').textContent = 'Checking resolution and contrast…';
  $('domainList').innerHTML = ''; $('domainBadge').textContent = 'ANALYSING'; $('domainMessage').textContent = 'Domain suggestions appear after text recognition.';
  $('manualTerms').innerHTML = ''; $('manualTerm').value = ''; $('matchCase').checked = false;
  $('drawMode').classList.remove('active'); $('drawMode').textContent = '＋ Draw a redaction box';
  $('reviewPanel').classList.add('hidden'); $('exportPanel').classList.add('hidden');
  $('riskScore').textContent = '—'; $('riskBar').style.width = '0%'; $('riskMessage').textContent = 'Contextual identifiers and OCR uncertainty will be assessed locally.';
  $('verifyChecks').innerHTML = ''; $('auditButton').disabled = true;
  $('uploadPanel').classList.remove('hidden'); setStep(1);
}

function rangesForText(originalText) {
  const text = normalizeDigits(originalText); const found = [];
  for (const [type, regex] of patterns) {
    regex.lastIndex = 0; let match;
    while ((match = regex.exec(text))) found.push({ start: match.index, end: match.index + match[0].length, type, label: originalText.slice(match.index, match.index + match[0].length) });
  }
  const people = [
    /\b(?:Mr|Mrs|Ms|Dr|Prof)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/gu,
    /(?:श्री|श्रीमती|कु\.?|सौ\.?|डॉ\.?|प्रा\.?)\s+[\p{Script=Devanagari}\p{M}]+(?:\s+[\p{Script=Devanagari}\p{M}]+){0,3}/gu,
  ];
  for (const regex of people) { let match; while ((match = regex.exec(originalText))) found.push({ start: match.index, end: match.index + match[0].length, type: 'PERSON', label: match[0] }); }
  return found;
}
function typeAt(start, end, ranges) { return ranges.find((range) => start < range.end && end > range.start); }
function tokenKey(type, label) { return `${type}:${label.toLocaleLowerCase('en-IN')}`; }
function addToken(token) {
  state.tokens.push(token);
  if (token.selected) {
    const key = tokenKey(token.type, token.label);
    if (!state.groups.has(key)) state.groups.set(key, { key, type: token.type, label: token.label, selected: true });
  }
}

async function loadFile(file) {
  if (!file) return;
  if (!window.pdfjsLib || !window.PDFLib) return toast('Document libraries could not load. Check your internet connection and reload. The AI Privacy Gateway works without these libraries.');
  if (file.size > 25 * 1024 * 1024) return toast('Please choose a file smaller than 25 MB.');
  const supported = /pdf|text|image|wordprocessingml/.test(file.type) || /\.(pdf|txt|docx|png|jpe?g|webp|bmp)$/i.test(file.name);
  if (!supported) return toast('Please choose a PDF, DOCX, TXT, PNG, JPG, WEBP or BMP file.');
  reset(); state.file = file; $('uploadPanel').classList.add('hidden'); $('reviewPanel').classList.remove('hidden');
  $('fileName').textContent = file.name; $('fileMeta').textContent = `${formatBytes(file.size)} · processing locally`;
  document.querySelector('.file-icon').textContent = (file.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 4);
  setLoading('Opening document…');
  try {
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') await loadPdf(file);
    else if (/\.docx$/i.test(file.name) || file.type.includes('wordprocessingml')) await loadDocx(file);
    else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) await loadImage(file);
    else await loadText(file);
    analyseAndRenderDomains(); applyDomainSelections(); applyNoveltyAnalysis(); rebuildGroups(); renderEntityList(); renderManualTerms(); updateSummary(); setStep(2);
    if (state.ocrUsed) $('ocrMessage').textContent = 'OCR complete. Review highlighted items and handwriting carefully.';
  } catch (error) {
    console.error(error); toast('The document could not be processed. It may be encrypted, damaged, or unsupported.'); reset();
  } finally { setLoading('', false); }
}

function createPageCanvas(width, height, pixelRatio = 1) {
  const wrapper = document.createElement('article'); wrapper.className = 'pdf-page';
  wrapper.style.width = `${width}px`; wrapper.style.height = `${height}px`;
  const canvas = document.createElement('canvas'); canvas.width = Math.round(width * pixelRatio); canvas.height = Math.round(height * pixelRatio);
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  const layer = document.createElement('div'); layer.className = 'word-layer';
  wrapper.append(canvas, layer); $('pages').appendChild(wrapper);
  const pageState = { pageNo: state.pages.length + 1, viewport: { width, height }, canvas, wrapper, layer, tokens: [], text: '' };
  state.pages.push(pageState); enableBoxDrawing(pageState); return pageState;
}

async function loadPdf(file) {
  state.pdfSourceBytes = await file.arrayBuffer();
  state.pdf = await pdfjsLib.getDocument({ data: state.pdfSourceBytes.slice(0) }).promise;
  for (let pageNumber = 1; pageNumber <= state.pdf.numPages; pageNumber++) {
    setLoading(`Rendering PDF page ${pageNumber} of ${state.pdf.numPages}…`);
    const page = await state.pdf.getPage(pageNumber); const hasText = await renderPdfPage(page);
    if (!hasText) await runOcr(state.pages[state.pages.length - 1], `OCR page ${pageNumber} of ${state.pdf.numPages}`);
  }
}
async function renderPdfPage(page) {
  const base = page.getViewport({ scale: 1 }); const maxWidth = Math.min(900, Math.max(560, window.innerWidth - 440));
  const scale = Math.max(1, Math.min(1.7, maxWidth / base.width)); const viewport = page.getViewport({ scale });
  const dpr = Math.min(2, window.devicePixelRatio || 1); const pageState = createPageCanvas(viewport.width, viewport.height, dpr);
  pageState.page = page; pageState.pdfViewport = viewport; const context = pageState.canvas.getContext('2d');
  await page.render({ canvasContext: context, viewport, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
  const content = await page.getTextContent();
  const meaningful = content.items.reduce((sum, item) => sum + (item.str || '').trim().length, 0) > 15;
  if (meaningful) addPdfTextTokens(pageState, content, viewport, scale);
  return meaningful;
}
function addPdfTextTokens(pageState, content, viewport, scale) {
  const fullText = content.items.map((item) => item.str).join(' '); pageState.text = fullText; const ranges = rangesForText(fullText); let cursor = 0;
  for (const item of content.items) {
    const text = item.str || ''; const itemStart = cursor; cursor += text.length + 1; if (!text.trim()) continue;
    const transform = pdfjsLib.Util.transform(viewport.transform, item.transform);
    const height = Math.max(8, Math.hypot(transform[2], transform[3])); const width = Math.max(2, item.width * scale);
    const family = content.styles?.[item.fontName]?.fontFamily || '"Nirmala UI", Arial, sans-serif';
    for (const segment of segmentsOf(text)) {
      const hit = typeAt(itemStart + segment.index, itemStart + segment.index + segment.text.length, ranges);
      const relative = relativeBox(text, segment.index, segment.text.length, height, family);
      registerToken({ page: pageState, x: transform[4] + width * relative.start, y: transform[5] - height, w: Math.max(1, width * relative.width), h: height * 1.14, label: segment.text, type: hit?.type || 'OTHER', selected: Boolean(hit), baseSuggested: Boolean(hit), source: hit ? 'auto' : 'manual', textStart: itemStart + segment.index, textEnd: itemStart + segment.index + segment.text.length });
    }
  }
}

function percentile(histogram, total, ratio) {
  let seen = 0; const target = total * ratio;
  for (let value = 0; value < 256; value += 1) { seen += histogram[value]; if (seen >= target) return value; }
  return 255;
}
function enhanceDocumentCanvas(source, allowUpscale = true) {
  const longEdge = Math.max(source.width, source.height); const targetLongEdge = 2600;
  let scale = allowUpscale && longEdge < 1800 ? Math.min(3, targetLongEdge / Math.max(1, longEdge)) : 1;
  const maxPixels = 10000000; const projected = source.width * source.height * scale * scale;
  if (projected > maxPixels) scale *= Math.sqrt(maxPixels / projected);
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(source.width * scale)); canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true }); context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height); const data = image.data; const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) histogram[Math.round(data[i] * .299 + data[i + 1] * .587 + data[i + 2] * .114)] += 1;
  const pixels = data.length / 4; const low = percentile(histogram, pixels, .015); const high = percentile(histogram, pixels, .985); const span = Math.max(45, high - low);
  const normalize = span < 210 || scale > 1.01;
  if (normalize) {
    for (let i = 0; i < data.length; i += 4) {
      const lum = data[i] * .299 + data[i + 1] * .587 + data[i + 2] * .114;
      const mapped = Math.max(0, Math.min(255, ((lum - low) * 255) / span));
      const sharpened = Math.max(0, Math.min(255, (mapped - 128) * 1.08 + 128));
      const inkPreserving = lum < 190 ? sharpened * .88 : sharpened;
      data[i] = data[i + 1] = data[i + 2] = inkPreserving;
    }
    context.putImageData(image, 0, 0);
  }
  return { canvas, scale, normalized: normalize, low, high };
}
function showEnhancement(message, enhanced = true) {
  $('qualityCard').classList.remove('hidden'); $('qualityBadge').textContent = enhanced ? 'ENHANCED' : 'READY'; $('qualityMessage').textContent = message;
}
async function loadImage(file) {
  setLoading('Checking image resolution and contrast…'); const bitmap = await createImageBitmap(file);
  const enhanced = enhanceDocumentCanvas(bitmap, true); const displayWidth = Math.min(1000, enhanced.canvas.width); const displayScale = displayWidth / enhanced.canvas.width; const displayHeight = enhanced.canvas.height * displayScale;
  const pageState = createPageCanvas(displayWidth, displayHeight, enhanced.canvas.width / displayWidth);
  pageState.canvas.getContext('2d').drawImage(enhanced.canvas, 0, 0, pageState.canvas.width, pageState.canvas.height);
  const wasUpscaled = enhanced.scale > 1.01;
  const note = wasUpscaled
    ? `Enhanced ${bitmap.width} × ${bitmap.height} to ${enhanced.canvas.width} × ${enhanced.canvas.height}; resolution and document contrast were improved before OCR.`
    : `${bitmap.width} × ${bitmap.height} resolution retained${enhanced.normalized ? '; document contrast was normalized before OCR.' : '.'}`;
  state.enhancementNotes.push(note); showEnhancement(note, wasUpscaled || enhanced.normalized);
  bitmap.close(); await runOcr(pageState, 'OCR image', pageState.canvas);
}
async function loadDocx(file) {
  setLoading('Reading Word document…'); const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  if (!result.value.trim()) throw new Error('No readable Word document text');
  await renderTextDocument(result.value); toast('Word content was converted to secure PDF pages for redaction.');
}
async function loadText(file) { await renderTextDocument(await file.text()); }
async function renderTextDocument(text) {
  setLoading('Preparing document pages…'); const width = 850, height = 1120, padding = 68, lineHeight = 30;
  const measure = document.createElement('canvas').getContext('2d'); measure.font = '19px "Nirmala UI", Mangal, sans-serif';
  const lines = [];
  for (const paragraph of text.replace(/\r/g, '').split('\n')) {
    if (!paragraph) { lines.push(''); continue; }
    let line = '';
    for (const word of paragraph.split(/(\s+)/u)) {
      if (measure.measureText(line + word).width > width - padding * 2 && line.trim()) { lines.push(line.trimEnd()); line = word.trimStart(); } else line += word;
    }
    lines.push(line);
  }
  const perPage = Math.floor((height - padding * 2) / lineHeight);
  for (let start = 0; start < lines.length; start += perPage) {
    const pageLines = lines.slice(start, start + perPage); const pageState = createPageCanvas(width, height, 2);
    const context = pageState.canvas.getContext('2d'); context.scale(2, 2);
    context.fillStyle = '#fff'; context.fillRect(0, 0, width, height); context.fillStyle = '#172033';
    context.font = '19px "Nirmala UI", Mangal, sans-serif'; context.textBaseline = 'top';
    pageState.text = pageLines.join('\n'); const ranges = rangesForText(pageState.text); let cursor = 0;
    pageLines.forEach((line, row) => {
      const y = padding + row * lineHeight; context.fillText(line, padding, y);
      for (const segment of segmentsOf(line)) {
        const hit = typeAt(cursor + segment.index, cursor + segment.index + segment.text.length, ranges);
        const x = padding + context.measureText(line.slice(0, segment.index)).width;
        registerToken({ page: pageState, x, y, w: Math.max(1, context.measureText(segment.text).width), h: 25, label: segment.text, type: hit?.type || 'OTHER', selected: Boolean(hit), baseSuggested: Boolean(hit), source: hit ? 'auto' : 'manual', textStart: cursor + segment.index, textEnd: cursor + segment.index + segment.text.length });
      }
      cursor += line.length + 1;
    });
  }
}

function ocrSegmentBox(word, segment, labelText) {
  const symbols = Array.isArray(word.symbols) ? word.symbols : [];
  if (symbols.length) {
    let cursor = 0; const selected = [];
    for (const symbol of symbols) {
      const text = symbol.text || ''; const start = cursor; const end = cursor + text.length; cursor = end;
      if (start < segment.index + segment.text.length && end > segment.index && symbol.bbox) selected.push(symbol.bbox);
    }
    if (selected.length) return { x0: Math.min(...selected.map((box) => box.x0)), y0: Math.min(...selected.map((box) => box.y0)), x1: Math.max(...selected.map((box) => box.x1)), y1: Math.max(...selected.map((box) => box.y1)) };
  }
  const box = word.bbox; const relative = relativeBox(labelText, segment.index, segment.text.length, box.y1 - box.y0);
  return { x0: box.x0 + (box.x1 - box.x0) * relative.start, y0: box.y0, x1: box.x0 + (box.x1 - box.x0) * (relative.start + relative.width), y1: box.y1 };
}
async function runOcr(pageState, label, sourceCanvas = null) {
  setLoading(`${label}: loading multilingual OCR…`);
  let ocrSource = sourceCanvas;
  if (!ocrSource) {
    const enhanced = enhanceDocumentCanvas(pageState.canvas, true); ocrSource = enhanced.canvas;
    const note = enhanced.scale > 1.01 ? `Scanned page ${pageState.pageNo} was enlarged to ${ocrSource.width} × ${ocrSource.height} and contrast-normalized for OCR.` : `Scanned page ${pageState.pageNo} contrast was prepared for OCR.`;
    state.enhancementNotes.push(note); showEnhancement(note, enhanced.scale > 1.01 || enhanced.normalized);
  }
  const result = await Tesseract.recognize(ocrSource, 'eng+hin+mar', {
    logger: (event) => {
      const progress = Number(event.progress || 0);
      updateOcr(progress, `${label}: ${String(event.status || 'recognising text').replace(/_/g, ' ')}`);
      if (progress) setLoading(`${label}: ${Math.round(progress * 100)}%`);
    },
  });
  const words = result.data.words || []; pageState.text = words.map((word) => (word.text || '').trim()).filter(Boolean).join(' '); const ranges = rangesForText(pageState.text);
  let cursor = 0; const scaleX = pageState.viewport.width / ocrSource.width; const scaleY = pageState.viewport.height / ocrSource.height;
  for (const word of words) {
    const labelText = (word.text || '').trim(); if (!labelText) continue; const wordStart = cursor; cursor += labelText.length + 1;
    for (const segment of segmentsOf(labelText)) {
      const start = wordStart + segment.index; const hit = typeAt(start, start + segment.text.length, ranges);
      const box = ocrSegmentBox(word, segment, labelText);
      registerToken({ page: pageState, x: box.x0 * scaleX, y: box.y0 * scaleY, w: Math.max(1, (box.x1 - box.x0) * scaleX), h: Math.max(8, (box.y1 - box.y0) * scaleY), label: segment.text, type: hit?.type || 'OTHER', selected: Boolean(hit), baseSuggested: Boolean(hit), source: hit ? 'auto' : 'manual', confidence: word.confidence, textStart: start, textEnd: start + segment.text.length });
    }
  }
  updateOcr(1, `${label} complete · ${words.length} word regions found`);
}

function registerToken(token) { token.order = token.page.tokens.length; token.baseType = token.type; token.page.tokens.push(token); addToken(token); token.page.layer.appendChild(makeWord(token)); }
function setTokenVisual(token) {
  if (!token.el) return;
  token.el.className = `word ${token.source}${token.selected ? ' selected' : ''}${token.riskSuggested ? ' risk-suggested' : ''}${token.applied ? ' finalized' : ''}`;
}
function makeWord(token) {
  const button = document.createElement('button'); button.className = `word ${token.source}${token.selected ? ' selected' : ''}`;
  const inset = token.manualArea ? 0 : Math.min(.35, token.w * .05);
  Object.assign(button.style, { left: `${token.x + inset}px`, top: `${token.y}px`, width: `${Math.max(1, token.w - inset * 2)}px`, height: `${token.h}px` });
  button.title = `${token.selected ? 'Remove' : 'Add'} “${token.label}”${token.confidence != null ? ` · OCR ${Math.round(token.confidence)}%` : ''}`;
  token.el = button;
  button.addEventListener('click', (event) => {
    if (state.drawMode) return event.preventDefault();
    if (token.applied) return toast('This region is already permanently redacted.');
    token.selected = !token.selected; token.source = 'manual'; token.manualTouched = true; setTokenVisual(token);
    rebuildGroups(); renderEntityList(); updateSummary();
  });
  return button;
}
function enableBoxDrawing(pageState) {
  let start = null, draft = null;
  pageState.layer.addEventListener('pointerdown', (event) => {
    if (!state.drawMode || event.target !== pageState.layer) return;
    const rect = pageState.layer.getBoundingClientRect(); start = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    draft = document.createElement('div'); draft.className = 'draw-draft'; pageState.layer.appendChild(draft); pageState.layer.setPointerCapture(event.pointerId);
  });
  pageState.layer.addEventListener('pointermove', (event) => {
    if (!start || !draft) return; const rect = pageState.layer.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    Object.assign(draft.style, { left: `${Math.min(x, start.x)}px`, top: `${Math.min(y, start.y)}px`, width: `${Math.abs(x - start.x)}px`, height: `${Math.abs(y - start.y)}px` });
  });
  pageState.layer.addEventListener('pointerup', (event) => {
    if (!start || !draft) return; const rect = pageState.layer.getBoundingClientRect(); const end = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    draft.remove(); draft = null;
    const token = { page: pageState, x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), w: Math.abs(end.x - start.x), h: Math.abs(end.y - start.y), label: 'Manual area', type: 'OTHER', selected: true, source: 'manual', manualArea: true, manualTouched: true };
    start = null; if (token.w < 5 || token.h < 5) return;
    registerToken(token); rebuildGroups(); renderEntityList(); updateSummary();
  });
}
function rebuildGroups() {
  state.groups = new Map();
  state.tokens.filter((token) => token.selected).forEach((token) => {
    const key = tokenKey(token.type, token.label);
    if (!state.groups.has(key)) state.groups.set(key, { key, type: token.type, label: token.label, selected: true });
  });
}
function syncManualGroup(token) {
  const key = tokenKey(token.type, token.label);
  if (token.selected && !state.groups.has(key)) state.groups.set(key, { key, type: token.type, label: token.label, selected: true });
  if (!token.selected && !state.tokens.some((item) => item.selected && tokenKey(item.type, item.label) === key)) state.groups.delete(key);
}
function renderEntityList() {
  const list = $('entityList'); list.innerHTML = ''; const groups = [...state.groups.values()]; $('detectedCount').textContent = groups.length;
  if (!groups.length) { list.innerHTML = '<p class="muted">No automatic matches. Click recognised words or draw a box over any sensitive area.</p>'; return; }
  for (const group of groups) {
    const item = document.createElement('label'); item.className = `entity-item${group.selected ? '' : ' off'}`;
    item.innerHTML = `<i class="entity-color" style="background:${colors[group.type] || colors.OTHER}"></i><div><strong></strong><span>${group.type}</span></div><input type="checkbox" ${group.selected ? 'checked' : ''}>`;
    item.querySelector('strong').textContent = group.label;
    item.querySelector('input').addEventListener('change', (event) => {
      group.selected = event.target.checked;
      state.tokens.filter((token) => tokenKey(token.type, token.label) === group.key).forEach((token) => { token.selected = group.selected; token.manualTouched = true; setTokenVisual(token); });
      item.classList.toggle('off', !group.selected); updateSummary();
    });
    list.appendChild(item);
  }
}
function documentText() { return state.pages.map((page) => page.text || page.tokens.map((token) => token.label).join(' ')).join('\n\n'); }
function analyseAndRenderDomains() {
  state.domainAnalysis = window.SecureRedactDomains.detect(documentText());
  state.activeDomains = new Set(state.domainAnalysis.suggested);
  renderDomainList();
}
function renderDomainList() {
  const list = $('domainList'); list.innerHTML = ''; const suggested = new Set(state.domainAnalysis?.suggested || []);
  const ranked = new Map((state.domainAnalysis?.ranked || []).map((entry) => [entry.id, entry]));
  Object.entries(window.SecureRedactDomains.profiles).forEach(([id, profile]) => {
    const row = document.createElement('label'); const isSuggested = suggested.has(id); const isChecked = state.activeDomains.has(id); const score = ranked.get(id)?.score || 0;
    row.className = `domain-option${isSuggested ? ' suggested' : ''}`;
    row.innerHTML = `<input type="checkbox" ${isChecked ? 'checked' : ''}><span><strong></strong><small></small></span><em>${isSuggested ? `Suggested ${score}%` : 'Optional'}</em>`;
    row.querySelector('strong').textContent = profile.label; row.querySelector('small').textContent = profile.hint;
    row.querySelector('input').addEventListener('change', (event) => {
      if (event.target.checked) state.activeDomains.add(id); else state.activeDomains.delete(id);
      applyDomainSelections(); rebuildGroups(); renderEntityList(); updateSummary(); updateDomainStatus();
    });
    list.appendChild(row);
  });
  updateDomainStatus();
}
function updateDomainStatus() {
  const count = state.activeDomains.size; $('domainBadge').textContent = count ? `${count} ACTIVE` : 'NONE';
  if (!state.domainAnalysis?.suggested.length) $('domainMessage').textContent = 'No strong domain signal was found. Choose any relevant vocabularies manually.';
  else {
    const labels = state.domainAnalysis.suggested.map((id) => window.SecureRedactDomains.profiles[id].label);
    $('domainMessage').textContent = `Suggested from document content: ${labels.join(', ')}. You remain in control of every selection.`;
  }
}
function applyDomainSelections() {
  const pageRanges = new Map(state.pages.map((page) => [page, window.SecureRedactDomains.ranges(page.text || '', state.activeDomains)]));
  state.tokens.forEach((token) => {
    if (token.manualArea || token.applied) return;
    const matches = token.textStart == null ? [] : (pageRanges.get(token.page) || []).filter((range) => token.textStart < range.end && token.textEnd > range.start);
    if (matches.length) {
      token.domainSuggested = true; token.domainIds = [...new Set(matches.map((match) => match.domainId))];
      if (!token.manualTouched) { token.selected = true; token.source = 'auto'; token.type = matches[0].type; }
    } else if (token.domainSuggested) {
      token.domainSuggested = false; token.domainIds = [];
      if (!token.manualTouched && !token.baseSuggested && !token.riskSuggested) { token.selected = false; token.source = 'manual'; token.type = token.baseType || 'OTHER'; }
    }
    setTokenVisual(token);
  });
}
function applyNoveltyAnalysis() {
  const analysis = window.SecureRedactVerifyLoop.analyse(state.tokens);
  analysis.suggested.forEach(({ token, type }) => {
    if (token.applied || token.type !== 'OTHER') return;
    token.type = type; token.source = 'auto'; token.selected = true; token.riskSuggested = true;
    token.el.className = 'word auto selected risk-suggested';
    const key = tokenKey(token.type, token.label);
    if (!state.groups.has(key)) state.groups.set(key, { key, type: token.type, label: token.label, selected: true });
  });
  $('riskScore').textContent = `${analysis.risk}/100`;
  $('riskBar').style.width = `${analysis.risk}%`;
  $('riskCard').classList.toggle('elevated', analysis.risk >= 40);
  $('riskMessage').textContent = `${analysis.message}. Suggested regions are included for human review.`;
}
function updateSummary() {
  const count = state.tokens.filter((token) => token.selected).length;
  $('selectionSummary').textContent = count ? `${count} region${count === 1 ? '' : 's'} selected for permanent removal` : 'Click a word or draw a redaction box';
  $('redactButton').disabled = count === 0;
}
function comparable(text, matchCase) { return matchCase ? text.normalize('NFC') : text.normalize('NFC').toLocaleLowerCase('en-IN'); }
function exactSequenceStarts(labels, term, matchCase = false) {
  const query = segmentsOf(term).map((segment) => comparable(segment.text, matchCase)); if (!query.length) return [];
  const normalized = labels.map((label) => comparable(label, matchCase)); const starts = [];
  for (let start = 0; start <= normalized.length - query.length; start += 1) {
    if (query.every((value, offset) => normalized[start + offset] === value)) starts.push(start);
  }
  return starts;
}
function exactPhraseMatches(term, matchCase) {
  const matches = [];
  state.pages.forEach((page) => {
    const tokens = page.tokens.filter((token) => !token.manualArea).sort((a, b) => a.order - b.order);
    const queryLength = segmentsOf(term).length;
    exactSequenceStarts(tokens.map((token) => token.label), term, matchCase).forEach((start) => matches.push(tokens.slice(start, start + queryLength)));
  });
  return matches;
}
function renderManualTerms() {
  const container = $('manualTerms'); container.innerHTML = '';
  state.manualQueries.forEach((query, key) => {
    const chip = document.createElement('span'); chip.className = 'term-chip';
    chip.innerHTML = `<span></span><b>${query.occurrences} match${query.occurrences === 1 ? '' : 'es'}</b><button type="button" title="Remove this exact-match selection">×</button>`;
    chip.querySelector('span').textContent = query.term; chip.querySelector('button').addEventListener('click', () => removeManualQuery(key)); container.appendChild(chip);
  });
}
function removeManualQuery(key) {
  state.manualQueries.delete(key);
  state.tokens.forEach((token) => {
    token.manualQueryKeys?.delete(key);
    if (!token.manualQueryKeys?.size && !token.manualTouched && !token.baseSuggested && !token.domainSuggested && !token.riskSuggested && !token.applied) { token.selected = false; token.source = 'manual'; }
    setTokenVisual(token);
  });
  rebuildGroups(); renderEntityList(); renderManualTerms(); updateSummary();
}
function addManualTerm() {
  const term = $('manualTerm').value.trim(); if (!term) return; const matchCase = $('matchCase').checked; const matches = exactPhraseMatches(term, matchCase);
  if (!matches.length) return toast('No exact recognised match was found. Check spelling/case or use “Draw a redaction box”.');
  const key = `${matchCase ? 'case' : 'fold'}:${term.normalize('NFC')}`; const uniqueTokens = new Set(matches.flat());
  uniqueTokens.forEach((token) => { token.manualQueryKeys ||= new Set(); token.manualQueryKeys.add(key); token.selected = true; token.source = 'manual'; setTokenVisual(token); });
  state.manualQueries.set(key, { term, matchCase, occurrences: matches.length, regionCount: uniqueTokens.size });
  $('manualTerm').value = ''; rebuildGroups(); renderEntityList(); renderManualTerms(); updateSummary();
  toast(`${matches.length} exact occurrence${matches.length === 1 ? '' : 's'} selected (${uniqueTokens.size} token${uniqueTokens.size === 1 ? '' : 's'}).`);
}

async function exportPdf() {
  const selected = state.tokens.filter((token) => token.selected); if (!selected.length) return;
  $('redactButton').disabled = true; $('redactButton').textContent = 'Creating secure copy…'; $('auditButton').disabled = true;
  try {
    let bytes; const isSourcePdf = Boolean(state.pdfSourceBytes);
    if (isSourcePdf) {
      const redactPdf = await window.securePdfRedactorReady;
      bytes = await redactPdf(state.pdfSourceBytes, state.pages, state.tokens);
    } else {
      const output = await PDFLib.PDFDocument.create();
      output.setTitle('Redacted document'); output.setSubject('SecureRedact converted document'); output.setCreator('SecureRedact'); output.setProducer('SecureRedact'); output.setCreationDate(new Date());
      for (const pageState of state.pages) {
        const source = pageState.canvas; const clean = document.createElement('canvas'); clean.width = source.width; clean.height = source.height;
        const context = clean.getContext('2d'); context.drawImage(source, 0, 0);
        const sx = source.width / pageState.viewport.width, sy = source.height / pageState.viewport.height; context.fillStyle = '#000';
        pageState.tokens.filter((token) => token.selected || token.applied).forEach((token) => context.fillRect(Math.max(0, (token.x - 2) * sx), Math.max(0, (token.y - 1) * sy), Math.min(source.width, (token.w + 4) * sx), Math.min(source.height, (token.h + 3) * sy)));
        const jpeg = await new Promise((resolve) => clean.toBlob(resolve, 'image/jpeg', 0.95)); const image = await output.embedJpg(await jpeg.arrayBuffer());
        const page = output.addPage([pageState.viewport.width, pageState.viewport.height]); page.drawImage(image, { x: 0, y: 0, width: pageState.viewport.width, height: pageState.viewport.height });
      }
      bytes = await output.save({ useObjectStreams: true, addDefaultPage: false });
    }
    state.outputBlob = new Blob([bytes], { type: 'application/pdf' });
    state.output = URL.createObjectURL(state.outputBlob);
    state.outputName = state.file.name.replace(/\.(pdf|txt|docx|png|jpe?g|webp|bmp)$/i, '') + '_REDACTED.pdf';
    $('redactButton').textContent = 'Running VerifyLoop…';
    state.audit = await window.SecureRedactVerifyLoop.verify(bytes, state.pages, state.tokens, rangesForText);
    renderAudit(state.audit); $('auditButton').disabled = false;
    $('reviewPanel').classList.add('hidden'); $('exportPanel').classList.remove('hidden');
    $('exportSummary').textContent = isSourcePdf
      ? `${selected.length} region${selected.length === 1 ? ' was' : 's were'} permanently removed. The original layout and unaffected searchable text were retained.`
      : `${selected.length} region${selected.length === 1 ? ' was' : 's were'} permanently burned into a newly generated PDF.`;
    setStep(3);
  } catch (error) { console.error(error); toast('Could not create the redacted PDF. Please try again.'); }
  finally { $('redactButton').disabled = false; $('redactButton').textContent = 'Redact & export PDF'; }
}

function renderAudit(audit) {
  $('verifyResult').classList.toggle('passed', audit.passed); $('verifyResult').classList.toggle('review', !audit.passed);
  $('verifyIcon').textContent = audit.passed ? '✓' : '!'; $('verifyTitle').textContent = audit.passed ? 'VerifyLoop passed' : 'VerifyLoop found items requiring review';
  $('verifySubtitle').textContent = audit.passed ? 'Automated checks passed within their scope. Inspect images and context before sharing.' : 'Continue editing to inspect the suggested residual-risk regions.';
  $('safetyScore').textContent = `${audit.score}/100`; $('verifyChecks').innerHTML = '';
  audit.checks.forEach((check) => {
    const row = document.createElement('div'); row.className = `verify-check ${check.passed ? 'pass' : 'fail'}`;
    row.innerHTML = `<span>${check.passed ? '✓' : '!'}</span><div><strong></strong><small></small></div>`;
    row.querySelector('strong').textContent = check.label; row.querySelector('small').textContent = check.detail; $('verifyChecks').appendChild(row);
  });
}

async function downloadAuditCertificate() {
  if (!state.audit) return;
  const bytes = await window.SecureRedactVerifyLoop.certificate(state.audit); const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = state.outputName.replace(/\.pdf$/i, '_VERIFYLOOP_CERTIFICATE.pdf'); anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

window.SecureRedactTokenEngine = { segmentsOf, exactSequenceStarts };

$('fileInput').addEventListener('change', (event) => loadFile(event.target.files[0]));
const dropZone = $('dropZone');
dropZone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $('fileInput').click(); } });
['dragenter', 'dragover'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.add('drag'); }));
['dragleave', 'drop'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.remove('drag'); }));
dropZone.addEventListener('drop', (event) => loadFile(event.dataTransfer.files[0]));
$('changeFile').addEventListener('click', reset); $('startAgain').addEventListener('click', reset);
$('addTerm').addEventListener('click', addManualTerm); $('manualTerm').addEventListener('keydown', (event) => { if (event.key === 'Enter') addManualTerm(); });
$('drawMode').addEventListener('click', () => {
  state.drawMode = !state.drawMode; $('drawMode').classList.toggle('active', state.drawMode);
  $('drawMode').textContent = state.drawMode ? '✓ Drawing mode active' : '＋ Draw a redaction box';
  $('pages').classList.toggle('drawing', state.drawMode);
});
$('clearAll').addEventListener('click', () => {
  state.tokens.forEach((token) => { token.selected = false; token.manualTouched = true; token.manualQueryKeys?.clear(); setTokenVisual(token); });
  state.manualQueries.clear(); state.groups.clear(); renderEntityList(); renderManualTerms(); updateSummary();
});
$('redactButton').addEventListener('click', exportPdf);
$('downloadButton').addEventListener('click', () => { const anchor = document.createElement('a'); anchor.href = state.output; anchor.download = state.outputName; anchor.click(); });
$('auditButton').addEventListener('click', downloadAuditCertificate);
$('continueButton').addEventListener('click', () => {
  if (!state.outputBlob) return;
  state.tokens.filter((token) => token.selected).forEach((token) => { token.applied = true; token.selected = false; token.el?.classList.add('finalized'); });
  state.manualQueries.clear(); state.groups.clear(); renderEntityList(); renderManualTerms(); updateSummary();
  if (state.audit && !state.audit.passed) {
    const labels = new Set(state.audit.residualLabels.map((label) => label.toLocaleLowerCase('en-IN')));
    state.tokens.filter((token) => !token.applied && labels.has(token.label.toLocaleLowerCase('en-IN'))).forEach((token) => {
      token.selected = true; token.source = 'auto'; token.el.className = 'word auto selected risk-suggested'; syncManualGroup(token);
    });
    renderEntityList(); updateSummary();
  }
  $('exportPanel').classList.add('hidden'); $('reviewPanel').classList.remove('hidden'); setStep(2);
  toast('Preview restored instantly — no OCR was run. Add more selections and export again.');
});

// Narrow read-only bridge: transfer only on the user's explicit import action.
window.SecureRedactDocumentBridge = { getText: () => ({text: documentText(), ready: state.pages.length > 0 && $('loadingState').classList.contains('hidden'), manualAreas: state.tokens.some(t => t.manualArea)}) };
