import { esc, icon } from './util.js';
import { ROADMAP_GROUPS, ROADMAP_FILTERS, ROADMAP_PROGRAMS, ROADMAP_NOTE } from '../data/roadmap.js';

function safeHref(value) {
  if (!value) return null;
  const href = String(value).trim();
  if (href.startsWith('/') && !href.startsWith('//')) return { href, external: false };
  try {
    const url = new URL(href);
    return ['https:', 'http:'].includes(url.protocol) ? { href: url.href, external: true } : null;
  } catch {
    return null;
  }
}

// 사업 한 줄: 사업명 · 지원 대상 · 공고예산. 누르면 상세 모달이 열립니다. (src/pages/roadmap.js)
function programCard(program) {
  return `<button type="button" class="program is-detail" data-program="${esc(program.id)}" aria-haspopup="dialog" aria-label="${esc(program.title)} 상세 보기">
    <strong>${esc(program.title)}</strong>
    <span>${esc(program.eligibility)}</span>
    <span class="program-budget">${esc([program.note, program.budget].filter(Boolean).join(' · '))}</span>
    ${icon('arrow', 16)}
  </button>`;
}

/** 2027년 주요 정부지원사업 목록: 분류 탭 + 공고 예정 달별 묶음. 탭을 누르면 src/pages/roadmap.js 가 해당 사업만 남깁니다. */
export function roadmap() {
  const count = (id) => ROADMAP_PROGRAMS.filter((program) => program.tags.includes(id)).length;
  const filters = [{ id: '', label: '전체', count: ROADMAP_PROGRAMS.length }, ...ROADMAP_FILTERS.map((filter) => ({ ...filter, count: count(filter.id) })).filter((filter) => filter.count)]
    .map((filter) => `<button type="button" class="chip" data-roadmap-filter="${esc(filter.id)}" aria-pressed="${filter.id === ''}">${esc(filter.label)} <span>${filter.count}</span></button>`).join('');
  const groups = ROADMAP_GROUPS.map((group) => `
    <section class="plan-group" data-roadmap-group>
      <h3>${esc(group.title)} <small data-roadmap-count>${group.programs.length}</small></h3>
      <ul class="plan-list">${group.programs.map((program) => `<li data-roadmap-tags="${esc(program.tags.join(' '))}">${programCard(program)}</li>`).join('')}</ul>
    </section>`).join('');
  return `<div class="roadmap">
    <div class="chips plan-filters" role="group" aria-label="지원 대상으로 골라 보기">${filters}</div>
    ${groups}
    <p class="roadmap-empty" data-roadmap-empty hidden>해당하는 사업이 없습니다.</p>
    <p class="roadmap-note">${esc(ROADMAP_NOTE)}</p>
  </div>`;
}
