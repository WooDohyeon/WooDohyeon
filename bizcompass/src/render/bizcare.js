// OZ BizCare (수료생 공간) 의 공통 조각과 내용 렌더러
import { esc, icon } from './util.js';
import { SITE, CARE } from './layout.js';
import { CARE_PROGRAMS, CARE_PROGRAM_NOTES, CARE_ROADMAP, CAMP_ID, MENTOR_METHODS, MENTOR_AREAS, MENTOR_FAQ } from '../data/bizcare.js';


export { CARE };

export const CARE_NAV = [
  { id: 'programs', label: '프로그램', path: 'bizcare/programs/' },
  { id: 'roadmap', label: '창업 로드맵', path: 'bizcare/roadmap/' },
  { id: 'mentoring', label: '멘토링', path: 'bizcare/mentoring/' },
];

// 브랜드 마크: 돌봄(Care)과 성장을 뜻하는 새싹
export function careMark(size = 32) {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="18.25" fill="var(--second)" stroke="var(--ink)" stroke-width="2.5"/>
    <path d="M20 29.5V19.5M14.5 29.5h11" fill="none" stroke="var(--on-second)" stroke-width="2" stroke-linecap="round"/>
    <path d="M20 20.5c.2-5.4 3.6-8.6 9.4-8.6-.2 5.6-3.6 8.6-9.4 8.6z" fill="var(--accent-soft)"/>
    <path d="M20 23.5c-.2-4.4-3.1-7.1-7.8-7.1.2 4.6 3.1 7.1 7.8 7.1z" fill="none" stroke="var(--on-second)" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

// 수익화 프로젝트 모집: 프로그램 페이지의 수익화 프로젝트 카드로 연결되는 네모 강조 메뉴
const campLink = (base) => `<a class="nav-camp" href="${base}bizcare/programs/#${CAMP_ID}">수익화 프로젝트 모집</a>`;

const navLinks = (base, active) => CARE_NAV.map((item) => `<a href="${base}${item.path}"${item.id === active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`).join('');

// 다른 공간(OZ BizLab)으로 넘어가는 네모 버튼
const switchLink = (base) => `<a class="nav-switch" href="${base}" aria-label="${SITE.name} (수강생 공간)으로 이동">${esc(SITE.name)}</a>`;

export function careHeader({ active = '', base }) {
  return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
  <header class="site-header">
    <div class="wrap site-header-inner">
      <a class="brand" href="${base}bizcare/" aria-label="${CARE.name} 홈">${careMark(32)}<span>${CARE.name}</span></a>
      <nav class="site-nav" aria-label="주요 메뉴">${navLinks(base, active)}${campLink(base)}${switchLink(base)}</nav>
      <div class="site-auth" data-auth>
        <a class="auth-link" href="${base}login/">${icon('user', 18)}<span>로그인</span></a>
        <a class="auth-join" href="${base}signup/">회원가입</a>
      </div>
    </div>
  </header>`;
}

export function careFooter({ base }) {
  return `<footer class="site-footer">
    <div class="wrap">
      <div class="footer-top">
        <div class="footer-brand">
          <a class="brand" href="${base}bizcare/" aria-label="${CARE.name} 홈">${careMark(36)}<span>${CARE.name}</span></a>
          <p>${CARE.footer}</p>
        </div>
        <nav class="footer-nav" aria-label="바닥글 메뉴">
          ${navLinks(base, '')}
          <a href="${base}bizcare/programs/#${CAMP_ID}">수익화 프로젝트 모집</a>
          <a href="${base}">${esc(SITE.name)}</a>
        </nav>
      </div>
      <div class="footer-bottom">
        <small>© 2026 OZ BizCare.</small>
        <small>수강생을 위한 창업 정보는 <a href="${base}">${esc(SITE.name)}</a>에서 확인하세요.</small>
      </div>
    </div>
  </footer>`;
}

const list = (items) => items.map((item) => `<li>${esc(item)}</li>`).join('');

// ── 메인: 수료 후 여정 미리보기 ──────────────────────────────────
export function careJourney({ base }) {
  const steps = CARE_ROADMAP.map((step) => `<li><b>${step.number}</b><span><strong>${esc(step.title)}</strong><small>${esc(step.period)}</small></span></li>`).join('');
  return `<a class="care-journey" href="${base}bizcare/roadmap/">
    <p class="care-journey-head"><span class="tag tag--accent">수료 후 창업 로드맵</span>${icon('arrow', 20)}</p>
    <ol>${steps}</ol>
  </a>`;
}

export function careStats() {
  const items = [
    { value: CARE_PROGRAMS.length, unit: '개', label: '수료생 프로그램' },
    { value: CARE_ROADMAP.length, unit: '단계', label: '창업 로드맵' },
    { value: MENTOR_METHODS.length, unit: '가지', label: '멘토링 방법' },
  ];
  return `<dl class="stats stats--care">${items.map((item) => `<div><dt>${item.label}</dt><dd>${item.value}<small>${item.unit}</small></dd></div>`).join('')}</dl>`;
}

// ── 프로그램 ────────────────────────────────────────────────────
// 버튼: 모집 중인 프로그램은 '프로젝트 신청하기', 그 밖에는 '모집 알림 받기'.
// 신청 · 알림 데이터는 아직 연결하지 않았습니다. 지금은 '오픈 예정' 안내만 띄웁니다.
// 연결할 때는 data-soon 을 지우고 data-apply / data-notify(프로그램 id) 로 신청을 받으면 됩니다.
function programCard(program) {
  const open = program.status === '모집 중';
  const button = open
    ? `<button type="button" class="btn care-notify" data-apply="${esc(program.id)}" data-soon="${esc(program.title)} 신청">프로젝트 신청하기 ${icon('arrow', 18)}</button>`
    : `<button type="button" class="btn care-notify" data-notify="${esc(program.id)}" data-soon="${esc(program.title)} 모집 알림">${icon('bell', 18)} 모집 알림 받기</button>`;
  const facts = program.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
  const strong = program.status === '상시 운영' || program.status === '모집 중';
  return `<article class="care-program${program.featured ? ' care-program--featured' : ''}" id="${esc(program.id)}">
    <div class="care-program-top">
      <span class="tag tag--plain">${esc(program.category)}</span>
      <span class="tag ${strong ? 'tag--accent' : 'tag--second'}">${esc(program.status)}</span>
    </div>
    <h3>${esc(program.title)}</h3>
    <p>${esc(program.summary).replace(/\n/g, '<br />')}</p>
    <div class="care-program-info">
      <dl>${facts}</dl>
      ${button}
    </div>
  </article>`;
}

export function carePrograms({ limit }) {
  const items = limit ? CARE_PROGRAMS.slice(0, Number(limit)) : CARE_PROGRAMS;
  return `<div class="care-program-grid">${items.map(programCard).join('')}</div>`;
}

// 프로그램 목록 아래 유의사항
export function careProgramNotes() {
  return `<aside class="care-notes" aria-labelledby="care-notes-title">
    <h3 id="care-notes-title">유의사항</h3>
    <ul>${list(CARE_PROGRAM_NOTES)}</ul>
  </aside>`;
}

// ── 창업 로드맵 ─────────────────────────────────────────────────
export function careRoadmap({ base }) {
  const steps = CARE_ROADMAP.map((step) => {
    const links = step.links.map((link) => `<a href="${base}${link.path}">${esc(link.label)} ${icon('arrow', 16)}</a>`).join('');
    return `<li class="care-step">
      <div class="care-step-head">
        <span class="stage-number">${step.number}</span>
        <div>
          <h3>${esc(step.title)}</h3>
          <p>${esc(step.period)}</p>
        </div>
      </div>
      <p class="care-step-summary">${esc(step.summary)}</p>
      <div class="care-step-body">
        <div>
          <h4>할 일</h4>
          <ul class="care-checks">${list(step.tasks)}</ul>
        </div>
        <div>
          <h4>BizCare가 함께해요</h4>
          <ul class="care-with">${list(step.care)}</ul>
        </div>
      </div>
      <div class="care-step-links"><span>BizLab 자료</span>${links}</div>
    </li>`;
  }).join('');
  return `<ol class="care-steps">${steps}</ol>`;
}

// ── 멘토링 ──────────────────────────────────────────────────────
export function mentorAreas() {
  return `<ul class="care-areas">${MENTOR_AREAS.map((area, index) => `<li>
    <span class="care-area-index">${String(index + 1).padStart(2, '0')}</span>
    <h3>${esc(area.title)}</h3>
    <p>${esc(area.text)}</p>
  </li>`).join('')}</ul>`;
}

// 멘토링 방법 (카톡 멘토링 · 1:1 온라인 멘토링)
export function mentorMethods() {
  return `<div class="care-methods">${MENTOR_METHODS.map((method) => {
    const facts = method.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
    const action = method.url
      ? `<a class="btn btn--accent" href="${esc(method.url)}" target="_blank" rel="noopener noreferrer">${esc(method.action)} ${icon('external', 18)}</a>`
      : `<span class="btn care-method-wait" aria-disabled="true">${esc(method.status)}</span>`;
    return `<article class="care-method${method.url ? ' care-method--open' : ''}" id="${esc(method.id)}">
      <span class="tag ${method.url ? 'tag--accent' : 'tag--plain'}">${esc(method.status)}</span>
      <h3>${esc(method.title)}</h3>
      <p>${esc(method.text)}</p>
      <dl>${facts}</dl>
      ${action}
    </article>`;
  }).join('')}</div>`;
}

export function mentorFaq() {
  return `<div class="care-faq">${MENTOR_FAQ.map((item) => `<details>
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join('')}</div>`;
}
