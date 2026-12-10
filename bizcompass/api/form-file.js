// GET /api/form-file/?path=forms/nda.pdf — 서식 원본 파일
//   문서 서식(forms/)  : 사업자등록증을 제출한 수료생만
//   IR자료(IR 자료/)   : 승인된 수료생이면 누구나 (사업자등록증을 내지 않았어도). 화면 뷰어 전용
// Storage 는 서버 전용 계정만 읽을 수 있어, 파일 주소를 알아도 이 함수를 거치지 않고는 받을 수 없습니다.
import { isVerifiedAlumni, isAlumni } from '../server/member.js';
import { isFormPath } from '../server/forms.js';
import { IR_FOLDER } from '../src/lib/firebase-config.js';
import { fetchFile } from '../server/firebase-service.js';

const TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  hwp: 'application/x-hwp',
  hwpx: 'application/hwp+zip',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export async function GET(request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const path = new URL(request.url).searchParams.get('path') || '';
  // 경로부터 확인합니다. (IR자료인지에 따라 필요한 등급이 달라집니다)
  if (!isFormPath(path)) return new Response('잘못된 요청입니다.', { status: 400, headers });
  const ir = path.startsWith(`${IR_FOLDER}/`);
  if (!(await (ir ? isAlumni(request) : isVerifiedAlumni(request)))) {
    return new Response(ir ? '수료생만 볼 수 있습니다.' : '수익화 프로젝트에 참여한 수료생만 받을 수 있습니다.', { status: 401, headers });
  }

  try {
    const source = await fetchFile(path);
    if (!source.ok) return new Response('서식을 찾을 수 없습니다.', { status: source.status === 404 ? 404 : 502, headers });
    const fileName = path.split('/').pop();
    const ext = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase();
    return new Response(source.body, {
      headers: {
        ...headers,
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        // IR자료는 화면 뷰어 전용이라 파일 저장(첨부) 응답으로 내려 주지 않습니다.
        'Content-Disposition': ir ? 'inline' : `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[form-file]', error);
    return new Response('파일을 불러오지 못했습니다.', { status: 502, headers });
  }
}
