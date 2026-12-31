// OZ BizCare (수료생 공간) 의 공통 조각과 내용 렌더러
import { esc, icon } from './util.js';
import { APPLICATION } from '../data/application.js';
import { SITE, CARE, BIZPLAN, siteHeader, companyMark, brandLogo } from './layout.js';
import { PLAN_ADMIN_ONLY } from '../data/plan.js';
import { MONETIZATION, RESEARCH, NXR_LAB, PLAN, CARE_PROGRAMS, CARE_PROGRAM_NOTES, CARE_PROGRAM_RULE_ARCHIVED, CARE_ROADMAP, CARE_ROADMAP_END, CARE_WINDOW, CAMP_ID, MENTOR_METHODS, MENTOR_AREAS, MENTOR_FAQ } from '../data/bizcare.js';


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
// 보관(archived)한 프로그램은 목록과 로드맵에서 뺍니다.
// 수익화 프로젝트 모집을 마감하면(src/data/application.js 의 closed) 상세페이지로 가는 길을 모두 없앱니다.
const PROGRAMS = CARE_PROGRAMS.filter((program) => !program.archived)
  .map((program) => (APPLICATION.closed && program.id === CAMP_ID ? { ...program, detail: undefined } : program));
const ARCHIVED = new Set(CARE_PROGRAMS.filter((program) => program.archived).map((program) => program.title));

const CAMP_DETAIL = PROGRAMS.find((program) => program.id === CAMP_ID)?.detail || `bizcare/programs/#${CAMP_ID}`;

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
    links: `${navLinks(base, active)}<a class="nav-end${PLAN_ADMIN_ONLY ? ' admin-only' : ''}" href="${base}bizplan/">${esc(BIZPLAN.name)}</a>`,
    cta: APPLICATION.closed
      ? ''
      : `<a class="btn btn--accent site-cta" href="${base}${CAMP_DETAIL}" aria-label="수익화 프로젝트 신청하기"><span class="site-cta-long">수익화 프로젝트</span>신청하기</a>`,
  });
}

export function careFooter({ base }) {
  return `<footer class="site-footer">
    <div class="wrap">
      <div class="footer-top">
        <div class="footer-brand">
          <a class="brand brand--oz" href="${base}bizcare/" aria-label="${CARE.name} 홈">${brandLogo(base, CARE.name)}</a>
          <p>${CARE.footer}</p>
        </div>
        <nav class="footer-nav" aria-label="바닥글 메뉴">
          ${navLinks(base, '')}
          <a href="${base}${CAMP_DETAIL}">수익화 프로젝트 모집</a>
          <a href="${base}">${esc(SITE.name)}</a>
          <a${PLAN_ADMIN_ONLY ? ' class="admin-only"' : ''} href="${base}bizplan/">${esc(BIZPLAN.name)}</a>
        </nav>
      </div>
      <div class="footer-bottom">
        <small class="footer-company">${companyMark(base)}<span>© 2026 OZ BizCare.</span></small>
        <small>수강생을 위한 창업 정보는 <a href="${base}">${esc(SITE.name)}</a>에서 확인하세요.</small>
      </div>
    </div>
  </footer>`;
}

const list = (items) => items.map((item) => `<li>${esc(item)}</li>`).join('');

