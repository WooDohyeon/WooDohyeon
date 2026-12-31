// 관리자 전용 — 회원 사이트의 로그인과 분리된 별도 로그인 세션을 씁니다.
// 관리자 여부는 화면이 아니라 데이터베이스 규칙이 판단합니다. (규칙에 등록된 계정만 회원 목록을 읽고 상태를 바꿀 수 있습니다.)
import { firebaseConfig } from './firebase-config.js';
import { submissionsOf } from './biz-license-records.js';

const USERS_URL = `${firebaseConfig.databaseURL}/users`;

class AdminError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

let ready = null;

/** 'admin' 이라는 이름의 별도 Firebase 앱. 탭을 닫으면 로그인이 풀립니다. */
function sdk() {
  ready ??= (async () => {
    const [{ initializeApp, getApps }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
    const app = getApps().find((item) => item.name === 'admin') || initializeApp(firebaseConfig, 'admin');
    return { ...auth, auth: auth.initializeAuth(app, { persistence: auth.browserSessionPersistence }) };
  })();
  return ready;
}

async function currentToken() {
  const firebase = await sdk();
  await firebase.auth.authStateReady();
  if (!firebase.auth.currentUser) throw new AdminError('not-admin');
  return firebase.auth.currentUser.getIdToken();
}

const denied = (response) => response.status === 401 || response.status === 403;

/** 전체 회원 목록. 관리자 계정이 아니면 'not-admin' 오류가 납니다. */
export async function listMembers() {
  const token = await currentToken();
  const response = await fetch(`${USERS_URL}.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'members-load-failed');
  const data = (await response.json()) || {};
  return Object.entries(data).map(([uid, profile]) => ({ uid, ...profile }));
}

/** 회원 상태 변경: 'approved'(승인) 또는 'pending'(승인 대기) */
export async function setMemberStatus(uid, status) {
  const token = await currentToken();
  const response = await fetch(`${USERS_URL}/${encodeURIComponent(uid)}/status.json?auth=${encodeURIComponent(token)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(status),
  });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'status-save-failed');
}

/** 수익화 프로젝트 합격 처리: true 면 그 회원이 운영 페이지(/project/)를 볼 수 있습니다. */
export async function setMemberParticipant(uid, participant) {
  const token = await currentToken();
  const response = await fetch(`${USERS_URL}/${encodeURIComponent(uid)}/participant.json?auth=${encodeURIComponent(token)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Boolean(participant)),
  });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'status-save-failed');
}

/** 회원 삭제: 로그인 계정 · 회원 정보 · 신청서 · 서식 요청을 모두 지웁니다. 되돌릴 수 없습니다. */
export async function deleteMember(uid) {
  const token = await currentToken();
  const response = await fetch(`${import.meta.env.BASE_URL}api/signup/?delete=${encodeURIComponent(uid)}`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'member-delete-failed');
}

/** 사업자등록증 제출 확인: true 면 서식 상세 · 다운로드가 열립니다. (수료생만 해당) */
export async function setMemberBusiness(uid, verified) {
  const token = await currentToken();
  const response = await fetch(`${USERS_URL}/${encodeURIComponent(uid)}/bizVerified.json?auth=${encodeURIComponent(token)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Boolean(verified)),
  });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'status-save-failed');
}

/**
 * 회원 유형 변경. type: 'student'(수강생) · 'alumni'(수료생) · 'verified'(수료생 · 사업자) · 'admin'(관리자)
 * 관리자는 가입 유형은 그대로 두고 관리자 권한(role)만 줍니다. 다른 유형으로 바꾸면 관리자 권한은 사라집니다.
 */
export const MEMBER_KINDS = {
  student: { label: '수강생', patch: { memberType: '수강생', bizVerified: false, role: null } },
  alumni: { label: '수료생', patch: { memberType: '수료생', bizVerified: false, role: null } },
  verified: { label: '수료생(사업자)', patch: { memberType: '수료생', bizVerified: true, role: null } },
  admin: { label: '관리자', patch: { role: 'admin' } },
};

/** 회원이 지금 어느 유형인지 */
export function kindOf(member) {
  if (member.role === 'admin') return 'admin';
  if (member.memberType !== '수료생') return 'student';
  return member.bizVerified === true ? 'verified' : 'alumni';
}

