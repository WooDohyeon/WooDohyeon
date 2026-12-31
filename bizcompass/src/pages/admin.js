// 관리자 페이지 — 사이트의 회원 로그인과 별개로, 관리자 계정으로 따로 로그인해야 열립니다.
import { watchAdmin, adminSignIn, adminSignOut, listMembers, setMemberStatus, setMemberBusiness, setMemberKind, setMemberParticipant, deleteMember, kindOf, MEMBER_KINDS, listApplications, listBizLicenses, listProjectSigns, listProjectHomework, fetchBizLicense, listFormRequests, syncApplicationSheet, syncLicenseSheet, fetchVisitStats } from '../lib/admin.js';
import { authMessage } from '../lib/auth.js';
import { MEMBER_TYPES } from '../data/membership.js';
import { APPLICATION, LICENSE_SHEET } from '../data/application.js';
import { PROJECT } from '../data/project.js';
import { esc, icon } from '../render/util.js';

const $ = (id) => document.getElementById(id);
const views = { loading: $('admin-loading'), login: $('admin-login'), panel: $('admin-panel') };
const loginForm = $('admin-login-form');
const loginMessage = $('admin-login-message');
const loginSubmit = $('admin-login-submit');
const list = $('admin-list');
const message = $('admin-message');
const side = $('admin-side');
const backdrop = $('admin-backdrop');
const menuButton = $('admin-menu');

// 화면(탭)별 문구
const TABS = {
  // 대시보드: 처리할 일과 방문 통계 (첫 화면)
  dashboard: { title: '대시보드', icon: 'spark', view: 'dash' },
  // 방문 통계: 구글 애널리틱스 자료 전체
  visits: { title: '방문 통계', icon: 'search', view: 'visits' },
  pending: { title: '가입 대기', icon: 'clock', card: '가입 대기 처리', text: '회원가입이 끝난 계정을 확인하고 이용 권한을 부여합니다.', empty: '가입 대기 중인 계정이 없습니다.' },
  approved: { title: '승인된 회원', icon: 'userCheck', card: '승인된 회원', text: '이용 권한이 부여된 계정입니다. 필요하면 승인을 취소할 수 있습니다.', empty: '승인된 회원이 없습니다.' },
  all: { title: '전체 회원', icon: 'users', card: '전체 회원', text: '가입한 모든 계정을 한곳에서 확인합니다.', empty: '아직 가입한 회원이 없습니다.' },
  // 신청서: 회원 목록 대신 신청서 목록을 보여 줍니다.
  applications: { title: `${APPLICATION.title} 신청서`, icon: 'file', view: 'apps' },
  // 서식 요청: 서식 페이지에서 회원이 보낸 요청 목록
  requests: { title: '서식 요청', icon: 'file', view: 'reqs' },
  // 사업자등록증: 회원이 올린 사업자등록증 파일 목록
  licenses: { title: '사업자등록증', icon: 'file', view: 'lics' },
};

// 회원을 골라 한꺼번에 처리할 수 있는 화면
const SELECT_TABS = new Set(['pending', 'all']);

const requestedTab = new URLSearchParams(location.search).get('tab');
// 구글 시트의 '다운로드' 주소로 들어오면(?file=회원uid-제출번호) 로그인한 뒤 그 파일을 바로 내려받습니다.
let requestedFile = new URLSearchParams(location.search).get('file');
const state = { members: [], applications: [], signs: {}, homework: {}, licenses: [], licQuery: '', appQuery: '', requests: [], reqQuery: '', selected: new Set(), me: '', visits: null, tab: TABS[requestedTab] ? requestedTab : 'dashboard', camp: '', cohort: '', type: '', query: '', busy: new Set() };

function show(name) {
  Object.entries(views).forEach(([key, element]) => { element.hidden = key !== name; });
}

function loginError(text, field) {
  loginMessage.textContent = text;
  loginMessage.hidden = !text;
  field?.focus();
}

function say(text) {
  message.textContent = text;
  message.hidden = !text;
}

const statusOf = (member) => (member.status === 'approved' ? 'approved' : 'pending');
const formatDate = (value) => (typeof value === 'number'
  ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value))
  : '–');

function filtered() {
  const keyword = state.query.trim().toLowerCase();
  return state.members.filter((member) => {
    if (state.tab !== 'all' && statusOf(member) !== state.tab) return false;
    if (state.camp && member.camp !== state.camp) return false;
    if (state.cohort && String(member.cohort) !== state.cohort) return false;
    if (state.type && member.memberType !== state.type) return false;
    return !keyword || `${member.name} ${member.email} ${member.camp}`.toLowerCase().includes(keyword);
  });
}

function memberRow(member) {
  const status = statusOf(member);
  const busy = state.busy.has(member.uid);
  const action = status === 'approved'
    ? `<button type="button" class="adm-btn" data-uid="${esc(member.uid)}" data-next="pending"${busy ? ' disabled' : ''}>승인 취소</button>`
    : `<button type="button" class="adm-btn adm-btn--primary" data-uid="${esc(member.uid)}" data-next="approved"${busy ? ' disabled' : ''}>승인</button>`;
  // 사업자등록증 제출 확인은 승인된 수료생에게만 해당합니다.
  const canVerify = status === 'approved' && member.memberType === '수료생';
  const biz = member.bizVerified === true;
  const bizCell = !canVerify ? '<span class="adm-muted">–</span>'
    : `<span class="adm-pill adm-pill--${biz ? 'approved' : 'none'}">${biz ? '제출 확인' : '미제출'}</span>
       <button type="button" class="adm-btn adm-btn--small" data-uid="${esc(member.uid)}" data-biz="${biz ? 'off' : 'on'}"${busy ? ' disabled' : ''}>${biz ? '확인 취소' : '제출 확인'}</button>`;
  // 가입 대기(승인) · 전체 회원(유형 변경)에서는 회원을 고를 수 있습니다.
  const check = SELECT_TABS.has(state.tab)
    ? `<td class="adm-col-check" data-label="선택"><input type="checkbox" data-select="${esc(member.uid)}" aria-label="${esc(member.name || member.email || '회원')} 선택"${state.selected.has(member.uid) ? ' checked' : ''}${busy ? ' disabled' : ''} /></td>`
    : '';
  const kind = kindOf(member);
  return `<tr>${check}
    <td data-label="회원"><div class="adm-person"><strong>${esc(member.name || '(이름 없음)')}</strong><span>${esc(member.email || '')}</span></div></td>
    <td data-label="유형">${kind === 'admin' ? `<span class="adm-pill adm-pill--admin">관리자</span>` : esc(MEMBER_KINDS[kind].label)}</td>
    <td data-label="캠프 / 기수"><div class="adm-person"><strong>${esc(member.camp || '–')}</strong><span>${member.cohort ? `${esc(member.cohort)}기` : ''}</span></div></td>
    <td data-label="가입일">${esc(formatDate(member.createdAt))}</td>
    <td data-label="상태"><span class="adm-pill adm-pill--${status}">${status === 'approved' ? '승인됨' : '승인 대기'}</span></td>
    <td data-label="사업자등록증"><div class="adm-biz">${bizCell}</div></td>
    <td class="adm-cell-action">${action}</td>
  </tr>`;
}

