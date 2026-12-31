// 구글 시트 읽기 · 쓰기 (서버 전용)
// 시트 기록 전용 구글 계정(서비스 계정)의 키로 로그인합니다. 이 계정은 '공유'받은 시트에만 들어갈 수 있습니다.
// 키는 Vercel 환경변수 GOOGLE_SHEETS_KEY 에 둡니다. (서비스 계정 키 JSON 파일을 base64 로 바꾼 한 줄, 또는 JSON 그대로)
import { createSign } from 'node:crypto';

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const sessions = new Map(); // 권한 범위(scope) → { token, until }

function credentials() {
  const raw = (process.env.GOOGLE_SHEETS_KEY || '').trim();
  if (!raw) return null;
  try {
    const key = JSON.parse(raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'));
    return key.client_email && key.private_key ? key : null;
  } catch {
    return null;
  }
}

/** 시트 연결이 설정되어 있는지 */
export function sheetsReady() {
  return credentials() !== null;
}

/** 서비스 계정의 이메일 주소. (구글 시트나 GA 에 이 주소를 추가해 권한을 줍니다) */
export function serviceEmail() {
  return credentials()?.client_email || '';
}

const b64 = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

/** 서비스 계정으로 로그인한 토큰. scope 는 쓰려는 구글 기능의 권한 범위입니다. */
export async function accessToken(scope = SCOPE) {
  const session = sessions.get(scope);
  if (session && Date.now() < session.until) return session.token;
  const key = credentials();
  if (!key) throw new Error('GOOGLE_SHEETS_KEY 가 설정되지 않았습니다.');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`구글 로그인 실패 (${response.status})`);
  const data = await response.json();
  sessions.set(scope, { token: data.access_token, until: Date.now() + 50 * 60 * 1000 });
  return data.access_token;
}

async function call(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`구글 시트 요청 실패 (${response.status})`);
  return response.json();
}

/** 범위의 값 (2차원 배열). 비어 있으면 [] */
export async function readRange(spreadsheetId, range) {
  return (await call(`${spreadsheetId}/values/${encodeURIComponent(range)}`)).values || [];
}

/** 정한 자리(range 의 첫 칸)부터 값을 적습니다. 값은 적은 그대로(RAW) 넣어, 입력 내용이 수식으로 실행되지 않습니다. */
export function writeRange(spreadsheetId, range, values) {
  return call(`${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`, { method: 'PUT', body: { values } });
}

/** 탭(gid)에서 줄을 지웁니다. rows 는 0부터 세는 줄 번호입니다. (아래 줄부터 지워 번호가 밀리지 않게 합니다) */
export function deleteRows(spreadsheetId, gid, rows) {
  const requests = [...rows].sort((a, b) => b - a).map((row) => ({ deleteDimension: { range: { sheetId: gid, dimension: 'ROWS', startIndex: row, endIndex: row + 1 } } }));
  return requests.length ? call(`${spreadsheetId}:batchUpdate`, { method: 'POST', body: { requests } }) : null;
}
