// 사업자등록증 제출 기록을 읽는 방법 (화면과 서버가 함께 씁니다)
// 제출할 때마다 따로 한 건씩 남습니다: 기록은 bizLicenses/{회원 uid}/{제출 번호}, 파일은 Storage 의 biz/{회원 uid}/{제출 번호}
// 제출 번호는 제출한 시각(숫자 13자리)입니다. 예전에 한 건만 남기던 때의 기록은 번호가 'license' 입니다.
export const LEGACY_ID = 'license';
export const LICENSE_ID = /^(?:\d{13}|license)$/;

export const licensePath = (uid, id = LEGACY_ID) => `biz/${uid}/${id}`;

/** 한 회원의 제출 기록을 최근 순 목록 [{ id, fileName, type, size, createdAt }] 으로 바꿉니다. */
export function submissionsOf(value) {
  if (!value || typeof value !== 'object') return [];
  // 예전 모양: 회원 아래에 기록 한 건이 바로 들어 있습니다.
  const entries = typeof value.fileName === 'string' ? [[LEGACY_ID, value]] : Object.entries(value);
  return entries
    .filter(([id, record]) => LICENSE_ID.test(id) && record && typeof record === 'object')
    .map(([id, record]) => ({ id, ...record }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
