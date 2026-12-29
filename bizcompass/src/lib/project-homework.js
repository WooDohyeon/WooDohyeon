// 수익화 프로젝트 주차별 과제 제출 (수익화 프로젝트 운영 페이지)
// 기록은 데이터베이스 projectHomework/{회원 uid}/w{주차} = { 칸 id: 적은 글, …, updatedAt } 또는 링크로 낸 경우 { url, updatedAt } 입니다.
// 본인과 운영진만 읽을 수 있고, 제출한 뒤에도 고쳐서 다시 제출할 수 있습니다. (마지막에 낸 내용만 남습니다)
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

const url = (uid, week, token) => `${firebaseConfig.databaseURL}/projectHomework/${encodeURIComponent(uid)}/w${week}.json?auth=${encodeURIComponent(token)}`;

/** 내가 낸 과제 { 칸 id: 글, updatedAt }. 아직 없으면 null */
export async function loadHomework(uid, week) {
  const token = await getIdToken();
  if (!token) return null;
  const response = await fetch(url(uid, week, token));
  if (!response.ok) throw new Error('homework-load-failed');
  const record = await response.json();
  return record && typeof record.updatedAt === 'number' ? record : null;
}

/** 과제를 제출합니다(다시 내면 덮어씁니다). 저장된 기록을 돌려줍니다. */
export async function saveHomework(uid, week, answers) {
  const token = await getIdToken();
  if (!token) throw new Error('homework-login');
  const response = await fetch(url(uid, week, token), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...answers, updatedAt: { '.sv': 'timestamp' } }) });
  if (!response.ok) throw new Error('homework-save-failed');
  return response.json();
}