export async function setMemberKind(uid, kind) {
  const patch = MEMBER_KINDS[kind]?.patch;
  if (!patch) throw new AdminError('status-save-failed');
  const token = await currentToken();
  const response = await fetch(`${USERS_URL}/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(token)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new AdminError(denied(response) ? 'kind-not-allowed' : 'status-save-failed');
  return patch;
}

/** 프로그램 신청서 목록 (applications/{program}). 관리자 계정이 아니면 'not-admin' 오류가 납니다. */
export async function listApplications(program) {
  const token = await currentToken();
  const response = await fetch(`${firebaseConfig.databaseURL}/applications/${encodeURIComponent(program)}.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'applications-load-failed');
  const data = (await response.json()) || {};
  return Object.entries(data).map(([uid, application]) => ({ uid, ...application }));
}

/** 신청서 서명을 마쳤다고 표시한 회원 (projectSigns): { 회원 uid: 표시한 시각 } */
export async function listProjectSigns() {
  const token = await currentToken();
  const response = await fetch(`${firebaseConfig.databaseURL}/projectSigns.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'load-failed');
  return Object.fromEntries(Object.entries((await response.json()) || {}).map(([uid, record]) => [uid, record?.createdAt || 0]));
}

/** 참여자가 낸 주차별 과제 (projectHomework): { 회원 uid: { w1: { 칸 id: 글, updatedAt } } } */
export async function listProjectHomework() {
  const token = await currentToken();
  const response = await fetch(`${firebaseConfig.databaseURL}/projectHomework.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'load-failed');
  return (await response.json()) || {};
}

/** 사업자등록증 제출 목록 (bizLicenses). 제출 한 건이 한 줄입니다: [{ uid, id, fileName, type, size, createdAt }] */
export async function listBizLicenses() {
  const token = await currentToken();
  const response = await fetch(`${firebaseConfig.databaseURL}/bizLicenses.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'license-load-failed');
  return Object.entries((await response.json()) || {}).flatMap(([uid, value]) => submissionsOf(value).map((record) => ({ uid, ...record })));
}

/** 회원이 낸 사업자등록증 파일. 서버가 관리자인지 확인한 뒤 돌려줍니다. */
export async function fetchBizLicense(uid, id) {
  const token = await currentToken();
  const response = await fetch(`${import.meta.env.BASE_URL}api/signup/?license=${encodeURIComponent(uid)}&id=${encodeURIComponent(id)}`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'license-load-failed');
  return response.blob();
}

/**
 * 구글 애널리틱스 방문 통계 (관리자 대시보드).
 * 연결되어 있으면 { ready: true, totals, daily, pages, channels }, 설정이 덜 되었으면 { ready: false, reason, account } 입니다.
 */
export async function fetchVisitStats() {
  const token = await currentToken();
  const response = await fetch(`${import.meta.env.BASE_URL}api/signup/?stats=ga`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new AdminError(denied(response) ? 'not-admin' : 'stats-load-failed');
  return response.json();
}

/** 접수된 신청서 가운데 구글 시트에 아직 없는 것을 옮겨 적습니다. (조용히 시도하고, 실패해도 화면에는 영향이 없습니다) */
export async function syncApplicationSheet() {
  try {
    const token = await currentToken();
    await fetch(`${import.meta.env.BASE_URL}api/application-sync/`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  } catch { /* 시트 기록은 다음에 다시 시도합니다. */ }
}

/** 제출된 사업자등록증 가운데 구글 시트에 아직 없는 것을 옮겨 적습니다. (조용히 시도하고, 실패해도 화면에는 영향이 없습니다) */
export async function syncLicenseSheet() {
  try {
    const token = await currentToken();
    await fetch(`${import.meta.env.BASE_URL}api/application-sync/?license=all`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  } catch { /* 시트 기록은 다음에 다시 시도합니다. */ }
}

/** 서식 요청 목록 (formRequests). 관리자 계정이 아니면 'not-admin' 오류가 납니다. */
export async function listFormRequests() {
  const token = await currentToken();
  const response = await fetch(`${firebaseConfig.databaseURL}/formRequests.json?auth=${encodeURIComponent(token)}`);
  if (!response.ok) throw new AdminError('requests-load-failed');
  const data = (await response.json()) || {};
  return Object.entries(data).map(([id, request]) => ({ id, ...request }));
}

export async function adminSignIn(email, password) {
  const firebase = await sdk();
  await firebase.signInWithEmailAndPassword(firebase.auth, email, password);
}

export async function adminSignOut() {
  const firebase = await sdk();
  await firebase.signOut(firebase.auth);
}

/** 관리자 로그인 상태를 지켜봅니다. 로그인되어 있으면 { email, name } 을, 아니면 null 을 넘깁니다. */
export async function watchAdmin(callback) {
  const firebase = await sdk();
  return firebase.onAuthStateChanged(firebase.auth, (user) => callback(user ? { uid: user.uid, email: user.email, name: user.displayName || user.email } : null));
}
