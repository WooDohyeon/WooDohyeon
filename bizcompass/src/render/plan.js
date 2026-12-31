// 사업계획서 작성 (작성 툴 공간, /bizplan/) 의 공통 조각과 메인 페이지 조각
import { esc, icon } from './util.js';
import { SITE, CARE, BIZPLAN, companyMark, brandLogo } from './layout.js';
import { PLAN_ADMIN_ONLY, PLAN_FORMS, PLAN_SAMPLE, PLAN_EXAMPLES, PLAN_STEPS, PLAN_AI_STEPS, PLAN_FAQ, planForm } from '../data/plan.js';
import { buildPrompt } from '../lib/plan-doc.js';

const BIZPLAN_NAV = [
  { id: 'how', label: '작성 방법', path: 'bizplan/#how' },
  { id: 'forms', label: '양식', path: 'bizplan/#forms' },
  { id: 'faq', label: '자주 묻는 질문', path: 'bizplan/#faq' },
  { id: 'write', label: '내 사업계획서', path: 'bizplan/write/' },
];
const navLinks = (base, active) => BIZPLAN_NAV.map((item) => `<a href="${base}${item.path}"${item.id === active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`).join('');
const spaceLinks = (base) => `<a href="${base}">${esc(SITE.name)} <small>수강생 공간</small></a><a href="${base}bizcare/">${esc(CARE.name)} <small>수료생 공간</small></a>`;
const newPlan = (base) => `${base}bizplan/write/?form=`;

// 관리자에게만 여는 동안 다른 사람에게 보이는 안내. 뒤따르는 헤더 · 본문 · 바닥글은 plan.css 가 가립니다.
const closedGate = (base) => `<section class="bp-closed" aria-labelledby="bp-closed-title">
    <div class="gate-box">
      <span class="tag tag--second">준비 중</span>
      <h1 id="bp-closed-title">아직 준비하고 있습니다</h1>
      <p>사업계획서 작성은 준비를 마친 뒤 열립니다.</p>
      <div class="gate-actions"><a class="btn btn--accent" href="${base}">${esc(SITE.name)}으로 가기</a><a class="btn" href="${base}login/?next=${encodeURIComponent(`${base}bizplan/`)}">관리자 로그인</a></div>
    </div>
  </section>`;

// 한 줄 헤더. 펼침 메뉴(details) 닫기는 src/pages/plan-header.js 가 합니다.
export function bpHeader({ active = '', base }) {
  return `${PLAN_ADMIN_ONLY ? closedGate(base) : ''}<a class="skip-link" href="#main">본문으로 건너뛰기</a>
  <header class="bp-header">
    <div class="bp-header-row">
      <a class="brand brand--oz" href="${base}bizplan/" aria-label="${BIZPLAN.name} 홈">${brandLogo(base, BIZPLAN.name)}</a>
      <nav class="bp-header-nav" aria-label="주요 메뉴">
        ${navLinks(base, active)}
        <details class="bp-drop"><summary>다른 공간 <i class="bp-caret" aria-hidden="true"></i></summary><div class="bp-drop-panel">${spaceLinks(base)}</div></details>
      </nav>
      <div class="bp-header-side">
        <div class="site-auth" data-auth><a class="bp-login" href="${base}login/">로그인</a></div>
        <a class="btn btn--accent bp-header-cta" href="${newPlan(base)}">작성 시작하기</a>
        <details class="bp-drop bp-menu"><summary aria-label="메뉴">${icon('menu', 24)}</summary>
          <nav class="bp-drop-panel" aria-label="모바일 메뉴">${navLinks(base, active)}<hr />${spaceLinks(base)}<hr /><a href="${base}login/">로그인 · 내 계정</a></nav></details>
      </div>
    </div>
  </header>`;
}

