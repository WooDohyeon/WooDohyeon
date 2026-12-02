// OZ BizCare (수료생 공간) 의 공통 조각과 내용 렌더러
import { esc, icon } from './util.js';
import { SITE, CARE, siteHeader } from './layout.js';
import { MONETIZATION, CARE_PROGRAMS, CARE_PROGRAM_NOTES, CARE_ROADMAP, CARE_WINDOW, CAMP_ID, MENTOR_METHODS, MENTOR_AREAS, MENTOR_FAQ } from '../data/bizcare.js';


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

// 수익화 프로젝트 상세페이지 주소
const CAMP_DETAIL = CARE_PROGRAMS.find((program) => program.id === CAMP_ID)?.detail || `bizcare/programs/#${CAMP_ID}`;

const navLinks = (base, active) => CARE_NAV.map((item) => `<a href="${base}${item.path}"${item.id === active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`).join('');

// 아랫줄 오른쪽의 신청 버튼: 프로그램 페이지의 수익화 프로젝트 카드로 연결됩니다.
export function careHeader({ active = '', base }) {
  return siteHeader({
    base,
    home: `${base}bizcare/`,
    name: CARE.name,
    mark: careMark(28),
    pill: '수료생 공간',
    other: { href: base, label: SITE.name },
    links: navLinks(base, active),
    cta: `<a class="btn btn--accent site-cta" href="${base}${CAMP_DETAIL}" aria-label="수익화 프로젝트 신청하기"><span class="site-cta-long">수익화 프로젝트 </span>신청하기</a>`,
  });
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
          <a href="${base}${CAMP_DETAIL}">수익화 프로젝트 모집</a>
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

// ── 수료 후 시간 눈금자 ──────────────────────────────────────────
// 수료한 날부터 1년 뒤까지를 한 줄의 자로 그리고, 로드맵 다섯 단계를 그 위에 놓습니다.
// 색 띠는 프로그램에 참여할 수 있는 기간(수료 후 6개월 이내)입니다.
// target="page" 이면 로드맵 페이지 안의 각 단계로, 아니면 로드맵 페이지로 이동합니다.
export function careRuler({ base, target = '' }) {
  const href = (step) => (target === 'page' ? `#step-${step.number}` : `${base}bizcare/roadmap/#step-${step.number}`);
  const columns = CARE_ROADMAP.map((step) => `${step.span}fr`).join(' ');
  const steps = CARE_ROADMAP.map((step, index) => `<li${index < CARE_WINDOW.steps ? ' class="is-open"' : ''}>
      <a href="${href(step)}">
        <span class="care-ruler-mark">${esc(step.mark)}</span>
        <span class="care-ruler-strip" aria-hidden="true"></span>
        <strong>${esc(step.title)}</strong>
        <small>${esc(step.period)}</small>
      </a>
    </li>`).join('');
  return `<nav class="care-ruler" aria-label="수료 후 창업 로드맵" style="--ruler-columns: ${columns}; --ruler-open: ${CARE_WINDOW.steps}">
    <ol>${steps}</ol>
    <p class="care-ruler-window"><b>${esc(CARE_WINDOW.label)}</b> ${esc(CARE_WINDOW.note)}</p>
  </nav>`;
}

// ── 메인: 첫 화면 오른쪽 카드 (지금 모집 중인 프로그램) ──────────
export function careHeroCard({ base }) {
  const program = CARE_PROGRAMS.find((item) => item.status === '모집 중') || CARE_PROGRAMS[0];
  const facts = program.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
  return `<div class="hero-card">
    <span class="tag tag--accent">${esc(program.status)}</span>
    <h2>${esc(program.title)}</h2>
    <p>${esc(program.summary.split('\n')[0])}</p>
    <dl class="hero-facts">${facts}</dl>
    <a class="btn btn--accent" href="${base}${program.detail || `bizcare/programs/#${esc(program.id)}`}">자세히 보기</a>
  </div>`;
}

// ── 메인: 프로그램을 한 줄씩 보여 주는 목록 ──────────────────────
export function careProgramRows({ base }) {
  const rows = CARE_PROGRAMS.map((program) => {
    const open = program.status === '모집 중';
    const facts = program.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
    return `<li class="care-row">
      <span class="care-row-cat">${esc(program.category)}</span>
      <div>
        <h3>${esc(program.title)} <span class="tag ${open ? 'tag--accent' : ''}">${esc(program.status)}</span></h3>
        <p>${esc(program.summary).replace(/\n/g, ' ')}</p>
      </div>
      <dl>${facts}</dl>
      <a class="btn ${open ? 'btn--accent' : ''}" href="${base}${program.detail || `bizcare/programs/#${esc(program.id)}`}">${program.detail ? '자세히 보기' : open ? '프로젝트 신청하기' : '모집 알림 받기'}</a>
    </li>`;
  }).join('');
  return `<ul class="care-rows">${rows}</ul>`;
}

// 프로그램 참여 규칙 배너 (유의사항의 첫 줄을 크게)
export function careProgramRule() {
  return `<div class="cta-band cta-band--center">
    <div>
      <h2>${esc(CARE_PROGRAM_NOTES[0])}</h2>
      <p>${esc(CARE_PROGRAM_NOTES[1])}</p>
    </div>
  </div>`;
}

// ── 프로그램 ────────────────────────────────────────────────────
// 버튼: 모집 중인 프로그램은 '프로젝트 신청하기', 그 밖에는 '모집 알림 받기'.
// 신청 · 알림 데이터는 아직 연결하지 않았습니다. 지금은 '오픈 예정' 안내만 띄웁니다.
// 연결할 때는 data-soon 을 지우고 data-apply / data-notify(프로그램 id) 로 신청을 받으면 됩니다.
function programCard(program, base) {
  const open = program.status === '모집 중';
  const button = open
    ? `<button type="button" class="btn care-notify" data-apply="${esc(program.id)}" data-soon="${esc(program.title)} 신청">프로젝트 신청하기</button>`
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
      ${program.detail ? `<a class="care-program-more" href="${base}${program.detail}">상세 내용 보기 ${icon('arrow', 16)}</a>` : ''}
      ${button}
    </div>
  </article>`;
}

export function carePrograms({ limit, base }) {
  const items = limit ? CARE_PROGRAMS.slice(0, Number(limit)) : CARE_PROGRAMS;
  return `<div class="care-program-grid">${items.map((program) => programCard(program, base)).join('')}</div>`;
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
    const links = step.links.map((link) => `<a href="${base}${link.path}">${esc(link.label)}</a>`).join('');
    return `<li class="care-step" id="step-${step.number}">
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
  return `<ul class="care-areas">${MENTOR_AREAS.map((area) => `<li>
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

// ── 수익화 프로젝트 상세페이지 ──────────────────────────────────
const factList = (facts) => facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');

// 첫 화면 오른쪽: 한눈에 보기
export function mzSummary() {
  return `<div class="hero-card">
    <span class="tag tag--accent">모집 중</span>
    <h2>한눈에 보기</h2>
    <dl class="hero-facts">${factList(MONETIZATION.facts)}</dl>
    <button type="button" class="btn btn--accent" data-apply="${CAMP_ID}" data-soon="수익화 프로젝트 신청">프로젝트 신청하기</button>
  </div>`;
}

export function mzWorries() {
  return `<ul class="mz-worries">${MONETIZATION.worries.map((item) => `<li>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
  </li>`).join('')}</ul>`;
}

export function mzOutcomes() {
  return `<ul class="care-areas">${MONETIZATION.outcomes.map((item) => `<li>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
  </li>`).join('')}</ul>`;
}

export function mzSupport() {
  return `<ul class="mz-support">${MONETIZATION.support.map((item) => `<li>
    <span>${esc(item.when)}</span>
    <div>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.text)}</p>
    </div>
  </li>`).join('')}</ul>`;
}

// 3주 커리큘럼: 왼쪽 주차 탭 + 오른쪽 내용. 스크립트가 꺼져 있으면 세 주차가 모두 펼쳐져 보입니다.
export function mzCurriculum() {
  const tabs = MONETIZATION.weeks.map((week, index) => `<button type="button" class="mz-week-tab" role="tab" id="mz-tab-${index + 1}" aria-controls="mz-week-${index + 1}" aria-selected="${index === 0}">
      <span>${index + 1}주차</span>${esc(week.title)}
    </button>`).join('');
  const panels = MONETIZATION.weeks.map((week, index) => {
    const lessons = week.lessons.map((lesson, n) => `<li>
        <h4><b>${index + 1}.${n + 1}</b> ${esc(lesson.title)}</h4>
        <ul>${list(lesson.points)}</ul>
      </li>`).join('');
    return `<section class="mz-week" role="tabpanel" id="mz-week-${index + 1}" aria-labelledby="mz-tab-${index + 1}">
      <div class="mz-week-head">
        <span class="tag tag--second">${index + 1}주차</span>
        <span class="mz-week-mode">온라인</span>
      </div>
      <h3>${esc(week.title)}</h3>
      <p>${esc(week.summary)}</p>
      <ol class="mz-lessons">${lessons}</ol>
    </section>`;
  }).join('');
  return `<div class="mz-curriculum">
    <div class="mz-week-tabs" role="tablist" aria-label="주차 선택">${tabs}</div>
    <div class="mz-week-panels">${panels}</div>
  </div>`;
}

export function mzFaq() {
  return `<div class="care-faq">${MONETIZATION.faq.map((item) => `<details>
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join('')}</div>`;
}

// 맨 아래 신청 영역: 포함 내용 + 주차 요약
export function mzApply() {
  const weeks = MONETIZATION.weeks.map((week, index) => `<li><span>${index + 1}주차</span><strong>${esc(week.title)}</strong></li>`).join('');
  return `<div class="mz-apply">
    <div>
      <h3>포함 내용</h3>
      <ul class="mz-includes">${MONETIZATION.includes.map((item) => `<li>${icon('check', 18)}${esc(item)}</li>`).join('')}</ul>
    </div>
    <div>
      <h3>3주 일정</h3>
      <ol class="mz-schedule">${weeks}</ol>
      <p>각 기수 수료 직후 시작 · 온라인 · 정확한 일정은 추후 안내</p>
    </div>
  </div>`;
}
