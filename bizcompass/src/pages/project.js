// 수익화 프로젝트 운영 페이지 — 오늘 날짜에 맞춰 진행 상태와 '이번 주'를 보여 주고, 체크 표시를 기억합니다.
// 체크 표시는 이 브라우저에만 저장합니다. (서버에 보내지 않습니다)
import './common.js';

// 전용 화면이라, 수료생이 아닐 때 나오는 안내의 'OZ BizCare 메인으로' 버튼은 감춥니다. (src/styles/bizcare.css 의 .pj-page)
document.body.classList.add('pj-page');

const data = JSON.parse(document.body.dataset.pj || '{}');
const KEY = `bizcare.project.${data.cohort || ''}`;

// 한국 시간의 오늘 날짜 'YYYY-MM-DD'. 주소에 ?today=2027-01-05 를 붙이면 그 날짜의 화면을 미리 볼 수 있습니다.
const preview = new URLSearchParams(location.search).get('today');
const today = /^\d{4}-\d{2}-\d{2}$/.test(preview || '') ? preview : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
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

// 주차마다 상태를 붙이고, 이번 주(시작 전에는 1주차)를 펼칩니다.
document.querySelectorAll('[data-pj-week]').forEach((week) => {
  const index = Number(week.dataset.pjWeek);
  const state = week.querySelector('[data-pj-state]');
  const current = now === index;
  const done = now === 'after' || (typeof now === 'number' && index < now);
  state.textContent = current ? '진행 중' : done ? '지난 주' : '예정';
  state.classList.toggle('is-now', current);
  week.open = current || (now === 'before' && index === 0);
});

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
  document.querySelectorAll('[data-pj-week]').forEach((week) => {
    const mine = [...week.querySelectorAll('[data-pj-check]')];
    const count = mine.filter((box) => box.checked).length;
    document.querySelectorAll(`[data-pj-progress="${week.dataset.pjWeek}"]`).forEach((bar) => {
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

// '이번 주 할 일 보기' 로 내려갈 때 그 주차를 펼칩니다.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#week-"]');
  const week = link && document.querySelector(link.getAttribute('href'));
  if (week) week.open = true;
});
