// POST /api/signup/?notify=license — 사업자등록증 제출을 슬랙 채널에 알립니다. (제출한 본인이 제출 직후에 부릅니다)
// 회원 정보와 제출 기록은 부른 사람의 로그인 토큰으로 읽으므로, 남의 정보나 지어낸 내용은 알림에 들어갈 수 없습니다.
// 제출한 지 10분이 지나지 않은 기록만, 한 번씩만 알립니다. (다시 제출하면 새 제출 건이라 다시 알립니다)
import { firebaseConfig } from '../../src/lib/firebase-config.js';
import { bearerToken } from '../member.js';
import { submissionsOf } from '../../src/lib/biz-license-records.js';
import { slackReady, licenseChannel, licenseMessage, postMessage } from '../slack.js';

const headers = { 'Cache-Control': 'no-store' };
const FRESH_MS = 10 * 60 * 1000;
const SITE = 'https://oz-bizlab.vercel.app';
const sent = new Set(); // 같은 제출을 거듭 알리지 않게 기억해 둡니다. (서버가 새로 뜨면 비워집니다)

export async function notifyLicense(request) {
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
    const read = (path) => fetch(`${firebaseConfig.databaseURL}/${path}.json?auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    const [profileResponse, recordResponse] = await Promise.all([read(`users/${uid}`), read(`bizLicenses/${uid}`)]);
    if ([profileResponse, recordResponse].some((response) => response.status === 401 || response.status === 403)) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });
    if (!profileResponse.ok || !recordResponse.ok) throw new Error(`제출 기록을 읽지 못했습니다. (${profileResponse.status} · ${recordResponse.status})`);
    // 가장 최근에 낸 한 건을 알립니다.
    const [profile, record] = [await profileResponse.json(), submissionsOf(await recordResponse.json())[0]];
    const key = `${uid}:${record?.id}`;
    const fresh = profile && record && Date.now() - Number(record.createdAt || 0) < FRESH_MS;
    if (!fresh || sent.has(key)) return Response.json({ sent: false }, { headers });
    sent.add(key);
    try {
      await postMessage(licenseMessage(uid, profile, record, `${SITE}/admin/?tab=licenses`), licenseChannel());
    } catch (error) {
      sent.delete(key);
      throw error;
    }
    return Response.json({ sent: true }, { headers });
  } catch (error) {
    console.error('[license-notify]', error);
    return Response.json({ error: '슬랙에 알리지 못했습니다.' }, { status: 502, headers });
  }
}