// ── 신청서 목록 ──
function filteredApplications() {
  const keyword = state.appQuery.trim().toLowerCase();
  return state.applications.filter((item) => !keyword || `${item.name} ${item.email} ${item.phone} ${item.camp}`.toLowerCase().includes(keyword));
}

// 신청서 이름은 '{회원 uid}' 또는 '{회원 uid}-{제출 시각}' 입니다.
const applicantUid = (item) => String(item.uid).replace(/-\d+$/, '');

function applicationRow(item) {
  // 합격 처리: 그 회원이 수익화 프로젝트 운영 페이지(/project/)를 볼 수 있게 됩니다.
  const member = state.members.find((entry) => entry.uid === applicantUid(item));
  const passed = member?.participant === true;
  const busy = member && state.busy.has(member.uid);
  // 서명: 참여자가 운영 페이지에서 '서명 완료'를 누른 날짜
  const signedAt = member ? state.signs[member.uid] : 0;
  const signed = signedAt ? `<span class="adm-pill adm-pill--approved">완료</span><span class="adm-muted">${esc(formatDate(signedAt))}</span>` : '<span class="adm-pill adm-pill--none">미완료</span>';
  // 과제: 참여자가 운영 페이지 주차 탭에서 낸 과제 (주차마다 '보기' 버튼)
  const works = member ? PROJECT.homework.filter((homework) => state.homework[member.uid]?.[`w${homework.week}`]) : [];
  const work = works.length
    ? works.map((homework) => `<button type="button" class="adm-btn adm-btn--small" data-homework="${esc(member.uid)}" data-homework-week="${homework.week}">${homework.week}주차 보기</button>`).join('')
    : '<span class="adm-pill adm-pill--none">미제출</span>';
  const pass = !member ? '<span class="adm-muted">탈퇴한 회원</span>'
    : `<span class="adm-pill adm-pill--${passed ? 'approved' : 'none'}">${passed ? '합격' : '미정'}</span>
       <button type="button" class="adm-btn adm-btn--small" data-pass="${esc(member.uid)}" data-pass-next="${passed ? 'off' : 'on'}"${busy ? ' disabled' : ''}>${passed ? '합격 취소' : '합격 처리'}</button>`;
  return `<tr>
    <td data-label="신청자"><div class="adm-person"><strong>${esc(item.name || '(이름 없음)')}</strong><span>${esc(item.email || '')}</span></div></td>
    <td data-label="전화번호">${esc(item.phone || '–')}</td>
    <td data-label="캠프 / 기수"><div class="adm-person"><strong>${esc(item.camp || '–')}</strong><span>${item.cohort ? `${esc(item.cohort)}기` : ''}</span></div></td>
    <td data-label="신청일">${esc(formatDate(item.createdAt))}</td>
    <td data-label="합격"><div class="adm-biz">${pass}</div></td>
    <td data-label="서명"><div class="adm-biz">${member?.participant === true ? signed : '<span class="adm-muted">–</span>'}</div></td>
    <td data-label="과제"><div class="adm-biz">${member?.participant === true ? work : '<span class="adm-muted">–</span>'}</div></td>
    <td class="adm-cell-action"><button type="button" class="adm-btn adm-btn--primary" data-application="${esc(item.uid)}">내용 보기</button></td>
  </tr>`;
}

function renderApplications() {
  const result = filteredApplications();
  $('admin-apps-export').disabled = result.length === 0;
  $('admin-apps-list').innerHTML = result.map(applicationRow).join('');
  $('admin-apps-table-wrap').hidden = result.length === 0;
  const empty = $('admin-apps-empty');
  empty.hidden = result.length !== 0;
  empty.textContent = state.appQuery ? '조건에 맞는 신청서가 없습니다.' : '아직 접수된 신청서가 없습니다.';
  $('admin-apps-summary').textContent = `${result.length}건`;
}

// ── 사업자등록증 목록 ──
// 제출 한 건이 한 줄입니다. 같은 회원이 다시 내면 줄이 하나 더 생깁니다. 회원 정보와 묶어 최근 제출 순으로 보여 줍니다.
function licenseItems() {
  const keyword = state.licQuery.trim().toLowerCase();
  return state.licenses
    .map((record) => {
      // 그 회원이 낸 것 가운데 몇 번째인지 (오래된 것이 1번째)
      const mine = state.licenses.filter((item) => item.uid === record.uid);
      const order = mine.filter((item) => (item.createdAt || 0) <= (record.createdAt || 0)).length;
      return { uid: record.uid, record, order, total: mine.length, member: state.members.find((entry) => entry.uid === record.uid) };
    })
    .filter(({ member, record }) => !keyword || `${member?.name || ''} ${member?.email || ''} ${member?.camp || ''} ${record.fileName || ''}`.toLowerCase().includes(keyword))
    .sort((a, b) => (b.record.createdAt || 0) - (a.record.createdAt || 0));
}
const findLicense = (uid, id) => state.licenses.find((item) => item.uid === uid && item.id === id);

function licenseRow({ uid, record, member, order, total }) {
  // 제출 확인: 확인하면 그 수료생에게 서식 상세 · 다운로드가 열립니다. (승인된 수료생만)
  const canVerify = member && statusOf(member) === 'approved' && member.memberType === '수료생';
  const biz = member?.bizVerified === true;
  const busy = state.busy.has(uid);
  const verify = !canVerify ? '<span class="adm-muted">–</span>'
    : `<span class="adm-pill adm-pill--${biz ? 'approved' : 'none'}">${biz ? '확인 완료' : '확인 전'}</span>
       <button type="button" class="adm-btn adm-btn--small" data-license-biz="${esc(uid)}" data-biz="${biz ? 'off' : 'on'}"${busy ? ' disabled' : ''}>${biz ? '확인 취소' : '제출 확인'}</button>`;
  return `<tr>
    <td data-label="제출자"><div class="adm-person"><strong>${esc(member?.name || '(탈퇴한 회원)')}</strong><span>${esc(member?.email || '')}</span></div></td>
    <td data-label="유형 / 캠프"><div class="adm-person"><strong>${esc(member?.memberType || '–')}</strong><span>${member ? `${esc(member.camp || '')}${member.cohort ? ` ${esc(member.cohort)}기` : ''}` : ''}</span></div></td>
    <td data-label="파일"><div class="adm-person"><span class="adm-clip">${esc(record.fileName || '–')}</span>${total > 1 ? `<span>${order}번째 제출${order === total ? ' (최근)' : ''}</span>` : ''}</div></td>
    <td data-label="제출일">${esc(formatDate(record.createdAt))}</td>
    <td data-label="확인"><div class="adm-biz">${verify}</div></td>
    <td class="adm-cell-action"><div class="adm-actions">
      <button type="button" class="adm-btn" data-license-save="${esc(uid)}" data-id="${esc(record.id)}">${icon('download', 16)}<span>내려받기</span></button>
      <button type="button" class="adm-btn adm-btn--primary" data-license="${esc(uid)}" data-id="${esc(record.id)}">파일 보기</button>
    </div></td>
  </tr>`;
}

