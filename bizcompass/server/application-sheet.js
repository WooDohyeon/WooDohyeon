// 프로젝트 신청서 → 구글 시트 (서버 전용)
// 시트에 아직 없는 신청서만 맨 아래에 적습니다. 적고 지우는 방법은 server/sheet-rows.js 를 봅니다.
// 어떤 신청서가 들어가 있는지는 '신청 ID' 칸으로 구분합니다. (이 칸의 값을 지우면 같은 신청서가 다시 들어갑니다)
import { APPLICATION } from '../src/data/application.js';
import { appendMissing, removeRowsOf, text, dateText } from './sheet-rows.js';

// 프로그램별로 기록할 시트 (src/data/application.js 에서 정합니다)
export const APPLICATION_SHEETS = {
  [APPLICATION.program]: APPLICATION.sheet,
};

const won = (amount) => `${Number(amount || 0).toLocaleString('ko-KR')}원`;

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
export function syncApplications(program, items) {
  return appendMissing(APPLICATION_SHEETS[program], { fields: FIELDS, idTitle: ID_TITLE, header: HEADER }, items);
}

/** 회원이 낸 신청서 줄을 시트에서 지웁니다. (회원 삭제) 지운 줄 수를 돌려줍니다. */
export function removeMemberRows(program, uid) {
  return removeRowsOf(APPLICATION_SHEETS[program], ID_TITLE, uid);
}