export function bpFooter({ base }) {
  return `<footer class="bp-footer">
    <div class="wrap">
      <div class="bp-footer-top">
        <div>
          <a class="brand brand--oz" href="${base}bizplan/" aria-label="${BIZPLAN.name} 홈">${brandLogo(base, BIZPLAN.name)}</a>
          <p>${BIZPLAN.footer}</p>
        </div>
        <nav class="bp-footer-nav" aria-label="바닥글 메뉴">
          <div><h2>작성 툴</h2>${navLinks(base, '')}</div>
          <div><h2>지원사업</h2><a href="${base}programs/">지원사업 로드맵</a><a href="${base}forms/">서식</a></div>
          <div><h2>오즈코딩스쿨</h2><a href="${base}">${esc(SITE.name)}</a><a href="${base}bizcare/">${esc(CARE.name)}</a></div>
        </nav>
      </div>
      <div class="bp-footer-bottom">${companyMark(base)}<small>© 2026 오즈코딩스쿨 사업계획서 작성.</small></div>
    </div>
  </footer>`;
}

export const bpFormOptions = () => PLAN_FORMS.map((form) => `<option value="${form.id}">${esc(form.name)} ${form.year}</option>`).join('');
export const bpFormCount = () => String(PLAN_FORMS.length);
export const bpSampleIdea = () => esc(PLAN_SAMPLE.idea);

/** 첫 화면 아래: 아이디어별로 채운 양식 예시 (탭) */
export function bpExamples() {
  const pair = (label, value, note = '') => `<div><dt>${label}${note ? `<small>${note}</small>` : ''}</dt><dd>${esc(value)}</dd></div>`;
  return `<div class="bp-tabs" role="tablist" aria-label="예시 아이디어">${PLAN_EXAMPLES.map((item, index) => `<button type="button" role="tab" id="bp-tab-${index}" aria-controls="bp-example-${index}" aria-selected="${index === 0}"${index ? ' tabindex="-1"' : ''}>${esc(item.tab)}</button>`).join('')}</div>
  ${PLAN_EXAMPLES.map((item, index) => `<div class="bp-example" role="tabpanel" id="bp-example-${index}" aria-labelledby="bp-tab-${index}"${index ? ' hidden' : ''}>
    <p class="bp-example-title">예비창업패키지 예비창업자 사업계획서</p>
    <h3>□ 일반현황</h3>
    <dl>${pair('창업아이템명', item.item)}${pair('산출물', item.output, '(협약기간 내 목표)')}${pair('직업', item.job, '(직장명 기재 불가)')}${pair('기업(예정)명', item.company)}</dl>
    <h3>□ 창업 아이템 개요(요약)</h3>
    <dl>${pair('범주', item.category)}${pair('아이템 개요', item.summary)}</dl>
  </div>`).join('')}`;
}

/** 가상의 예비창업자가 적은 아이디어 한 줄 */
export function bpPerson() {
  const { person, idea } = PLAN_SAMPLE;
  return `<div class="bp-person">
    <div class="bp-person-card">
      <span class="bp-person-face" aria-hidden="true">${icon('user', 44)}</span>
      <span class="bp-person-tag">가상 인물</span>
      <strong>${esc(person.name)}</strong>
      <p>${esc(person.job)}</p>
      <p>${esc(person.story)}</p>
    </div>
    <div class="bp-person-idea">
      <p>입력창에는 이렇게 한 줄만 적었습니다</p>
      <blockquote>${esc(idea)}</blockquote>
      <p>그다음 질문에 답하면서 예비창업패키지 양식을 채워 갔습니다.</p>
    </div>
  </div>`;
}

