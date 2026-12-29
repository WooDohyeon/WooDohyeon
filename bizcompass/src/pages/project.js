// 수익화 프로젝트 운영 페이지 — 합격자만 볼 수 있습니다.
// 오늘 날짜에 맞춰 진행 상태와 '이번 주'를 보여 주고, 탭(대시보드 · 주차 · 종료 후)을 바꾸고, 체크 표시를 기억합니다.
// 체크 표시는 이 브라우저에만 저장합니다. (서버에 보내지 않습니다)
import { watchAccess, currentAccess, gateBox } from './common.js';
import { loadLicenses, submitLicense, licenseMessage } from '../lib/biz-license.js';
import { loadSign, completeSign } from '../lib/project-sign.js';
import { loadHomework, saveHomework } from '../lib/project-homework.js';


const data = JSON.parse(document.body.dataset.pj || '{}');
const KEY = `bizcare.project.${data.cohort || ''}`;

// ── 합격자 확인 ─────────────────────────────────────────────────
// 관리자가 신청서 화면에서 합격 처리한 회원(participant)과 관리자만 내용을 봅니다.
// 내용은 CSS 가 가리고 있다가, 합격자로 확인되면 <html data-pj-ok> 를 붙여 보여 줍니다.
const gate = document.getElementById('pj-gate');
function guard(access) {
  if (!access) return;
  const session = access.session;
  const allowed = Boolean(session && session.status === 'approved' && (session.participant || session.isAdmin));
  document.documentElement.toggleAttribute('data-pj-ok', allowed);
  if (allowed) {
    startLicense(session.uid);
    startSign(session.uid);
    startHomework(session.uid);
    return;
  }
  // 지난번 로그인 기록만 있는 동안에는(실제 로그인 확인 전) '확인하는 중' 을 그대로 둡니다.
  if (session && !session.uid) return;
  const box = !session ? gateBox('guest', { title: '수익화 프로젝트 참여자 공간입니다', text: '수익화 프로젝트 합격자만 이용할 수 있습니다. 합격자라면 로그인해 주세요.' })
    : session.status !== 'approved' ? gateBox('pending', {})
      : `<div class="gate-box">
          <span class="tag tag--second">합격자 전용</span>
          <h3>수익화 프로젝트 합격자만 볼 수 있어요</h3>
          <p>이 계정은 참여자로 등록되어 있지 않습니다. 합격 안내를 받았는데 보이지 않는다면 사업개발 코치에게 알려 주세요.</p>
        </div>`;
  gate.innerHTML = `<div class="wrap">${box}</div>`;
}

// ── 사업자등록증 제출하기 ───────────────────────────────────────
const license = {
  uid: '',
  form: document.getElementById('pj-license-form'),
  input: document.getElementById('pj-license-input'),
  name: document.getElementById('pj-license-name'),
  submit: document.getElementById('pj-license-submit'),
  state: document.getElementById('pj-license-state'),
  done: document.getElementById('pj-license-done'),
  error: document.getElementById('pj-license-error'),
};
const dateText = (time) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(time));

function licenseError(text) {
  license.error.textContent = text;
  license.error.hidden = !text;
}

// 제출할 때마다 한 건씩 따로 남습니다. 낸 것을 최근 순으로 모두 보여 줍니다.
function showLicense(records) {
  license.records = records;
  const done = records.length > 0;
  license.state.textContent = done ? `제출 완료${records.length > 1 ? ` · ${records.length}건` : ''}` : '미제출';
  license.state.classList.toggle('is-done', done);
  license.done.hidden = !done;
  license.done.replaceChildren(...records.map((record) => {
    const item = document.createElement('li');
    item.textContent = `${dateText(record.createdAt)} 제출 · ${record.fileName}`;
    return item;
  }));
  license.submit.textContent = done ? '추가로 제출하기' : '제출하기';
}

// 합격자로 확인되면 한 번만 제출 여부를 불러옵니다.
async function startLicense(uid) {
  if (!uid || license.uid === uid) return;
  license.uid = uid;
  try {
    showLicense(await loadLicenses(uid));
  } catch (error) {
    license.state.textContent = '확인 실패';
    licenseError(licenseMessage(error));
  }
}

// ── 신청서 서명하기 ──
const sign = {
  uid: '',
  submit: document.getElementById('pj-sign-submit'),
  state: document.getElementById('pj-sign-state'),
  done: document.getElementById('pj-sign-done'),
  error: document.getElementById('pj-sign-error'),
};

