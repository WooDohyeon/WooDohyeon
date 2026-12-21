// 수익화 프로젝트 운영 페이지 조각 (/project/)
// BizLab · BizCare 메뉴와 떨어진 전용 화면이라, 머리글과 바닥글도 여기서 따로 만듭니다.
// 날짜에 따라 달라지는 부분(진행 상태 · 이번 주 · 체크 표시)은 src/pages/project.js 가 화면에서 채웁니다.
import { esc, icon } from './util.js';
import { brandLogo, companyMark } from './layout.js';
import { MONETIZATION } from '../data/bizcare.js';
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
      <div class="pj-progress" data-pj-progress="${index}"><span><b>0</b> / ${week.lessons.length} 완료</span><i><em></em></i></div>
      <a class="btn btn--accent" href="#week-${index + 1}">이번 주 할 일 보기</a>
    </div>
  </article>`).join('');
  const after = `<article class="pj-now" data-pj-now="after" hidden>
    <div class="pj-now-head">
      <span class="tag">운영 종료</span>
      <h2>3주 과정을 마쳤습니다</h2>
      <p>수고하셨습니다. 아래 커리큘럼에서 지난 내용을 다시 볼 수 있고, 다음 단계는 창업 로드맵에서 이어 가세요.</p>
    </div>
  </article>`;
  return before + weeks + after;
}

// 주차별 커리큘럼: 항목마다 체크할 수 있습니다. (체크 표시는 이 브라우저에만 저장됩니다)
export function pjWeeks() {
  const weeks = MONETIZATION.weeks.map((week, index) => {
    const lessons = week.lessons.map((lesson, order) => `<li>
        <label class="pj-check">
          <input type="checkbox" data-pj-check="w${index + 1}-${order + 1}" />
          <span><strong>${esc(lesson.title)}</strong><small>${lesson.points.map(esc).join(' · ')}</small></span>
        </label>
      </li>`).join('');
    return `<details class="mz-week pj-week" id="week-${index + 1}" data-pj-week="${index}">
      <summary>
        <span class="mz-week-no">${index + 1}<small>주차</small></span>
        <span class="mz-week-title"><strong>${esc(week.title)}</strong>${rangeText(PROJECT.weeks[index])}</span>
        <span class="pj-week-state" data-pj-state="${index}"></span>
      </summary>
      <div class="mz-week-body">
        <p><b>이번 주 목표</b> ${esc(week.goal)}.<br />${esc(week.summary)}</p>
        <div class="pj-progress" data-pj-progress="${index}"><span><b>0</b> / ${week.lessons.length} 완료</span><i><em></em></i></div>
        <ul class="pj-checks">${lessons}</ul>
      </div>
    </details>`;
  }).join('');
  return `<div class="mz-curriculum">${weeks}</div>`;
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
  return esc(JSON.stringify({ cohort: PROJECT.cohort, start: PROJECT.start, end: PROJECT.end, weeks: PROJECT.weeks }));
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
