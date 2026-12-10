// GET /api/email-check/?email=someone@example.com — 회원가입 화면의 이메일 중복 확인 (누구나)
// 회원 정보는 관리자만 읽을 수 있어, 서버 전용 계정이 '이 이메일로 가입한 회원이 있는지'만 물어봅니다.
// (데이터베이스 규칙이 서버 전용 계정에게 이메일로 찾는 조회 한 가지만 허용합니다.)
// 있는지 없는지만 알려 주고, 회원 정보는 돌려주지 않습니다.
import { emailTaken } from '../server/firebase-service.js';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(request) {
  const email = (new URL(request.url).searchParams.get('email') || '').trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: '이메일 주소 형식을 확인해 주세요.' }, { status: 400, headers });
  try {
    return Response.json({ taken: await emailTaken(email) }, { headers });
  } catch (error) {
    console.error('[email-check]', error);
    return Response.json({ error: '이메일을 확인하지 못했습니다.' }, { status: 502, headers });
  }
}