function signError(text) {
  sign.error.textContent = text;
  sign.error.hidden = !text;
}

function showSign(record) {
  const done = Boolean(record);
  sign.state.textContent = done ? '서명 완료' : '미완료';
  sign.state.classList.toggle('is-done', done);
  sign.done.hidden = !done;
  sign.done.textContent = done ? `${new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(new Date(record.createdAt))}에 서명 완료로 표시했어요.` : '';
  sign.submit.hidden = done;
  sign.submit.disabled = done;
}

async function startSign(uid) {
  if (!uid || sign.uid === uid) return;
  sign.uid = uid;
  try {
    showSign(await loadSign(uid));
  } catch {
    sign.state.textContent = '확인 실패';
    signError('서명 완료 여부를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');
  }
}

sign.submit.addEventListener('click', async () => {
  if (!sign.uid || sign.submit.disabled) return;
  signError('');
  sign.submit.disabled = true;
  try {
    showSign(await completeSign(sign.uid));
  } catch {
    sign.submit.disabled = false;
    signError('서명 완료로 표시하지 못했습니다. 잠시 후 다시 눌러 주세요.');
  }
});

// ── 주차별 과제 제출하기 ────────────────────────────────────────
// 주차 탭마다 과제 폼이 하나씩 있습니다. 낸 내용이 있으면 칸에 채워 보여 주고, 고쳐서 다시 낼 수 있습니다.
// 적는 중인 내용은 이 브라우저에 임시로 저장해, 화면을 닫았다 열어도 이어서 쓸 수 있습니다.
const homeworks = [...document.querySelectorAll('[data-pj-hw]')].map((section) => ({
  week: section.dataset.pjHw,
  form: section.querySelector('form'),
  fields: [...section.querySelectorAll('textarea')],
  url: section.querySelector('input[name="url"]'),
  modes: [...section.querySelectorAll('input[type="radio"]')],
  link: section.querySelector('[data-hw-link]'),
  tasks: section.querySelector('[data-hw-tasks]'),
  submit: section.querySelector('[data-hw-submit]'),
  state: section.querySelector('[data-hw-state]'),
  done: section.querySelector('[data-hw-done]'),
  error: section.querySelector('[data-hw-error]'),
}));
let homeworkUid = '';
const draftKey = (hw) => `${KEY}.homework.${homeworkUid}.w${hw.week}`;
const timeText = (time) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(time));

function hwError(hw, text) {
  hw.error.textContent = text;
  hw.error.hidden = !text;
}

// 제출 방법: 'form'(여기에 직접 적기) · 'link'(링크로 제출하기)
const modeOf = (hw) => (hw.modes.find((radio) => radio.checked)?.value === 'link' ? 'link' : 'form');
function setMode(hw, mode) {
  hw.modes.forEach((radio) => { radio.checked = radio.value === mode; });
  hw.link.hidden = mode !== 'link';
  hw.tasks.hidden = mode === 'link';
}
const draftOf = (hw) => ({ ...Object.fromEntries(hw.fields.map((field) => [field.name, field.value])), url: hw.url.value, mode: modeOf(hw) });

function showHomework(hw, record) {
  hw.record = record;
  const done = Boolean(record);
  hw.state.textContent = done ? '제출 완료' : '미제출';
  hw.state.classList.toggle('is-done', done);
  hw.done.hidden = !done;
  hw.done.textContent = done ? `${timeText(record.updatedAt)}에 제출했어요. 고친 뒤 다시 제출하면 새 내용으로 바뀝니다.` : '';
  hw.submit.textContent = done ? '수정해서 다시 제출하기' : '제출하기';
}

function readDraft(hw) {
  try {
    return JSON.parse(localStorage.getItem(draftKey(hw)) || 'null');
  } catch {
    return null;
  }
}

async function startHomework(uid) {
  if (!uid || homeworkUid === uid) return;
  homeworkUid = uid;
  await Promise.all(homeworks.map(async (hw) => {
    try {
      const record = await loadHomework(uid, hw.week);
      const draft = readDraft(hw);
      // 적다 만 내용이 있으면 그것을, 없으면 낸 내용을 칸에 채웁니다.
      const filled = draft || record || {};
      hw.fields.forEach((field) => { field.value = String(filled[field.name] || ''); });
      hw.url.value = String(filled.url || '');
      setMode(hw, draft ? draft.mode : record?.url ? 'link' : 'form');
      showHomework(hw, record);
      hw.submit.disabled = false;
    } catch {
      hw.state.textContent = '확인 실패';
      hwError(hw, '과제를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');
    }
  }));
}

