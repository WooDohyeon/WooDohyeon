// 사업계획서 한 건을 다루는 계산 모음: 진행률 · 초안 정리 · AI 요청문 · 제출 전 점검 · 문서 만들기
// 화면(DOM)이나 저장소를 건드리지 않습니다.
import { esc } from '../render/util.js';

/** 값이 들어 있는 자리: '항목.칸' (질문 답변은 '항목.칸.질문') */
export const fieldKey = (section, field, question) => [section.id, field.key, question?.key].filter(Boolean).join('.');

const text = (value) => String(value ?? '').trim();
export const filledRows = (rows) => (Array.isArray(rows) ? rows.filter((row) => row && Object.values(row).some((cell) => text(cell))) : []);
export const amountOf = (value) => Number(String(value ?? '').replace(/[^\d]/g, '')) || 0;
export const won = (value) => value.toLocaleString('ko-KR');
export const columnSum = (rows, key) => filledRows(rows).reduce((sum, row) => sum + amountOf(row[key]), 0);

export const isFilled = (plan, section, field) => {
  const value = plan.values[fieldKey(section, field)];
  return field.type === 'table' ? filledRows(value).length > 0 : text(value).length > 0;
};

/** 꼭 채울 칸 가운데 채운 칸 수. optional 칸은 세지 않습니다. */
export function sectionProgress(plan, section) {
  const required = section.fields.filter((field) => !field.optional);
  return { done: required.filter((field) => isFilled(plan, section, field)).length, total: required.length };
}

export function planProgress(plan, form) {
  const sum = form.sections.map((section) => sectionProgress(plan, section)).reduce((a, b) => ({ done: a.done + b.done, total: a.total + b.total }), { done: 0, total: 0 });
  return { ...sum, percent: sum.total ? Math.floor((sum.done / sum.total) * 100) : 0 };
}

/** 질문 답변을 ◦ 소제목 / - 내용 의 개조식 초안으로 정리합니다. 답한 말은 바꾸지 않습니다. */
export function composeDraft(plan, section, field) {
  return field.questions.flatMap((question) => {
    const lines = text(plan.values[fieldKey(section, field, question)]).split(/\n+/).map((line) => line.trim()).filter(Boolean);
    return lines.length ? [[`◦ ${question.title}`, ...lines.map((line) => ` - ${line.replace(/^[-•◦]\s*/, '')}`)].join('\n')] : [];
  }).join('\n\n');
}

/** 쓰던 AI 에 붙여 넣을 요청문 */
export function buildPrompt(plan, form, section, field) {
  const answers = field.questions.map((question) => {
    const answer = text(plan.values[fieldKey(section, field, question)]);
    return `- ${question.title}: ${answer || '(아직 답하지 않음)'}`;
  });
  const body = text(plan.values[fieldKey(section, field)]);
  return [
    `정부지원사업 「${form.name}」 사업계획서의 "${section.heading}" 항목 본문을 써 주세요.`,
    '',
    `[내 아이템]\n${text(plan.idea) || text(plan.title)}`,
    `\n[이 항목의 작성 요령]\n${section.guide.map((line) => `- ${line}`).join('\n')}`,
    `\n[내 답변]\n${answers.join('\n')}`,
    ...(body ? [`\n[지금까지 쓴 본문]\n${body}`] : []),
    '\n[지켜야 할 것]',
    '- "◦ 소제목" 아래에 " - 내용" 을 두는 개조식으로 씁니다.',
    '- 내가 주지 않은 숫자 · 실적 · 출처를 지어내지 않습니다. 필요한 곳에는 [확인 필요: 무엇] 이라고 남깁니다.',
    '- 이미 한 일과 앞으로 할 일을 구분합니다.',
    '- 이름 · 학교명 · 직장명 같은 개인정보를 쓰지 않습니다.',
    `- ${field.min ? `${won(field.min)}자 이상으로 씁니다.` : '전체 분량이 ' + form.limit + '인 문서의 한 항목입니다. 길게 늘이지 않습니다.'}`,
    '- 설명 없이 본문만 답합니다.',
  ].join('\n');
}

// 양식에서 쓰지 말라고 한 개인정보로 보이는 표현. 놓치거나 잘못 짚을 수 있어 '확인' 으로만 안내합니다.
const PRIVATE = [
  { name: '휴대전화 번호', pattern: /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/ },
  { name: '이메일 주소', pattern: /[\w.+-]+@[\w-]+\.[\w.]+/ },
  { name: '주민등록번호', pattern: /\d{6}\s?-\s?[1-4]\d{6}/ },
  { name: '학교 이름', pattern: /[가-힣A-Za-z]{2,}(?:대학교|대학원)/ },
];

