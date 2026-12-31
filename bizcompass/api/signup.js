// 회원가입에 딸린 서버 기능을 한곳에서 받습니다. (Vercel 무료 요금제는 서버 함수를 12개까지만 둘 수 있습니다)
//   GET  /api/signup/?email=…  : 이메일 중복 확인                        → server/signup/email-check.js
//   GET  /api/signup/?file=…&sig=… : 슬랙 '서류 다운로드' 버튼으로 받은 5분짜리 내려받기 주소 → server/signup/license-download.js
//   POST /api/signup/          : 방금 가입한 회원을 슬랙에 알림            → server/signup/notify.js
//   POST /api/signup/?delete=… : 회원 삭제 (관리자)                        → server/signup/delete-member.js
//   POST /api/signup/?license=…: 회원이 낸 사업자등록증 보기 (관리자)       → server/signup/biz-license.js
//   POST /api/signup/?notify=license : 사업자등록증 제출을 슬랙에 알림      → server/signup/license-notify.js
//   POST /api/signup/?stats=ga  : 구글 애널리틱스 방문 통계 (관리자)       → server/signup/ga-report.js
//   POST /api/slack-actions/   : 슬랙 알림의 '승인' 버튼 (슬랙이 부릅니다) → server/signup/slack-actions.js
// /api/slack-actions/ 는 vercel.json 의 rewrites 로 이 함수에 연결됩니다. 슬랙이 보낸 요청은 서명 헤더로 구분합니다.
import { checkEmail } from '../server/signup/email-check.js';
import { notifySignup } from '../server/signup/notify.js';
import { deleteMember } from '../server/signup/delete-member.js';
import { bizLicense } from '../server/signup/biz-license.js';
import { downloadLicense } from '../server/signup/license-download.js';
import { notifyLicense } from '../server/signup/license-notify.js';
import { gaReport } from '../server/signup/ga-report.js';
import { slackAction } from '../server/signup/slack-actions.js';

export function GET(request) {
  return new URL(request.url).searchParams.has('file') ? downloadLicense(request) : checkEmail(request);
}

export function POST(request) {
  if (request.headers.has('x-slack-signature')) return slackAction(request);
  const query = new URL(request.url).searchParams;
  if (query.has('delete')) return deleteMember(request, query.get('delete'));
  if (query.has('license')) return bizLicense(request, query.get('license'), query.get('id') || undefined);
  if (query.get('notify') === 'license') return notifyLicense(request);
  if (query.get('stats') === 'ga') return gaReport(request);
  return notifySignup(request);
}
