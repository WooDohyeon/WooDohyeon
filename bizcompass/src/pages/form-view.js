import { BASE, watchAccess, tierGateBox, openTierModal } from './common.js';
import { loadForm, fetchFormFile } from '../lib/forms.js';
import { getIdToken } from '../lib/auth.js';
import { FORM_CATALOG, FORMAT_INFO } from '../data/forms.catalog.js';
import { esc, icon } from '../render/util.js';

const id = new URLSearchParams(location.search).get('id') || '';
const title = document.getElementById('form-title');
const meta = document.getElementById('form-meta');
const desc = document.getElementById('form-desc');
const facts = document.getElementById('form-facts');
const downloads = document.getElementById('form-downloads');
const viewer = document.getElementById('form-viewer');

const formatLabel = (ext) => FORMAT_INFO[ext]?.label || ext.toUpperCase();
const formatHint = (ext) => FORMAT_INFO[ext]?.hint || '원본 파일';

function showInfo(form) {
  title.textContent = form.title;
  desc.textContent = form.description || '';
  meta.textContent = form.category || '서식';
  const rows = [
    ['분류', form.category],
    ['업데이트', form.updated],
    ['분량', form.pages && `${form.pages}페이지`],
    ['형식', form.formats?.length ? form.formats.map(formatLabel).join(' · ') : ''],
  ].filter(([, value]) => value);
  facts.innerHTML = rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
  facts.hidden = rows.length === 0;
  document.title = `${form.title} | OZ BizLab`;
}

function showState(heading, text) {
  viewer.setAttribute('aria-busy', 'false');
  viewer.innerHTML = `<div class="viewer-state">
    <h2>${esc(heading)}</h2>
    <p>${esc(text)}</p>
    <a class="btn" href="${BASE}forms/">${icon('back', 18)} 서식 목록으로</a>
  </div>`;
}

// 서식 상세 · 다운로드는 사업자등록증을 제출한 수료생(verified)에게만 열립니다. 서버(api/form-file)도 같은 조건으로 막습니다.
let open = false;

let current = null; // 지금 보고 있는 서식
let previewUrl = '';

function showDownloads(form) {
  downloads.innerHTML = form.formats.map((ext) => {
    const body = `${icon('download', 18)}<span><b>${esc(formatLabel(ext))}</b><small>${esc(formatHint(ext))}</small></span>`;
    return open
      ? `<button type="button" class="download-btn" data-download="${esc(ext)}">${body}</button>`
      : `<button type="button" class="download-btn" data-needs-tier>${body}</button>`;
  }).join('');
}

/** 받아 온 파일을 브라우저의 다운로드로 넘깁니다. */
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

downloads.addEventListener('click', async (event) => {
  if (event.target.closest('[data-needs-tier]')) {
    openTierModal('forms');
    return;
  }
  const button = event.target.closest('[data-download]');
  if (!button || button.disabled || !current) return;
  const ext = button.dataset.download;
  const small = button.querySelector('small');
  button.disabled = true;
  small.textContent = '내려받는 중…';
  try {
    const { path } = current.files[ext];
    saveBlob(await fetchFormFile(path, await getIdToken(), BASE), path.split('/').pop());
    small.textContent = formatHint(ext);
  } catch (error) {
    console.error(error);
    small.textContent = '받지 못했어요. 다시 눌러 주세요';
  } finally {
    button.disabled = false;
  }
});

// toolbar=0 · navpanes=0: 브라우저 PDF 뷰어의 도구 모음(확대·인쇄·저장 등)과 옆 패널을 숨깁니다.
const frame = (src, name) => `<iframe class="viewer-frame" src="${esc(src)}#toolbar=0&navpanes=0&view=FitH" title="${esc(name)} 미리보기"></iframe>`;

async function showViewer(form, run) {
  if (!open) {
    viewer.setAttribute('aria-busy', 'false');
    viewer.innerHTML = `<div class="viewer-state viewer-state--gate">${tierGateBox('forms')}
      <a class="btn" href="${BASE}forms/">${icon('back', 18)} 서식 목록으로</a>
    </div>`;
    return;
  }
  const pdf = form.files.pdf;
  if (!pdf) {
    viewer.setAttribute('aria-busy', 'false');
    viewer.innerHTML = `<div class="viewer-state">
      <h2>미리보기는 PDF 파일만 지원해요</h2>
      <p>위의 다운로드 버튼으로 원본 파일을 내려받아 확인해 주세요.</p>
    </div>`;
    return;
  }
  try {
    const blob = await fetchFormFile(pdf.path, await getIdToken(), BASE);
    if (run !== rendered) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    viewer.innerHTML = frame(previewUrl, form.title);
  } catch (error) {
    console.error(error);
    if (run !== rendered) return;
    viewer.innerHTML = `<div class="viewer-state">
      <h2>미리보기를 불러오지 못했어요</h2>
      <p>잠시 후 새로고침해 주세요.</p>
    </div>`;
  }
  viewer.setAttribute('aria-busy', 'false');
}

let rendered = 0;
async function init() {
  const run = ++rendered;
  // 카탈로그에 있는 서식은 목록 응답을 기다리지 않고 제목부터 보여 줍니다.
  const known = FORM_CATALOG.find((form) => form.id === id);
  if (known) showInfo(known);

  if (!id) {
    title.textContent = '서식을 찾을 수 없어요';
    showState('주소를 다시 확인해 주세요', '서식 목록에서 원하는 문서를 선택해 주세요.');
    return;
  }

  const { form } = await loadForm(id, BASE);
  if (run !== rendered) return; // 그 사이 로그인 상태가 바뀌었으면 새 결과에 맡깁니다.
  if (!form) {
    title.textContent = '서식을 찾을 수 없어요';
    showState('등록되지 않은 서식이에요', '삭제되었거나 주소가 바뀌었을 수 있습니다.');
    return;
  }

  showInfo(form);
  current = form;
  if (!open) {
    // 등급이 모자라면 파일이 있든 없든 안내만 보여 줍니다.
    downloads.innerHTML = '';
    showViewer(form, run);
    return;
  }
  if (!form.available) {
    showState('서식 파일을 준비하고 있어요', '파일이 등록되면 이곳에서 미리 보고 내려받을 수 있습니다.');
    return;
  }
  showDownloads(form);
  showViewer(form, run);
}

watchAccess((access) => {
  open = access.tier === 'verified';
  init();
});
