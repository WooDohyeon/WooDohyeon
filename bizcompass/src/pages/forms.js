import { BASE, currentAccess, openLoginModal } from './common.js';
import { submitFormRequest, requestMessage } from '../lib/form-requests.js';
import { loadForms, catalogForms } from '../lib/forms.js';
import { formCards } from '../render/forms.js';
import { esc } from '../render/util.js';
import { IR_CATEGORY } from '../lib/firebase-config.js';
import { CAMPS } from '../data/membership.js';

const grid = document.getElementById('form-grid');
const tabs = document.getElementById('form-tabs');
const search = document.getElementById('form-search');
const shown = document.getElementById('form-shown');
const empty = document.getElementById('form-empty');
const emptyTitle = document.getElementById('form-empty-title');
const emptyText = document.getElementById('form-empty-text');
const status = document.getElementById('form-status');

const state = { forms: catalogForms(), category: '', query: '', loaded: false };

function filtered() {
  const keyword = state.query.trim().toLowerCase();
  return state.forms.filter((form) => {
    // '전체'는 문서 서식만 보여 주고, IR자료는 그 분류를 눌렀을 때만 보여 줍니다.
    if (state.category ? form.category !== state.category : form.category === IR_CATEGORY) return false;
    if (!keyword) return true;
    return [form.title, form.description, form.category, form.formats.join(' ')].join(' ').toLowerCase().includes(keyword);
  });
}

function renderTabs() {
  const all = [...new Set(state.forms.map((form) => form.category))];
  // IR자료는 문서 서식 분류 뒤, 맨 끝에 둡니다.
  const categories = [...all.filter((name) => name !== IR_CATEGORY), ...all.filter((name) => name === IR_CATEGORY)];
  if (state.category && !categories.includes(state.category)) state.category = '';
  tabs.innerHTML = [['', '전체'], ...categories.map((name) => [name, name])]
    .map(([value, label]) => `<button type="button" class="chip" data-category="${esc(value)}" aria-pressed="${value === state.category}">${esc(label)}</button>`)
    .join('');
}

function render() {
  renderTabs();
  const result = filtered();
  // Storage 를 읽기 전에는 카탈로그를 상태 표시 없이 그대로 보여 줍니다.
  grid.innerHTML = formCards(state.loaded ? result : result.map(({ available, formats, ...form }) => form), BASE);
  grid.hidden = result.length === 0;
  empty.hidden = result.length !== 0;
  shown.textContent = String(result.length);
  if (!result.length) {
    const noForms = state.forms.length === 0;
    emptyTitle.textContent = noForms ? '아직 등록된 서식이 없어요' : '조건에 맞는 서식이 없어요';
    emptyText.textContent = noForms ? '서식이 등록되면 이곳에 표시됩니다.' : '검색어나 분류를 바꿔 다시 찾아보세요.';
  }
}

tabs.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  render();
});

search.addEventListener('input', () => {
  state.query = search.value;
  render();
});

// 서버에서 실제 파일 목록을 읽어 옵니다.
loadForms(BASE).then(({ forms, source }) => {
  state.forms = forms;
  state.loaded = true;
  grid.setAttribute('aria-busy', 'false');
  if (source === 'catalog' && forms.every((form) => !form.available)) {
    status.textContent = '서식 파일을 준비하고 있습니다. 잠시 후 다시 확인해 주세요.';
    status.hidden = false;
  }
  render();
});

// ── 서식 요청 ── 승인된 회원이면 누구나 요청할 수 있습니다. 요청은 관리자 페이지에서 확인합니다.
const requestDialog = document.getElementById('form-request-dialog');
const requestForm = document.getElementById('form-request-form');
const requestDone = document.getElementById('form-request-done');
const requestMessageBox = document.getElementById('form-request-message');
const requestSubmit = document.getElementById('form-request-submit');

function requestError(text, field) {
  requestMessageBox.textContent = text;
  requestMessageBox.hidden = !text;
  field?.focus();
}

document.getElementById('form-request-open').addEventListener('click', () => {
  const access = currentAccess();
  if (!access || access.level !== 'member') {
    openLoginModal(access?.level, '서식 요청은 회원만 할 수 있습니다.');
    return;
  }
  requestForm.hidden = false;
  requestDone.hidden = true;
  // 로그인한 계정의 이름 · 캠프를 미리 채워 둡니다. (고칠 수 있습니다)
  const { name, camp } = requestForm.elements;
  if (!name.value) name.value = access.session?.name || '';
  if (!camp.value && CAMPS.includes(access.session?.camp)) camp.value = access.session.camp;
  requestError('');
  requestDialog.showModal();
});

requestDialog.addEventListener('click', (event) => {
  if (event.target === requestDialog || event.target.closest('[data-request-close]')) requestDialog.close();
});

requestForm.addEventListener('input', () => requestError(''));

requestForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = requestForm.elements.name.value.trim();
  const camp = requestForm.elements.camp.value;
  const detail = requestForm.elements.detail.value.trim();
  if (!name) return requestError('작성자 명을 입력해 주세요.', requestForm.elements.name);
  if (!CAMPS.includes(camp)) return requestError('캠프를 선택해 주세요.', requestForm.elements.camp);
  if (!detail) return requestError('요청 내용을 입력해 주세요.', requestForm.elements.detail);
  requestError('');
  requestSubmit.disabled = true;
  requestSubmit.querySelector('span').textContent = '보내는 중…';
  try {
    await submitFormRequest(currentAccess()?.session, { name, camp, detail });
    requestForm.reset();
    requestForm.hidden = true;
    requestDone.hidden = false;
    requestDone.focus();
  } catch (error) {
    requestError(requestMessage(error));
  } finally {
    requestSubmit.disabled = false;
    requestSubmit.querySelector('span').textContent = '요청 보내기';
  }
  return undefined;
});