function renderLicenses() {
  const result = licenseItems();
  $('admin-lics-list').innerHTML = result.map(licenseRow).join('');
  $('admin-lics-table-wrap').hidden = result.length === 0;
  const empty = $('admin-lics-empty');
  empty.hidden = result.length !== 0;
  empty.textContent = state.licQuery ? '조건에 맞는 제출이 없습니다.' : '아직 제출된 사업자등록증이 없습니다.';
  $('admin-lics-summary').textContent = `${result.length}건`;
}

// ── 서식 요청 목록 ──
function filteredRequests() {
  const keyword = state.reqQuery.trim().toLowerCase();
  return state.requests.filter((item) => !keyword || `${item.name} ${item.camp} ${item.email} ${item.detail}`.toLowerCase().includes(keyword));
}

function renderRequests() {
  const result = filteredRequests();
  $('admin-reqs-list').innerHTML = result.map((item) => `<tr>
    <td data-label="작성자"><div class="adm-person"><strong>${esc(item.name || '(이름 없음)')}</strong><span>${esc(item.email || '')}</span></div></td>
    <td data-label="캠프">${esc(item.camp || '–')}</td>
    <td data-label="가입 유형">${esc(item.memberType || '–')}</td>
    <td data-label="요청 내용"><span class="adm-clip">${esc(item.detail || '–')}</span></td>
    <td data-label="요청일">${esc(formatDate(item.createdAt))}</td>
    <td class="adm-cell-action"><button type="button" class="adm-btn adm-btn--primary" data-request="${esc(item.id)}">내용 보기</button></td>
  </tr>`).join('');
  $('admin-reqs-table-wrap').hidden = result.length === 0;
  const empty = $('admin-reqs-empty');
  empty.hidden = result.length !== 0;
  empty.textContent = state.reqQuery ? '조건에 맞는 요청이 없습니다.' : '아직 접수된 서식 요청이 없습니다.';
  $('admin-reqs-summary').textContent = `${result.length}건`;
}

// ── 대시보드 ──
const WEEK = 7 * 24 * 60 * 60 * 1000;
const recent = (time) => Number(time) > Date.now() - WEEK;
const count = (value) => Number(value || 0).toLocaleString('ko-KR');

// 처리할 일: 가입 대기는 지금 남은 건수, 나머지는 최근 7일 동안 새로 들어온 건수입니다.
function renderTodo() {
  const pending = state.members.filter((member) => statusOf(member) === 'pending').length;
  const homework = Object.values(state.homework).reduce((total, weeks) => total + Object.values(weeks || {}).filter((record) => recent(record?.updatedAt)).length, 0);
  const items = [
    { tab: 'pending', value: pending, label: '가입 대기', note: pending ? '승인이 필요합니다' : '모두 처리했습니다', alert: pending > 0 },
    { tab: 'licenses', value: state.licenses.filter((item) => recent(item.createdAt)).length, label: '새 사업자등록증', note: '최근 7일 제출' },
    { tab: 'requests', value: state.requests.filter((item) => recent(item.createdAt)).length, label: '새 서식 요청', note: '최근 7일 접수' },
    { tab: 'applications', value: homework, label: '새 과제 제출', note: '최근 7일 · 수익화 프로젝트' },
  ];
  $('admin-dash-todo').innerHTML = items.map((item) => `<button type="button" class="adm-todo-item${item.alert ? ' is-alert' : ''}" data-tab="${item.tab}">
    <span>${esc(item.label)}</span><strong>${count(item.value)}<small>건</small></strong><em>${esc(item.note)}</em>
  </button>`).join('');
}

// 앞 7일과 견준 늘고 줄어든 비율
function change({ value, before }) {
  if (!before) return '<em class="adm-kpi-change">앞 7일 자료 없음</em>';
  const rate = Math.round(((value - before) / before) * 100);
  return `<em class="adm-kpi-change ${rate > 0 ? 'is-up' : rate < 0 ? 'is-down' : ''}">앞 7일보다 ${rate > 0 ? '+' : ''}${rate}%</em>`;
}

const dayLabel = (date) => `${Number(date.slice(4, 6))}/${Number(date.slice(6, 8))}`;

// 날짜별 방문자 막대 그래프 (최근 28일)
function dailyChart(daily) {
  if (!daily.length) return '<p class="adm-empty">아직 쌓인 방문 자료가 없습니다.</p>';
  const max = Math.max(...daily.map((day) => day.users), 1);
  const bars = daily.map((day) => `<li title="${dayLabel(day.date)} · 방문자 ${count(day.users)}명 · 조회 ${count(day.views)}회"><span style="height:${Math.max((day.users / max) * 100, day.users ? 3 : 0)}%"></span><b class="sr-only">${dayLabel(day.date)} 방문자 ${count(day.users)}명</b></li>`).join('');
  return `<div class="adm-chart">
    <ol class="adm-bars" aria-label="날짜별 방문자 수">${bars}</ol>
    <p class="adm-chart-axis"><span>${dayLabel(daily[0].date)}</span><span>하루 최대 ${count(max)}명</span><span>${dayLabel(daily[daily.length - 1].date)}</span></p>
  </div>`;
}

const CHANNELS = { 'Organic Search': '검색', Direct: '직접 방문', Referral: '다른 사이트 링크', 'Organic Social': 'SNS', 'Paid Search': '검색 광고', 'Paid Social': 'SNS 광고', Email: '이메일', Unassigned: '분류 안 됨', 'Organic Video': '동영상', Display: '배너 광고' };

// GA 연결이 덜 되었을 때의 안내
function visitsGuide(stats) {
  const account = stats.account ? `<p class="adm-guide-account">추가할 계정: <code>${esc(stats.account)}</code></p>` : '';
  const steps = {
    'no-key': ['구글 서비스 계정 키(GOOGLE_SHEETS_KEY)가 Vercel 에 설정되어 있지 않습니다.'],
    'no-property': ['구글 애널리틱스 → 관리 → 속성 설정에서 <b>속성 ID</b>(숫자)를 확인합니다.', 'Vercel 환경변수 <code>GA_PROPERTY_ID</code> 에 그 숫자를 넣고 다시 배포합니다.', '구글 애널리틱스 → 관리 → 속성 액세스 관리에서 아래 계정을 <b>뷰어</b>로 추가합니다.'],
    'no-access': ['구글 애널리틱스 → 관리 → 속성 액세스 관리에서 아래 계정을 <b>뷰어</b>로 추가합니다.', 'Vercel 의 <code>GA_PROPERTY_ID</code> 가 측정 ID(G-…)가 아닌 속성 ID(숫자)인지 확인합니다.'],
    'api-off': ['구글 클라우드 콘솔에서 <b>Google Analytics Data API</b> 를 사용 설정합니다. (서비스 계정이 속한 프로젝트)'],
  }[stats.reason] || ['연결 상태를 확인하지 못했습니다.'];
  return `<div class="adm-guide"><strong>구글 애널리틱스가 아직 연결되지 않았습니다.</strong><ol>${steps.map((step) => `<li>${step}</li>`).join('')}</ol>${account}</div>`;
}

