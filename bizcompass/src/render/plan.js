// 사업계획서 작성 툴 메인 페이지(/plan/)의 조각
import { esc, icon } from './util.js';
import { PLAN_FORMS, PLAN_SAMPLE, PLAN_STEPS, PLAN_FAQ } from '../data/plan.js';

export const bpFormOptions = () => PLAN_FORMS.map((form) => `<option value="${form.id}">${esc(form.name)}</option>`).join('');
export const bpFormCount = () => String(PLAN_FORMS.length);
export const bpSampleIdea = () => esc(PLAN_SAMPLE.idea);

/** 질문에 답한 내용이 양식의 본문으로 옮겨지는 예시 */
export function bpSample() {
  const { answers, body } = PLAN_SAMPLE;
  return `<div class="bp-sample">
    <div class="bp-sample-ask">
      <h3>이렇게 답하면</h3>
      <dl>${answers.map((item) => `<div><dt>${esc(item.ask)}</dt><dd>${esc(item.answer)}</dd></div>`).join('')}</dl>
    </div>
    <div class="bp-paper bp-sample-paper">
      <p class="bp-doc-title">예비창업패키지 예비창업자 사업계획서</p>
      <h3 class="bp-doc-heading">1. 문제 인식 (Problem)_창업 아이템의 필요성</h3>
      ${body.map((item) => `<p class="bp-doc-line">◦ ${esc(item.title)}</p>${item.lines.map((line) => `<p class="bp-doc-line bp-doc-line--sub">- ${esc(line)}</p>`).join('')}`).join('')}
    </div>
  </div>`;
}

export const bpSteps = () => `<ol class="bp-steps">${PLAN_STEPS.map((step, index) => `<li><span>${index + 1}</span><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></li>`).join('')}</ol>`;

export const bpForms = ({ base }) => `<ul class="bp-forms">${PLAN_FORMS.map((form) => `<li>
    <div><h3>${esc(form.name)} <small>${form.year}</small></h3><p>${esc(form.target)}</p></div>
    <p class="bp-forms-meta">${form.sections.length}개 항목 · ${esc(form.limit)}</p>
    <a class="btn" href="${base}plan/write/?form=${form.id}" aria-label="${esc(form.name)} 양식으로 작성하기">작성하기 ${icon('arrow', 16)}</a>
  </li>`).join('')}</ul>`;

export const bpFaq = () => `<div class="bp-faq">${PLAN_FAQ.map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`).join('')}</div>`;
