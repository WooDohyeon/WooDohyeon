// 사업계획서 작성 툴 — 승인된 회원(수강생 · 수료생)만 씁니다.
// 주소: /bizplan/write/ 목록 · ?form=양식 새로 만들기 · ?id=문서 작성 · ?id=문서&view=preview 미리보기
// 화면 확인은 편의이고, 저장한 내용의 실제 보호는 데이터베이스 규칙(businessPlans)이 합니다.
import { BASE, watchAccess, gateBox } from './common.js';
import './plan-header.js';
import { esc, icon } from '../render/util.js';
import { PLAN_ADMIN_ONLY, PLAN_FORMS, planForm } from '../data/plan.js';
import { loadPlans, createPlan, keepLocal, savePlan, removePlan } from '../lib/plans.js';
import { fieldKey, columnSum, won, sectionProgress, planProgress, composeDraft, buildPrompt, checkPlan, documentHtml, wordFile, fileName } from '../lib/plan-doc.js';

const START_KEY = 'bizcompass.plan.start'; // src/pages/plan.js 와 같은 이름
const app = document.getElementById('bp-app');
const state = { uid: '', plans: [], synced: true, plan: null, form: null, section: 0, status: 'saved' };

// 메인 페이지에서 적고 온 아이디어가 있으면 바로 문서를 만듭니다.
function startFromMain() {
  try {
    const start = JSON.parse(sessionStorage.getItem(START_KEY) || 'null');
    sessionStorage.removeItem(START_KEY);
    if (start?.idea && planForm(start.form)) begin(start.form, start.idea, true);
  } catch { /* 이어 쓸 내용이 없으면 그대로 진행합니다. */ }
}

// ── 화면 이동 ───────────────────────────────────────────────────
function go(query, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', `${location.pathname}${query}`);
}

function route() {
  if (!state.uid) return;
  flush();
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  state.plan = state.plans.find((plan) => plan.id === id) || null;
  state.form = state.plan && planForm(state.plan.form);
  if (state.plan && state.form) {
    const index = state.form.sections.findIndex((section) => section.id === params.get('section'));
    state.section = Math.max(0, index);
    state.status = saving.has(state.plan.id) ? 'dirty' : state.plan.localOnly ? 'local' : 'saved';
    if (params.get('view') === 'preview') drawPreview();
    else drawEditor();
  } else if (params.has('form')) drawNew(params.get('form'));
  else drawList(id ? '문서를 찾을 수 없습니다. 아래 목록에서 다시 골라 주세요.' : '');
}
addEventListener('popstate', route);

function open(query) {
  go(query);
  route();
  scrollTo(0, 0);
}

app.addEventListener('click', (event) => {
  const link = event.target.closest('[data-go]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  open(link.getAttribute('href'));
});

// ── 저장 ────────────────────────────────────────────────────────
const STATUS = {
  dirty: '저장하는 중…',
  saved: '저장됨',
  local: '이 브라우저에만 저장됨',
  failed: '저장하지 못했습니다. 내용을 따로 복사해 두세요.',
};
let timer = 0;
const saving = new Set(); // 서버로 보내는 중인 문서 id

function setStatus(status) {
  state.status = status;
  const box = document.getElementById('bp-status');
  if (!box) return;
  box.dataset.state = status;
  box.textContent = STATUS[status];
}

function changed() {
  const { plan, uid } = state;
  plan.updatedAt = Date.now();
  const kept = keepLocal(uid, plan);
  plan.localOnly = true;
  setStatus('dirty');
  clearTimeout(timer);
  timer = setTimeout(() => push(uid, plan, kept), 1200);
}

async function push(uid, plan, kept = true) {
  timer = 0;
  const sent = plan.updatedAt;
  saving.add(plan.id);
  let result = 'saved';
  try {
    await savePlan(uid, plan);
    if (plan.updatedAt === sent) plan.localOnly = false;
  } catch (error) {
    console.error('[plan]', error.message);
    result = kept ? 'local' : 'failed';
  }
  if (plan.updatedAt !== sent) return; // 보내는 동안 더 고쳤으면 다음 저장이 이어집니다.
  saving.delete(plan.id);
  if (state.plan === plan) setStatus(result);
}

function flush() {
  if (!timer) return;
  clearTimeout(timer);
  if (state.plan) push(state.uid, state.plan);
}
addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

function begin(formId, idea, replace = false) {
  const form = planForm(formId);
  const plan = createPlan(form.id, idea);
  // 아이디어를 넣을 자리로 표시한 칸 · 질문에 미리 적어 둡니다.
  form.sections.forEach((section) => section.fields.forEach((field) => {
    if (idea && field.idea) plan.values[fieldKey(section, field)] = idea;
    field.questions?.forEach((question) => { if (idea && question.idea) plan.values[fieldKey(section, field, question)] = idea; });
  }));
  state.plans.unshift(plan);
  state.plan = plan;
  changed();
  go(`?id=${plan.id}`, replace);
}

// ── 목록 ────────────────────────────────────────────────────────
const dateText = (time) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(time));