// ── 수료 후 시간 눈금자 ──────────────────────────────────────────
// 수료한 날부터 6개월까지를 한 줄의 자로 그리고, 로드맵 단계를 그 위에 놓습니다.
// 색 띠는 프로그램에 참여할 수 있는 기간(수료 후 6개월 이내)입니다.
// target="page" 이면 로드맵 페이지 안의 각 단계로, 아니면 로드맵 페이지로 이동합니다.
export function careRuler({ base, target = '' }) {
  const href = (step) => (target === 'page' ? `#step-${step.number}` : `${base}bizcare/roadmap/#step-${step.number}`);
  const columns = CARE_ROADMAP.map((step) => `${step.span}fr`).join(' ');
  const last = CARE_ROADMAP.length - 1;
  const steps = CARE_ROADMAP.map((step, index) => `<li${index < CARE_WINDOW.steps ? ' class="is-open"' : ''}>
      <a href="${href(step)}">
        <span class="care-ruler-mark">${esc(step.mark)}${index === last ? `<span class="care-ruler-end">${esc(CARE_ROADMAP_END)}</span>` : ''}</span>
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
  const program = PROGRAMS.find((item) => item.status === '모집 중') || PROGRAMS[0];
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
  const rows = PROGRAMS.map((program) => {
    const open = program.status === '모집 중';
    const facts = program.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
    return `<li class="care-row">
      <span class="care-row-cat">${esc(program.category)}</span>
      <div>
        <h3>${esc(program.title)} <span class="tag ${open ? 'tag--accent' : ''}">${esc(program.status)}</span></h3>
        <p>${esc(program.summary).replace(/\n/g, ' ')}</p>
      </div>
      <dl>${facts}</dl>
      ${program.status === '모집 마감'
    ? '<button type="button" class="btn" disabled>모집 마감</button>'
    : `<a class="btn ${open ? 'btn--accent' : ''}" href="${base}${program.detail || `bizcare/programs/#${esc(program.id)}`}">${program.detail ? '자세히 보기' : open ? '프로젝트 신청하기' : '모집 알림 받기'}</a>`}
    </li>`;
  }).join('');
  return `<ul class="care-rows">${rows}</ul>`;
}

// 프로그램 참여 규칙 배너 (유의사항의 첫 줄을 크게)
export function careProgramRule() {
  if (CARE_PROGRAM_RULE_ARCHIVED) return ''; // 보관 중 (src/data/bizcare.js)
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
  // 모집 중: 상세페이지로 이동해 신청합니다. (상세페이지가 없으면 '오픈 예정' 안내)
  const apply = program.detail
    ? `<a class="btn care-notify" href="${base}${program.detail}">프로젝트 신청하기</a>`
    : `<button type="button" class="btn care-notify" data-apply="${esc(program.id)}" data-soon="${esc(program.title)} 신청">프로젝트 신청하기</button>`;
  const button = open
    ? apply
    : program.status === '모집 마감'
      ? '<button type="button" class="btn care-notify" disabled>모집 마감</button>'
      : `<button type="button" class="btn care-notify" data-notify="${esc(program.id)}" data-soon="${esc(program.title)} 모집 알림">${icon('bell', 18)} 모집 알림 받기</button>`;
  const facts = program.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
  const strong = program.status === '상시 운영' || program.status === '모집 중';
  return `<article class="care-program${program.featured ? ' care-program--featured' : ''}" id="${esc(program.id)}">
    <div class="care-program-top">
      <span class="tag tag--plain">${esc(program.category)}</span>
      <span class="tag ${strong ? 'tag--accent' : 'tag--second'}">${esc(program.status)}</span>
    </div>
    <div class="care-program-title">
      <h3>${esc(program.title)}</h3>
      ${program.detail ? `<a class="care-program-more" href="${base}${program.detail}" aria-label="${esc(program.title)} 상세 내용 보기">상세 내용 보기 ${icon('arrow', 16)}</a>` : ''}
    </div>
    <p>${esc(program.summary).replace(/\n/g, '<br />')}</p>
    <div class="care-program-info">
      <dl>${facts}</dl>
      ${button}
    </div>
  </article>`;
}

export function carePrograms({ limit, base }) {
  const items = limit ? PROGRAMS.slice(0, Number(limit)) : PROGRAMS;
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
          <ul class="care-with">${list(step.care.filter((name) => !ARCHIVED.has(name)))}</ul>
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
  return `<div class="care-methods">${MENTOR_METHODS.map((method, index) => {
    const facts = method.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('');
    const action = method.url
      ? `<a class="btn btn--accent" href="${esc(method.url)}" target="_blank" rel="noopener noreferrer">${esc(method.action)} ${icon('external', 18)}</a>`
      : `<span class="btn care-method-wait" aria-disabled="true">${esc(method.status)}</span>`;
    return `<article class="care-method${method.url && index === 0 ? ' care-method--open' : ''}" id="${esc(method.id)}">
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
// 첫 화면 아래 한 줄 요약 (기간 · 방식 · 대상 · 시작 · 일정)
export function mzFacts() {
  return `<dl class="mz-facts">${MONETIZATION.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

// AI 툴 사용 · 마케팅비 지원금: 첫 수익 1,000원 → AI 툴 사용 · 마케팅비 지원금 50만 원
export function mzReward() {
  const item = MONETIZATION.reward;
  const side = (data, cls) => `<div class="mz-reward-side ${cls}">
      <span>${esc(data.label)}</span>
      <strong>${esc(data.value)}<small>${esc(data.unit)}</small></strong>
      <em>${esc(data.note)}</em>
    </div>`;
  return `<div class="mz-reward">
    ${side(item.from, 'mz-reward-from')}
    <span class="mz-reward-arrow" aria-hidden="true">${icon('arrow', 28)}</span>
    ${side(item.to, 'mz-reward-to')}
  </div>
  <ul class="mz-reward-points">${item.points.map((point) => `<li>
    <h3>${esc(point.title)}</h3>
    <p>${esc(point.text)}</p>
  </li>`).join('')}</ul>
  <p class="mz-reward-note">${esc(item.note)}</p>`;
}

// 수료 후 이런 상태라면: 수료생의 말로 적은 카드
export function mzWorries() {
  return `<ul class="mz-worries">${MONETIZATION.worries.map((item) => `<li>
    <p>${esc(item.text)}</p>
    <h3>${esc(item.title)}</h3>
  </li>`).join('')}</ul>`;
}

// 수료 직후 → 3주 뒤 비교표
export function mzChanges() {
  const rows = MONETIZATION.changes.map((item) => `<tr>
      <th scope="row">${esc(item.label)}</th>
      <td>${esc(item.before)}</td>
      <td>${esc(item.after)}</td>
    </tr>`).join('');
  return `<table class="mz-changes">
    <thead><tr><th scope="col"><span class="sr-only">항목</span></th><th scope="col">수료 직후</th><th scope="col">3주 뒤</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

// 한 주의 흐름 (순서가 있는 반복) + 포함 내용
export function mzLoop() {
  const steps = MONETIZATION.loop.map((item, index) => `<li>
    <span class="mz-loop-step">${index + 1}</span>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
  </li>`).join('');
  const includes = MONETIZATION.includes.map((item) => `<li>${icon('check', 16)}${esc(item)}</li>`).join('');
  return `<ol class="mz-loop">${steps}</ol>
  <div class="mz-includes">
    <h3>포함 내용</h3>
    <ul>${includes}</ul>
  </div>`;
}

// 참여 조건(사업자 등록 필수)과 그에 대한 질문 · 답
// 참여 조건 제목 + 질문 · 답 말풍선 (수익화 프로젝트 · NXR-LAB 상세페이지 공용)
function requirementBlock(item) {
  const pairs = item.qa.map((pair) => `<div class="mz-qa">
      <p class="mz-qa-q"><b aria-hidden="true">Q</b><span><span class="sr-only">질문: </span>${esc(pair.q)}</span></p>
      <div class="mz-qa-a">
        <b aria-hidden="true">A</b>
        <div>
          <span class="sr-only">답: </span>
          ${pair.a.map((line, index) => `<p${index === 0 ? ' class="mz-qa-lead"' : ''}>${esc(line)}</p>`).join('')}
          ${pair.note ? `<small>${esc(pair.note)}</small>` : ''}
        </div>
      </div>
    </div>`).join('');
  return `<div class="mz-require">
    <div class="mz-require-head">
      <span class="tag tag--accent">참여 조건</span>
      <h2 id="require-title">${esc(item.title)}</h2>
    </div>
    <div class="mz-qa-list">${pairs}</div>
  </div>`;
}

export function mzRequirement() {
  return requirementBlock(MONETIZATION.requirement);
}

// 3주 커리큘럼: 주차마다 펼치고 접는 목록 (1주차는 펼쳐 둡니다)
export function mzCurriculum() {
  const weeks = MONETIZATION.weeks.map((week, index) => {
    const lessons = week.lessons.map((lesson) => `<li>
        <h4>${esc(lesson.title)}</h4>
        <p>${lesson.points.map(esc).join(' · ')}</p>
      </li>`).join('');
    return `<details class="mz-week"${index === 0 ? ' open' : ''}>
      <summary>
        <span class="mz-week-no">${index + 1}<small>주차</small></span>
        <span class="mz-week-title"><strong>${esc(week.title)}</strong>${esc(week.goal)}</span>
      </summary>
      <div class="mz-week-body">
        <p>${esc(week.summary)}</p>
        <ol>${lessons}</ol>
      </div>
    </details>`;
  }).join('');
  return `<div class="mz-curriculum">${weeks}</div>`;
}

export function mzFaq() {
  return `<div class="care-faq">${MONETIZATION.faq.map((item) => `<details>
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join('')}</div>`;
}

// ── 사업 리서치 프로젝트 상세페이지 ──────────────────────────────
export function rsFacts() {
  return `<dl class="mz-facts">${RESEARCH.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

// 아이디어 → 근거 · 데이터 → 결정
export function rsFlow() {
  return `<ol class="rs-flow">${RESEARCH.flow.map((item) => `<li>
    <strong>${esc(item.title)}</strong>
    <span>${esc(item.text)}</span>
  </li>`).join('')}</ol>`;
}

// 사업의 기회: 시장 · 고객 · 경쟁 세 관점
export function rsViews() {
  return `<ul class="rs-views">${RESEARCH.views.map((item) => `<li>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.question)}</p>
    <small>${esc(item.keys)}</small>
  </li>`).join('')}</ul>`;
}

// 한 주의 흐름: 월요일 안내 → 분석 → 제출 → 금요일 발표
export function rsWeek() {
  return `<ol class="rs-week">${RESEARCH.week.map((item) => `<li>
    <span class="rs-week-when">${esc(item.when)}</span>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
  </li>`).join('')}</ol>`;
}

// 분석 내용 여섯 가지
export function rsItems() {
  return `<ol class="rs-items">${RESEARCH.items.map((item, index) => `<li>
    <h3><b>${index + 1}</b>${esc(item.title)}</h3>
    <ul>${list(item.points)}</ul>
  </li>`).join('')}</ol>`;
}

// 좋은 리서치 vs 나쁜 리서치
export function rsCompare() {
  return `<div class="rs-compare">
    <div class="rs-compare-good">
      <h3>좋은 리서치</h3>
      <ul>${RESEARCH.good.map((text) => `<li>${icon('check', 18)}${esc(text)}</li>`).join('')}</ul>
    </div>
    <div class="rs-compare-bad">
      <h3>나쁜 리서치</h3>
      <ul>${RESEARCH.bad.map((text) => `<li>${icon('close', 18)}${esc(text)}</li>`).join('')}</ul>
    </div>
  </div>`;
}

// ── NXR-LAB 상세페이지 ──────────────────────────────────────────
export function nxFacts() {
  return `<dl class="mz-facts">${NXR_LAB.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

// 혼자 할 때 → NXR-LAB에서
export function nxChanges() {
  const rows = NXR_LAB.changes.map((item) => `<tr>
      <td>${esc(item.before)}</td>
      <td>${esc(item.after)}</td>
    </tr>`).join('');
  return `<table class="mz-changes nx-changes">
    <thead><tr><th scope="col">혼자 할 때</th><th scope="col">NXR-LAB에서</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

// 혜택 세 가지
export function nxBenefits() {
  return `<ul class="nx-benefits">${NXR_LAB.benefits.map((item) => `<li>
    <span class="nx-benefit-label">${esc(item.label)}</span>
    <h3>${esc(item.title)}</h3>
    <ul>${list(item.points)}</ul>
    ${item.note ? `<small>${esc(item.note)}</small>` : ''}
  </li>`).join('')}</ul>`;
}

// 출결 · 상주 안내
export function nxRules() {
  return `<ol class="nx-rules">${NXR_LAB.rules.map((item) => `<li${item.strong ? ' class="is-strong"' : ''}>${esc(item.text)}</li>`).join('')}</ol>`;
}

export function nxRequirement() {
  return requirementBlock(NXR_LAB.requirement);
}

// ── 사업계획서 특화 프로젝트 상세페이지 ──────────────────────────
export function plFacts() {
  return `<dl class="mz-facts">${PLAN.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

export function plWorries() {
  return `<ul class="mz-worries">${PLAN.worries.map((item) => `<li>
    <p>${esc(item.text)}</p>
    <h3>${esc(item.title)}</h3>
  </li>`).join('')}</ul>`;
}

// 진행 흐름: 초안 제출 → 서면 첨삭 → 수정 → 1:1 리뷰
export function plSteps() {
  return `<ol class="rs-week">${PLAN.steps.map((item) => `<li>
    <span class="rs-week-when">${esc(item.when)}</span>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
  </li>`).join('')}</ol>`;
}

// 함께 다듬는 부분 (PSST)
export function plParts() {
  return `<ul class="rs-items pl-parts">${PLAN.parts.map((item) => `<li>
    <h3><b>${esc(item.mark)}</b><span>${esc(item.title)}<small>${esc(item.sub)}</small></span></h3>
    <ul>${list(item.points)}</ul>
  </li>`).join('')}</ul>`;
}

// OZ BizLab 자료 링크
export function plLinks({ base }) {
  return `<div class="pl-links">${PLAN.links.map((item) => `<a class="next-card" href="${base}${item.path}">
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.text)}</p>
    <span class="dest-more">바로가기 ${icon('arrow', 18)}</span>
  </a>`).join('')}</div>`;
}

export function plFaq() {
  return `<div class="care-faq">${PLAN.faq.map((item) => `<details>
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join('')}</div>`;
}

// 수익화 프로젝트 상세페이지의 모집 상태 표시와 신청 버튼. 마감(src/data/application.js 의 closed)이면 눌리지 않는 '모집 마감' 버튼이 됩니다.
export function mzStatus() {
  return APPLICATION.closed ? '<span class="tag tag--accent">모집 마감</span>' : '<span class="tag tag--accent">모집 중</span>';
}

export function mzApplyButton({ base, variant = '' }) {
  const cls = variant === 'band' ? 'btn btn--accent mz-apply-btn' : 'btn';
  return APPLICATION.closed
    ? `<button type="button" class="${cls}" disabled>모집이 마감되었습니다</button>`
    : `<a class="${cls}" href="${base}bizcare/programs/monetization/apply/">프로젝트 신청하기</a>`;
}

// 모집을 마감하면 상세페이지 · 신청서 화면에 들어오자마자 프로그램 목록으로 돌려보냅니다. (<head> 안에 넣습니다)
export function mzClosedRedirect({ base }) {
  return APPLICATION.closed ? `<script>location.replace('${base}bizcare/programs/')</script>` : '';
}
