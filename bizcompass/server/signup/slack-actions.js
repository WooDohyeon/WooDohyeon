// POST /api/slack-actions/ (→ api/signup.js) — 슬랙 가입 알림의 '승인' 버튼을 누르면 슬랙이 이 주소로 알려 줍니다.
// 슬랙 서명으로 진짜 슬랙 요청인지, 가입 알림 채널에서 누른 것인지 확인한 뒤 그 회원을 승인합니다.
// 승인은 서버 전용 계정이 합니다. (데이터베이스 규칙이 이 계정에게 '승인으로 바꾸기' 한 가지만 허용합니다)
import { approveMember } from '../firebase-service.js';
import { APPROVE_ACTION, approvedMessage, respond, signupChannel, slackReady, verifySlackRequest } from '../slack.js';

const ok = () => new Response('', { status: 200 });
const notice = (text) => ({ response_type: 'ephemeral', replace_original: false, text });

export async function slackAction(request) {
  const body = await request.text();
  if (!slackReady() || !verifySlackRequest(request, body)) return new Response('unauthorized', { status: 401 });

  let payload = null;
  try {
    payload = JSON.parse(new URLSearchParams(body).get('payload') || 'null');
  } catch { /* 아래에서 넘깁니다 */ }
  const action = payload?.type === 'block_actions' ? payload.actions?.find((item) => item.action_id === APPROVE_ACTION) : null;
  if (!action) return ok(); // 링크 버튼 등 다른 동작은 할 일이 없습니다.

  if (payload.channel?.id !== signupChannel()) {
    await respond(payload.response_url, notice('가입 알림 채널에서만 승인할 수 있어요.'));
    return ok();
  }
  try {
    const result = await approveMember(action.value);
    if (result === 'missing') await respond(payload.response_url, notice('회원 정보를 찾지 못했어요. 이미 삭제된 회원일 수 있어요.'));
    else await respond(payload.response_url, approvedMessage(payload.message, payload.user?.id));
  } catch (error) {
    console.error('[slack-actions]', error);
    await respond(payload.response_url, notice('승인하지 못했어요. 잠시 뒤 다시 누르거나 관리자 화면에서 승인해 주세요.'));
  }
  return ok();
}
