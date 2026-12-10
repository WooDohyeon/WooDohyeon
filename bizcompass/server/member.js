// 요청을 보낸 사람이 승인된 회원(또는 관리자)인지 확인합니다. (서버 전용)
// 브라우저가 보낸 Firebase 로그인 토큰으로 그 사람의 회원 정보를 읽어 봅니다.
// 토큰이 가짜이거나 남의 것이면 Realtime Database 가 읽기를 거부하므로, 별도의 관리자 키가 필요 없습니다.
import { firebaseConfig } from '../src/lib/firebase-config.js';

/** 요청에 담긴 로그인 토큰 (없으면 빈 문자열) */
export function bearerToken(request) {
  return /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') || '')?.[1] || '';
}

export async function isApprovedMember(request) {
  const token = bearerToken(request);
  if (!token) return false;
  let uid = '';
  try {
    uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).user_id;
  } catch {
    return false;
  }
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid || '')) return false;
  try {
    const auth = `auth=${encodeURIComponent(token)}`;
    const response = await fetch(`${firebaseConfig.databaseURL}/users/${uid}/status.json?${auth}`, { signal: AbortSignal.timeout(10000) });
    if (response.ok && (await response.json()) === 'approved') return true;
    // 관리자는 회원과 같은 권한을 가집니다. 회원 전체 목록은 규칙상 관리자만 읽을 수 있으므로, 읽히면 관리자입니다.
    const admin = await fetch(`${firebaseConfig.databaseURL}/users.json?shallow=true&${auth}`, { signal: AbortSignal.timeout(10000) });
    return admin.ok;
  } catch {
    return false;
  }
}

/**
 * 서식 원본을 받을 수 있는 사람인지 확인합니다: 사업자등록증을 제출한 수료생(또는 관리자).
 * 회원 정보(승인 상태 · 가입 유형 · 사업자 확인)는 본인 토큰으로만 읽히므로, 토큰이 가짜면 통과하지 못합니다.
 */
export function isVerifiedAlumni(request) {
  return isAlumniWith(request, (profile) => profile.bizVerified === true);
}

/** IR자료를 볼 수 있는 사람인지 확인합니다: 승인된 수료생(사업자등록증을 내지 않았어도) 또는 관리자. */
export function isAlumni(request) {
  return isAlumniWith(request, () => true);
}

/** 승인된 수료생이면서 추가 조건(extra)까지 맞는지, 또는 관리자인지 확인합니다. */
async function isAlumniWith(request, extra) {
  const token = bearerToken(request);
  if (!token) return false;
  let uid = '';
  try {
    uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).user_id;
  } catch {
    return false;
  }
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid || '')) return false;
  try {
    const auth = `auth=${encodeURIComponent(token)}`;
    const response = await fetch(`${firebaseConfig.databaseURL}/users/${uid}.json?${auth}`, { signal: AbortSignal.timeout(10000) });
    const profile = response.ok ? await response.json() : null;
    if (profile?.status === 'approved' && profile.memberType === '수료생' && extra(profile)) return true;
    const admin = await fetch(`${firebaseConfig.databaseURL}/users.json?shallow=true&${auth}`, { signal: AbortSignal.timeout(10000) });
    return admin.ok;
  } catch {
    return false;
  }
}
