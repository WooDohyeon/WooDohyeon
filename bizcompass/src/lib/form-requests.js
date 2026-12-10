// 서식 요청 저장 — Realtime Database 의 formRequests/{회원 uid}-{제출 시각}
// 승인된 회원만 요청을 남길 수 있고, 관리자만 읽을 수 있습니다. (firebase/database.rules.example.json)
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

export const FORM_REQUEST = { titleMax: 80, detailMax: 500 };

class RequestError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** 서식 요청을 저장합니다. 실패하면 code 가 담긴 오류를 던집니다. */
export async function submitFormRequest(session, { title, detail }) {
  const token = await getIdToken();
  if (!token || !session?.uid) throw new RequestError('login-required');
  let response;
  try {
    response = await fetch(`${firebaseConfig.databaseURL}/formRequests/${session.uid}-${Date.now()}.json?auth=${encodeURIComponent(token)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        detail,
        name: String(session.name || '회원').slice(0, 40),
        email: String(session.email || '').slice(0, 120),
        memberType: session.memberType === '수료생' ? '수료생' : '수강생',
        createdAt: { '.sv': 'timestamp' },
      }),
    });
  } catch {
    throw new RequestError('network');
  }
  if (response.status === 401 || response.status === 403) throw new RequestError('not-allowed');
  if (!response.ok) throw new RequestError('save-failed');
}

const MESSAGES = {
  'login-required': '로그인이 필요합니다. 다시 로그인한 뒤 요청해 주세요.',
  network: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
  'not-allowed': '요청을 접수하지 못했습니다. 승인된 회원 계정인지 확인한 뒤 잠시 후 다시 시도해 주세요.',
  'save-failed': '요청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.',
};

export function requestMessage(error) {
  return MESSAGES[error?.code] || MESSAGES['save-failed'];
}
