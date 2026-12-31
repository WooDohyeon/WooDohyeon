// POST /api/signup/?stats=ga — 구글 애널리틱스(GA4) 방문 통계를 돌려줍니다. (관리자 페이지의 대시보드에서 부릅니다)
// 시트 기록에 쓰는 구글 서비스 계정(GOOGLE_SHEETS_KEY)으로 GA 자료를 읽습니다. 이 계정을 GA 속성에 '뷰어'로 추가해야 합니다.
// GA 속성 번호(숫자)는 Vercel 환경변수 GA_PROPERTY_ID 에 둡니다. (측정 ID 'G-…' 가 아니라 속성 ID 입니다)
// 설정이 덜 되었으면 오류 대신 { ready: false, reason } 을 돌려주어 화면이 연결 방법을 안내합니다.
import { firebaseConfig } from '../../src/lib/firebase-config.js';
import { bearerToken } from '../member.js';
import { accessToken, sheetsReady, serviceEmail } from '../google-sheets.js';

const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
const headers = { 'Cache-Control': 'no-store' };
const reply = (body, status = 200) => Response.json(body, { status, headers });
const rowsOf = (report) => (report?.rows || []).map((row) => ({
  keys: (row.dimensionValues || []).map((item) => item.value),
  values: (row.metricValues || []).map((item) => Number(item.value) || 0),
}));

export async function gaReport(request) {
  const token = bearerToken(request);
  if (!token) return reply({ error: '로그인이 필요합니다.' }, 401);
  try {
    // 회원 전체 목록은 규칙상 관리자만 읽을 수 있으므로, 읽히면 관리자입니다.
    const admin = await fetch(`${firebaseConfig.databaseURL}/users.json?shallow=true&auth=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    if (!admin.ok) return reply({ error: '권한이 없습니다.' }, 403);

    const property = (process.env.GA_PROPERTY_ID || '').trim().replace(/^properties\//, '');
    if (!sheetsReady()) return reply({ ready: false, reason: 'no-key' });
    if (!/^\d+$/.test(property)) return reply({ ready: false, reason: 'no-property', account: serviceEmail() });

    const totals = ['activeUsers', 'newUsers', 'sessions', 'screenPageViews'].map((name) => ({ name }));
    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await accessToken(SCOPE)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          // 최근 7일 · 그 앞 7일 합계
          { dateRanges: [{ startDate: '7daysAgo', endDate: 'yesterday', name: 'now' }, { startDate: '14daysAgo', endDate: '8daysAgo', name: 'before' }], metrics: totals },
          // 최근 28일 날짜별
          { dateRanges: [{ startDate: '28daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }] },
          // 최근 28일 많이 본 페이지
          { dateRanges: [{ startDate: '28daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 10 },
          // 최근 28일 들어온 경로
          { dateRanges: [{ startDate: '28daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 6 },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 403 || response.status === 404) {
      // 서비스 계정이 GA 속성에 추가되지 않았거나, 구글 클라우드에서 Analytics Data API 를 켜지 않은 경우입니다.
      const detail = await response.json().catch(() => null);
      const disabled = /has not been used|is disabled|SERVICE_DISABLED/i.test(JSON.stringify(detail || ''));
      return reply({ ready: false, reason: disabled ? 'api-off' : 'no-access', account: serviceEmail() });
    }
    if (!response.ok) throw new Error(`GA 요청 실패 (${response.status})`);
    const [summary, daily, pages, channels] = (await response.json()).reports || [];

    const sum = { now: [0, 0, 0, 0], before: [0, 0, 0, 0] };
    rowsOf(summary).forEach((row) => { if (sum[row.keys[0]]) sum[row.keys[0]] = row.values; });
    const total = (index) => ({ value: sum.now[index], before: sum.before[index] });
    return reply({
      ready: true,
      totals: { users: total(0), newUsers: total(1), sessions: total(2), views: total(3) },
      daily: rowsOf(daily).map((row) => ({ date: row.keys[0], users: row.values[0], views: row.values[1] })),
      pages: rowsOf(pages).map((row) => ({ path: row.keys[0], views: row.values[0], users: row.values[1] })),
      channels: rowsOf(channels).map((row) => ({ name: row.keys[0], sessions: row.values[0] })),
    });
  } catch (error) {
    console.error('[ga-report]', error);
    return reply({ error: '방문 통계를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.' }, 502);
  }
}
