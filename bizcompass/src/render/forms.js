import { esc, icon } from './util.js';
import { FORM_CATALOG, FORMAT_INFO } from '../data/forms.catalog.js';
import { FORM_THUMBS } from '../data/form-thumbs.js';
import { IR_CATEGORY } from '../lib/firebase-config.js';

const formatLabel = (ext) => FORMAT_INFO[ext]?.label || ext.toUpperCase();

/**
 * 서식 카드.
 * form.available === false 이면 Storage 에 파일이 아직 없는 상태로 표시합니다.
 * form.formats 가 없으면(빌드 시 미리 렌더링) 상태 표시 없이 그립니다.
 */
export function formCard(form, base) {
  const formats = form.formats?.length ? form.formats.map(formatLabel) : ['PDF'];
  const pending = form.available === false;
  // IR자료는 PDF 첫 장 썸네일로, 문서 서식(과 썸네일이 없는 자료)은 기본 문서 그림으로 보여 줍니다.
  const thumb = FORM_THUMBS[String(form.id).normalize('NFC')];
  const preview = thumb
    ? `<div class="form-preview form-preview--wide" aria-hidden="true"><img src="${base}form-thumbs/${thumb.file}" alt="" loading="lazy" decoding="async" /><span class="form-file">${esc(formats[0])}</span></div>`
    : `<div class="form-preview" aria-hidden="true">
      <div class="form-sheet">
        <span></span><span></span><span></span><span></span><span></span>
      </div>
      <span class="form-file">${esc(formats[0])}</span>
    </div>`;
  return `<a class="form-card${pending ? ' is-pending' : ''}"${form.category === IR_CATEGORY ? ' data-ir' : ''} href="${base}forms/view/?id=${encodeURIComponent(form.id)}">
    ${preview}
    <div class="form-body">
      <div class="form-meta">
        <span class="tag tag--second">${esc(form.category)}</span>
        ${form.updated ? `<small>업데이트 ${esc(form.updated)}</small>` : ''}
      </div>
      <h3>${esc(form.title)}</h3>
      ${form.description ? `<p>${esc(form.description)}</p>` : ''}
      <div class="form-foot">
        <span>${pending ? '파일 준비 중' : formats.map(esc).join(' · ')}</span>
        <b>${pending ? '안내 보기' : '서식 보기'} ${icon('arrow', 16)}</b>
      </div>
    </div>
  </a>`;
}

export function formCards(forms, base) {
  return forms.map((form) => formCard(form, base)).join('');
}

// ── 빌드 시 미리 렌더링 (카탈로그 기준) ───────────────────────────
export function formGridSeed({ base }) {
  return formCards(FORM_CATALOG, base);
}

export function formCount() {
  return String(FORM_CATALOG.length);
}
