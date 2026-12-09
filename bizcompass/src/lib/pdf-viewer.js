// PDF 뷰어 — 브라우저 내장 뷰어 대신 pdf.js 로 쪽마다 그림(canvas)을 그립니다.
// 내장 뷰어와 달리 도구 모음(저장 · 인쇄)이 없고, 오른쪽 클릭 메뉴도 막을 수 있습니다.
// pdf.js 는 용량이 커서 뷰어를 열 때만 불러옵니다.
let ready = null;

function pdfjs() {
  ready ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return ready;
}

const MAX_PIXELS = 2600; // 한 쪽을 그리는 가장 큰 가로 픽셀 수 (너무 크면 느려집니다)

/**
 * container 안에 PDF 를 쪽 순서대로 그립니다. 화면에 가까워진 쪽만 그립니다.
 * @param {HTMLElement} container
 * @param {ArrayBuffer} data PDF 파일 내용
 * @param {{ base: string, title: string }} options
 * @returns {Promise<() => void>} 뷰어를 치우는 함수
 */
export async function showPdf(container, data, { base, title }) {
  const lib = await pdfjs();
  const assets = `${base}pdfjs/`;
  const task = lib.getDocument({
    data,
    cMapUrl: `${assets}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${assets}standard_fonts/`,
    wasmUrl: `${assets}wasm/`,
  });
  const pdf = await task.promise;

  const pages = document.createElement('div');
  pages.className = 'viewer-pages';
  pages.tabIndex = 0;
  pages.setAttribute('role', 'document');
  pages.setAttribute('aria-label', `${title} 미리보기 (${pdf.numPages}쪽)`);
  // 오른쪽 클릭 메뉴(이미지 저장 등)와 끌어서 내보내기를 막습니다.
  pages.addEventListener('contextmenu', (event) => event.preventDefault());
  pages.addEventListener('dragstart', (event) => event.preventDefault());

  const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
  const slots = Array.from({ length: pdf.numPages }, (_, index) => {
    const slot = document.createElement('div');
    slot.className = 'viewer-page';
    slot.dataset.page = String(index + 1);
    slot.style.aspectRatio = `${first.width} / ${first.height}`; // 그리기 전에도 자리를 잡아 둡니다.
    pages.append(slot);
    return slot;
  });
  const counter = document.createElement('p');
  counter.className = 'viewer-counter';
  counter.setAttribute('aria-hidden', 'true');

  container.replaceChildren(pages, counter);

  let gone = false;
  const drawn = new Set();
  async function draw(slot) {
    const number = Number(slot.dataset.page);
    if (gone || drawn.has(number)) return;
    drawn.add(number);
    try {
      const page = await pdf.getPage(number);
      const base1 = page.getViewport({ scale: 1 });
      slot.style.aspectRatio = `${base1.width} / ${base1.height}`;
      const width = Math.min(MAX_PIXELS, Math.ceil(slot.clientWidth * Math.min(devicePixelRatio || 1, 2)));
      const viewport = page.getViewport({ scale: width / base1.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      if (!gone) slot.replaceChildren(canvas);
    } catch (error) {
      console.error(error);
      drawn.delete(number);
    }
  }

  // 화면 근처(위아래 한 화면)에 들어온 쪽만 그립니다.
  const near = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) draw(entry.target); });
  }, { root: pages, rootMargin: '100% 0px' });
  slots.forEach((slot) => near.observe(slot));

  // 지금 보고 있는 쪽 번호
  const updateCounter = () => {
    const middle = pages.scrollTop + pages.clientHeight / 2;
    const current = slots.findIndex((slot) => slot.offsetTop + slot.offsetHeight > middle);
    counter.textContent = `${(current < 0 ? slots.length - 1 : current) + 1} / ${slots.length}`;
  };
  pages.addEventListener('scroll', updateCounter, { passive: true });
  updateCounter();

  return () => {
    gone = true;
    near.disconnect();
    task.destroy();
  };
}