function drawList(message = '') {
  state.plans.sort((a, b) => b.updatedAt - a.updatedAt);
  const rows = state.plans.map((plan) => {
    const form = planForm(plan.form);
    if (!form) return '';
    const { percent } = planProgress(plan, form);
    const title = plan.title || '제목 없는 사업계획서';
    return `<li>
      <a class="bp-list-link" data-go href="?id=${plan.id}">
        <strong>${esc(title)}</strong>
        <span>${esc(form.name)} · ${dateText(plan.updatedAt)}에 고침${plan.localOnly ? ' · 이 브라우저에만 있음' : ''}</span>
      </a>
      <span class="bp-list-progress"><progress max="100" value="${percent}" aria-label="작성률"></progress>${percent}%</span>
      <button type="button" class="bp-text-btn" data-remove="${plan.id}" aria-label="${esc(title)} 삭제">삭제</button>
    </li>`;
  }).join('');
  app.innerHTML = `<div class="bp-head">
      <h1>내 사업계획서</h1>
      <a class="btn btn--accent" data-go href="?form=">새로 쓰기</a>
    </div>
    ${message ? `<p class="bp-alert" role="alert">${esc(message)}</p>` : ''}
    ${state.synced ? '' : '<p class="bp-alert" role="alert">서버에 저장된 문서를 불러오지 못해 이 브라우저에 있는 문서만 보여 드립니다. 새로고침하면 다시 불러옵니다.</p>'}
    ${rows ? `<ul class="bp-list">${rows}</ul>` : `<div class="bp-empty"><h2>아직 쓴 사업계획서가 없습니다</h2><p>양식을 고르면 첫 항목부터 질문으로 안내합니다.</p><a class="btn" data-go href="?form=">양식 고르기</a></div>`}`;
}

