// GET /api/signup/?file=<회원 uid>&id=<제출 번호>&name=…[&exp=…]&sig=… — 로그인 없이 사업자등록증 파일을 내려받는 주소입니다.
//   슬랙 '서류 다운로드' 버튼 : 누른 사람에게만 보이는 답장으로 주고, 5분 동안만 열립니다. (exp 있음)
//   구글 시트 '다운로드' 칸   : 기한이 없습니다. (exp 없음) 시트를 볼 수 있는 사람은 누구나 받을 수 있으니, 시트 공유 범위를 운영진으로 유지해야 합니다.
// 두 주소 모두 서버만 아는 키로 서명하므로, 주소를 지어내거나 다른 회원 · 다른 제출 건으로 바꿀 수 없습니다.
// (키 SLACK_SIGNING_SECRET 을 바꾸면 이미 나간 주소는 모두 닫히고, 시트의 주소는 관리자 페이지를 열 때 새로 적힙니다)
import { createHmac, timingSafeEqual } from 'node:crypto';
import { fetchFile } from '../firebase-service.js';
import { LICENSE_ID, licensePath } from '../../src/lib/biz-license-records.js';

const SITE = 'https://oz-bizlab.vercel.app';
export const DOWNLOAD_TTL_MS = 5 * 60 * 1000;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' };
const EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const UID = /^[A-Za-z0-9_-]{6,128}$/;
const fail = (text, status) => new Response(text, { status, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });

// 파일 이름에 쓸 수 없는 글자를 빼고 길이를 줄입니다.
const cleanName = (name) => String(name ?? '').replace(/[\\/:*?"<>|\s\u0000-\u001f]+/g, ' ').trim().slice(0, 40);

// exp 가 '' 이면 기한 없는 주소(시트용)입니다. 두 종류의 서명은 서로 바꿔 쓸 수 없습니다.
function signature(uid, id, name, exp) {
  const secret = process.env.SLACK_SIGNING_SECRET;
  return secret ? createHmac('sha256', secret).update(exp ? `license-download:${uid}:${id}:${exp}:${name}` : `license-sheet:${uid}:${id}:${name}`).digest('hex') : '';
}

/** 기한 없는 내려받기 주소 (구글 시트의 '다운로드' 칸). 만들 수 없으면 '' */
export function permanentUrl(uid, id, name) {
  if (!UID.test(uid || '') || !LICENSE_ID.test(id || '')) return '';
  const who = cleanName(name);
  const sig = signature(uid, id, who, '');
  return sig ? `${SITE}/api/signup/?${new URLSearchParams({ file: uid, id, name: who, sig })}` : '';
}

/** 지금부터 5분 동안 열리는 내려받기 주소. 만들 수 없으면 '' */
export function downloadUrl(uid, id, name, now = Date.now()) {
  if (!UID.test(uid || '') || !LICENSE_ID.test(id || '')) return '';
  const who = cleanName(name);
  const exp = now + DOWNLOAD_TTL_MS;
  const sig = signature(uid, id, who, exp);
  if (!sig) return '';
  return `${SITE}/api/signup/?${new URLSearchParams({ file: uid, id, name: who, exp: String(exp), sig })}`;
}

export async function downloadLicense(request) {
  const query = new URL(request.url).searchParams;
  const [uid, id, name, exp, sig] = ['file', 'id', 'name', 'exp', 'sig'].map((key) => query.get(key) || '');
  if (!UID.test(uid) || !LICENSE_ID.test(id) || !/^(\d{13})?$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig)) return fail('주소가 올바르지 않습니다.', 400);
  const expected = Buffer.from(signature(uid, id, name, exp));
  const given = Buffer.from(sig);
  if (!expected.length || given.length !== expected.length || !timingSafeEqual(given, expected)) return fail('주소가 올바르지 않습니다.', 403);
  if (exp && Date.now() > Number(exp)) return fail('내려받기 주소의 시간이 지났습니다. 슬랙에서 버튼을 다시 눌러 주세요.', 410);
  try {
    const file = await fetchFile(licensePath(uid, id));
    if (file.status === 404) return fail('제출한 파일이 없습니다. 이미 삭제된 회원일 수 있습니다.', 404);
    if (!file.ok) throw new Error(`파일을 읽지 못했습니다. (${file.status})`);
    const type = (file.headers.get('content-type') || '').split(';')[0].trim();
    const fileName = `사업자등록증${cleanName(name) ? `_${cleanName(name)}` : ''}${EXT[type] ? `.${EXT[type]}` : ''}`;
    return new Response(file.body, {
      headers: { ...headers, 'Content-Type': EXT[type] ? type : 'application/octet-stream', 'Content-Disposition': `attachment; filename="license${EXT[type] ? `.${EXT[type]}` : ''}"; filename*=UTF-8''${encodeURIComponent(fileName)}` },
    });
  } catch (error) {
    console.error('[license-download]', error);
    return fail('파일을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 502);
  }
}
