// 프로젝트 신청서 → 구글 시트 (서버 전용)
// 시트에 아직 없는 신청서만 맨 아래에 덧붙입니다. 이미 있는 줄은 건드리지 않으므로, 시트에서 메모 칸을 따로 써도 됩니다.
// 어떤 신청서가 들어가 있는지는 맨 끝 '신청 ID' 칸으로 구분합니다. (이 칸을 지우면 같은 신청서가 다시 들어갑니다)
import { APPLICATION } from '../src/data/application.js';
import { readRange, appendRows, deleteRows } from './google-sheets.js';

// 프로그램별로 기록할 시트 (src/data/application.js 에서 정합니다)
export const APPLICATION_SHEETS = {
  [APPLICATION.program]: APPLICATION.sheet,
};

const HEADER = ['번호', '이름', '전화번호', '이메일', '캠프', '기수', '신청일', '신청 동기', '프로젝트 계획', '지원금 사용 예정', '사용 예정 합계', '신청 ID'];
const ID_COLUMN = HEADER.length - 1;
const LAST = String.fromCharCode(65 + ID_COLUMN); // 'L'

const won = (amount) => `${Number(amount || 0).toLocaleString('ko-KR')}원`;
const text = (value) => (value === undefined || value === null ? '' : String(value));

function dateText(time) {
  if (typeof time !== 'number') return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }).format(new Date(time));
}

function budgetOf(item) {
  const rows = Array.isArray(item.budget) ? item.budget : Object.values(item.budget || {});
  return rows.filter((row) => row && typeof row.amount === 'number');
}

/** 신청서 한 건 → 시트 한 줄 */
export function applicationRow(item, number) {
  const budget = budgetOf(item);
  return [
    number,
    text(item.name),
    text(item.phone),
    text(item.email),
    text(item.camp),
    item.cohort ? `${item.cohort}기` : '',
    dateText(item.createdAt),
    text(item.motivation),
    text(item.plan),
    budget.map((row, index) => `${row.item ? `${row.category} · ${row.item}` : `${index + 1}.`} : ${won(row.amount)} - ${text(row.reason)}`).join('\n'),
    budget.length ? won(budget.reduce((total, row) => total + row.amount, 0)) : '',
    text(item.id),
  ];
}

/**
 * 시트에 없는 신청서를 덧붙입니다.
 * @param {string} program
 * @param {Array<object>} items 신청서 목록 (id 포함)
 * @returns {Promise<number>} 새로 넣은 건수
 */
export async function syncApplications(program, items) {
  const sheet = APPLICATION_SHEETS[program];
  if (!sheet || !items.length) return 0;
  const tab = `'${sheet.tab.replaceAll("'", "''")}'`;
  const rows = await readRange(sheet.spreadsheetId, `${tab}!A1:${LAST}`);
  const known = new Set(rows.map((row) => text(row[ID_COLUMN])).filter(Boolean));
  const fresh = items.filter((item) => item.id && !known.has(item.id)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (!fresh.length) return 0;
  // 번호는 지금까지의 가장 큰 번호에서 이어 갑니다.
  const last = rows.reduce((max, row) => Math.max(max, Number(row[0]) || 0), 0);
  const values = fresh.map((item, index) => applicationRow(item, last + index + 1));
  await appendRows(sheet.spreadsheetId, `${tab}!A1:${LAST}`, rows.length ? values : [HEADER, ...values]);
  return fresh.length;
}

/** 회원이 낸 신청서 줄을 시트에서 지웁니다. (회원 삭제) 지운 줄 수를 돌려줍니다. */
export async function removeMemberRows(program, uid) {
  const sheet = APPLICATION_SHEETS[program];
  if (!sheet) return 0;
  const rows = await readRange(sheet.spreadsheetId, `'${sheet.tab}'!A1:${LAST}`);
  const mine = rows.map((row, index) => [text(row[ID_COLUMN]), index]).filter(([id, index]) => index > 0 && (id === uid || id.startsWith(`${uid}-`))).map(([, index]) => index);
  await deleteRows(sheet.spreadsheetId, sheet.gid, mine);
  return mine.length;
}
