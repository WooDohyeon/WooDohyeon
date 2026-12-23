// POST /api/application-sync/ — 프로젝트 신청서와 사업자등록증 제출을 구글 시트에 옮겨 적습니다.
//   ?license=mine      : 내 사업자등록증 제출 (제출한 본인이 제출 직후에 부릅니다)   → '사업자등록증' 탭
//   ?license=all       : 제출된 사업자등록증 전체 (관리자 페이지가 열릴 때 부릅니다) → '사업자등록증' 탭
//   ?id=<신청서 이름>  : 그 신청서 한 건 (신청서를 낸 본인이 제출 직후에 부릅니다)
//   id 없이            : 접수된 신청서 전체 (관리자 페이지가 신청서 목록을 열 때 부릅니다)
// 신청서는 부른 사람의 로그인 토큰으로 읽습니다. 데이터베이스 규칙상 본인 것(또는 관리자는 전체)만 읽히므로,
// 남의 신청서나 지어낸 내용은 시트에 들어갈 수 없습니다. 시트에는 아직 없는 신청서만 덧붙입니다.
import { firebaseConfig } from '../src/lib/firebase-config.js';
import { APPLICATION } from '../src/data/application.js';
import { bearerToken } from '../server/member.js';
import { sheetsReady } from '../server/google-sheets.js';
import { syncApplications } from '../server/application-sheet.js';
import { licenseItems, syncLicenses } from '../server/license-sheet.js';

const headers = { 'Cache-Control': 'no-store' };

// 사업자등록증 제출 기록과 회원 정보를 부른 사람의 토큰으로 읽어 시트에 적습니다.
async function syncLicenseSheet(token, scope) {
  const read = async (path) => {
    const response = await fetch(`${firebaseConfig.databaseURL}/${path}.json?auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    if (response.status === 401 || response.status === 403) throw Object.assign(new Error('denied'), { denied: true });
    if (!response.ok) throw new Error(`제출 기록을 읽지 못했습니다. (${response.status})`);
    return response.json();
  };
  try {
    let items = [];
    if (scope === 'all') {
      // 전체 목록은 규칙상 관리자만 읽을 수 있습니다.
      const [licenses, users] = await Promise.all([read('bizLicenses'), read('users')]);
      items = Object.entries(licenses || {}).flatMap(([uid, records]) => licenseItems(uid, users?.[uid], records));
    } else {
      let uid = '';
      try {
        uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).user_id;
      } catch { /* 아래에서 거절합니다 */ }
      if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid || '')) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });
      const [records, profile] = await Promise.all([read(`bizLicenses/${uid}`), read(`users/${uid}`)]);
      items = licenseItems(uid, profile, records);
    }
    return Response.json({ added: await syncLicenses(items) }, { headers });
  } catch (error) {
    if (error.denied) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });
    console.error('[license-sync]', error);
    return Response.json({ error: '구글 시트에 기록하지 못했습니다.' }, { status: 502, headers });
  }
}

export async function POST(request) {
  const token = bearerToken(request);
  if (!token) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401, headers });
  // 시트 연결을 설정하지 않은 환경에서는 아무것도 하지 않습니다.
  if (!sheetsReady()) return Response.json({ added: 0, skipped: true }, { headers });

  const license = new URL(request.url).searchParams.get('license');
  if (license !== null) return license === 'mine' || license === 'all' ? syncLicenseSheet(token, license) : Response.json({ error: '요청을 확인해 주세요.' }, { status: 400, headers });

  const program = APPLICATION.program;
  const id = new URL(request.url).searchParams.get('id') || '';
  if (id && !/^[A-Za-z0-9_-]{6,160}$/.test(id)) return Response.json({ error: '신청서를 찾을 수 없습니다.' }, { status: 400, headers });

  try {
    const response = await fetch(`${firebaseConfig.databaseURL}/applications/${program}${id ? `/${id}` : ''}.json?auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    if (response.status === 401 || response.status === 403) return Response.json({ error: '권한이 없습니다.' }, { status: 403, headers });
    if (!response.ok) throw new Error(`신청서를 읽지 못했습니다. (${response.status})`);
    const data = await response.json();
    const items = !data ? [] : id ? [{ ...data, id }] : Object.entries(data).map(([key, value]) => ({ ...value, id: key }));
    return Response.json({ added: await syncApplications(program, items) }, { headers });
  } catch (error) {
    console.error('[application-sync]', error);
    return Response.json({ error: '구글 시트에 기록하지 못했습니다.' }, { status: 502, headers });
  }
}
