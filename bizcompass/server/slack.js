// 슬랙 연결 (서버 전용) — 회원가입 · 사업자등록증 제출 알림을 채널에 올리고, 알림의 '승인' 버튼 요청을 확인합니다.
// 슬랙 앱의 봇 토큰과 서명 키는 Vercel 환경변수 SLACK_BOT_TOKEN / SLACK_SIGNING_SECRET 에서 읽습니다.
// 가입 알림 채널은 아래 SIGNUP_CHANNEL (환경변수 SLACK_SIGNUP_CHANNEL), 사업자등록증 알림 채널은 LICENSE_CHANNEL (환경변수 SLACK_LICENSE_CHANNEL) 입니다.
import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNUP_CHANNEL = 'C0CS5LSV3LP'; // #비즈랩-가입알림
const LICENSE_CHANNEL = 'C0CTYSXMQSK'; // #비즈랩-사업자등록증
const MENTION = 'U06RYPQU3T2'; // 채널에 올리는 모든 알림에서 부르는 담당자 (슬랙 회원 ID). 환경변수 SLACK_MENTION 으로 바꿀 수 있습니다.
export const APPROVE_ACTION = 'approve_member';
export const LICENSE_DOWNLOAD_ACTION = 'download_license'; // 사업자등록증 알림의 '서류 다운로드' 버튼
export const LICENSE_VERIFY_ACTION = 'verify_license'; // 사업자등록증 알림의 '제출 확인' 버튼

export const signupChannel = () => process.env.SLACK_SIGNUP_CHANNEL || SIGNUP_CHANNEL;
export const licenseChannel = () => process.env.SLACK_LICENSE_CHANNEL || LICENSE_CHANNEL;
export const slackReady = () => Boolean(process.env.SLACK_BOT_TOKEN && process.env.SLACK_SIGNING_SECRET);

/** 슬랙이 보낸 요청이 맞는지 서명으로 확인합니다. (5분이 지난 요청은 받지 않습니다) */
export function verifySlackRequest(request, body) {
  const secret = process.env.SLACK_SIGNING_SECRET;
  const timestamp = request.headers.get('x-slack-request-timestamp') || '';
  const signature = request.headers.get('x-slack-signature') || '';
  if (!secret || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(`v0=${createHmac('sha256', secret).update(`v0:${timestamp}:${body}`).digest('hex')}`);
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// 슬랙 문법에서 뜻이 있는 글자를 바꿔, 가입자가 적은 내용이 링크나 멘션으로 바뀌지 않게 합니다.
const plain = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 120);

const kstTime = (ms) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));

/** 가입 알림 메시지. 승인 버튼에는 회원 uid 를 담습니다. */
export function signupMessage(uid, profile, adminUrl) {
  const summary = `${plain(profile.name)}님이 회원가입을 했습니다.`;
  return {
    text: `새 회원가입: ${summary}`,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: `:wave: *새 회원가입* — 승인을 기다리고 있어요.` } },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*이름*\n${plain(profile.name)}` },
          { type: 'mrkdwn', text: `*유형*\n${plain(profile.memberType)}` },
          { type: 'mrkdwn', text: `*캠프 · 기수*\n${plain(profile.camp)} ${plain(profile.cohort)}기` },
          { type: 'mrkdwn', text: `*이메일*\n${plain(profile.email)}` },
          { type: 'mrkdwn', text: `*가입 시각*\n${kstTime(profile.createdAt || Date.now())}` },
        ],
      },
      {
        type: 'actions',
        block_id: 'signup_actions',
        elements: [
          { type: 'button', action_id: APPROVE_ACTION, style: 'primary', text: { type: 'plain_text', text: '승인' }, value: uid },
          { type: 'button', action_id: 'open_admin', text: { type: 'plain_text', text: '관리자 화면에서 보기' }, url: adminUrl },
        ],
      },
    ],
  };
}

/**
 * 사업자등록증 제출 알림 메시지. 파일은 싣지 않고 버튼을 답니다.
 *  - 서류 다운로드: 누른 사람에게만 보이는 내려받기 주소를 답장으로 줍니다. (버튼 값: '회원 uid:제출 번호:이름')
 *  - 제출 확인: 그 수료생의 사업자등록증 제출을 확인 처리합니다. 승인된 수료생에게만 답니다. (버튼 값: 회원 uid)
 */
export function licenseMessage(uid, profile, record, adminUrl) {
  const canVerify = profile.status === 'approved' && profile.memberType === '수료생' && profile.bizVerified !== true;
  return {
    text: `사업자등록증 제출: ${plain(profile.name)}님이 사업자등록증을 제출했습니다.`,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: ':page_facing_up: *사업자등록증 제출* — 확인을 기다리고 있어요.' } },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*이름*\n${plain(profile.name)}` },
          { type: 'mrkdwn', text: `*유형*\n${plain(profile.memberType)}` },
          { type: 'mrkdwn', text: `*캠프 · 기수*\n${plain(profile.camp)} ${plain(profile.cohort)}기` },
          { type: 'mrkdwn', text: `*이메일*\n${plain(profile.email)}` },
          { type: 'mrkdwn', text: `*파일*\n${plain(record.fileName)}` },
          { type: 'mrkdwn', text: `*제출 시각*\n${kstTime(record.createdAt || Date.now())}` },
        ],
      },
      {
        type: 'actions',
        block_id: 'license_actions',
        elements: [
          { type: 'button', action_id: LICENSE_DOWNLOAD_ACTION, text: { type: 'plain_text', text: '서류 다운로드' }, value: `${uid}:${record.id}:${String(profile.name ?? '').slice(0, 40)}` },
          ...(canVerify ? [{ type: 'button', action_id: LICENSE_VERIFY_ACTION, style: 'primary', text: { type: 'plain_text', text: '제출 확인' }, value: uid }] : []),
          { type: 'button', action_id: 'open_admin', text: { type: 'plain_text', text: '관리자 화면에서 보기' }, url: adminUrl },
        ],
      },
    ],
  };
}

