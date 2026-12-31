window.securePdfRedactorReady = (async () => {
  const mupdf = await import('./vendor/mupdf/mupdf.js');
  const transformPoint = (matrix, x, y) => [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]];
  function viewportRectToMuPdf(pageState, token, page) {
    const viewport = pageState.pdfViewport;
    // OCR/manual boxes receive a small safety margin; PDF text tokens stay tight so
    // adjacent punctuation is not accidentally removed with the selected word.
    const xPad = token.manualArea || token.confidence != null ? 1.25 : 0.18;
    const yPadTop = token.manualArea ? 1 : .45; const yPadBottom = token.manualArea ? 2 : .75;
    const points = [viewport.convertToPdfPoint(token.x - xPad, token.y - yPadTop), viewport.convertToPdfPoint(token.x + token.w + xPad, token.y + token.h + yPadBottom)];
    const matrix = page.getTransform();
    const first = transformPoint(matrix, points[0][0], points[0][1]);
    const second = transformPoint(matrix, points[1][0], points[1][1]);
    return [Math.min(first[0], second[0]), Math.min(first[1], second[1]), Math.max(first[0], second[0]), Math.max(first[1], second[1])];
  }
  return async function redactPdf(sourceBytes, pages, tokens) {
    const document = mupdf.Document.openDocument(new Uint8Array(sourceBytes), 'application/pdf');
    try {
      for (const key of ['info:Author', 'info:Subject', 'info:Keywords', 'info:Creator', 'info:Producer']) {
        try { document.setMetaData(key, key === 'info:Creator' || key === 'info:Producer' ? 'SecureRedact VerifyLoop' : ''); } catch (_) {}
      }
      for (let pageIndex = 0; pageIndex < document.countPages(); pageIndex += 1) {
        const pageState = pages[pageIndex];
        const pageTokens = tokens.filter((token) => (token.selected || token.applied) && token.page === pageState);
        if (!pageTokens.length) continue;
        const page = document.loadPage(pageIndex);
        try {
          for (const token of pageTokens) {
            const annotation = page.createAnnotation('Redact');
            annotation.setRect(viewportRectToMuPdf(pageState, token, page));
          }
          page.applyRedactions(true, 2, 2, 0);
        } finally { page.destroy(); }
      }
      const buffer = document.saveToBuffer('garbage=4,clean,compress,compress-images');
      try { return new Uint8Array(buffer.asUint8Array()); }
      finally { buffer.destroy(); }
    } finally { document.destroy(); }
  };
})();
