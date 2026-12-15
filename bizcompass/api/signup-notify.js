// POST /api/signup-notify/ — 방금 가입한 회원을 슬랙 채널에 알립니다. (가입한 본인이 가입 직후에 부릅니다)
// 회원 정보는 부른 사람의 로그인 토큰으로 읽으므로, 남의 정보나 지어낸 내용은 알림에 들어갈 수 없습니다.
// 승인 대기 상태이고 가입한 지 10분이 지나지 않은 회원만 알립니다.
import { firebaseConfig } from '../src/lib/firebase-config.js';
import { bearerToken } from '../server/member.js';
import { slackReady, signupMessage, postMessage } from '../server/slack.js';

const headers = { 'Cache-Control': 'no-store' };
const FRESH_MS = 10 * 60 * 1000;
const SITE = 'https://oz-bizlab.vercel.app';
const sent = new Set(); // 같은 회원을 거듭 알리지 않게 기억해 둡니다. (서버가 새로 뜨면 비워집니다)

export async function POST(request) {
  const token = bearerToken(request);
  if (!token) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401, headers });
  // 슬랙 연결을 설정하지 않은 환경에서는 아무것도 하지 않습니다.
  if (!slackReady()) return Response.json({ sent: false, skipped: true }, { headers });

  let uid = '';
  try {
    uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).user_id;
  } catch { /* 아래에서 거절합니다 */ }
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid || '')) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });

  try {
    const response = await fetch(`${firebaseConfig.databaseURL}/users/${uid}.json?auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    if (response.status === 401 || response.status === 403) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });
    if (!response.ok) throw new Error(`회원 정보를 읽지 못했습니다. (${response.status})`);
    const profile = await response.json();
    const fresh = profile?.status === 'pending' && Date.now() - Number(profile.createdAt || 0) < FRESH_MS;
    if (!fresh || sent.has(uid)) return Response.json({ sent: false }, { headers });
    sent.add(uid);
    try {
      await postMessage(signupMessage(uid, profile, `${SITE}/admin/`));
    } catch (error) {
      sent.delete(uid);
      throw error;
    }
    return Response.json({ sent: true }, { headers });
  } catch (error) {
    console.error('[signup-notify]', error);
    return Response.json({ error: '슬랙에 알리지 못했습니다.' }, { status: 502, headers });
  }
}
