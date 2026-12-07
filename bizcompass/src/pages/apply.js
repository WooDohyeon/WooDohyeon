// 수익화 프로젝트 신청서 작성 — 승인된 회원의 계정 정보를 채워 넣고, 글자 수를 확인한 뒤 저장합니다.
import { gateBox, tierGateBox } from './common.js';
import { watchSession, readHint, tierOf } from '../lib/auth.js';
import { submitApplication, applicationMessage } from '../lib/applications.js';
import { APPLICATION } from '../data/application.js';
import { CAMPS, COHORTS } from '../data/membership.js';

const form = document.getElementById('apply-form');
const loading = document.getElementById('apply-loading');
const gate = document.getElementById('apply-gate');
const done = document.getElementById('apply-done');
const message = document.getElementById('apply-message');
const submit = document.getElementById('apply-submit');

const LIMITS = { motivation: APPLICATION.motivation, plan: APPLICATION.plan };
const LABELS = { motivation: ['신청 동기를', '신청 동기는'], plan: ['프로젝트 계획을', '프로젝트 계획은'] };
let session = null;

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const length = (text) => text.trim().length;

function show(view) {
  loading.hidden = true;
  gate.hidden = view !== 'gate';
  form.hidden = view !== 'form';
  done.hidden = view !== 'done';
}

// ── 글자 수 ─────────────────────────────────────────────────────
function updateCount(name) {
  const field = form.elements[name];
  const { min, max } = LIMITS[name];
  const count = length(field.value);
  const box = form.querySelector(`[data-count-for="${name}"]`);
  const short = count < min;
  box.classList.toggle('is-ok', !short);
  box.innerHTML = `<span>${short ? `최소 ${min}자 · ${min - count}자 더 필요해요` : '작성 기준을 채웠어요'}</span><em><b>${count.toLocaleString('ko-KR')}</b> / ${max.toLocaleString('ko-KR')}자</em>`;
}

Object.keys(LIMITS).forEach((name) => {
  const field = form.elements[name];
  field.maxLength = LIMITS[name].max;
  field.addEventListener('input', () => updateCount(name));
  updateCount(name);
});

// ── 창업지원금 사용 예정 표 ─────────────────────────────────────
const BUDGET = APPLICATION.budget;
const budgetRows = document.getElementById('apply-budget-rows');
const budgetAdd = document.getElementById('apply-budget-add');
const budgetTotal = document.getElementById('apply-budget-total');
const won = (value) => `${Number(value || 0).toLocaleString('ko-KR')}원`;
const amountOf = (input) => Number(input.value.replace(/\D/g, '')) || 0;
const amountInputs = () => [...budgetRows.querySelectorAll('[data-budget-amount]')];

function addBudgetRow() {
  const row = document.createElement('div');
  row.className = 'apply-budget-row';
  row.innerHTML = `<span class="apply-budget-no"></span>
    <div class="apply-budget-amount"><input class="input" type="text" inputmode="numeric" data-budget-amount placeholder="0" aria-label="금액" /><span>원</span></div>
    <input class="input" type="text" data-budget-reason maxlength="${BUDGET.reasonMax}" placeholder="예) 광고비 – 인스타그램 광고 2주 집행" aria-label="상세 근거" />
    <button type="button" class="apply-budget-remove" data-budget-remove aria-label="이 항목 삭제">×</button>`;
  budgetRows.append(row);
  updateBudget();
}

function updateBudget() {
  const rows = [...budgetRows.children];
  rows.forEach((row, index) => {
    row.querySelector('.apply-budget-no').textContent = String(index + 1);
    row.querySelector('[data-budget-remove]').hidden = rows.length <= 1;
  });
  budgetAdd.hidden = rows.length >= BUDGET.maxRows;
  const sum = amountInputs().reduce((total, input) => total + amountOf(input), 0);
  budgetTotal.innerHTML = `합계 <b>${won(sum)}</b> / ${won(BUDGET.total)}<span>남은 금액 ${won(BUDGET.total - sum)}</span>`;
}

