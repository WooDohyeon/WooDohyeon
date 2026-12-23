// 수익화 프로젝트 신청서 서명 완료 표시 (수익화 프로젝트 운영 페이지)
// 서명 자체는 카카오톡으로 받은 서명 요청에서 하고, 여기서는 참여자가 '서명을 마쳤다'고 알리는 표시만 남깁니다.
// 기록은 데이터베이스 projectSigns/{회원 uid} = { createdAt } 이고, 한번 남기면 본인이 바꾸거나 지울 수 없습니다. (운영진은 관리자 페이지에서 봅니다)
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

const url = (uid, token) => `${firebaseConfig.databaseURL}/projectSigns/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(token)}`;

/** 내 서명 완료 기록 { createdAt }. 아직 없으면 null */
export async function loadSign(uid) {
  const token = await getIdToken();
  if (!token) return null;
  const response = await fetch(url(uid, token));
  if (!response.ok) throw new Error('sign-load-failed');
  const record = await response.json();
  return record && typeof record.createdAt === 'number' ? record : null;
}

/** 서명 완료로 표시합니다. 남긴 기록 { createdAt } 을 돌려줍니다. */
export async function completeSign(uid) {
  const token = await getIdToken();
  if (!token) throw new Error('sign-login');
  const response = await fetch(url(uid, token), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ createdAt: { '.sv': 'timestamp' } }) });
  if (!response.ok) throw new Error('sign-save-failed');
  return response.json();
}