app.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  const plan = state.plans.find((item) => item.id === button.dataset.remove);
  if (!plan || !confirm(`‘${plan.title || '제목 없는 사업계획서'}’를 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
  button.disabled = true;
  try {
    await removePlan(state.uid, plan);
    state.plans = state.plans.filter((item) => item !== plan);
    drawList();
  } catch {
    drawList('삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
});

// ── 새로 만들기 ─────────────────────────────────────────────────
function drawNew(selected) {
  const current = planForm(selected)?.id || PLAN_FORMS[0].id;
  app.innerHTML = `<form class="bp-new" id="bp-new">
    <a class="bp-back" data-go href="?">${icon('back', 16)} 내 사업계획서</a>
    <h1>어떤 양식으로 쓸까요?</h1>
    <fieldset class="bp-choices"><legend class="sr-only">양식</legend>${PLAN_FORMS.map((form) => `<label>
      <input type="radio" name="form" value="${form.id}"${form.id === current ? ' checked' : ''} />
      <span><strong>${esc(form.name)} <small>${form.year}</small></strong>${esc(form.target)} · ${esc(form.limit)}</span>
    </label>`).join('')}</fieldset>
    <div class="field"><label for="bp-new-idea">아이디어 한 줄 <small>(선택)</small></label>
      <textarea class="input bp-area" id="bp-new-idea" name="idea" rows="2" maxlength="300" placeholder="누구의 어떤 문제를 무엇으로 푸는지 적어 주세요."></textarea></div>
    <button type="submit" class="btn btn--accent">작성 시작하기</button>
  </form>`;
}

app.addEventListener('submit', (event) => {
  if (event.target.id !== 'bp-new') return;
  event.preventDefault();
  begin(event.target.elements.form.value, event.target.elements.idea.value.trim(), true);
  route();
  scrollTo(0, 0);
});

// ── 작성 화면 ───────────────────────────────────────────────────
const link = (section, extra = '') => `?id=${state.plan.id}${section ? `&section=${section.id}` : ''}${extra}`;

function toolbar(preview) {
  const section = state.form.sections[state.section];
  return `<div class="bp-bar">
    <div class="bp-bar-title">
      <a class="bp-back" data-go href="?">${icon('back', 16)} 내 사업계획서</a>
      <input class="bp-title-input" id="bp-title" value="${esc(state.plan.title)}" maxlength="60" aria-label="문서 제목" placeholder="문서 제목" />
      <p>${esc(state.form.name)} ${state.form.year} · <span id="bp-status" role="status" data-state="${state.status}">${STATUS[state.status]}</span></p>
    </div>
    <nav class="bp-views" aria-label="화면">
      <a data-go href="${link(section)}"${preview ? '' : ' aria-current="page"'}>작성</a>
      <a data-go href="${link(section, '&view=preview')}"${preview ? ' aria-current="page"' : ''}>미리보기 · 받기</a>
    </nav>
  </div>`;
}

const navMark = (section) => {
  const { done, total } = sectionProgress(state.plan, section);
  return done === total ? `<span class="bp-nav-done">${icon('check', 14)}<span class="sr-only">다 채움</span></span>` : `<span>${done}/${total}</span>`;
};

function tableRows(section, field) {
  const key = fieldKey(section, field);
  const saved = Array.isArray(state.plan.values[key]) ? state.plan.values[key] : [];
  const rows = saved.length ? saved : [{}];
  return rows.map((row, index) => `<tr>${field.columns.map((column) => `<td data-label="${esc(column.label)}"><input value="${esc(row?.[column.key] ?? '')}" data-table="${key}" data-row="${index}" data-col="${column.key}"${column.number ? ' data-number inputmode="numeric"' : ''} aria-label="${index + 1}행 ${esc(column.label)}"${index === 0 ? ` placeholder="${esc(column.number ? won(Number(column.hint)) : column.hint)}"` : ''} /></td>`).join('')}
    <td class="bp-row-remove"><button type="button" class="bp-text-btn" data-row-remove="${index}" aria-label="${index + 1}행 삭제">${icon('close', 16)}</button></td></tr>`).join('');
}

function tableTotal(section, field) {
  const rows = state.plan.values[fieldKey(section, field)];
  return field.columns.filter((column) => column.number).map((column) => `${esc(column.label.replace('(원)', ''))} 합계 <strong>${won(columnSum(rows, column.key))}원</strong>`).join(' · ');
}

function fieldBox(section, field) {
  const key = fieldKey(section, field);
  const value = state.plan.values[key] ?? '';
  const id = `f-${key.replaceAll('.', '-')}`;
  const label = `${esc(field.label)}${field.optional ? ' <small>(해당할 때만)</small>' : ''}`;
  if (field.type === 'text') return `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" data-key="${key}" value="${esc(value)}" placeholder="${esc(field.hint)}" /></div>`;
  if (field.type === 'short') return `<div class="field"><label for="${id}">${label}</label><textarea class="input bp-area" id="${id}" data-key="${key}" rows="3" placeholder="${esc(field.hint)}">${esc(value)}</textarea></div>`;
  if (field.type === 'table') {
    return `<div class="field bp-table-field" data-table-field="${field.key}"><p class="field-label" id="${id}">${label}</p>
      <table class="bp-table" aria-labelledby="${id}"><thead><tr>${field.columns.map((column) => `<th scope="col">${esc(column.label)}</th>`).join('')}<th><span class="sr-only">행 삭제</span></th></tr></thead><tbody>${tableRows(section, field)}</tbody></table>
      <div class="bp-table-foot"><button type="button" class="bp-text-btn" data-row-add>+ 행 추가</button><p data-total>${tableTotal(section, field)}</p></div></div>`;
  }
  return `<div class="bp-body" data-body-field="${field.key}">
    <div class="bp-questions">
      <h2>질문에 답해 보세요</h2>
      <p>짧게 적어도 됩니다. 모르는 것은 비워 두세요.</p>
      ${field.questions.map((question) => {
        const qKey = fieldKey(section, field, question);
        const qId = `q-${qKey.replaceAll('.', '-')}`;
        return `<div class="field"><label for="${qId}">${esc(question.ask)}</label><textarea class="input bp-area" id="${qId}" data-key="${qKey}" rows="2">${esc(state.plan.values[qKey] ?? '')}</textarea></div>`;
      }).join('')}
      <div class="bp-actions">
        <button type="button" class="btn btn--accent" data-compose>답변으로 초안 만들기</button>
        <button type="button" class="btn" data-prompt>AI 요청문 복사</button>
      </div>
      <p class="bp-note" role="status" data-note>AI 요청문은 쓰던 AI(Claude, ChatGPT 등)에 붙여 넣으세요. 받은 글은 아래 본문에 붙여 넣으면 됩니다.</p>
    </div>
    <div class="field"><label for="${id}">${label}</label>
      <textarea class="input bp-area bp-area--body" id="${id}" data-key="${key}" rows="14" placeholder="◦ 소제목&#10; - 내용">${esc(value)}</textarea>
      <p class="field-hint" data-count="${key}"${field.min ? ` data-min="${field.min}"` : ''}>${countText(value, field.min)}</p></div>
  </div>`;
}

const countText = (value, min) => `${won(String(value).trim().length)}자${min ? ` / ${won(min)}자 이상 권장` : ''}`;

function drawEditor() {
  const { form } = state;
  const section = form.sections[state.section];
  const prev = form.sections[state.section - 1];
  const next = form.sections[state.section + 1];
  app.innerHTML = `${toolbar(false)}
    <div class="bp-editor">
      <nav class="bp-nav" aria-label="항목"><ol>${form.sections.map((item, index) => `<li><a data-go href="${link(item)}"${index === state.section ? ' aria-current="step"' : ''}>${esc(item.title)}<span data-nav="${item.id}">${navMark(item)}</span></a></li>`).join('')}</ol></nav>
      <div class="bp-sheet">
        <h1>${esc(section.title)}</h1>
        <ul class="bp-guide">${section.guide.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
        <div class="bp-fields">${section.fields.map((field) => fieldBox(section, field)).join('')}</div>
        <div class="bp-pager">
          ${prev ? `<a class="btn" data-go href="${link(prev)}">이전: ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="btn btn--second" data-go href="${link(next)}">다음: ${esc(next.title)}</a>` : `<a class="btn btn--second" data-go href="${link(section, '&view=preview')}">미리보기로</a>`}
        </div>
      </div>
    </div>`;
  app.querySelector('.bp-nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

const currentSection = () => state.form.sections[state.section];
const refreshNav = () => {
  const section = currentSection();
  const mark = app.querySelector(`[data-nav="${section.id}"]`);
  if (mark) mark.innerHTML = navMark(section);
};

app.addEventListener('input', ({ target }) => {
  if (!state.plan) return;
  const { values } = state.plan;
  if (target.id === 'bp-title') state.plan.title = target.value.trim();
  else if (target.dataset.key) {
    values[target.dataset.key] = target.value;
    const count = app.querySelector(`[data-count="${target.dataset.key}"]`);
    if (count) count.textContent = countText(target.value, Number(count.dataset.min) || 0);
  } else if (target.dataset.table) {
    if ('number' in target.dataset) {
      const digits = target.value.replace(/[^\d]/g, '').slice(0, 12);
      target.value = digits ? won(Number(digits)) : '';
    }
    const rows = Array.isArray(values[target.dataset.table]) ? values[target.dataset.table] : [];
    const index = Number(target.dataset.row);
    while (rows.length <= index) rows.push({});
    rows[index] = { ...rows[index], [target.dataset.col]: target.value };
    values[target.dataset.table] = rows;
    updateTotal(target.closest('[data-table-field]'));
  } else return;
  changed();
  refreshNav();
});

const fieldOf = (box, name) => currentSection().fields.find((field) => field.key === box.dataset[name]);
function updateTotal(box) {
  box.querySelector('[data-total]').innerHTML = tableTotal(currentSection(), fieldOf(box, 'tableField'));
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

app.addEventListener('click', async ({ target }) => {
  // 표: 행 추가 · 삭제
  const tableBox = target.closest('[data-table-field]');
  const add = target.closest('[data-row-add]');
  const remove = target.closest('[data-row-remove]');
  if (tableBox && (add || remove)) {
    const section = currentSection();
    const field = fieldOf(tableBox, 'tableField');
    const key = fieldKey(section, field);
    const rows = Array.isArray(state.plan.values[key]) && state.plan.values[key].length ? state.plan.values[key] : [{}];
    if (add) rows.push({});
    else rows.splice(Number(remove.dataset.rowRemove), 1);
    state.plan.values[key] = rows;
    tableBox.querySelector('tbody').innerHTML = tableRows(section, field);
    updateTotal(tableBox);
    if (add) tableBox.querySelector('tbody tr:last-child input').focus();
    else tableBox.querySelector('[data-row-add]').focus();
    changed();
    refreshNav();
    return;
  }
  // 본문: 초안 만들기 · AI 요청문
  const bodyBox = target.closest('[data-body-field]');
  if (bodyBox && target.closest('[data-compose], [data-prompt]')) {
    const section = currentSection();
    const field = fieldOf(bodyBox, 'bodyField');
    const note = bodyBox.querySelector('[data-note]');
    if (target.closest('[data-prompt]')) {
      const done = await copy(buildPrompt(state.plan, state.form, section, field));
      note.textContent = done ? '요청문을 복사했습니다. 쓰던 AI에 붙여 넣고, 받은 글을 아래 본문에 붙여 넣으세요. 숫자와 출처는 꼭 직접 확인하세요.' : '복사하지 못했습니다. 브라우저의 클립보드 권한을 확인해 주세요.';
      return;
    }
    const draft = composeDraft(state.plan, section, field);
    if (!draft) {
      note.textContent = '질문에 하나 이상 답하면 초안을 만들 수 있습니다.';
      return;
    }
    const area = bodyBox.querySelector('.bp-area--body');
    if (area.value.trim() && area.value.trim() !== draft && !confirm('본문에 쓴 내용을 답변으로 만든 초안으로 바꿀까요? 지금 본문은 사라집니다.')) return;
    area.value = draft;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    note.textContent = '본문에 초안을 넣었습니다. 문장을 이어 다듬어 주세요.';
    area.focus();
    area.scrollIntoView({ block: 'center' });
    return;
  }
  if (target.closest('[data-print]')) {
    const title = document.title;
    document.title = fileName(state.plan, state.form); // PDF 로 저장할 때의 파일 이름
    print();
    document.title = title;
  }
  if (target.closest('[data-word]')) {
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(wordFile(state.plan, state.form));
    anchor.download = `${fileName(state.plan, state.form)}.doc`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
  }
});

// ── 미리보기 ────────────────────────────────────────────────────
// A4 너비로 그려 본 높이로 쪽수를 어림합니다. (제출 양식에 옮기면 글꼴 · 여백에 따라 달라집니다)
function estimatePages(html) {
  const box = document.createElement('div');
  box.className = 'bp-paper bp-measure';
  box.innerHTML = html;
  document.body.append(box);
  const pages = Math.max(1, Math.ceil(box.scrollHeight / 971)); // A4 297mm 에서 위아래 여백 20mm 씩을 뺀 높이
  box.remove();
  return pages;
}

function drawPreview() {
  const { plan, form } = state;
  const html = documentHtml(plan, form);
  const issues = checkPlan(plan, form);
  const pages = estimatePages(html);
  const { percent } = planProgress(plan, form);
  app.innerHTML = `${toolbar(true)}
    <div class="bp-preview">
      <aside class="bp-check">
        <div class="bp-actions">
          <button type="button" class="btn btn--accent" data-print>PDF로 저장</button>
          <button type="button" class="btn" data-word>Word 파일 받기</button>
        </div>
        <p class="bp-note">PDF는 인쇄 창에서 ‘PDF로 저장’을 고르세요.</p>
        <dl><div><dt>작성률</dt><dd>${percent}%</dd></div><div><dt>분량</dt><dd${pages > form.pages ? ' class="is-over"' : ''}>약 ${pages}쪽 <small>/ ${esc(form.limit)}</small></dd></div></dl>
        <h2>제출 전에 확인하세요 ${issues.length ? `<span>${issues.length}</span>` : ''}</h2>
        ${issues.length ? `<ul>${issues.map(({ section, field, message }) => `<li><a data-go href="${link(section)}"><strong>${esc(section.title)} · ${esc(field.label)}</strong>${esc(message)}</a></li>`).join('')}</ul>` : '<p>빠진 항목이 없습니다. 숫자와 출처를 마지막으로 직접 확인하세요.</p>'}
      </aside>
      <article class="bp-paper" aria-label="문서 미리보기">${html}</article>
    </div>`;
}

// ── 회원 확인 ───────────────────────────────────────────────────
// 등급이 이미 정해져 있으면 바로 불리므로, 위의 값들이 모두 준비된 맨 끝에 둡니다.
let entered = '';
watchAccess(async ({ level, session }) => {
  if (level === 'member' && (!PLAN_ADMIN_ONLY || !session.uid || session.isAdmin)) {
    // 지난번 로그인 기록만 있는 동안에는(실제 로그인 확인 전) '확인하는 중' 을 그대로 둡니다.
    if (!session.uid || entered === session.uid) return;
    entered = session.uid;
    state.uid = session.uid;
    app.innerHTML = '<p class="bp-loading" role="status">내 사업계획서를 불러오는 중입니다…</p>';
    const loaded = await loadPlans(session.uid);
    if (entered !== session.uid) return;
    Object.assign(state, loaded);
    startFromMain();
    route();
    return;
  }
  flush(); // 로그아웃하기 직전에 쓴 내용을 이 브라우저에 남깁니다.
  Object.assign(state, { uid: '', plans: [], plan: null });
  entered = '';
  app.innerHTML = `<div class="bp-gate">${gateBox(level, { title: '로그인하고 사업계획서를 써 보세요', text: '승인된 수강생과 수료생이 이용할 수 있습니다.' })}<p><a href="${BASE}bizplan/">작성 툴 소개 보기</a></p></div>`;
});
