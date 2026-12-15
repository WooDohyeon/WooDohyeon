// POST /api/application-sync/ — 프로젝트 신청서를 구글 시트에 옮겨 적습니다.
//   ?id=<신청서 이름>  : 그 신청서 한 건 (신청서를 낸 본인이 제출 직후에 부릅니다)
//   id 없이            : 접수된 신청서 전체 (관리자 페이지가 신청서 목록을 열 때 부릅니다)
// 신청서는 부른 사람의 로그인 토큰으로 읽습니다. 데이터베이스 규칙상 본인 것(또는 관리자는 전체)만 읽히므로,
// 남의 신청서나 지어낸 내용은 시트에 들어갈 수 없습니다. 시트에는 아직 없는 신청서만 덧붙입니다.
import { firebaseConfig } from '../src/lib/firebase-config.js';
import { APPLICATION } from '../src/data/application.js';
import { bearerToken } from '../server/member.js';
import { sheetsReady } from '../server/google-sheets.js';
import { syncApplications } from '../server/application-sheet.js';

const headers = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  const token = bearerToken(request);
  if (!token) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401, headers });
  // 시트 연결을 설정하지 않은 환경에서는 아무것도 하지 않습니다.
  if (!sheetsReady()) return Response.json({ added: 0, skipped: true }, { headers });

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
