// POST /api/signup/?delete=<회원 uid> — 회원을 삭제합니다. (관리자 페이지에서 부릅니다)
// 부른 사람이 관리자인지 로그인 토큰으로 확인한 뒤, 그 회원의 정보를 모두 지웁니다.
//   1) 로그인 계정 (Firebase Authentication) — 서비스 계정(GOOGLE_SHEETS_KEY)에 준 '계정 삭제' 권한으로 지웁니다.
//   2) 프로젝트 신청서 · 서식 요청 (Realtime Database) 과 구글 시트의 신청서 줄, 제출한 사업자등록증 파일과 기록
//   3) 회원 정보 (users/{uid}) — 맨 마지막에 지워, 중간에 실패하면 목록에 남아 다시 삭제할 수 있습니다.
import { firebaseConfig } from '../../src/lib/firebase-config.js';
import { APPLICATION } from '../../src/data/application.js';
import { bearerToken } from '../member.js';
import { accessToken, sheetsReady } from '../google-sheets.js';
import { removeMemberRows } from '../application-sheet.js';
import { removeLicenseRows } from '../license-sheet.js';
import { deleteFile } from '../firebase-service.js';
import { licensePath, submissionsOf } from '../../src/lib/biz-license-records.js';

const headers = { 'Cache-Control': 'no-store' };
const PROTECTED = new Set(['z6QmgmZyZ7bpGPEtaXoEt7udEYG3', '9HaSwE0Koba95HElj4ALshctfQm2']); // 최고 관리자 · 서버 전용 계정
const AUTH_SCOPE = 'https://www.googleapis.com/auth/identitytoolkit';
const fail = (error, status) => Response.json({ error }, { status, headers });

function uidOf(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).user_id || '';
  } catch {
    return '';
  }
}

async function deleteAccount(uid) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${firebaseConfig.projectId}/accounts:delete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken(AUTH_SCOPE)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: uid }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) return;
  const message = (await response.json().catch(() => null))?.error?.message || '';
  if (message.includes('USER_NOT_FOUND')) return; // 이미 지워진 계정
  throw new Error(`로그인 계정 삭제 실패 (${response.status} ${message})`);
}

export async function deleteMember(request, uid) {
  const token = bearerToken(request);
  if (!token) return fail('로그인이 필요합니다.', 401);
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) return fail('회원을 찾을 수 없습니다.', 400);
  const db = (path, init) => fetch(`${firebaseConfig.databaseURL}/${path}${path.includes('?') ? '&' : '?'}auth=${encodeURIComponent(token)}`, { ...init, signal: AbortSignal.timeout(10000) });

  try {
    // 회원 전체 목록은 규칙상 관리자만 읽을 수 있으므로, 읽히면 관리자입니다.
    const admin = await db('users.json?shallow=true');
    if (!admin.ok) return fail('권한이 없습니다.', 403);
    if (PROTECTED.has(uid) || uid === uidOf(token)) return fail('이 계정은 삭제할 수 없습니다.', 400);
    if (!sheetsReady()) return fail('회원 삭제 기능이 설정되지 않았습니다.', 503);

    await deleteAccount(uid);

    const mine = (data) => Object.keys(data || {}).filter((key) => key === uid || key.startsWith(`${uid}-`));
    const remove = async (folder) => {
      const listed = await db(`${folder}.json?shallow=true`);
      if (!listed.ok) throw new Error(`${folder} 목록을 읽지 못했습니다. (${listed.status})`);
      for (const key of mine(await listed.json())) {
        const removed = await db(`${folder}/${key}.json`, { method: 'DELETE' });
        if (!removed.ok) throw new Error(`${folder}/${key} 삭제 실패 (${removed.status})`);
      }
    };
    await remove(`applications/${APPLICATION.program}`);
    await remove('formRequests');
    // 신청서 서명 완료 표시 (없어도 됩니다)
    await db(`projectSigns/${uid}.json`, { method: 'DELETE' });
    // 주차별 과제 제출 내용 (없어도 됩니다)
    await db(`projectHomework/${uid}.json`, { method: 'DELETE' });
    // 사업계획서 작성 툴에 저장한 문서 (없어도 됩니다)
    await db(`businessPlans/${uid}.json`, { method: 'DELETE' });
    await removeMemberRows(APPLICATION.program, uid);
    // 사업자등록증을 낸 회원만 파일과 제출 기록을 지웁니다.
    const license = await db(`bizLicenses/${uid}.json`);
    const submissions = license.ok ? submissionsOf(await license.json()) : [];
    if (submissions.length) {
      for (const { id } of submissions) await deleteFile(licensePath(uid, id));
      await removeLicenseRows(uid);
      const cleared = await db(`bizLicenses/${uid}.json`, { method: 'DELETE' });
      if (!cleared.ok) throw new Error(`사업자등록증 기록 삭제 실패 (${cleared.status})`);
    }

    const removed = await db(`users/${uid}.json`, { method: 'DELETE' });
    if (!removed.ok) throw new Error(`회원 정보 삭제 실패 (${removed.status})`);
    return Response.json({ deleted: true }, { headers });
  } catch (error) {
    console.error('[delete-member]', error);
    return fail('회원을 삭제하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 502);
  }
}
