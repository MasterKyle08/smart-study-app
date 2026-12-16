window.RegentsExamBooklet = (() => {
  const { node, button } = RegentsInput;

  function create(exam, signal) {
    const viewer = node('div', 'regents-booklet-viewer');
    viewer.tabIndex = 0;
    viewer.setAttribute('role', 'region');
    viewer.setAttribute('aria-label', 'Exam booklet page');
    const paper = node('div', 'regents-booklet-paper');
    const notice = node('div', 'regents-booklet-notice');
    notice.setAttribute('role', 'status');
    const message = node('p');
    const source = node('a', 'regents-back', 'Open the NYSED PDF');
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.hidden = true;
    const retry = button('Try again', () => draw(true));
    retry.hidden = true;
    notice.append(message, source, retry);
    viewer.append(paper, notice);

    let pageNumber = 1;
    let zoom = 1;
    let loadingTask;
    let pdfPromise;
    let rendering;
    let revision = 0;
    let lastWidth = 0;

    function load() {
      if (!pdfPromise) {
        pdfPromise = window.loadPdfReader().then((reader) => {
          signal.throwIfAborted();
          loadingTask = reader.getDocument({
            url: '/api/regents/exams/' + encodeURIComponent(exam.id) + '/booklet',
            isEvalSupported: false,
            cMapUrl: '/vendor/pdfjs/cmaps/',
            cMapPacked: true,
            standardFontDataUrl: '/vendor/pdfjs/standard_fonts/',
            wasmUrl: '/vendor/pdfjs/wasm/',
            maxImageSize: 16000000,
          });
          return loadingTask.promise;
        }).catch((error) => {
          const task = loadingTask;
          loadingTask = pdfPromise = undefined;
          task?.destroy().catch(() => {});
          throw error;
        });
      }
      return pdfPromise;
    }

    async function draw(resetScroll = false) {
      const width = viewer.clientWidth;
      if (!width || signal.aborted) return;
      lastWidth = width;
      const current = ++revision;
      const page = pageNumber;
      const obsolete = () => current !== revision || signal.aborted;
      rendering?.cancel();
      viewer.setAttribute('aria-busy', 'true');
      if (resetScroll) {
        viewer.scrollTo(0, 0);
        paper.replaceChildren();
      }
      message.textContent = 'Loading page ' + page + '…';
      source.hidden = retry.hidden = true;
      notice.hidden = paper.hasChildNodes();
      try {
        const pdf = await load();
        if (obsolete()) return;
        const sheet = await pdf.getPage(page);
        if (obsolete()) return;
        const natural = sheet.getViewport({ scale: 1 });
        const padding = parseFloat(getComputedStyle(paper).paddingLeft);
        const scale = Math.min(width - padding * 2, 864) / natural.width * zoom;
        const viewport = sheet.getViewport({ scale });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = node('canvas');
        canvas.width = Math.ceil(viewport.width * ratio);
        canvas.height = Math.ceil(viewport.height * ratio);
        canvas.style.width = Math.floor(viewport.width) + 'px';
        canvas.style.height = Math.floor(viewport.height) + 'px';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'NYSED booklet page ' + page);
        rendering = sheet.render({ canvasContext: canvas.getContext('2d'), viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
        await rendering.promise;
        if (obsolete()) return;
        canvas.dataset.page = page;
        paper.replaceChildren(canvas);
        notice.hidden = true;
      } catch {
        if (obsolete()) return;
        paper.replaceChildren();
        message.textContent = 'Couldn’t load this booklet page.';
        notice.hidden = source.hidden = retry.hidden = false;
      } finally {
        if (!obsolete()) {
          rendering = undefined;
          viewer.removeAttribute('aria-busy');
        }
      }
    }

    const resize = new ResizeObserver(() => {
      if (viewer.clientWidth && viewer.clientWidth !== lastWidth) draw();
    });
    resize.observe(viewer);
    signal.addEventListener('abort', () => {
      resize.disconnect();
      rendering?.cancel();
      const task = loadingTask;
      loadingTask = undefined;
      task?.destroy().catch(() => {});
    }, { once: true });

    return {
      viewer,
      show(page) {
        const changed = page !== pageNumber;
        if (changed) paper.replaceChildren();
        pageNumber = page;
        source.href = exam.booklet + '#page=' + page;
        viewer.scrollTo(0, 0);
        if (changed || !paper.hasChildNodes()) draw(true);
      },
      zoom(value) {
        zoom = Number(value);
        draw(true);
      },
    };
  }

  return { create };
})();
