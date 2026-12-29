// 수익화 프로젝트 운영 페이지 조각 (/project/)
// BizLab · BizCare 메뉴와 떨어진 전용 화면이라, 머리글과 바닥글도 여기서 따로 만듭니다.
// 날짜에 따라 달라지는 부분(진행 상태 · 이번 주 · 체크 표시)은 src/pages/project.js 가 화면에서 채웁니다.
import { esc, icon } from './util.js';
import { brandLogo, companyMark } from './layout.js';
import { MONETIZATION, KAKAO_MENTORING_URL } from '../data/bizcare.js';
import { PROJECT } from '../data/project.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
// '2026-12-28' → '12.28(월)'
function dayText(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${month}.${day}(${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]})`;
}
const rangeText = (week) => `${dayText(week.start)} ~ ${dayText(week.end)}`;

export function pjFacts() {
  return `<dl class="mz-facts pj-facts">${PROJECT.facts.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

// 탭: 대시보드 · 1~3주차 · 종료 후. 주소 끝의 #dashboard · #week-1 · #after 로도 열립니다.
export const PJ_TABS = [
  { id: 'dashboard', label: '대시보드' },
  ...MONETIZATION.weeks.map((week, index) => ({ id: `week-${index + 1}`, label: `${index + 1}주차` })),
  { id: 'after', label: '종료 후' },
];

export function pjTabs() {
  const tabs = PJ_TABS.map((tab, index) => `<a class="pj-tab" href="#${tab.id}" role="tab" id="pj-tab-${tab.id}" aria-controls="pj-panel-${tab.id}" aria-selected="${index === 0}" data-pj-tab="${tab.id}">${esc(tab.label)}</a>`).join('');
  return `<nav class="pj-tabs" aria-label="수익화 프로젝트 메뉴"><div class="wrap" role="tablist">${tabs}</div></nav>`;
}

const progress = (index, total) => `<div class="pj-progress" data-pj-progress="${index}"><span><b>0</b> / ${total} 완료</span><i><em></em></i></div>`;

// 지금 할 일 카드. 화면에서 날짜에 맞는 카드 하나만 남깁니다. (data-pj-now: before · 0,1,2 · after)
export function pjNow() {
  const prep = PROJECT.prep.map((item) => `<li>${icon('check', 16)}<div><strong>${esc(item.title)}</strong><p>${esc(item.text)}</p></div></li>`).join('');
  const before = `<article class="pj-now" data-pj-now="before">
    <div class="pj-now-head">
      <span class="tag tag--accent" data-pj-dday>시작 전</span>
      <h2>시작 전에 준비해 주세요</h2>
      <p>프로젝트는 ${dayText(PROJECT.start)}에 시작합니다. 그 전에 아래 세 가지를 해 두면 1주차를 바로 시작할 수 있습니다.</p>
    </div>
    <ul class="pj-prep">${prep}</ul>
  </article>`;
  const weeks = MONETIZATION.weeks.map((week, index) => `<article class="pj-now" data-pj-now="${index}" hidden>
    <div class="pj-now-head">
      <span class="tag tag--accent">${index + 1}주차 진행 중 · ${rangeText(PROJECT.weeks[index])}</span>
      <h2>${esc(week.title)}</h2>
      <p>${esc(week.goal)}.</p>
    </div>
    <div class="pj-now-foot">
      ${progress(index, week.lessons.length)}
      <a class="btn btn--accent" href="#week-${index + 1}">이번 주 할 일 보기</a>
    </div>
  </article>`).join('');
  const after = `<article class="pj-now" data-pj-now="after" hidden>
    <div class="pj-now-head">
      <span class="tag">운영 종료</span>
      <h2>3주 과정을 마쳤습니다</h2>
      <p>수고하셨습니다. 지원금 안내와 다음 단계는 종료 후 탭에서 확인하세요.</p>
    </div>
    <div class="pj-now-foot"><a class="btn btn--accent" href="#after">종료 후 안내 보기</a></div>
  </article>`;
  return before + weeks + after;
}

// 신청서 서명하기 (대시보드, 지금 할 일 카드 바로 밑 왼쪽). 완료 여부와 저장은 src/pages/project.js 가 처리합니다.
function pjSign() {
  return `<section class="pj-license pj-sign" aria-labelledby="pj-sign-title">
    <div class="pj-license-head">
      <h2 id="pj-sign-title">수익화 프로젝트 신청서 서명하기</h2>
      <span class="pj-license-state" id="pj-sign-state">확인하는 중</span>
    </div>
    <p class="pj-license-text">서명 요청은 참여자 카톡으로 전달드렸으니 확인 후 서명 완료해주세요.</p>
    <p class="pj-license-text pj-sign-done" id="pj-sign-done" hidden></p>
    <div class="pj-license-form">
      <button type="button" class="btn btn--accent" id="pj-sign-submit" disabled>${icon('check', 16)}<span>서명 완료</span></button>
    </div>
    <p class="pj-license-hint">카톡에서 서명을 마친 뒤 눌러 주세요. 한번 완료하면 되돌릴 수 없습니다.</p>
    <p class="pj-license-error" id="pj-sign-error" role="alert" hidden></p>
  </section>`;
}

// 신청서 서명하기(왼쪽)와 사업자등록증 제출하기(오른쪽)를 가로로 나란히 둡니다. (좁은 화면에서는 위아래)
// 사업자등록증 제출 여부와 올리기는 src/pages/project.js 가 처리합니다.
export function pjLicense() {
  return `<div class="pj-docs">${pjSign()}${pjLicenseForm()}</div>`;
}

function pjLicenseForm() {
  return `<section class="pj-license" aria-labelledby="pj-license-title">
    <div class="pj-license-head">
      <h2 id="pj-license-title">사업자등록증 제출하기</h2>
      <span class="pj-license-state" id="pj-license-state">확인하는 중</span>
    </div>
    <p class="pj-license-text">사업자 등록을 마쳤다면 사업자등록증을 올려 주세요. 올린 파일은 운영진만 확인합니다. 다시 내면 새 제출 건으로 따로 남습니다.</p>
    <ul class="pj-license-done" id="pj-license-done" aria-label="제출한 사업자등록증" hidden></ul>
    <form class="pj-license-form" id="pj-license-form" novalidate>
      <label class="pj-license-file">
        <input type="file" id="pj-license-input" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" />
        <span class="btn btn--line">${icon('file', 16)}<span>파일 선택</span></span>
        <span class="pj-license-name" id="pj-license-name">선택한 파일 없음</span>
      </label>
      <button type="submit" class="btn btn--accent" id="pj-license-submit" disabled>제출하기</button>
    </form>
    <p class="pj-license-hint">PDF 또는 사진(JPG · PNG) 파일, 10MB 이하</p>
    <p class="pj-license-error" id="pj-license-error" role="alert" hidden></p>
  </section>`;
}

// 주소가 있으면 새 창으로 여는 버튼, 없으면 꺼진 버튼
const linkButton = (url, label, waiting, style) => (/^https:\/\//.test(url || '')
  ? `<a class="btn ${style} pj-lecture-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}<span>${label}</span></a>`
  : `<button type="button" class="btn btn--line pj-lecture-btn" disabled>${waiting}</button>`);

// 대시보드의 주차별 강의 일정 · 강의 링크 · 강의 녹화본 · 강의 자료 표. 일정과 링크는 src/data/project.js 의 lectures 에서 정합니다.
export function pjLectures() {
  const rows = PROJECT.lectures.map((lecture, index) => {
    const [year, month, day] = lecture.date.split('-').map(Number);
    const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
    const button = linkButton;
    let link = button(lecture.url, '강의 들어가기', '링크 준비 중', 'btn--accent');
    // 강의 날짜 0시에 여는 링크: 처음에는 꺼진 버튼만 보이고, 날짜가 되면 src/pages/project.js 가 링크로 바꿔 보여 줍니다.
    // 여는 것과 닫는 것 모두 화면에서 버튼을 바꿔 보여 주는 방식입니다.
    if (link.startsWith('<a ')) {
      // 강의가 끝나는 시각(한국 시간)이 되면 링크가 닫히고 '강의 종료'로 바뀝니다. 끝나는 시각은 time 의 뒤쪽 시각입니다.
      const end = (lecture.time.match(/(\d{1,2}:\d{2})\s*$/) || [])[1];
      if (end) link = `${link.replace('<a ', `<a data-pj-lecture-close="${esc(lecture.date)}T${end.padStart(5, '0')}:00+09:00" `)}<button type="button" class="btn btn--line pj-lecture-btn" data-pj-lecture-closed disabled hidden>강의 종료</button>`;
      if (lecture.opensOnDay) link = `<button type="button" class="btn btn--line pj-lecture-btn" data-pj-lecture-wait disabled>${month}월 ${day}일 0시 오픈</button>${link.replace('<a ', `<a data-pj-lecture-open="${esc(lecture.date)}" hidden `)}`;
    }
    const recording = button(lecture.recording, '녹화본 보기', '녹화본 준비 중', 'btn--line');
    return `<tr>
      <th scope="row">${index + 1}주차</th>
      <td data-label="강의 일정"><time datetime="${esc(lecture.date)}">${year}년 ${month}월 ${day}일(${weekday})</time> <span class="pj-lecture-time">${esc(lecture.time)}</span></td>
      <td data-label="강의 링크" class="pj-lecture-link">${link}</td>
      <td data-label="강의 녹화본" class="pj-lecture-link">${recording}</td>
      <td data-label="강의 자료" class="pj-lecture-link">${button(lecture.slides, '자료 보기', '자료 준비 중', 'btn--line')}</td>
    </tr>`;
  }).join('');
  return `<section class="pj-lectures" aria-labelledby="pj-lectures-title">
    <h2 class="pj-title" id="pj-lectures-title">주차별 강의 일정</h2>
    <div class="pj-lectures-box">
      <table>
        <thead><tr><th scope="col">주차</th><th scope="col">강의 일정</th><th scope="col">강의 링크</th><th scope="col">강의 녹화본</th><th scope="col">강의 자료</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

// 대시보드의 주차 요약 카드: 누르면 그 주차 탭으로 갑니다.
export function pjOverview() {
  const cards = MONETIZATION.weeks.map((week, index) => `<li>
    <a class="pj-card" href="#week-${index + 1}" data-pj-week="${index}">
      <span class="pj-card-top"><span class="mz-week-no">${index + 1}<small>주차</small></span><span class="pj-week-state" data-pj-state="${index}"></span></span>
      <strong>${esc(week.title)}</strong>
      <small>${rangeText(PROJECT.weeks[index])}</small>
      ${progress(index, week.lessons.length)}
    </a>
  </li>`).join('');
  return `<ul class="pj-overview">${cards}</ul>`;
}

// 주차 탭의 과제 제출하기. 과제 내용은 src/data/project.js 의 homework 에서 정하고, 불러오기 · 제출은 src/pages/project.js 가 처리합니다.
const HW_MAX = 2000;
function pjHomework(homework) {
  const [, month, day] = homework.due.split('-').map(Number);
  const due = `${month}월 ${day}일(${WEEKDAYS[new Date(Date.UTC(Number(homework.due.slice(0, 4)), month - 1, day)).getUTCDay()]}) 23:59`;
  const tasks = homework.tasks.map((task) => `<fieldset class="pj-hw-task">
      <legend>${esc(task.title)}</legend>
      <p class="pj-license-text">${esc(task.text)}</p>
      ${task.quote ? `<p class="pj-hw-quote">${esc(task.quote)}</p>` : ''}
      ${task.fields.map((field) => `<label class="pj-hw-field">
        <span><strong>${esc(field.label)}</strong>${field.hint ? `<small>${esc(field.hint)}</small>` : ''}</span>
        <textarea name="${esc(field.id)}" rows="${field.rows || 3}" maxlength="${HW_MAX}" required></textarea>
      </label>`).join('')}
    </fieldset>`).join('');
  return `<section class="pj-license pj-hw" data-pj-hw="${homework.week}" aria-labelledby="pj-hw-title-${homework.week}">
    <div class="pj-license-head">
      <h2 id="pj-hw-title-${homework.week}">${homework.week}주차 과제 제출하기</h2>
      <span class="pj-license-state" data-hw-state>확인하는 중</span>
    </div>
    <p class="pj-license-text">아래 ${homework.tasks.length}가지 과제를 여기에 직접 적거나, 정리한 문서의 링크로 제출해 주세요. 마감은 <b>${due}</b>입니다. 제출한 내용은 운영진만 확인하고, 제출한 뒤에도 고쳐서 다시 낼 수 있습니다.</p>
    <p class="pj-license-text pj-sign-done" data-hw-done hidden></p>
    <form class="pj-hw-form" novalidate>
      <div class="pj-hw-mode" role="radiogroup" aria-label="제출 방법">
        <label><input type="radio" name="hw-mode-${homework.week}" value="form" checked /><span>여기에 직접 적기</span></label>
        <label><input type="radio" name="hw-mode-${homework.week}" value="link" /><span>링크로 제출하기</span></label>
      </div>
      <div class="pj-hw-link" data-hw-link hidden>
        <label class="pj-hw-field">
          <span><strong>과제 링크</strong><small>과제 ${homework.tasks.map((task, order) => order + 1).join(' · ')}을 정리한 문서(구글 문서 · 노션 등)의 주소를 붙여 넣어 주세요. 운영진이 열어 볼 수 있도록 공유 설정을 확인해 주세요.</small></span>
          <input type="url" name="url" maxlength="${HW_MAX}" placeholder="https://" inputmode="url" autocomplete="off" />
        </label>
      </div>
      <div class="pj-hw-tasks" data-hw-tasks>${tasks}</div>
      <div class="pj-license-form">
        <button type="submit" class="btn btn--accent" data-hw-submit disabled>제출하기</button>
        <span class="pj-license-hint">적는 중인 내용은 이 기기에 임시로 저장됩니다.</span>
      </div>
      <p class="pj-license-error" data-hw-error role="alert" hidden></p>
    </form>
  </section>`;
}

// 주차 탭 하나의 내용: 목표와 체크리스트, 그 주차에 과제가 있으면 과제 제출하기. (체크 표시는 이 브라우저에만 저장됩니다)
export function pjWeek({ no }) {
  const index = Number(no) - 1;
  const week = MONETIZATION.weeks[index];
  const lessons = week.lessons.map((lesson, order) => `<li>
      <label class="pj-check">
        <input type="checkbox" data-pj-check="w${index + 1}-${order + 1}" />
        <span><strong>${esc(lesson.title)}</strong><small>${lesson.points.map(esc).join(' · ')}</small></span>
      </label>
    </li>`).join('');
  return `<div class="pj-week" data-pj-week="${index}">
    <header class="pj-week-head">
      <span class="pj-week-meta"><span class="mz-week-no">${index + 1}<small>주차</small></span><span class="pj-week-state" data-pj-state="${index}"></span><span class="pj-week-date">${rangeText(PROJECT.weeks[index])}</span></span>
      <h2>${esc(week.title)}</h2>
      <p><b>이번 주 목표</b>${esc(week.goal)}.</p>
      <p>${esc(week.summary)}</p>
      <div class="pj-week-links">${linkButton(PROJECT.lectures[index]?.slides, '강의 자료 보기', '강의 자료 준비 중', 'btn--accent')}</div>
    </header>
    <div class="pj-week-list">
      ${progress(index, week.lessons.length)}
      <ul class="pj-checks">${lessons}</ul>
    </div>
    <p class="pj-save-note">체크 표시는 지금 쓰는 기기의 브라우저에만 저장됩니다.</p>
    ${(PROJECT.homework || []).filter((homework) => homework.week === index + 1).map(pjHomework).join('')}
  </div>`;
}

// 종료 후 탭
export function pjAfter({ base }) {
  const items = PROJECT.after.map((item, index) => `<li><span class="mz-loop-step">${index + 1}</span><div><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p>${item.button ? `<a class="btn btn--accent pj-after-btn" href="${esc(KAKAO_MENTORING_URL)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}<span>${esc(item.button)}</span></a>` : ''}</div></li>`).join('');
  return `<header class="pj-week-head">
    <span class="pj-week-meta"><span class="tag" data-pj-after-tag>${dayText(PROJECT.end)} 종료 후</span></span>
    <h2>프로젝트가 끝난 뒤에는</h2>
    <p>3주를 마친 뒤에 할 일입니다. 첫 수익을 다음 매출로 이어 가세요.</p>
  </header>
  <ol class="pj-after">${items}</ol>
  <div class="pj-after-links">
    <a class="btn btn--accent" href="${base}bizcare/roadmap/" target="_blank" rel="noopener">창업 로드맵 보기</a>
    <a class="btn" href="${base}bizcare/mentoring/" target="_blank" rel="noopener">멘토링 알아보기</a>
    <a class="btn" href="${base}forms/" target="_blank" rel="noopener">실무 서식 보기</a>
  </div>`;
}

// 온라인 모임 접속 안내
export function pjMeet() {
  return PROJECT.meetUrl
    ? `<a class="btn btn--accent" href="${esc(PROJECT.meetUrl)}" target="_blank" rel="noopener noreferrer">온라인 모임 들어가기</a>`
    : '<p class="pj-meet-note">온라인 모임 일정과 접속 주소는 카카오톡 오픈채팅으로 안내드립니다.</p>';
}

// AI 툴 사용 · 마케팅비 지원금 조건 요약
export function pjReward() {
  const { reward } = MONETIZATION;
  const points = reward.points.map((item) => `<li><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></li>`).join('');
  return `<ul class="pj-reward">${points}</ul><p class="pj-reward-note">${esc(reward.note)}</p>`;
}

// 화면 스크립트가 쓰는 날짜 (data-* 로 넘깁니다)
export function pjDates() {
  return esc(JSON.stringify({ cohort: PROJECT.cohort, start: PROJECT.start, end: PROJECT.end, weeks: PROJECT.weeks, tabs: PJ_TABS.map((tab) => tab.id) }));
}

// 전용 머리글: 로고 · 기수 · 로그인만 둡니다. (다른 공간으로 가는 메뉴는 없습니다)
export function pjHeader({ base }) {
  return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
  <div class="site-top pj-top">
    <div class="wrap">
      <a class="brand brand--oz" href="${base}project/" aria-label="수익화 프로젝트 ${esc(PROJECT.cohort)} 처음으로">${brandLogo(base, '수익화 프로젝트')}</a>
      <span class="site-pill">${esc(PROJECT.cohort)} 참여자 공간</span>
      <div class="site-auth" data-auth>
        <a class="auth-link" href="${base}login/">${icon('user', 18)}<span>로그인</span></a>
        <a class="auth-join" href="${base}signup/">회원가입</a>
      </div>
    </div>
  </div>`;
}

export function pjFooter({ base }) {
  return `<footer class="site-footer pj-footer">
    <div class="wrap">
      <div class="footer-bottom">
        <small class="footer-company">${companyMark(base)}<span>© 2026 수익화 프로젝트 ${esc(PROJECT.cohort)}.</span></small>
        <small>문의는 사업개발 코치 카카오톡 오픈채팅으로 해 주세요.</small>
      </div>
    </div>
  </footer>`;
}
