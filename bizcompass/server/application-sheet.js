// 프로젝트 신청서 → 구글 시트 (서버 전용)
// 시트에 아직 없는 신청서만 맨 아래에 적습니다. 이미 있는 줄은 건드리지 않으므로, 시트에서 메모 칸을 따로 써도 됩니다.
// 어떤 신청서가 들어가 있는지는 '신청 ID' 칸으로 구분합니다. (이 칸의 값을 지우면 같은 신청서가 다시 들어갑니다)
import { APPLICATION } from '../src/data/application.js';
import { readRange, writeRange, deleteRows } from './google-sheets.js';

// 프로그램별로 기록할 시트 (src/data/application.js 에서 정합니다)
export const APPLICATION_SHEETS = {
  [APPLICATION.program]: APPLICATION.sheet,
};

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

// 시트의 칸 제목 → 그 칸에 적을 내용. 시트 첫 줄의 제목을 보고 칸을 찾으므로, 시트에서 칸을 지우거나 순서를 바꾸거나
// 메모 칸을 끼워 넣어도 됩니다. ('신청 ID' 칸은 꼭 있어야 합니다)
const ID_TITLE = '신청 ID';
const FIELDS = {
  번호: (item, number) => number,
  이름: (item) => text(item.name),
  전화번호: (item) => text(item.phone),
  이메일: (item) => text(item.email),
  캠프: (item) => text(item.camp),
  기수: (item) => (item.cohort ? `${item.cohort}기` : ''),
  신청일: (item) => dateText(item.createdAt),
  '신청 동기': (item) => text(item.motivation),
  '프로젝트 계획': (item) => text(item.plan),
  '지원금 사용 예정': (item) => budgetOf(item).map((row, index) => `${row.item ? `${row.category} · ${row.item}` : `${index + 1}.`} : ${won(row.amount)} - ${text(row.reason)}`).join('\n'),
  '사용 예정 합계': (item) => { const budget = budgetOf(item); return budget.length ? won(budget.reduce((total, row) => total + row.amount, 0)) : ''; },
  [ID_TITLE]: (item) => text(item.id),
};
// 빈 시트에 처음 적을 때의 칸 제목. 지원금 사용 예정 표를 받지 않는 동안에는 그 두 칸을 만들지 않습니다.
const HEADER = Object.keys(FIELDS).filter((title) => APPLICATION.budget?.enabled || !['지원금 사용 예정', '사용 예정 합계'].includes(title));

const titlesOf = (row) => (row || []).map((cell) => text(cell).trim());
const columnName = (index) => (index < 26 ? '' : String.fromCharCode(64 + Math.floor(index / 26))) + String.fromCharCode(65 + (index % 26));

/** 신청서 한 건 → 시트 한 줄 (titles: 시트 첫 줄의 칸 제목) */
export function applicationRow(item, number, titles = HEADER) {
  return titles.map((title) => (FIELDS[title] ? FIELDS[title](item, number) : ''));
}

/**
 * 시트에 없는 신청서를 마지막 줄 아래에 적습니다.
 * @param {string} program
 * @param {Array<object>} items 신청서 목록 (id 포함)
 * @returns {Promise<number>} 새로 넣은 건수
 */
export async function syncApplications(program, items) {
  const sheet = APPLICATION_SHEETS[program];
  if (!sheet || !items.length) return 0;
  const tab = `'${sheet.tab.replaceAll("'", "''")}'`;
  const rows = await readRange(sheet.spreadsheetId, `${tab}!A1:AZ`);
  const titles = rows.length ? titlesOf(rows[0]) : HEADER;
  const idColumn = titles.indexOf(ID_TITLE);
  if (idColumn < 0) throw new Error(`시트 첫 줄에 '${ID_TITLE}' 칸이 없습니다.`);
  const numberColumn = titles.indexOf('번호');
  const known = new Set(rows.slice(1).map((row) => text(row[idColumn])).filter(Boolean));
  const fresh = items.filter((item) => item.id && !known.has(item.id)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (!fresh.length) return 0;
  // 번호는 지금까지의 가장 큰 번호에서 이어 갑니다.
  const last = numberColumn < 0 ? 0 : rows.slice(1).reduce((max, row) => Math.max(max, Number(row[numberColumn]) || 0), 0);
  const values = fresh.map((item, index) => applicationRow(item, last + index + 1, titles));
  // 적을 자리를 줄 번호로 정합니다. (자동으로 '표 끝'을 찾게 하면 빈 칸이 있을 때 엉뚱한 칸에 적힙니다)
  await writeRange(sheet.spreadsheetId, `${tab}!A${rows.length + 1}:${columnName(titles.length - 1)}${rows.length + values.length + (rows.length ? 0 : 1)}`, rows.length ? values : [HEADER, ...values]);
  return fresh.length;
}

/** 회원이 낸 신청서 줄을 시트에서 지웁니다. (회원 삭제) 지운 줄 수를 돌려줍니다. */
export async function removeMemberRows(program, uid) {
  const sheet = APPLICATION_SHEETS[program];
  if (!sheet) return 0;
  const rows = await readRange(sheet.spreadsheetId, `'${sheet.tab.replaceAll("'", "''")}'!A1:AZ`);
  const idColumn = titlesOf(rows[0]).indexOf(ID_TITLE);
  if (idColumn < 0) return 0;
  const mine = rows.map((row, index) => [text(row[idColumn]), index]).filter(([id, index]) => index > 0 && (id === uid || id.startsWith(`${uid}-`))).map(([, index]) => index);
  await deleteRows(sheet.spreadsheetId, sheet.gid, mine);
  return mine.length;
}
