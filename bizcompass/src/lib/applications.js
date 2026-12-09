// 프로젝트 신청서 저장 · 조회 — Realtime Database 의 applications/{프로그램}/{회원 uid}
// 승인된 수료생만 신청할 수 있고, 본인과 관리자만 읽을 수 있습니다. 지금은 한 사람이 여러 번 낼 수 있어,
// 신청서마다 '{회원 uid}-{제출 시각}' 이름으로 따로 저장합니다. (firebase/database.rules.example.json)
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

const url = (program, uid, token) => `${firebaseConfig.databaseURL}/applications/${program}/${uid}.json?auth=${encodeURIComponent(token)}`;

class ApplicationError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** 이미 낸 신청서를 불러옵니다. 없으면 null. (읽지 못해도 null — 신청서 작성은 막지 않습니다) */
export async function loadApplication(program, uid) {
  try {
    const token = await getIdToken();
    if (!token) return null;
    const response = await fetch(url(program, uid, token));
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** 신청서를 저장합니다. 실패하면 code 가 담긴 오류를 던집니다. */
export async function submitApplication(program, uid, values) {
  const token = await getIdToken();
  if (!token) throw new ApplicationError('login-required');
  let response;
  try {
    response = await fetch(url(program, `${uid}-${Date.now()}`, token), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, createdAt: { '.sv': 'timestamp' } }),
    });
  } catch {
    throw new ApplicationError('network');
  }
  if (response.status === 401 || response.status === 403) throw new ApplicationError('not-allowed');
  if (!response.ok) throw new ApplicationError('save-failed');
}

const MESSAGES = {
  'login-required': '로그인이 필요합니다. 다시 로그인한 뒤 신청해 주세요.',
  network: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
  'not-allowed': '신청서를 접수하지 못했습니다. 수료생 계정인지 확인한 뒤 잠시 후 다시 시도해 주세요.',
  'save-failed': '신청서를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.',
};

export function applicationMessage(error) {
  return MESSAGES[error?.code] || MESSAGES['save-failed'];
}
