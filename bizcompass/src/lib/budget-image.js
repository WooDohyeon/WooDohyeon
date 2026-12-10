// AI 툴 사용 · 마케팅비 지원금 사용 예정 표를 PNG 이미지로 그립니다. (관리자 페이지의 신청서 상세에서 씁니다)
const FONT = "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
const COLS = [150, 300, 150, 420]; // 비목 · 세목 · 금액 · 상세 근거
const PAD = 14;
const LINE = 22;
const MARGIN = 32;
const won = (value) => `${Number(value || 0).toLocaleString('ko-KR')}원`;

/** 칸 너비에 맞춰 줄을 나눕니다. (한글은 글자 단위로 끊습니다) */
function wrap(ctx, text, width) {
  const lines = [];
  String(text || '').split('\n').forEach((part) => {
    let line = '';
    for (const char of part) {
      if (line && ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = char.trim() ? char : '';
      } else line += char;
    }
    lines.push(line);
  });
  return lines;
}

/**
 * @param {{ title: string, subtitle: string, rows: Array<{category: string, item: string, amount: number, reason: string}>, total: number, limit: number }} table
 * @returns {Promise<Blob>} PNG
 */
export async function budgetImage({ title, subtitle, rows, total, limit }) {
  await document.fonts?.ready;
  const scale = 2;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = (weight, size) => { ctx.font = `${weight} ${size}px ${FONT}`; };
  const width = COLS.reduce((sum, col) => sum + col, 0);
  const x = COLS.map((_, index) => MARGIN + COLS.slice(0, index).reduce((sum, col) => sum + col, 0));

  // 줄마다 필요한 높이를 먼저 잽니다.
  font(400, 15);
  const body = rows.map((row) => {
    const cells = [row.category, row.item, row.amount ? won(row.amount) : '', row.reason].map((text, index) => wrap(ctx, text, COLS[index] - PAD * 2));
    return { ...row, cells, height: Math.max(...cells.map((lines) => lines.length)) * LINE + PAD * 2 };
  });
  const headTop = MARGIN + 74;
  const headHeight = 44;
  const footHeight = 52;
  const bodyHeight = body.reduce((sum, row) => sum + row.height, 0);
  const height = headTop + headHeight + bodyHeight + footHeight + MARGIN;

  canvas.width = (width + MARGIN * 2) * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width + MARGIN * 2, height);
  ctx.textBaseline = 'middle';

  // 제목
  ctx.fillStyle = '#16181d';
  font(700, 22);
  ctx.fillText(title, MARGIN, MARGIN + 16);
  ctx.fillStyle = '#6b7280';
  font(400, 14);
  ctx.fillText(subtitle, MARGIN, MARGIN + 46);

  // 머리줄
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(MARGIN, headTop, width, headHeight);
  ctx.fillStyle = '#374151';
  font(600, 14);
  ['비목', '세목', '금액', '상세 근거'].forEach((label, index) => ctx.fillText(label, x[index] + PAD, headTop + headHeight / 2));

  // 내용
  let y = headTop + headHeight;
  const tops = [];
  body.forEach((row, index) => {
    tops.push(y);
    const first = index === 0 || body[index - 1].category !== row.category;
    row.cells.forEach((lines, col) => {
      if (col === 0 && !first) return;
      ctx.fillStyle = col === 0 ? '#16181d' : col === 2 ? '#16181d' : '#374151';
      font(col === 0 || col === 2 ? 600 : 400, 15);
      lines.forEach((line, lineIndex) => {
        const textY = y + PAD + LINE / 2 + lineIndex * LINE;
        if (col === 2) {
          ctx.textAlign = 'right';
          ctx.fillText(line, x[col] + COLS[col] - PAD, textY);
          ctx.textAlign = 'left';
        } else ctx.fillText(line, x[col] + PAD, textY);
      });
    });
    y += row.height;
  });

  // 총 금액
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(MARGIN, y, width, footHeight);
  ctx.fillStyle = '#16181d';
  font(700, 15);
  ctx.fillText('총 금액', x[0] + PAD, y + footHeight / 2);
  ctx.textAlign = 'right';
  ctx.fillText(won(total), x[2] + COLS[2] - PAD, y + footHeight / 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b7280';
  font(400, 14);
  ctx.fillText(`지원 한도 ${won(limit)}`, x[3] + PAD, y + footHeight / 2);

  // 선: 같은 비목 안에서는 세목 칸부터, 비목이 바뀌면 전체에 긋습니다.
  ctx.strokeStyle = '#d9dce1';
  ctx.lineWidth = 1;
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1 + 0.5); ctx.lineTo(x2, y2 + 0.5); ctx.stroke(); };
  body.forEach((row, index) => {
    const first = index === 0 || body[index - 1].category !== row.category;
    line(first ? MARGIN : x[1], tops[index], MARGIN + width, tops[index]);
  });
  line(MARGIN, y, MARGIN + width, y);
  ctx.strokeRect(MARGIN + 0.5, headTop + 0.5, width, headHeight + bodyHeight + footHeight);
  x.slice(1).forEach((left) => { ctx.beginPath(); ctx.moveTo(left + 0.5, headTop); ctx.lineTo(left + 0.5, y); ctx.stroke(); });

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('image-failed'))), 'image/png'));
}