budgetRows.addEventListener('input', (event) => {
  const input = event.target.closest('[data-budget-amount]');
  if (input) {
    // 숫자만 받고, 다른 항목과 합쳐 총액을 넘으면 남은 금액까지만 들어갑니다.
    const others = amountInputs().filter((item) => item !== input).reduce((total, item) => total + amountOf(item), 0);
    const amount = Math.min(amountOf(input), Math.max(0, BUDGET.total - others));
    input.value = amount ? amount.toLocaleString('ko-KR') : '';
  }
  updateBudget();
});
budgetRows.addEventListener('click', (event) => {
  const button = event.target.closest('[data-budget-remove]');
  if (!button) return;
  button.closest('.apply-budget-row').remove();
  updateBudget();
});
budgetAdd.addEventListener('click', () => {
  addBudgetRow();
  budgetRows.lastElementChild.querySelector('[data-budget-amount]').focus();
});
for (let index = 0; index < BUDGET.rows; index += 1) addBudgetRow();

/** 표에 적은 항목들. 아무것도 적지 않은 줄은 뺍니다. */
function readBudget() {
  return [...budgetRows.children].map((row) => ({
    amount: amountOf(row.querySelector('[data-budget-amount]')),
    reason: row.querySelector('[data-budget-reason]').value.trim(),
    row,
  })).filter((item) => item.amount || item.reason);
}

// 고쳐 쓰기 시작하면 앞서 띄운 안내 문구를 지웁니다.
form.addEventListener('input', () => { message.hidden = true; });

