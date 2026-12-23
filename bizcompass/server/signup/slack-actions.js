// POST /api/slack-actions/ (→ api/signup.js) — 슬랙 알림의 버튼을 누르면 슬랙이 이 주소로 알려 줍니다.
// 슬랙 서명으로 진짜 슬랙 요청인지, 그 알림의 채널에서 누른 것인지 확인한 뒤 처리합니다.
//   가입 알림 채널        : '승인' — 그 회원을 승인합니다.
//   사업자등록증 알림 채널 : '서류 다운로드' — 누른 사람에게만 보이는 5분짜리 내려받기 주소를 답장으로 줍니다.
//                            '제출 확인' — 그 수료생의 사업자등록증 제출을 확인 처리합니다.
// 승인과 제출 확인은 서버 전용 계정이 합니다. (데이터베이스 규칙이 이 계정에게 그 두 가지만 허용합니다)
import { approveMember, verifyBusiness } from '../firebase-service.js';
import { APPROVE_ACTION, LICENSE_DOWNLOAD_ACTION, LICENSE_VERIFY_ACTION, approvedMessage, verifiedLicenseMessage, respond, signupChannel, licenseChannel, slackReady, verifySlackRequest } from '../slack.js';
import { downloadUrl } from './license-download.js';

const ok = () => new Response('', { status: 200 });
const notice = (text) => ({ response_type: 'ephemeral', replace_original: false, text });

async function approve(payload, action) {
  if (payload.channel?.id !== signupChannel()) return respond(payload.response_url, notice('가입 알림 채널에서만 승인할 수 있어요.'));
  try {
    const result = await approveMember(action.value);
    if (result === 'missing') await respond(payload.response_url, notice('회원 정보를 찾지 못했어요. 이미 삭제된 회원일 수 있어요.'));
    else await respond(payload.response_url, approvedMessage(payload.message, payload.user?.id));
  } catch (error) {
    console.error('[slack-actions]', error);
    await respond(payload.response_url, notice('승인하지 못했어요. 잠시 뒤 다시 누르거나 관리자 화면에서 승인해 주세요.'));
  }
}

async function download(payload, action) {
  if (payload.channel?.id !== licenseChannel()) return respond(payload.response_url, notice('사업자등록증 알림 채널에서만 내려받을 수 있어요.'));
  // 버튼 값: '회원 uid:제출 번호:이름'
  const [uid, id, ...name] = String(action.value || '').split(':');
  const url = downloadUrl(uid, id, name.join(':'));
  await respond(payload.response_url, notice(url ? `<${url}|사업자등록증 내려받기> — 이 주소는 5분 동안만 열려요. 다른 사람에게 전달하지 마세요.` : '내려받기 주소를 만들지 못했어요. 관리자 화면에서 내려받아 주세요.'));
}

async function verify(payload, action) {
  if (payload.channel?.id !== licenseChannel()) return respond(payload.response_url, notice('사업자등록증 알림 채널에서만 제출 확인할 수 있어요.'));
  try {
    const result = await verifyBusiness(action.value);
    if (result === 'missing') await respond(payload.response_url, notice('제출 확인하지 못했어요. 승인된 수료생만 확인할 수 있고, 이미 삭제된 회원일 수도 있어요.'));
    else await respond(payload.response_url, verifiedLicenseMessage(payload.message, payload.user?.id));
  } catch (error) {
    console.error('[slack-actions]', error);
    await respond(payload.response_url, notice('제출 확인하지 못했어요. 잠시 뒤 다시 누르거나 관리자 화면에서 확인해 주세요.'));
  }
}

const HANDLERS = { [APPROVE_ACTION]: approve, [LICENSE_DOWNLOAD_ACTION]: download, [LICENSE_VERIFY_ACTION]: verify };

export async function slackAction(request) {
  const body = await request.text();
  if (!slackReady() || !verifySlackRequest(request, body)) return new Response('unauthorized', { status: 401 });

  let payload = null;
  try {
    payload = JSON.parse(new URLSearchParams(body).get('payload') || 'null');
  } catch { /* 아래에서 넘깁니다 */ }
  const action = payload?.type === 'block_actions' ? payload.actions?.find((item) => HANDLERS[item.action_id]) : null;
  if (!action) return ok(); // 링크 버튼 등 다른 동작은 할 일이 없습니다.
  await HANDLERS[action.action_id](payload, action);
  return ok();
}