homeworks.forEach((hw) => {
  hw.form.addEventListener('input', () => {
    hwError(hw, '');
    setMode(hw, modeOf(hw));
    if (!homeworkUid) return;
    try {
      localStorage.setItem(draftKey(hw), JSON.stringify(draftOf(hw)));
    } catch { /* 임시 저장을 못 해도 제출은 됩니다 */ }
  });
  hw.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!homeworkUid || hw.submit.disabled) return;
    const byLink = modeOf(hw) === 'link';
    const address = hw.url.value.trim();
    if (byLink && !/^https?:\/\/\S+\.\S+$/.test(address)) {
      hwError(hw, '과제 링크를 https:// 로 시작하는 주소로 적어 주세요.');
      hw.url.focus();
      return;
    }
    const empty = byLink ? null : hw.fields.find((field) => !field.value.trim());
    if (empty) {
      hwError(hw, '비어 있는 칸이 있습니다. 모든 칸을 적은 뒤 제출해 주세요.');
      empty.focus();
      return;
    }
    const label = hw.submit.textContent;
    hwError(hw, '');
    hw.submit.disabled = true;
    hw.submit.textContent = '제출하는 중…';
    try {
      // 링크로 내면 링크만, 직접 적으면 적은 글만 남습니다.
      showHomework(hw, await saveHomework(homeworkUid, hw.week, byLink ? { url: address } : Object.fromEntries(hw.fields.map((field) => [field.name, field.value.trim()]))));
      try { localStorage.removeItem(draftKey(hw)); } catch { /* 그대로 둡니다 */ }
    } catch {
      hw.submit.textContent = label;
      hwError(hw, '제출하지 못했습니다. 잠시 후 다시 눌러 주세요.');
    } finally {
      hw.submit.disabled = false;
    }
  });
});

license.input.addEventListener('change', () => {
  const file = license.input.files[0];
  license.name.textContent = file ? file.name : '선택한 파일 없음';
  license.submit.disabled = !file;
  licenseError('');
});

license.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!license.uid || license.submit.disabled) return;
  const label = license.submit.textContent;
  licenseError('');
  license.submit.disabled = true;
  license.input.disabled = true;
  license.submit.textContent = '올리는 중…';
  try {
    showLicense([await submitLicense(license.uid, license.input.files[0]), ...(license.records || [])]);
    license.input.value = '';
    license.name.textContent = '선택한 파일 없음';
  } catch (error) {
    license.submit.textContent = label;
    license.submit.disabled = false;
    licenseError(licenseMessage(error));
  } finally {
    license.input.disabled = false;
  }
});

watchAccess(guard);
guard(currentAccess());

// 한국 시간의 오늘 날짜 'YYYY-MM-DD'. 주소에 ?today=2027-01-05 를 붙이면 그 날짜의 화면을 미리 볼 수 있습니다.
const preview = new URLSearchParams(location.search).get('today');
const today = /^\d{4}-\d{2}-\d{2}$/.test(preview || '') ? preview : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());

// 강의 링크: 강의 날짜 0시(한국 시간)에 열리고, 강의가 끝나는 시각에 닫혀 '강의 종료'로 바뀝니다.
// 미리 보기(?today=날짜)에서는 그 날짜의 0시로 봅니다. ?now=2027-01-05T11:30 처럼 시각까지 적으면 그 시각으로 봅니다.
const previewNow = new URLSearchParams(location.search).get('now');
const clock = () => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(previewNow || '') ? Date.parse(`${previewNow}:00+09:00`) : preview === today ? Date.parse(`${today}T00:00:00+09:00`) : Date.now());
function showLectures() {
  document.querySelectorAll('.pj-lecture-link').forEach((cell) => {
    const link = cell.querySelector('a');
    if (!link) return;
    const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(clock()));
    const opened = !link.dataset.pjLectureOpen || day >= link.dataset.pjLectureOpen;
    const closeAt = Date.parse(link.dataset.pjLectureClose || '');
    const closed = clock() >= closeAt;
    link.hidden = !opened || closed;
    const wait = cell.querySelector('[data-pj-lecture-wait]');
    if (wait) wait.hidden = opened;
    const end = cell.querySelector('[data-pj-lecture-closed]');
    if (end) end.hidden = !closed;
    // 화면을 켜 둔 채로 끝나는 시각이 되면 그때 닫습니다. (하루 안에 끝나는 강의만 예약)
    const left = closeAt - clock();
    if (left > 0 && left < 86400000 && !cell.dataset.timer) cell.dataset.timer = String(setTimeout(showLectures, left + 500));
  });
}
showLectures();
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