// 전화번호: 숫자만 받아 010-0000-0000 모양으로 맞춥니다.
form.elements.phone.addEventListener('input', (event) => {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 11);
  event.target.value = digits.length < 4 ? digits
    : digits.length < 8 ? `${digits.slice(0, 3)}-${digits.slice(3)}`
    : digits.length < 11 ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
    : `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
});

// ── 입력값 ──────────────────────────────────────────────────────
function readForm() {
  const data = new FormData(form);
  const text = (name) => String(data.get(name) || '').trim();
  return {
    name: text('name'),
    phone: text('phone'),
    email: text('email'),
    camp: text('camp'),
    cohort: Number(data.get('cohort')),
    motivation: text('motivation'),
    plan: text('plan'),
    budget: readBudget(),
  };
}

/** 문제가 있으면 [안내 문구, 입력란] 을 돌려줍니다. */
function validate(values) {
  if (!values.name) return ['이름을 입력해 주세요.', form.elements.name];
  if (values.phone.replace(/\D/g, '').length < 9) return ['전화번호를 정확히 입력해 주세요.', form.elements.phone];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return ['이메일 주소 형식을 확인해 주세요.', form.elements.email];
  if (!CAMPS.includes(values.camp)) return ['캠프를 선택해 주세요.', form.elements.camp];
  if (!COHORTS.includes(values.cohort)) return ['기수를 선택해 주세요.', form.elements.cohort];
  for (const name of Object.keys(LIMITS)) {
    const { min, max } = LIMITS[name];
    const count = values[name].length;
    if (count < min) return [`${LABELS[name][0]} ${min}자 이상 적어 주세요. (지금 ${count}자)`, form.elements[name]];
    if (count > max) return [`${LABELS[name][1]} ${max}자까지 적을 수 있습니다.`, form.elements[name]];
  }
  const first = budgetRows.querySelector('[data-budget-amount]');
  if (!values.budget.length) return ['창업지원금 사용 예정을 한 항목 이상 적어 주세요.', first];
  for (const item of values.budget) {
    if (!item.amount) return ['창업지원금 사용 예정의 금액을 입력해 주세요.', item.row.querySelector('[data-budget-amount]')];
    if (!item.reason) return ['창업지원금 사용 예정의 상세 근거를 입력해 주세요.', item.row.querySelector('[data-budget-reason]')];
  }
  if (values.budget.reduce((total, item) => total + item.amount, 0) > BUDGET.total) return [`창업지원금 사용 예정 금액은 합계 ${won(BUDGET.total)}을 넘을 수 없습니다.`, first];
  return null;
}

function fail(text, field) {
  message.textContent = text;
  message.hidden = false;
  field?.focus();
}

// ── 화면 ────────────────────────────────────────────────────────
function showDone(application, { fresh }) {
  document.getElementById('apply-done-title').textContent = fresh ? '신청서가 접수되었습니다' : '이미 신청서를 제출했습니다';
  document.getElementById('apply-done-text').textContent = fresh
    ? `${application.name}님, ${APPLICATION.title} 신청이 접수되었습니다. 선발 결과는 따로 안내드립니다.`
    : `${application.name}님의 ${APPLICATION.title} 신청서가 이미 접수되어 있습니다.`;
  const rows = [
    ['이름', application.name], ['전화번호', application.phone], ['이메일', application.email],
    ['캠프 · 기수', `${application.camp} ${application.cohort}기`],
    ['신청 동기', application.motivation], ['프로젝트 계획', application.plan],
  ];
  const budget = Object.values(application.budget || {});
  if (budget.length) rows.push(['창업지원금 사용 예정', [...budget.map((item, index) => `${index + 1}. ${won(item.amount)} — ${item.reason}`), `합계 ${won(budget.reduce((total, item) => total + Number(item.amount || 0), 0))}`].join('\n')]);
  document.getElementById('apply-summary').innerHTML = rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');
  show('done');
  if (fresh) done.focus();
}

function fill(account) {
  const set = (name, value) => { if (value && !form.elements[name].value) form.elements[name].value = value; };
  set('name', account.name === account.email ? '' : account.name);
  set('email', account.email);
  if (CAMPS.includes(account.camp)) set('camp', account.camp);
  if (COHORTS.includes(account.cohort)) set('cohort', String(account.cohort));
}

async function start(account) {
  session = account;
  if (!account) {
    gate.innerHTML = gateBox('guest', { title: '로그인 후 신청서를 작성할 수 있어요', text: '신청자 정보는 로그인한 계정에서 불러옵니다. 로그인하면 이 페이지로 돌아옵니다.' });
    show('gate');
    return;
  }
  // 운영진 승인을 받은 회원만 신청할 수 있습니다. (데이터베이스 규칙도 같은 조건으로 막습니다)
  if (account.status !== 'approved') {
    gate.innerHTML = gateBox('pending', {});
    show('gate');
    return;
  }
  // 수료생 전용 프로그램입니다. (수강생은 신청할 수 없습니다)
  if (!['alumni', 'verified'].includes(tierOf(account))) {
    gate.innerHTML = tierGateBox('bizcare');
    show('gate');
    return;
  }
  fill(account);
  show('form');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.hidden = true;
  const values = readForm();
  const problem = validate(values);
  if (problem) {
    fail(...problem);
    return;
  }
  submit.disabled = true;
  submit.querySelector('span').textContent = '제출하는 중…';
  try {
    const budget = values.budget.map(({ amount, reason }) => ({ amount, reason }));
    const data = { ...values, budget, budgetTotal: budget.reduce((total, item) => total + item.amount, 0) };
    await submitApplication(APPLICATION.program, session.uid, data);
    showDone(data, { fresh: true });
  } catch (error) {
    fail(applicationMessage(error));
  } finally {
    submit.disabled = false;
    submit.querySelector('span').textContent = '신청서 제출하기';
  }
});

// 신청서를 여러 번 낼 수 있습니다: 접수 화면에서 누르면 계획 부분만 비우고 다시 작성합니다.
document.getElementById('apply-again').addEventListener('click', () => {
  ['motivation', 'plan'].forEach((name) => {
    form.elements[name].value = '';
    updateCount(name);
  });
  budgetRows.innerHTML = '';
  for (let index = 0; index < BUDGET.rows; index += 1) addBudgetRow();
  message.hidden = true;
  show('form');
  scrollTo({ top: 0 });
});

// 로그인한 적이 없는 브라우저에서는 인증 모듈을 부르지 않고 바로 로그인 안내를 보여 줍니다.
if (!readHint()) start(null);
else {
  let started = false;
  watchSession((account) => {
    if (started && account) return; // 같은 계정의 상태 갱신은 작성 중인 내용을 건드리지 않습니다.
    started = Boolean(account);
    start(account);
  });
}
