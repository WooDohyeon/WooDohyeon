// POST /api/signup/?license=<회원 uid>&id=<제출 번호> — 회원이 낸 사업자등록증 파일을 돌려줍니다. (관리자 페이지에서 부릅니다)
// 파일은 Storage 규칙상 서버 전용 계정만 읽을 수 있으므로, 부른 사람이 관리자인지 확인한 뒤 서버가 대신 읽어 줍니다.
import { firebaseConfig } from '../../src/lib/firebase-config.js';
import { bearerToken } from '../member.js';
import { fetchFile } from '../firebase-service.js';
import { LEGACY_ID, LICENSE_ID, licensePath } from '../../src/lib/biz-license-records.js';

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const fail = (error, status) => Response.json({ error }, { status, headers });

export async function bizLicense(request, uid, id = LEGACY_ID) {
  const token = bearerToken(request);
  if (!token) return fail('로그인이 필요합니다.', 401);
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid) || !LICENSE_ID.test(id)) return fail('파일을 찾을 수 없습니다.', 400);
  try {
    // 회원 전체 목록은 규칙상 관리자만 읽을 수 있으므로, 읽히면 관리자입니다.
    const admin = await fetch(`${firebaseConfig.databaseURL}/users.json?shallow=true&auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    if (!admin.ok) return fail('권한이 없습니다.', 403);
    const file = await fetchFile(licensePath(uid, id));
    if (file.status === 404) return fail('제출한 파일이 없습니다.', 404);
    if (!file.ok) throw new Error(`파일을 읽지 못했습니다. (${file.status})`);
    const type = (file.headers.get('content-type') || '').split(';')[0].trim();
    // 정해진 형식이 아니면 화면에 띄우지 않고 내려받게 합니다.
    const safe = TYPES.has(type);
    return new Response(file.body, {
      headers: { ...headers, 'Content-Type': safe ? type : 'application/octet-stream', ...(safe ? {} : { 'Content-Disposition': 'attachment' }) },
    });
  } catch (error) {
    console.error('[biz-license]', error);
    return fail('파일을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 502);
  }
}
