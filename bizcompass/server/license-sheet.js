// 사업자등록증 제출 → 구글 시트 '사업자등록증' 탭 (서버 전용)
// 제출 한 건이 한 줄입니다. 파일 자체는 시트에 넣지 않고, 누가 언제 무엇을 냈는지만 적습니다. (파일은 관리자 페이지에서 봅니다)
import { LICENSE_SHEET } from '../src/data/application.js';
import { submissionsOf } from '../src/lib/biz-license-records.js';
import { appendMissing, fillColumn, removeRowsOf, text, dateText } from './sheet-rows.js';
import { permanentUrl } from './signup/license-download.js';

const ID_TITLE = '제출 ID'; // '{회원 uid}-{제출 번호}'
const LINK_TITLE = '다운로드';
const SITE = 'https://oz-bizlab.vercel.app';
/**
 * 시트에서 누르면 로그인 없이 그 파일을 바로 내려받는 주소입니다. (server/signup/license-download.js)
 * 서명 키가 없는 환경에서는 관리자 페이지로 가는 주소를 대신 적습니다. (관리자로 로그인하면 내려받습니다)
 * @param {string} id 제출 ID '{회원 uid}-{제출 번호}'
 */
export function licenseLink(id, name) {
  const at = text(id).lastIndexOf('-');
  if (at < 1) return '';
  return permanentUrl(id.slice(0, at), id.slice(at + 1), name) || `${SITE}/admin/?tab=licenses&file=${encodeURIComponent(id)}`;
}
const FIELDS = {
  번호: (item, number) => number,
  이름: (item) => text(item.name),
  이메일: (item) => text(item.email),
  유형: (item) => text(item.memberType),
  캠프: (item) => text(item.camp),
  기수: (item) => (item.cohort ? `${item.cohort}기` : ''),
  제출일: (item) => dateText(item.createdAt),
  '파일 이름': (item) => text(item.fileName),
  [ID_TITLE]: (item) => text(item.id),
  [LINK_TITLE]: (item) => licenseLink(text(item.id), item.name ?? item.row?.이름),
};
const LAYOUT = { fields: FIELDS, idTitle: ID_TITLE, header: Object.keys(FIELDS) };

/** 한 회원의 제출 기록(bizLicenses/{uid})과 회원 정보를 시트에 적을 건 목록으로 바꿉니다. */
export function licenseItems(uid, profile, records) {
  return submissionsOf(records).map((record) => ({
    id: `${uid}-${record.id}`,
    name: profile?.name, email: profile?.email, memberType: profile?.memberType, camp: profile?.camp, cohort: profile?.cohort,
    fileName: record.fileName, createdAt: record.createdAt,
  }));
}

/** 시트에 없는 제출 건을 적습니다. 새로 넣은 건수를 돌려줍니다. */
export async function syncLicenses(items) {
  if (!items.length) return 0;
  // 다운로드 칸이 생기기 전에 적힌 줄에도 주소를 채우고, 우리 사이트의 예전 주소(관리자 페이지로 가는 주소 · 키가 바뀌기 전 주소)는 지금 주소로 바꿉니다.
  await fillColumn(LICENSE_SHEET, LAYOUT, LINK_TITLE, (value) => value.startsWith(`${SITE}/`));
  return appendMissing(LICENSE_SHEET, LAYOUT, items);
}

/** 회원이 낸 제출 줄을 시트에서 지웁니다. (회원 삭제) */
export const removeLicenseRows = (uid) => removeRowsOf(LICENSE_SHEET, ID_TITLE, uid);