// 지금 단계: 'before' · 주차 번호(0부터) · 'after'
function phase() {
  if (today < data.start) return 'before';
  if (today > data.end) return 'after';
  const index = data.weeks.findIndex((week) => today <= week.end);
  return index < 0 ? data.weeks.length - 1 : index;
}
const now = phase();

// ── 진행 상태 ───────────────────────────────────────────────────
const status = document.getElementById('pj-status');
if (now === 'before') {
  const left = daysBetween(today, data.start);
  status.textContent = `${data.cohort} · 시작 D-${left}`;
  document.querySelectorAll('[data-pj-dday]').forEach((tag) => { tag.textContent = `시작 D-${left}`; });
} else if (now === 'after') status.textContent = `${data.cohort} · 운영 종료`;
else status.textContent = `${data.cohort} · ${now + 1}주차 진행 중`;

document.querySelectorAll('[data-pj-now]').forEach((card) => { card.hidden = card.dataset.pjNow !== String(now); });

// 주차마다 상태(진행 중 · 지난 주 · 예정)를 붙입니다.
document.querySelectorAll('[data-pj-state]').forEach((state) => {
  const index = Number(state.dataset.pjState);
  const current = now === index;
  const done = now === 'after' || (typeof now === 'number' && index < now);
  state.textContent = current ? '진행 중' : done ? '지난 주' : '예정';
  state.classList.toggle('is-now', current);
});
// 탭에도 이번 주를 표시합니다.
document.querySelectorAll('[data-pj-tab]').forEach((tab) => {
  tab.classList.toggle('is-now', typeof now === 'number' ? tab.dataset.pjTab === `week-${now + 1}` : now === 'after' && tab.dataset.pjTab === 'after');
});

// ── 탭 ──────────────────────────────────────────────────────────
// 주소 끝의 #week-2 같은 이름으로 탭을 엽니다. 이름이 없으면 대시보드입니다.
function showTab(scroll) {
  const id = data.tabs.includes(location.hash.slice(1)) ? location.hash.slice(1) : data.tabs[0];
  document.querySelectorAll('[data-pj-tab]').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.pjTab === id)));
  document.querySelectorAll('[data-pj-panel]').forEach((panel) => { panel.hidden = panel.dataset.pjPanel !== id; });
  if (!scroll) return;
  // 탭을 바꾸면 탭 줄이 화면 위에 오도록 올려 줍니다. (이미 위쪽이면 그대로)
  const top = document.querySelector('.pj-hero').getBoundingClientRect().bottom + scrollY;
  if (scrollY > top) scrollTo({ top });
}
addEventListener('hashchange', () => showTab(true));
showTab(false);

// ── 체크 표시 ───────────────────────────────────────────────────
function readChecks() {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set();
  }
}
const checks = readChecks();
const boxes = [...document.querySelectorAll('[data-pj-check]')];

function renderProgress() {
  data.weeks.forEach((_, index) => {
    const mine = boxes.filter((box) => box.dataset.pjCheck.startsWith(`w${index + 1}-`));
    const count = mine.filter((box) => box.checked).length;
    document.querySelectorAll(`[data-pj-progress="${index}"]`).forEach((bar) => {
      bar.querySelector('b').textContent = count;
      bar.querySelector('em').style.width = `${mine.length ? (count / mine.length) * 100 : 0}%`;
      bar.classList.toggle('is-done', mine.length > 0 && count === mine.length);
    });
  });
}

boxes.forEach((box) => {
  box.checked = checks.has(box.dataset.pjCheck);
  box.addEventListener('change', () => {
    if (box.checked) checks.add(box.dataset.pjCheck);
    else checks.delete(box.dataset.pjCheck);
    try {
      localStorage.setItem(KEY, JSON.stringify([...checks]));
    } catch { /* 저장하지 못해도 화면은 그대로 씁니다 */ }
    renderProgress();
  });
});
renderProgress();