/** 제출 확인한 뒤의 메시지: '제출 확인' 버튼만 지우고(다운로드는 남깁니다) 누가 언제 확인했는지 남깁니다. */
export function verifiedLicenseMessage(message, slackUserId) {
  const blocks = (message?.blocks || []).map((block) => (block.type === 'actions' ? { ...block, elements: (block.elements || []).filter((item) => item.action_id !== LICENSE_VERIFY_ACTION) } : block));
  if (blocks[0]?.type === 'section') blocks[0] = { type: 'section', text: { type: 'mrkdwn', text: ':white_check_mark: *사업자등록증 제출 확인 완료*' } };
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `<@${slackUserId}>님이 제출 확인했습니다 · ${kstTime(Date.now())}` }] });
  return { replace_original: true, text: '사업자등록증 제출 확인 완료', blocks };
}

/** 승인한 뒤의 메시지: 버튼을 지우고 누가 언제 승인했는지 남깁니다. */
export function approvedMessage(message, slackUserId) {
  const blocks = (message?.blocks || []).filter((block) => block.type !== 'actions');
  if (blocks[0]?.type === 'section') blocks[0] = { type: 'section', text: { type: 'mrkdwn', text: ':white_check_mark: *회원가입 승인 완료*' } };
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `<@${slackUserId}>님이 승인했습니다 · ${kstTime(Date.now())}` }] });
  return { replace_original: true, text: '회원가입 승인 완료', blocks };
}

// 알림 맨 앞에 담당자를 불러, 담당자에게 슬랙 알림이 가게 합니다.
function withMention(message) {
  const id = process.env.SLACK_MENTION || MENTION;
  if (!/^[UW][A-Z0-9]{6,}$/.test(id)) return message;
  const tag = `<@${id}>`;
  const [first, ...rest] = message.blocks || [];
  const blocks = first?.type === 'section' && first.text?.type === 'mrkdwn'
    ? [{ ...first, text: { ...first.text, text: `${tag} ${first.text.text}` } }, ...rest]
    : [{ type: 'section', text: { type: 'mrkdwn', text: tag } }, ...(message.blocks || [])];
  return { ...message, text: `${tag} ${message.text || ''}`.trim(), blocks };
}

/** 채널에 메시지를 올립니다. (채널을 주지 않으면 가입 알림 채널) 실패하면 오류를 던집니다. */
export async function postMessage(message, channel = signupChannel()) {
  const response = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}` },
    body: JSON.stringify({ channel, ...withMention(message) }),
    signal: AbortSignal.timeout(8000),
  });
  const result = response.ok ? await response.json() : null;
  if (!result?.ok) throw new Error(`슬랙에 올리지 못했습니다. (${result?.error || response.status})`);
}

/** 버튼을 누른 메시지에 답합니다. (메시지를 바꾸거나, 누른 사람에게만 보이는 안내를 띄웁니다) */
export async function respond(responseUrl, body) {
  if (!/^https:\/\/hooks\.slack\.com\//.test(responseUrl || '')) return;
  await fetch(responseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) }).catch(() => {});
}