// 단계마다 보여 줄 화면 조각 (PLAN_STEPS 와 같은 순서)
function stepViews() {
  const { idea, answers, body } = PLAN_SAMPLE;
  const lines = (count) => '<i></i>'.repeat(count);
  return [
    `<div class="bp-mock bp-mock--start"><span class="bp-mock-pill">${esc(PLAN_FORMS[0].name)} ${PLAN_FORMS[0].year}</span><p>${esc(idea)}</p><b class="bp-mock-btn">작성 시작하기</b></div>`,
    `<div class="bp-mock"><strong>질문에 답해 보세요</strong>${answers.map((item) => `<div class="bp-mock-qa"><p>${esc(item.ask)}</p><p>${esc(item.answer)}</p></div>`).join('')}</div>`,
    `<div class="bp-mock"><strong>1. 문제 인식 (Problem)_창업 아이템의 필요성</strong><div class="bp-mock-doc">${body.map((item) => `<p>◦ ${esc(item.title)}</p>${item.lines.map((line) => `<p>- ${esc(line)}</p>`).join('')}`).join('')}</div></div>`,
    `<div class="bp-mock"><div class="bp-mock-head"><strong>미리보기 · 받기</strong><b class="bp-mock-btn">PDF로 받기</b></div>
      <ul class="bp-mock-check"><li>${icon('check', 16)} 빈 항목</li><li>${icon('check', 16)} 개인정보</li><li>${icon('check', 16)} 분량</li></ul>
      <div class="bp-mock-pages"><span class="is-table"><b></b>${lines(5)}</span><span><b></b>${lines(8)}</span><span><b></b>${lines(6)}</span></div></div>`,
  ];
}

/** 작성 순서: 왼쪽 목록은 스크롤에 따라 강조되고, 오른쪽 화면이 차례로 겹칩니다. */
export function bpSteps() {
  const views = stepViews();
  const number = (index) => String(index + 1).padStart(2, '0');
  return `<div class="bp-story" id="bp-story">
    <ol class="bp-story-list" aria-hidden="true">${PLAN_STEPS.map((step, index) => `<li${index ? '' : ' class="is-on"'}><span>${number(index)}</span><strong>${esc(step.title)}</strong><p>${esc(step.text)}</p></li>`).join('')}</ol>
    <ol class="bp-story-views">${PLAN_STEPS.map((step, index) => `<li><div class="bp-story-text"><span>${number(index)}</span><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></div><div class="bp-story-view" aria-hidden="true">${views[index]}</div></li>`).join('')}</ol>
  </div>`;
}

export const bpForms = ({ base }) => `<ul class="bp-forms">${PLAN_FORMS.map((form) => `<li><a href="${newPlan(base)}${form.id}">
    <h3>${esc(form.name)}</h3><span>${esc(form.target)}</span><span>${form.year}</span><span>${esc(form.limit)}</span>
    <strong>이 양식으로 쓰기 ${icon('arrow', 16)}</strong>
  </a></li>`).join('')}</ul>`;

/** 툴이 실제로 만드는 AI 요청문을 예시 답변으로 보여 줍니다. */
export function bpAi() {
  const form = planForm('pre');
  const section = form.sections.find((item) => item.id === 'problem');
  const field = section.fields.find((item) => item.type === 'body');
  const values = Object.fromEntries(PLAN_SAMPLE.answers.map((item) => [item.key, item.answer]));
  const prompt = buildPrompt({ idea: PLAN_SAMPLE.idea, title: '', values }, form, section, field);
  return `<div class="bp-ai">
    <div class="bp-ai-chat"><p class="bp-ai-name">${icon('spark', 18)} 쓰던 AI <small>문제 인식 항목 다듬기</small></p><div class="bp-ai-prompt" tabindex="0" role="region" aria-label="AI 요청문 예시">${esc(prompt)}</div></div>
    <div class="bp-ai-steps"><h3>이렇게 씁니다</h3><ol>${PLAN_AI_STEPS.map((step, index) => `<li><span>${index + 1}</span><div><strong>${esc(step.title)}</strong><p>${esc(step.text)}</p></div></li>`).join('')}</ol></div>
  </div>`;
}

export const bpFaq = () => `<div class="bp-faq">${PLAN_FAQ.map((item, index) => `<details${index ? '' : ' open'}><summary>${esc(item.q)}<i aria-hidden="true"></i></summary><p>${esc(item.a)}</p></details>`).join('')}</div>`;
