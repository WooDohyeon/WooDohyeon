// 구글 시트에 줄을 덧붙이고 지우는 공통 방법 (서버 전용) — 프로젝트 신청서와 사업자등록증 제출이 함께 씁니다.
// 시트에 아직 없는 건만 맨 아래에 적습니다. 이미 있는 줄은 건드리지 않으므로, 시트에서 메모 칸을 따로 써도 됩니다.
// 어떤 건이 들어가 있는지는 ID 칸(예: '신청 ID')으로 구분합니다. (이 칸의 값을 지우면 같은 건이 다시 들어갑니다)
// 시트 첫 줄의 제목을 보고 칸을 찾으므로, 시트에서 칸을 지우거나 순서를 바꾸거나 메모 칸을 끼워 넣어도 됩니다. (ID 칸은 꼭 있어야 합니다)
import { readRange, writeRange, deleteRows } from './google-sheets.js';

export const text = (value) => (value === undefined || value === null ? '' : String(value));

export function dateText(time) {
  if (typeof time !== 'number') return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }).format(new Date(time));
}

const titlesOf = (row) => (row || []).map((cell) => text(cell).trim());
const columnName = (index) => (index < 26 ? '' : String.fromCharCode(64 + Math.floor(index / 26))) + String.fromCharCode(65 + (index % 26));
const tabRange = (sheet) => `'${sheet.tab.replaceAll("'", "''")}'`;

/**
 * 시트에 없는 건을 마지막 줄 아래에 적습니다.
 * @param {{spreadsheetId: string, tab: string, gid: number}} sheet
 * @param {{fields: Record<string, Function>, idTitle: string, header: string[]}} layout 칸 제목 → 적을 내용, ID 칸 제목, 빈 시트에 처음 적을 칸 제목
 * @param {Array<object>} items 적을 건 목록 (id 포함)
 * @returns {Promise<number>} 새로 넣은 건수
 */
export async function appendMissing(sheet, { fields, idTitle, header }, items) {
  if (!sheet || !items.length) return 0;
  const tab = tabRange(sheet);
  const rows = await readRange(sheet.spreadsheetId, `${tab}!A1:AZ`);
  const titles = rows.length ? titlesOf(rows[0]) : header;
  const idColumn = titles.indexOf(idTitle);
  if (idColumn < 0) throw new Error(`시트 첫 줄에 '${idTitle}' 칸이 없습니다.`);
  const numberColumn = titles.indexOf('번호');
  const known = new Set(rows.slice(1).map((row) => text(row[idColumn])).filter(Boolean));
  const fresh = items.filter((item) => item.id && !known.has(item.id)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (!fresh.length) return 0;
  // 번호는 지금까지의 가장 큰 번호에서 이어 갑니다.
  const last = numberColumn < 0 ? 0 : rows.slice(1).reduce((max, row) => Math.max(max, Number(row[numberColumn]) || 0), 0);
  const values = fresh.map((item, index) => titles.map((title) => (fields[title] ? fields[title](item, last + index + 1) : '')));
  // 적을 자리를 줄 번호로 정합니다. (자동으로 '표 끝'을 찾게 하면 빈 칸이 있을 때 엉뚱한 칸에 적힙니다)
  await writeRange(sheet.spreadsheetId, `${tab}!A${rows.length + 1}:${columnName(titles.length - 1)}${rows.length + values.length + (rows.length ? 0 : 1)}`, rows.length ? values : [header, ...values]);
  return fresh.length;
}

/** ID 칸의 값이 그 회원의 것(uid 또는 'uid-…')인 줄을 시트에서 지웁니다. 지운 줄 수를 돌려줍니다. */
export async function removeRowsOf(sheet, idTitle, uid) {
  if (!sheet) return 0;
  const rows = await readRange(sheet.spreadsheetId, `${tabRange(sheet)}!A1:AZ`);
  const idColumn = titlesOf(rows[0]).indexOf(idTitle);
  if (idColumn < 0) return 0;
  const mine = rows.map((row, index) => [text(row[idColumn]), index]).filter(([id, index]) => index > 0 && (id === uid || id.startsWith(`${uid}-`))).map(([, index]) => index);
  await deleteRows(sheet.spreadsheetId, sheet.gid, mine);
  return mine.length;
}

/**
 * 시트에 그 칸이 없으면 첫 줄 끝에 칸 제목을 붙이고, 이미 적힌 줄 가운데 그 칸이 빈 줄을 채웁니다. (나중에 추가한 칸을 예전 줄에도 넣을 때)
 * 칸의 내용은 그 줄에 이미 적힌 값으로 만듭니다. (fields[title] 에 { id, row: {칸 제목: 값} } 을 넘깁니다)
 * stale(값) 이 참인 칸은 비어 있지 않아도 다시 적습니다. 채운 줄 수를 돌려줍니다. 빈 시트는 건드리지 않습니다.
 */
export async function fillColumn(sheet, { fields, idTitle }, title, stale = () => false) {
  if (!sheet) return 0;
  const tab = tabRange(sheet);
  const rows = await readRange(sheet.spreadsheetId, `${tab}!A1:AZ`);
  if (!rows.length) return 0;
  const titles = titlesOf(rows[0]);
  const idColumn = titles.indexOf(idTitle);
  if (idColumn < 0) return 0;
  const found = titles.indexOf(title);
  // 새 칸은 지금까지 쓰인 칸 가운데 가장 오른쪽 칸의 다음 자리에 둡니다. (제목 없는 메모 칸을 덮어쓰지 않게)
  const column = found >= 0 ? found : Math.max(...rows.map((row) => row.length));
  const values = rows.map((row, index) => {
    if (index === 0) return title;
    const id = text(row[idColumn]);
    const current = text(row[column]);
    if (!id || (current && !stale(current))) return current;
    return text(fields[title]({ id, row: Object.fromEntries(titles.map((name, at) => [name, text(row[at])])) })) || current;
  });
  const changed = values.filter((value, index) => value !== text(rows[index][column])).length;
  if (!changed) return 0;
  const name = columnName(column);
  await writeRange(sheet.spreadsheetId, `${tab}!${name}1:${name}${rows.length}`, values.map((value) => [value]));
  return changed;
}