// 방문 통계를 그립니다. 대시보드에는 최근 7일 요약만, '방문 통계' 화면에는 전체를 보여 줍니다.
function renderVisits() {
  const stats = state.visits;
  const fill = (html, summary = html) => { $('admin-visits').innerHTML = html; $('admin-dash-visits').innerHTML = summary; };
  if (!stats) return fill('<p class="adm-empty">방문 통계를 불러오는 중입니다…</p>');
  if (stats.error) return fill(`<p class="adm-alert">${esc(stats.error)}</p>`);
  if (!stats.ready) return fill(visitsGuide(stats), '<p class="adm-empty">구글 애널리틱스가 아직 연결되지 않았습니다. ‘자세히 보기’에서 연결 방법을 확인해 주세요.</p>');
  const kpis = [
    { label: '방문자', unit: '명', data: stats.totals.users },
    { label: '새 방문자', unit: '명', data: stats.totals.newUsers },
    { label: '방문 횟수', unit: '회', data: stats.totals.sessions },
    { label: '페이지 조회', unit: '회', data: stats.totals.views },
  ];
  const summary = `<div class="adm-kpis">${kpis.map((kpi) => `<div class="adm-kpi"><span>${kpi.label}</span><strong>${count(kpi.data.value)}<small>${kpi.unit}</small></strong>${change(kpi.data)}</div>`).join('')}</div>`;
  const pages = stats.pages.map((page) => `<li><span class="adm-clip">${esc(page.path)}</span><strong>${count(page.views)}</strong><em>${count(page.users)}</em></li>`).join('');
  const most = Math.max(...stats.channels.map((item) => item.sessions), 1);
  const channels = stats.channels.map((item) => `<li><span>${esc(CHANNELS[item.name] || item.name)}</span><i><b style="width:${(item.sessions / most) * 100}%"></b></i><strong>${count(item.sessions)}</strong></li>`).join('');
  return fill(`
    <h4 class="adm-dash-title">최근 7일</h4>
    ${summary}
    <h4 class="adm-dash-title">날짜별 방문자 <small>최근 28일</small></h4>
    ${dailyChart(stats.daily)}
    <div class="adm-dash-cols">
      <div>
        <h4 class="adm-dash-title">많이 본 페이지 <small>최근 28일</small></h4>
        ${pages ? `<ol class="adm-pages"><li class="adm-pages-head" aria-hidden="true"><span>페이지</span><strong>조회</strong><em>방문자</em></li>${pages}</ol>` : '<p class="adm-empty">아직 자료가 없습니다.</p>'}
      </div>
      <div>
        <h4 class="adm-dash-title">들어온 경로 <small>최근 28일 · 방문 횟수</small></h4>
        ${channels ? `<ul class="adm-channels">${channels}</ul>` : '<p class="adm-empty">아직 자료가 없습니다.</p>'}
      </div>
    </div>`, summary);
}

function renderDashboard() {
  renderTodo();
  renderVisits();
}

// 방문 통계는 회원 관리와 따로 받아, 늦거나 실패해도 다른 화면에 영향이 없습니다.
function loadVisits() {
  state.visits = null;
  fetchVisitStats()
    .then((stats) => { state.visits = stats; })
    .catch(() => { state.visits = { error: '방문 통계를 불러오지 못했습니다. 새로고침을 눌러 다시 시도해 주세요.' }; })
    .finally(renderVisits);
}

const won = (value) => `${Number(value || 0).toLocaleString('ko-KR')}원`;
const budgetOf = (item) => Object.values(item.budget || {});
const budgetLabel = (row, index) => (row.item ? `${row.category} · ${row.item}` : `${index + 1}.`);
const budgetSum = (item) => budgetOf(item).reduce((total, row) => total + Number(row.amount || 0), 0);

// ── 엑셀로 내려받기: 지금 목록에 보이는 신청서(검색 결과)를 .xlsx 파일로 저장합니다. ──
const EXPORT_COLUMNS = [
  { header: '번호', width: 6, value: (item, index) => index + 1 },
  { header: '이름', width: 12, value: (item) => item.name },
  { header: '전화번호', width: 16, value: (item) => item.phone },
  { header: '이메일', width: 28, value: (item) => item.email },
  { header: '캠프', width: 18, value: (item) => item.camp },
  { header: '기수', width: 8, value: (item) => (item.cohort ? `${item.cohort}기` : '') },
  { header: '신청일', width: 24, value: (item) => (typeof item.createdAt === 'number' ? formatDate(item.createdAt) : '') },
  { header: '신청 동기', width: 60, value: (item) => item.motivation },
  { header: '프로젝트 계획', width: 80, value: (item) => item.plan },
  { header: 'AI 툴 사용 · 마케팅비 지원금 사용 예정', width: 60, value: (item) => budgetOf(item).map((row, index) => `${budgetLabel(row, index)} : ${won(row.amount)} - ${row.reason}`).join('\n') },
  { header: '사용 예정 합계', width: 16, value: (item) => (budgetOf(item).length ? won(budgetSum(item)) : '') },
];

