// 지원사업 공고 캘린더 — 한 달 달력에 날짜별 마감 · 접수 시작 건수를 보여 줍니다.
import { esc, icon } from './util.js';
import { programCards } from './programs.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (value) => String(value).padStart(2, '0');

/** 'YYYYMM' 을 months 만큼 옮깁니다. */
export function shiftMonth(month, months) {
  const date = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(4, 6)) - 1 + months, 1));
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}`;
}

/** 'YYYYMMDD' → '12월 17일 (목)' */
export function dayLabel(day) {
  const date = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8))));
  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일 (${WEEKDAYS[date.getUTCDay()]})`;
}

/** 날짜별로 그날 마감하는 공고(ends)와 접수를 시작하는 공고(starts)를 모읍니다. 날짜가 없는 상시 공고는 빠집니다. */
export function groupByDay(items) {
  const days = new Map();
  const slot = (day) => days.get(day) || days.set(day, { ends: [], starts: [] }).get(day);
  items.forEach((item) => {
    if (!item.endDate) return;
    slot(item.endDate).ends.push(item);
    if (item.startDate) slot(item.startDate).starts.push(item);
  });
  return days;
}

/** 한 달의 건수 합계 */
export function monthTotals(days, month) {
  let ends = 0;
  let starts = 0;
  days.forEach((value, day) => {
    if (!day.startsWith(month)) return;
    ends += value.ends.length;
    starts += value.starts.length;
  });
  return { ends, starts };
}

/** 달력 (머리줄 + 날짜 칸) */
export function calendarGrid({ month, days, today, selected }) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(4, 6)) - 1;
  const lead = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells = Array.from({ length: lead }, () => '<div class="cal-cell cal-cell--blank" aria-hidden="true"></div>');

  for (let date = 1; date <= length; date += 1) {
    const day = `${month}${pad(date)}`;
    const { ends = [], starts = [] } = days.get(day) || {};
    const weekday = (lead + date - 1) % 7;
    const count = ends.length + starts.length;
    const titles = [...ends.map((item) => ['end', item]), ...starts.map((item) => ['start', item])].slice(0, 2);
    const label = `${dayLabel(day)}${day === today ? ', 오늘' : ''}, 마감 ${ends.length}건, 접수 시작 ${starts.length}건`;
    cells.push(`<button type="button" class="cal-cell${day === today ? ' is-today' : ''}${day < today ? ' is-past' : ''}${weekday === 0 ? ' is-sun' : ''}${weekday === 6 ? ' is-sat' : ''}" data-day="${day}" aria-pressed="${day === selected}" aria-label="${esc(label)}">
      <span class="cal-date">${date}</span>
      <span class="cal-counts">
        ${ends.length ? `<span class="cal-ev cal-ev--end"><i>마감</i> ${ends.length}</span>` : ''}
        ${starts.length ? `<span class="cal-ev cal-ev--start"><i>시작</i> ${starts.length}</span>` : ''}
      </span>
      <span class="cal-titles">
        ${titles.map(([kind, item]) => `<span class="cal-title cal-title--${kind}">${esc(item.title)}</span>`).join('')}
        ${count > titles.length ? `<span class="cal-more">+${count - titles.length}건</span>` : ''}
      </span>
    </button>`);
  }

  return `<div class="cal-week" aria-hidden="true">${WEEKDAYS.map((name, index) => `<span${index === 0 ? ' class="is-sun"' : index === 6 ? ' class="is-sat"' : ''}>${name}</span>`).join('')}</div>
    <div class="cal-grid">${cells.join('')}</div>`;
}

/** 고른 날짜의 공고 목록 */
export function dayDetail({ day, days, today, limit }) {
  if (!day) return '<p class="cal-day-empty">날짜를 누르면 그날 마감하거나 접수를 시작하는 공고가 보입니다.</p>';
  const { ends = [], starts = [] } = days.get(day) || {};
  if (!ends.length && !starts.length) {
    return `<h3 class="cal-day-title">${esc(dayLabel(day))}</h3><p class="cal-day-empty">이 날 마감하거나 접수를 시작하는 공고가 없습니다.</p>`;
  }
  const group = (kind, title, items) => {
    if (!items.length) return '';
    const shown = items.slice(0, limit[kind]);
    const rest = items.length - shown.length;
    return `<section class="cal-group">
      <h4><span class="cal-dot cal-dot--${kind}"></span>${title} <b>${items.length}건</b></h4>
      <ol class="notice-list">${programCards(shown, today)}</ol>
      ${rest > 0 ? `<button type="button" class="btn cal-more-btn" data-cal-more="${kind}">${Math.min(rest, 10)}건 더 보기 ${icon('arrow', 16)}</button>` : ''}
    </section>`;
  };
  return `<h3 class="cal-day-title">${esc(dayLabel(day))}</h3>
    ${group('end', '이 날 마감', ends)}
    ${group('start', '이 날 접수 시작', starts)}`;
}