/** 제출 전 점검: [{ section, field, message }] */
export function checkPlan(plan, form) {
  const issues = [];
  form.sections.forEach((section) => section.fields.forEach((field) => {
    const add = (message) => issues.push({ section, field, message });
    const value = plan.values[fieldKey(section, field)];
    if (!isFilled(plan, section, field)) {
      if (!field.optional) add('비어 있습니다.');
      return;
    }
    const content = field.type === 'table' ? filledRows(value).map((row) => Object.values(row).join(' ')).join('\n') : text(value);
    if (field.min && content.length < field.min) add(`${won(field.min)}자 이상을 권장합니다. (지금 ${won(content.length)}자)`);
    PRIVATE.filter((item) => item.pattern.test(content)).forEach((item) => add(`${item.name}로 보이는 내용이 있습니다. 지우거나 ○로 가려 주세요.`));
    if (/\[확인 필요/.test(content)) add('[확인 필요] 표시가 남아 있습니다.');
    if (field.type === 'table') {
      const sum = columnSum(value, 'amount');
      if (field.max && sum > field.max) add(`정부지원사업비가 최대 한도 ${won(field.max)}원을 넘습니다. (지금 ${won(sum)}원)`);
      if (field.target && Math.abs(sum - field.target) > field.target * 0.1) add(`합계가 ${won(field.target)}원 내외여야 합니다. (지금 ${won(sum)}원)`);
    }
  }));
  return issues;
}

// ── 문서 ────────────────────────────────────────────────────────
const lines = (value) => text(value).split('\n').map((line) => {
  const sub = /^\s*[-–]\s/.test(line);
  return `<p class="bp-doc-line${sub ? ' bp-doc-line--sub' : ''}">${esc(line.trim()) || '&nbsp;'}</p>`;
}).join('');

function docTable(field, value) {
  const rows = filledRows(value);
  const cell = (column, row) => (column.number ? (text(row[column.key]) ? won(amountOf(row[column.key])) : '') : esc(text(row[column.key])));
  const numbers = field.columns.some((column) => column.number);
  const firstNumber = field.columns.findIndex((column) => column.number);
  const total = numbers && rows.length
    ? `<tr><th colspan="${firstNumber}">합계</th>${field.columns.slice(firstNumber).map((column) => `<td class="bp-num">${won(columnSum(rows, column.key))}</td>`).join('')}</tr>` : '';
  const body = (rows.length ? rows : [{}]).map((row) => `<tr>${field.columns.map((column) => `<td${column.number ? ' class="bp-num"' : ''}>${cell(column, row) || '&nbsp;'}</td>`).join('')}</tr>`).join('');
  return `<p class="bp-doc-caption">&lt; ${esc(field.label)} &gt;</p>
    <table class="bp-doc-table"><thead><tr>${field.columns.map((column) => `<th>${esc(column.label)}</th>`).join('')}</tr></thead><tbody>${body}${total}</tbody></table>`;
}

/** 공식 양식의 항목 순서대로 정리한 문서 (미리보기 · 인쇄 · Word 가 함께 씁니다) */
export function documentHtml(plan, form) {
  const sections = form.sections.map((section) => {
    const value = (field) => plan.values[fieldKey(section, field)];
    const rows = section.fields.filter((field) => field.type === 'text' || field.type === 'short');
    const pairs = rows.length ? `<table class="bp-doc-table bp-doc-table--pairs"><tbody>${rows.map((field) => `<tr><th>${esc(field.label)}</th><td>${lines(value(field))}</td></tr>`).join('')}</tbody></table>` : '';
    const rest = section.fields.filter((field) => !rows.includes(field)).map((field) => (field.type === 'table' ? docTable(field, value(field)) : lines(value(field)))).join('');
    return `<section><h2 class="bp-doc-heading">${esc(section.heading)}</h2>${pairs}${rest}</section>`;
  }).join('');
  return `<h1 class="bp-doc-title">${esc(form.docTitle)}</h1>${sections}`;
}

/** Word 에서 열리는 문서 (HTML 형식의 .doc) */
export function wordFile(plan, form) {
  const style = `@page{size:A4;margin:20mm}body{font-family:'맑은 고딕','Malgun Gothic',sans-serif;font-size:11pt;line-height:1.6}
    h1{font-size:16pt;text-align:center;background:#eee;padding:8pt}h2{font-size:13pt;margin:18pt 0 6pt}p{margin:0 0 3pt}
    .bp-doc-line--sub{margin-left:12pt}.bp-doc-caption{text-align:center;font-weight:bold;margin-top:12pt}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #333;padding:5pt;font-size:10pt;vertical-align:middle}th{background:#eee}
    .bp-doc-table--pairs th{width:26%}.bp-num{text-align:right}`;
  return new Blob([`\ufeff<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(plan.title)}</title><style>${style}</style></head><body>${documentHtml(plan, form)}</body></html>`], { type: 'application/msword' });
}

export const fileName = (plan, form) => `${form.name}_${plan.title || '사업계획서'}`.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80);