async function exportApplications() {
  const items = filteredApplications();
  if (!items.length) return;
  const button = $('admin-apps-export');
  const label = button.querySelector('span');
  const appMessage = $('admin-apps-message');
  appMessage.hidden = true;
  button.disabled = true;
  label.textContent = '파일 만드는 중…';
  try {
    // 내려받을 때만 엑셀 모듈을 불러옵니다.
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const header = EXPORT_COLUMNS.map((column) => ({ value: column.header, fontWeight: 'bold' }));
    // 값은 모두 글자로 넣어, 입력한 내용이 수식으로 실행되지 않게 합니다.
    const rows = items.map((item, index) => EXPORT_COLUMNS.map((column) => {
      const value = column.value(item, index);
      return typeof value === 'number' ? value : { value: String(value ?? ''), type: String, wrap: true, alignVertical: 'top' };
    }));
    const blob = await writeExcelFile([header, ...rows], { columns: EXPORT_COLUMNS.map((column) => ({ width: column.width })) }).toBlob();
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${APPLICATION.title} 신청서 ${date}.xlsx`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  } catch (error) {
    console.error('[export]', error);
    appMessage.textContent = '엑셀 파일을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.';
    appMessage.hidden = false;
  } finally {
    label.textContent = '엑셀로 내려받기';
    button.disabled = filteredApplications().length === 0;
  }
}

$('admin-apps-export').addEventListener('click', exportApplications);
$('admin-lics-sheet').href = `https://docs.google.com/spreadsheets/d/${LICENSE_SHEET.spreadsheetId}/edit#gid=${LICENSE_SHEET.gid}`;
$('admin-apps-sheet').href = `https://docs.google.com/spreadsheets/d/${APPLICATION.sheet.spreadsheetId}/edit#gid=${APPLICATION.sheet.gid}`;

const appDialog = $('admin-app-dialog');

let opened = null; // 상세 창에 띄운 신청서

// ── 사용 예정 표를 이미지(PNG)로 저장 ──
// 새 양식(비목 · 세목)은 9개 세목을 모두 그리고, 이전 양식은 적은 줄만 그립니다.
function budgetTable(item) {
  const filled = budgetOf(item);
  if (!filled.some((row) => row.item)) return filled.map((row, index) => ({ category: String(index + 1), item: '', amount: row.amount, reason: row.reason }));
  return APPLICATION.budget.items.map(([category, name]) => {
    const row = filled.find((entry) => entry.category === category && entry.item === name);
    return { category, item: name, amount: row?.amount || 0, reason: row?.reason || '' };
  });
}

$('admin-app-image').addEventListener('click', async (event) => {
  const item = opened;
  if (!item) return;
  const button = event.currentTarget;
  const label = button.querySelector('span');
  button.disabled = true;
  try {
    const { budgetImage } = await import('../lib/budget-image.js');
    const blob = await budgetImage({
      title: `${APPLICATION.title} AI 툴 사용 · 마케팅비 지원금 사용 예정`,
      subtitle: `${item.name || '(이름 없음)'} · ${item.camp || '–'}${item.cohort ? ` ${item.cohort}기` : ''} · ${formatDate(item.createdAt)} 신청`,
      rows: budgetTable(item),
      total: budgetSum(item),
      limit: APPLICATION.budget.total,
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${APPLICATION.title} 사용 예정 표 ${item.name || '신청자'}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch (error) {
    console.error(error);
    label.textContent = '저장하지 못했어요. 다시 눌러 주세요';
    setTimeout(() => { label.textContent = '사용 예정 표 이미지로 저장'; }, 3000);
  } finally {
    button.disabled = false;
  }
});

function openApplication(uid) {
  const item = state.applications.find((application) => application.uid === uid);
  if (!item) return;
  $('admin-app-name').textContent = item.name || '(이름 없음)';
  $('admin-app-meta').textContent = `${item.camp || '–'}${item.cohort ? ` ${item.cohort}기` : ''} · ${formatDate(item.createdAt)} 신청`;
  const rows = [['이메일', item.email], ['전화번호', item.phone], ['신청 동기', item.motivation], ['프로젝트 계획', item.plan]];
  if (budgetOf(item).length) rows.push(['AI 툴 사용 · 마케팅비 지원금 사용 예정', [...budgetOf(item).map((row, index) => `${budgetLabel(row, index)} : ${won(row.amount)} — ${row.reason}`), `합계 ${won(budgetSum(item))}`].join('\n')]);
  opened = item;
  $('admin-app-image').hidden = budgetOf(item).length === 0;
  $('admin-app-detail').innerHTML = rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${esc(value || '–')}</dd></div>`).join('');
  appDialog.showModal();
}

// 참여자가 낸 과제 보기: 과제마다 칸 이름과 적은 글을 보여 줍니다.
function openHomework(uid, week) {
  const member = state.members.find((entry) => entry.uid === uid);
  const homework = PROJECT.homework.find((item) => String(item.week) === String(week));
  const record = state.homework[uid]?.[`w${week}`];
  if (!member || !homework || !record) return;
  $('admin-app-name').textContent = member.name || '(이름 없음)';
  $('admin-app-meta').textContent = `${week}주차 과제 · ${formatDate(record.updatedAt)} 제출`;
  opened = null;
  $('admin-app-image').hidden = true;
  // 링크로 낸 과제는 링크만 보여 줍니다.
  if (record.url) {
    const safe = /^https?:\/\//.test(record.url);
    $('admin-app-detail').innerHTML = `<div><dt>과제 링크</dt><dd>${safe ? `<a href="${esc(record.url)}" target="_blank" rel="noopener noreferrer">${esc(record.url)}</a>` : esc(record.url)}</dd></div>`;
    appDialog.showModal();
    return;
  }
  $('admin-app-detail').innerHTML = homework.tasks.map((task) => `<div><dt>${esc(task.title)}</dt><dd>${esc(task.fields.map((field) => (task.fields.length > 1 ? `${field.label}\n${record[field.id] || '–'}` : record[field.id] || '–')).join('\n\n'))}</dd></div>`).join('');
  appDialog.showModal();
}

function openRequest(id) {
  const item = state.requests.find((request) => request.id === id);
  if (!item) return;
  $('admin-app-name').textContent = item.name || '(이름 없음)';
  $('admin-app-meta').textContent = `서식 요청 · ${item.camp || '–'} · ${formatDate(item.createdAt)}`;
  const rows = [['가입 유형', item.memberType], ['이메일', item.email], ['요청 내용', item.detail]];
  opened = null;
  $('admin-app-image').hidden = true;
  $('admin-app-detail').innerHTML = rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${esc(value || '–')}</dd></div>`).join('');
  appDialog.showModal();
}

appDialog.addEventListener('click', (event) => {
  if (event.target === appDialog || event.target.closest('[data-dialog-close]')) appDialog.close();
});
async function togglePass(uid, passed) {
  const member = state.members.find((entry) => entry.uid === uid);
  if (!member) return;
  say('');
  state.busy.add(uid);
  renderApplications();
  try {
    await setMemberParticipant(uid, passed);
    member.participant = passed;
  } catch (error) {
    window.alert(`${member.name || member.email}: ${authMessage(error)}`);
  } finally {
    state.busy.delete(uid);
    renderApplications();
  }
}

// 사업자등록증 보기: 새 창을 먼저 열어 두고(팝업 차단 방지) 파일을 받아 보여 줍니다.
async function openLicense(uid, id, button) {
  const view = window.open('', '_blank');
  button.disabled = true;
  try {
    const url = URL.createObjectURL(await fetchBizLicense(uid, id));
    if (view) view.location.replace(url);
    else {
      const link = Object.assign(document.createElement('a'), { href: url, download: findLicense(uid, id)?.fileName || '사업자등록증' });
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    view?.close();
    window.alert(authMessage(error));
  } finally {
    button.disabled = false;
  }
}

// 사업자등록증 내려받기: '사업자등록증_이름.pdf' 처럼 누구의 파일인지 알 수 있는 이름으로 저장합니다.
// 여러 번 낸 회원의 파일에는 제출한 날짜를 붙여 구분합니다. (사업자등록증_이름_20261222.pdf)
const LICENSE_EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
function licenseFileName(uid, id, type) {
  const member = state.members.find((entry) => entry.uid === uid);
  const record = findLicense(uid, id);
  const name = (member?.name || '').replace(/[\\/:*?"<>|\s]+/g, ' ').trim();
  const many = state.licenses.filter((item) => item.uid === uid).length > 1;
  const date = many && record?.createdAt ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(record.createdAt)).replace(/-/g, '') : '';
  const ext = LICENSE_EXT[type] || LICENSE_EXT[record?.type];
  return `사업자등록증${name ? `_${name}` : ''}${date ? `_${date}` : ''}${ext ? `.${ext}` : ''}`;
}

async function saveLicense(uid, id, button = document.createElement('button')) {
  button.disabled = true;
  try {
    const file = await fetchBizLicense(uid, id);
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement('a'), { href: url, download: licenseFileName(uid, id, file.type) });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    window.alert(authMessage(error));
  } finally {
    button.disabled = false;
  }
}

// 시트에서 넘어온 주소의 파일을 내려받습니다. 한 번만 하고, 새로고침해도 다시 받지 않게 주소에서 지웁니다.
function saveRequestedLicense() {
  if (!requestedFile) return;
  const key = requestedFile;
  requestedFile = null;
  const url = new URL(location.href);
  url.searchParams.delete('file');
  history.replaceState(null, '', url);
  const item = state.licenses.find((record) => `${record.uid}-${record.id}` === key);
  const message = $('admin-lics-message');
  if (!item) {
    message.textContent = '시트에서 연 제출 서류를 찾지 못했습니다. 이미 삭제된 회원의 서류일 수 있습니다.';
    message.hidden = false;
    return;
  }
  saveLicense(item.uid, item.id, document.querySelector(`[data-license-save="${CSS.escape(item.uid)}"][data-id="${CSS.escape(item.id)}"]`) || undefined);
}

$('admin-lics-list').addEventListener('click', (event) => {
  const save = event.target.closest('[data-license-save]');
  if (save && !save.disabled) {
    saveLicense(save.dataset.licenseSave, save.dataset.id, save);
    return;
  }
  const verify = event.target.closest('[data-license-biz]');
  if (verify && !verify.disabled) {
    toggleBusiness(verify.dataset.licenseBiz, verify.dataset.biz === 'on');
    return;
  }
  const license = event.target.closest('[data-license]');
  if (license && !license.disabled) openLicense(license.dataset.license, license.dataset.id, license);
});
$('admin-lics-search').addEventListener('input', (event) => { state.licQuery = event.target.value; renderLicenses(); });

$('admin-apps-list').addEventListener('click', (event) => {
  const pass = event.target.closest('[data-pass]');
  if (pass && !pass.disabled) {
    togglePass(pass.dataset.pass, pass.dataset.passNext === 'on');
    return;
  }
  const work = event.target.closest('[data-homework]');
  if (work) {
    openHomework(work.dataset.homework, work.dataset.homeworkWeek);
    return;
  }
  const button = event.target.closest('[data-application]');
  if (button) openApplication(button.dataset.application);
});
$('admin-reqs-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-request]');
  if (button) openRequest(button.dataset.request);
});
$('admin-reqs-search').addEventListener('input', (event) => { state.reqQuery = event.target.value; renderRequests(); });
$('admin-apps-search').addEventListener('input', (event) => { state.appQuery = event.target.value; renderApplications(); });

function options(select, allLabel, values, selected, format = (value) => value) {
  select.innerHTML = [`<option value="">${allLabel}</option>`, ...values.map((value) => `<option value="${esc(value)}"${String(value) === selected ? ' selected' : ''}>${esc(format(value))}</option>`)].join('');
}

function render() {
  const tab = TABS[state.tab];
  const counts = { pending: 0, approved: 0 };
  const types = Object.fromEntries(MEMBER_TYPES.map((name) => [name, 0]));
  state.members.forEach((member) => {
    counts[statusOf(member)] += 1;
    if (member.memberType in types) types[member.memberType] += 1;
  });

  // 제목 · 메뉴 · 주소
  $('admin-title').textContent = tab.title;
  $('admin-heading').textContent = tab.title;
  $('admin-heading-icon').innerHTML = icon(tab.icon, 18);
  if (!tab.view) {
    $('admin-card-title').textContent = tab.card;
    $('admin-card-text').textContent = tab.text;
  }
  $('admin-members-view').hidden = Boolean(tab.view);
  $('admin-apps-view').hidden = tab.view !== 'apps';
  $('admin-reqs-view').hidden = tab.view !== 'reqs';
  $('admin-lics-view').hidden = tab.view !== 'lics';
  $('admin-dash-view').hidden = tab.view !== 'dash';
  $('admin-visits-view').hidden = tab.view !== 'visits';
  const licBadge = $('admin-nav-licenses');
  const licCount = state.licenses.length;
  licBadge.textContent = String(licCount);
  licBadge.hidden = licCount === 0;
  const reqBadge = $('admin-nav-requests');
  reqBadge.textContent = String(state.requests.length);
  reqBadge.hidden = state.requests.length === 0;
  const appBadge = $('admin-nav-applications');
  appBadge.textContent = String(state.applications.length);
  appBadge.hidden = state.applications.length === 0;
  document.querySelectorAll('.adm-nav-item[data-tab]').forEach((item) => {
    if (item.dataset.tab === state.tab) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  const badge = $('admin-nav-pending');
  badge.textContent = String(counts.pending);
  badge.hidden = counts.pending === 0;
  const url = new URL(location.href);
  url.searchParams.set('tab', state.tab);
  history.replaceState(null, '', url);

  if (tab.view) {
    if (tab.view === 'dash') renderDashboard();
    else if (tab.view === 'visits') renderVisits();
    else if (tab.view === 'apps') renderApplications();
    else if (tab.view === 'lics') renderLicenses();
    else renderRequests();
    return;
  }

  // 현황 띠
  const stats = [
    { tab: 'pending', value: counts.pending, label: '가입 대기' },
    { tab: 'approved', value: counts.approved, label: '승인됨' },
    { tab: 'all', value: state.members.length, label: '전체' },
    ...MEMBER_TYPES.map((name) => ({ value: types[name], label: name })),
  ];
  $('admin-stats').innerHTML = stats.map((stat) => (stat.tab
    ? `<button type="button" class="adm-stat" data-tab="${stat.tab}" aria-pressed="${stat.tab === state.tab}"><strong>${stat.value}</strong><span>${stat.label}</span></button>`
    : `<span class="adm-stat"><strong>${stat.value}</strong><span>${esc(stat.label)}</span></span>`)).join('');

  // 필터
  const camps = [...new Set(state.members.map((member) => member.camp).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
  const cohorts = [...new Set(state.members.map((member) => member.cohort).filter(Boolean))].sort((a, b) => a - b);
  if (state.camp && !camps.includes(state.camp)) state.camp = '';
  if (state.cohort && !cohorts.map(String).includes(state.cohort)) state.cohort = '';
  options($('admin-camp'), '전체 캠프', camps, state.camp);
  options($('admin-cohort'), '전체 기수', cohorts, state.cohort, (value) => `${value}기`);
  options($('admin-type'), '전체 유형', MEMBER_TYPES, state.type);

  // 목록
  const result = filtered();
  // 선택은 지금 목록에 보이는 회원만 남깁니다.
  const visible = new Set(result.map((member) => member.uid));
  state.selected.forEach((uid) => { if (!SELECT_TABS.has(state.tab) || !visible.has(uid)) state.selected.delete(uid); });
  list.innerHTML = result.map(memberRow).join('');
  renderBulk(result);
  $('admin-table-wrap').hidden = result.length === 0;
  const empty = $('admin-empty');
  empty.hidden = result.length !== 0;
  const hasFilter = state.query || state.camp || state.cohort || state.type;
  empty.textContent = hasFilter ? '조건에 맞는 회원이 없습니다.' : tab.empty;
  $('admin-summary').textContent = `${result.length}명`;
}

// ── 일괄 처리: 선택 승인 · 전체 승인 (가입 대기), 유형 변경 (전체 회원) ──
function renderBulk(result = filtered()) {
  const pending = state.tab === 'pending';
  const on = SELECT_TABS.has(state.tab);
  $('admin-bulk').hidden = !on || result.length === 0;
  $('admin-check-head').hidden = !on;
  const count = state.selected.size;
  const idle = state.busy.size === 0;
  $('admin-bulk-count').textContent = count ? `${count}명 선택` : pending ? '승인 · 삭제할 회원을 선택하거나 전체 승인을 누르세요' : '유형을 바꾸거나 삭제할 회원을 선택하세요';
  $('admin-bulk-kind-wrap').hidden = pending;
  $('admin-bulk-apply').hidden = pending;
  $('admin-bulk-apply').disabled = !count || !$('admin-bulk-kind').value || !idle;
  $('admin-bulk-approve').hidden = !pending;
  $('admin-bulk-approve').disabled = !count || !idle;
  $('admin-bulk-approve-all').hidden = !pending;
  $('admin-bulk-approve-all').disabled = !result.length || !idle;
  $('admin-bulk-delete').disabled = !count || !idle;
  $('admin-bulk-approve-all').textContent = `전체 승인 (${result.length}명)`;
  const all = $('admin-check-all');
  all.checked = result.length > 0 && count === result.length;
  all.indeterminate = count > 0 && count < result.length;
}

/** 가입 대기 회원 여러 명을 한꺼번에 승인합니다. */
async function approveMembers(targets, text) {
  if (!targets.length || !window.confirm(text)) return;
  say('');
  targets.forEach((member) => state.busy.add(member.uid));
  render();
  const failed = [];
  let reason = null;
  await Promise.all(targets.map(async (member) => {
    try {
      await setMemberStatus(member.uid, 'approved');
      member.status = 'approved';
      state.selected.delete(member.uid);
    } catch (error) {
      failed.push(member.name || member.email || member.uid);
      reason = error;
    } finally {
      state.busy.delete(member.uid);
    }
  }));
  if (failed.length) say(`${failed.length}명은 승인하지 못했습니다 (${failed.slice(0, 5).join(', ')}${failed.length > 5 ? ' 외' : ''}). ${authMessage(reason)}`);
  render();
}

$('admin-bulk-approve').addEventListener('click', () => {
  const targets = filtered().filter((member) => state.selected.has(member.uid));
  approveMembers(targets, `선택한 ${targets.length}명의 가입을 승인합니다. 계속할까요?`);
});
$('admin-bulk-approve-all').addEventListener('click', () => {
  const targets = filtered();
  const scoped = state.query || state.camp || state.cohort || state.type;
  approveMembers(targets, `${scoped ? '지금 조건에 맞는' : '가입 대기 중인'} ${targets.length}명 전체의 가입을 승인합니다. 계속할까요?`);
});

// 회원 삭제: 로그인 계정과 회원 정보 · 신청서 · 서식 요청을 모두 지웁니다. 한 명씩 차례로 지웁니다.
$('admin-bulk-delete').addEventListener('click', async () => {
  const targets = state.members.filter((member) => state.selected.has(member.uid));
  if (!targets.length) return;
  if (targets.some((member) => member.uid === state.me)) {
    say('지금 로그인한 관리자 계정은 삭제할 수 없습니다. 선택에서 빼고 다시 시도해 주세요.');
    return;
  }
  const names = targets.slice(0, 5).map((member) => member.name || member.email || member.uid).join(', ');
  if (!window.confirm(`선택한 ${targets.length}명(${names}${targets.length > 5 ? ' 외' : ''})을 삭제합니다.\n로그인 계정, 회원 정보, 프로젝트 신청서, 서식 요청이 모두 지워지고 되돌릴 수 없습니다.\n계속할까요?`)) return;

  say('');
  targets.forEach((member) => state.busy.add(member.uid));
  render();
  const failed = [];
  let reason = null;
  for (const member of targets) {
    try {
      await deleteMember(member.uid);
      state.members = state.members.filter((item) => item.uid !== member.uid);
      state.applications = (state.applications || []).filter((item) => item.uid !== member.uid && !String(item.uid).startsWith(`${member.uid}-`));
      state.requests = (state.requests || []).filter((item) => !String(item.id).startsWith(`${member.uid}-`));
      state.licenses = state.licenses.filter((item) => item.uid !== member.uid);
      state.selected.delete(member.uid);
    } catch (error) {
      failed.push(member.name || member.email || member.uid);
      reason = error;
    } finally {
      state.busy.delete(member.uid);
    }
  }
  if (failed.length) say(`${failed.length}명은 삭제하지 못했습니다 (${failed.slice(0, 5).join(', ')}${failed.length > 5 ? ' 외' : ''}). ${authMessage(reason)}`);
  render();
  renderApplications();
  renderRequests();
  renderLicenses();
});

list.addEventListener('change', (event) => {
  const box = event.target.closest('[data-select]');
  if (!box) return;
  if (box.checked) state.selected.add(box.dataset.select);
  else state.selected.delete(box.dataset.select);
  renderBulk();
});
$('admin-check-all').addEventListener('change', (event) => {
  state.selected = new Set(event.target.checked ? filtered().map((member) => member.uid) : []);
  render();
});
$('admin-bulk-kind').addEventListener('change', () => renderBulk());

$('admin-bulk-apply').addEventListener('click', async () => {
  const kind = $('admin-bulk-kind').value;
  const targets = state.members.filter((member) => state.selected.has(member.uid));
  if (!MEMBER_KINDS[kind] || !targets.length) return;
  const label = MEMBER_KINDS[kind].label;
  // 지금 로그인한 관리자가 스스로 관리자 권한을 내려놓지 않도록 막습니다.
  if (kind !== 'admin' && targets.some((member) => member.uid === state.me && member.role === 'admin')) {
    say('지금 로그인한 관리자 계정의 유형은 바꿀 수 없습니다. 선택에서 빼고 다시 시도해 주세요.');
    return;
  }
  const warning = kind === 'admin'
    ? `선택한 ${targets.length}명을 관리자로 바꿉니다.\n관리자는 관리자 페이지에 로그인해 모든 회원 정보와 신청서를 보고, 승인 · 유형 변경을 할 수 있습니다.\n계속할까요?`
    : `선택한 ${targets.length}명의 유형을 '${label}'(으)로 바꿉니다. 계속할까요?`;
  if (!window.confirm(warning)) return;

  say('');
  targets.forEach((member) => state.busy.add(member.uid));
  render();
  const failed = [];
  let reason = null;
  await Promise.all(targets.map(async (member) => {
    try {
      const patch = await setMemberKind(member.uid, kind);
      Object.entries(patch).forEach(([key, value]) => { if (value === null) delete member[key]; else member[key] = value; });
      state.selected.delete(member.uid);
    } catch (error) {
      failed.push(member.name || member.email || member.uid);
      reason = error;
    } finally {
      state.busy.delete(member.uid);
    }
  }));
  if (failed.length) say(`${failed.length}명은 바꾸지 못했습니다 (${failed.slice(0, 5).join(', ')}${failed.length > 5 ? ' 외' : ''}). ${authMessage(reason)}`);
  else $('admin-bulk-kind').value = '';
  render();
});

function setTab(tab) {
  if (!TABS[tab]) return;
  state.tab = tab;
  state.selected.clear(); // 화면을 옮기면 선택을 비웁니다.
  closeMenu();
  render();
}

// ── 좁은 화면의 메뉴 서랍 ──
function openMenu() {
  side.classList.add('is-open');
  backdrop.hidden = false;
  menuButton.setAttribute('aria-expanded', 'true');
}

function closeMenu() {
  side.classList.remove('is-open');
  backdrop.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
}

menuButton.addEventListener('click', openMenu);
$('admin-side-close').addEventListener('click', closeMenu);
backdrop.addEventListener('click', closeMenu);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });

/** 회원 목록을 불러옵니다. 관리자 계정이 아니면 로그아웃시키고 로그인 화면으로 돌려보냅니다. */
async function load() {
  say('');
  const refresh = $('admin-refresh');
  refresh.disabled = true;
  try {
    const members = await listMembers();
    // 신청서는 불러오지 못해도 회원 관리는 계속 쓸 수 있게 따로 받습니다.
    const appMessage = $('admin-apps-message');
    appMessage.hidden = true;
    try {
      state.applications = (await listApplications(APPLICATION.program)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      syncApplicationSheet(); // 시트에 빠진 신청서가 있으면 채워 넣습니다.
    } catch (error) {
      state.applications = [];
      appMessage.textContent = authMessage(error);
      appMessage.hidden = false;
    }
    // 서명 완료 표시는 못 읽어도 신청서 목록은 보여 줍니다.
    state.signs = await listProjectSigns().catch(() => ({}));
    // 과제도 못 읽으면 '미제출'로만 보입니다.
    state.homework = await listProjectHomework().catch(() => ({}));
    const licMessage = $('admin-lics-message');
    licMessage.hidden = true;
    try {
      state.licenses = await listBizLicenses();
      if (state.licenses.length) syncLicenseSheet(); // 시트에 빠진 제출 건이 있으면 채워 넣습니다.
    } catch (error) {
      state.licenses = [];
      licMessage.textContent = authMessage(error);
      licMessage.hidden = false;
    }
    const reqMessage = $('admin-reqs-message');
    reqMessage.hidden = true;
    try {
      state.requests = (await listFormRequests()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch (error) {
      state.requests = [];
      reqMessage.textContent = authMessage(error);
      reqMessage.hidden = false;
    }
    // 승인 대기를 먼저, 그 안에서는 최근 가입 순
    state.members = members.sort((a, b) => (statusOf(a) === statusOf(b) ? (b.createdAt || 0) - (a.createdAt || 0) : statusOf(a) === 'pending' ? -1 : 1));
    show('panel');
    loadVisits();
    render();
    if ($('admin-lics-message').hidden) saveRequestedLicense();
  } catch (error) {
    if (error?.code === 'not-admin') {
      await adminSignOut().catch(() => {});
      show('login');
      loginError(authMessage(error));
    } else if (views.panel.hidden) {
      show('login');
      loginError(authMessage(error));
    } else {
      say(authMessage(error));
    }
  } finally {
    refresh.disabled = false;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError('');
  const email = loginForm.elements.email.value.trim();
  const password = loginForm.elements.password.value;
  if (!email) return loginError('이메일을 입력해 주세요.', loginForm.elements.email);
  if (!password) return loginError('비밀번호를 입력해 주세요.', loginForm.elements.password);

  loginSubmit.disabled = true;
  loginSubmit.querySelector('span').textContent = '로그인 중…';
  try {
    await adminSignIn(email, password); // 로그인되면 watchAdmin 이 목록을 엽니다.
    loginForm.reset();
  } catch (error) {
    loginError(authMessage(error));
  } finally {
    loginSubmit.disabled = false;
    loginSubmit.querySelector('span').textContent = '로그인';
  }
  return undefined;
});

$('admin-logout').addEventListener('click', async () => {
  closeMenu();
  await adminSignOut();
  state.members = [];
  state.applications = [];
  state.requests = [];
  state.licenses = [];
  $('admin-lics-list').innerHTML = '';
  $('admin-reqs-list').innerHTML = '';
  list.innerHTML = '';
  $('admin-apps-list').innerHTML = '';
});

// 사업자등록증 제출 확인 · 취소 (회원 목록과 사업자등록증 화면에서 함께 씁니다)
async function toggleBusiness(uid, verified) {
  const member = state.members.find((item) => item.uid === uid);
  if (!member) return;
  say('');
  state.busy.add(uid);
  render();
  try {
    await setMemberBusiness(uid, verified);
    member.bizVerified = verified;
  } catch (error) {
    const text = `${member.name || member.email}: ${authMessage(error)}`;
    if (TABS[state.tab].view) window.alert(text); // 회원 목록이 아닌 화면에는 안내 줄이 없습니다.
    else say(text);
  } finally {
    state.busy.delete(uid);
    render();
  }
}

list.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-uid]');
  if (!button || button.disabled) return;
  const { uid, next, biz } = button.dataset;
  const member = state.members.find((item) => item.uid === uid);
  if (!member) return;

  if (biz) {
    toggleBusiness(uid, biz === 'on');
    return;
  }

  say('');
  state.busy.add(uid);
  render();
  try {
    await setMemberStatus(uid, next);
    member.status = next;
  } catch (error) {
    say(`${member.name || member.email}: ${authMessage(error)}`);
  } finally {
    state.busy.delete(uid);
    render();
  }
});

document.querySelector('.adm-nav').addEventListener('click', (event) => {
  const item = event.target.closest('[data-tab]');
  if (item) setTab(item.dataset.tab);
});
$('admin-dash-view').addEventListener('click', (event) => {
  const item = event.target.closest('[data-tab]');
  if (item) setTab(item.dataset.tab);
});
$('admin-stats').addEventListener('click', (event) => {
  const item = event.target.closest('[data-tab]');
  if (item) setTab(item.dataset.tab);
});
$('admin-camp').addEventListener('change', (event) => { state.camp = event.target.value; render(); });
$('admin-cohort').addEventListener('change', (event) => { state.cohort = event.target.value; render(); });
$('admin-type').addEventListener('change', (event) => { state.type = event.target.value; render(); });
$('admin-search').addEventListener('input', (event) => { state.query = event.target.value; render(); });
$('admin-refresh').addEventListener('click', load);

watchAdmin((admin) => {
  if (!admin) {
    show('login');
    return;
  }
  state.me = admin.uid;
  $('admin-who').textContent = admin.name;
  $('admin-who-email').textContent = admin.email;
  load();
}).catch(() => {
  show('login');
  loginError('로그인 기능을 불러오지 못했습니다. 새로고침해 주세요.');
});
