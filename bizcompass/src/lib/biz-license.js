// 사업자등록증 제출 (수익화 프로젝트 운영 페이지)
// 파일은 Firebase Storage 의 biz/{회원 uid}/license 에 올리고, 제출 기록은 데이터베이스 bizLicenses/{회원 uid} 에 남깁니다.
// 올린 파일은 본인도 다시 내려받을 수 없고, 운영진만 관리자 페이지에서 확인합니다. (firebase/storage.rules 참고)
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

export const LICENSE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const LICENSE_MAX = 10 * 1024 * 1024;

class LicenseError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const recordUrl = (uid, token) => `${firebaseConfig.databaseURL}/bizLicenses/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(token)}`;

/** 제출 기록 { fileName, type, size, createdAt }. 아직 내지 않았으면 null */
export async function loadLicense(uid) {
  const token = await getIdToken();
  if (!token) return null;
  const response = await fetch(recordUrl(uid, token));
  if (!response.ok) throw new LicenseError('license-load-failed');
  return response.json();
}

/** 파일을 올리고 제출 기록을 남깁니다. 다시 내면 앞서 낸 파일을 덮어씁니다. */
export async function submitLicense(uid, file) {
  if (!file) throw new LicenseError('license-missing');
  if (!LICENSE_TYPES.includes(file.type)) throw new LicenseError('license-type');
  if (file.size < 1 || file.size > LICENSE_MAX) throw new LicenseError('license-size');
  const token = await getIdToken();
  if (!token) throw new LicenseError('license-login');
  try {
    const [{ getFirebaseApp }, storage] = await Promise.all([import('./firebase.js'), import('firebase/storage')]);
    await storage.uploadBytes(storage.ref(storage.getStorage(getFirebaseApp()), `biz/${uid}/license`), file, { contentType: file.type });
  } catch (error) {
    console.error('[biz-license]', error?.code || error);
    throw new LicenseError('license-upload-failed');
  }
  const record = { fileName: file.name.slice(0, 200) || '사업자등록증', type: file.type, size: file.size, createdAt: { '.sv': 'timestamp' } };
  const response = await fetch(recordUrl(uid, token), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
  if (!response.ok) throw new LicenseError('license-upload-failed');
  // 제출 사실을 운영진 슬랙 채널에 알립니다. 알리지 못해도 제출은 그대로 끝납니다.
  fetch(`${import.meta.env.BASE_URL}api/signup/?notify=license`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, keepalive: true }).catch(() => {});
  return response.json();
}

const MESSAGES = {
  'license-missing': '올릴 파일을 선택해 주세요.',
  'license-type': 'PDF 또는 사진(JPG · PNG) 파일만 올릴 수 있습니다.',
  'license-size': '10MB 이하 파일만 올릴 수 있습니다.',
  'license-login': '로그인이 풀렸습니다. 다시 로그인해 주세요.',
  'license-load-failed': '제출 여부를 확인하지 못했습니다. 새로고침해 주세요.',
};
export const licenseMessage = (error) => MESSAGES[error?.code] || '파일을 올리지 못했습니다. 잠시 후 다시 시도해 주세요.';
