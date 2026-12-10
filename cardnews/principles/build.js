// 창업가의 22가지 원칙 카드뉴스 생성기
// node build.js  →  part-N/cards.html 과 part-N/card-XX.png (1080 × 1350)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PARTS = require('./data.js');

const NUM = ['', '①', '②', '③', '④', '⑤'];
const pad = (n) => String(n).padStart(2, '0');

const CSS = `
@font-face { font-family: 'Pretendard Variable'; src: url('../../PretendardVariable.woff2') format('woff2-variations'); font-weight: 45 920; }
:root { --main:#ecebe6; --paper:#fbfaf8; --accent:#2f5bff; --accent-soft:#8fa6ff; --accent-tint:#e3e9ff; --ink:#15171c; --ink-soft:#474a52; --ink-faint:#6b6e76; --line:#d9d7cf; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { word-break:keep-all; background:#888; font-family:'Pretendard Variable',sans-serif; color:var(--ink); -webkit-font-smoothing:antialiased; }
.card { width:1080px; height:1350px; position:relative; overflow:hidden; background:var(--main); padding:80px 88px 88px; display:flex; flex-direction:column; margin-bottom:40px; letter-spacing:-0.02em; }
.top { display:flex; justify-content:space-between; align-items:center; font-size:26px; font-weight:600; color:var(--ink-faint); }
.brand { display:flex; align-items:center; gap:12px; color:var(--ink); font-weight:800; letter-spacing:-0.01em; }
.brand i { width:22px; height:22px; border-radius:50%; background:var(--accent); display:inline-block; }
.foot { margin-top:auto; padding-top:28px; display:flex; justify-content:space-between; align-items:center; font-size:24px; color:var(--ink-faint); font-weight:500; }
.dots { display:flex; gap:10px; }
.dots b { width:12px; height:12px; border-radius:50%; background:var(--line); }
.dots b.on { background:var(--accent); width:36px; border-radius:6px; }
b { font-weight:750; color:var(--ink); }

/* 표지 */
.cover { background:var(--accent); color:var(--paper); }
.cover .top, .cover .foot { color:rgba(251,250,248,.72); }
.cover .brand { color:var(--paper); } .cover .brand i { background:var(--paper); }
.cover .dots b { background:rgba(251,250,248,.35); } .cover .dots b.on { background:var(--paper); }
.cover .series { margin-top:84px; font-size:30px; font-weight:700; display:flex; align-items:center; gap:16px; }
.cover .series span { padding:12px 24px; border:2px solid rgba(251,250,248,.6); border-radius:999px; }
.cover h1 { margin-top:40px; font-size:120px; line-height:1.1; font-weight:850; letter-spacing:-0.045em; }
.cover h1 em { font-style:normal; color:var(--ink); background:var(--main); padding:0 18px; border-radius:18px; }
.cover .lead { margin-top:44px; font-size:36px; line-height:1.5; font-weight:500; color:rgba(251,250,248,.88); }
.toc { margin-top:auto; display:flex; flex-direction:column; border-top:2px solid rgba(251,250,248,.4); }
.toc div { display:flex; gap:24px; padding:14px 0; border-bottom:1.5px solid rgba(251,250,248,.18); font-size:27px; font-weight:650; }
.toc span { width:48px; font-weight:800; opacity:.7; }

/* 원칙 카드 */
.plabel { margin-top:52px; display:flex; align-items:baseline; gap:20px; }
.plabel .no { font-size:104px; font-weight:850; color:var(--accent); line-height:1; letter-spacing:-0.05em; }
.plabel .lbl { font-size:26px; font-weight:700; color:var(--ink-soft); letter-spacing:0.04em; }
h2 { margin-top:20px; font-size:62px; font-weight:850; line-height:1.18; letter-spacing:-0.045em; }
.body { margin-top:24px; font-size:29px; line-height:1.6; color:var(--ink-soft); font-weight:500; }
.vis { margin:auto 0; padding:36px 0; }
.key { margin-top:0; background:var(--accent); color:var(--paper); border-radius:24px; padding:26px 32px; font-size:29px; font-weight:750; line-height:1.4; letter-spacing:-0.03em; display:flex; gap:18px; }
.key small { flex:none; font-size:20px; font-weight:800; background:rgba(251,250,248,.2); padding:6px 12px; border-radius:8px; height:fit-content; margin-top:3px; letter-spacing:0; }
.ask { margin-top:18px; font-size:25px; color:var(--ink-soft); font-weight:600; display:flex; gap:14px; align-items:center; }
.ask i { font-style:normal; flex:none; width:40px; height:40px; border-radius:50%; background:var(--ink); color:var(--paper); display:grid; place-items:center; font-size:22px; font-weight:800; }
.card.p .foot { margin-top:0; padding-top:44px; }
.last .foot { margin-top:0; padding-top:44px; }

/* 시각 요소 */
.grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.grid div, .col { background:var(--paper); border-radius:20px; padding:24px 26px; }
.grid strong, .col strong { display:block; font-size:34px; font-weight:850; letter-spacing:-0.035em; }
.grid span { display:block; margin-top:6px; font-size:23px; color:var(--ink-faint); font-weight:600; }
.cols { display:flex; gap:14px; }
.col { flex:1; }
.col span { display:block; margin-top:8px; font-size:22px; color:var(--ink-soft); font-weight:600; line-height:1.4; }
.col em { display:block; margin-top:4px; font-style:normal; font-size:22px; color:var(--ink-faint); font-weight:500; line-height:1.4; }
.col.hl { background:var(--accent); } .col.hl strong, .col.hl span, .col.hl em { color:var(--paper); }
.note { margin-top:14px; text-align:center; font-size:23px; font-weight:700; color:var(--accent); background:var(--accent-tint); border-radius:14px; padding:14px; }
.table { background:var(--paper); border-radius:20px; overflow:hidden; }
.table div { display:grid; grid-template-columns:180px 1fr; padding:18px 28px; border-bottom:1.5px solid var(--main); font-size:26px; }
.table div:last-child { border:0; }
.table strong { font-weight:850; color:var(--accent); }
.table span { color:var(--ink-soft); font-weight:600; }
.flow { display:flex; align-items:stretch; gap:0; }
.flow .st { flex:1; background:var(--paper); border-radius:20px; padding:22px 18px; text-align:center; display:flex; flex-direction:column; justify-content:center; }
.flow .st strong { font-size:29px; font-weight:850; letter-spacing:-0.035em; }
.flow .st span { margin-top:6px; font-size:21px; color:var(--ink-faint); font-weight:600; line-height:1.35; }
.flow .st.hl { background:var(--accent); } .flow .st.hl strong, .flow .st.hl span { color:var(--paper); }
.flow .ar { flex:none; width:40px; display:grid; place-items:center; color:var(--accent); font-size:30px; font-weight:800; }
.stat { background:var(--paper); border-radius:24px; padding:30px 34px; display:flex; align-items:center; gap:30px; }
.stat strong { flex:none; font-size:92px; font-weight:850; color:var(--accent); letter-spacing:-0.05em; line-height:1; }
.stat p { font-size:26px; font-weight:700; line-height:1.4; letter-spacing:-0.03em; }
.stat p span { display:block; margin-top:8px; font-size:22px; color:var(--ink-faint); font-weight:600; }
.mini { margin-top:14px; } .mini .stat { padding:20px 28px; } .mini .stat strong { font-size:64px; }
.quote { background:var(--paper); border-left:8px solid var(--accent); border-radius:20px; padding:30px 34px; }
.quote p { font-size:32px; font-weight:800; line-height:1.45; letter-spacing:-0.035em; }
.quote span { display:block; margin-top:14px; font-size:23px; color:var(--ink-faint); font-weight:600; }
.bars { background:var(--paper); border-radius:24px; padding:26px 30px 22px; display:flex; align-items:flex-end; gap:16px; height:250px; }
.bar { display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%; }
.bar i { display:block; width:100%; background:var(--accent); border-radius:10px 10px 4px 4px; }
.bar strong { font-size:28px; font-weight:850; color:var(--accent); margin-bottom:8px; }
.bar span { margin-top:10px; font-size:21px; font-weight:700; color:var(--ink-soft); }
.gap { flex:1.1; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; border:2.5px dashed #e0533d; border-radius:14px; color:#c8402b; font-weight:800; font-size:24px; text-align:center; line-height:1.3; }

/* 마무리 */
.last { background:var(--ink); color:var(--paper); }
.last .top, .last .foot { color:rgba(251,250,248,.6); }
.last .brand { color:var(--paper); } .last .brand i { background:var(--accent-soft); }
.last .dots b { background:rgba(251,250,248,.25); } .last .dots b.on { background:var(--accent-soft); }
.last h2 { margin-top:64px; font-size:76px; }
.last h2 em { font-style:normal; color:var(--accent-soft); }
.last .lead2 { margin-top:16px; font-size:28px; color:rgba(251,250,248,.65); font-weight:500; }
.qs { margin-top:36px; display:flex; flex-direction:column; }
.qs div { display:grid; grid-template-columns:62px 1fr 34px; align-items:center; gap:16px; padding:26px 0; border-bottom:1.5px solid rgba(251,250,248,.16); }
.qs div:first-child { border-top:1.5px solid rgba(251,250,248,.16); }
.qs span { font-size:26px; font-weight:850; color:var(--accent-soft); }
.qs p { font-size:29px; font-weight:650; line-height:1.4; letter-spacing:-0.03em; }
.qs i { width:32px; height:32px; border:2.5px solid rgba(251,250,248,.45); border-radius:8px; }
.next { margin-top:auto; display:flex; justify-content:space-between; align-items:center; background:rgba(143,166,255,.14); border-radius:20px; padding:24px 30px; font-size:26px; font-weight:700; }
.next small { display:block; font-size:20px; color:var(--accent-soft); font-weight:700; margin-bottom:4px; }
`;

function dots(total, on) {
  return `<div class="dots">${Array.from({ length: total }, (_, i) => `<b${i === on ? ' class="on"' : ''}></b>`).join('')}</div>`;
}

function visual(v) {
  switch (v.type) {
    case 'grid':
      return `<div class="grid">${v.items.map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div>`;
    case 'table':
      return `<div class="table">${v.rows.map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div>`;
    case 'cols':
      return `<div class="cols">${v.items.map(([a, b, c], i) => `<div class="col${v.hl === i ? ' hl' : ''}"><strong>${a}</strong>${b ? `<span>${b}</span>` : ''}${c ? `<em>${c}</em>` : ''}</div>`).join('')}</div>${v.note ? `<p class="note">${v.note}</p>` : ''}`;
    case 'flow': {
      const steps = v.items.map(([a, b], i) => `<div class="st${v.hl === i ? ' hl' : ''}"><strong>${a}</strong>${b ? `<span>${b}</span>` : ''}</div>`).join('<div class="ar">→</div>');
      const stat = v.stat ? `<div class="mini"><div class="stat"><strong>${v.stat[0]}</strong><p>${v.stat[1]}</p></div></div>` : '';
      return `<div class="flow">${steps}</div>${stat}`;
    }
    case 'stat':
      return `<div class="stat"><strong>${v.big}</strong><p>${v.label}<span>${v.sub}</span></p></div>`;
    case 'quote':
      return `<div class="quote"><p>“${v.text}”</p><span>— ${v.by}</span></div>`;
    case 'bars':
      return `<div class="bars">
        <div class="bar" style="flex:1"><strong>2.5%</strong><i style="height:22px"></i><span>혁신 고객</span></div>
        <div class="bar" style="flex:1"><strong>13.5%</strong><i style="height:70px"></i><span>얼리어답터</span></div>
        <div class="gap">데스밸리<br>⚠</div>
        <div class="bar" style="flex:1"><strong>34%</strong><i style="height:150px"></i><span>초기 다수</span></div>
      </div>`;
    default: return '';
  }
}

function buildPart(p) {
  const total = p.principles.length + 2;
  const series = `창업가의 22가지 원칙 ${NUM[p.part]}`;
  const range = `원칙 ${pad(p.principles[0].no)} – ${pad(p.principles[p.principles.length - 1].no)}`;
  const cards = [];

  cards.push(`<section class="card cover">
  <div class="top"><span class="brand"><i></i>OZ BizLab</span><span>${series}</span></div>
  <div class="series"><span>PART ${pad(p.part)} · ${p.name}</span></div>
  <h1>${p.cover}</h1>
  <p class="lead">${p.name} · ${range}<br>원칙마다 한 장씩 정리했어요.</p>
  <div class="toc" style="margin-top:56px">${p.principles.map((x) => `<div><span>${pad(x.no)}</span>${x.title.replace(/<br>/g, ' ')}</div>`).join('')}</div>
  <div class="foot"><span>옆으로 넘겨보세요 →</span>${dots(total, 0)}</div>
</section>`);

  p.principles.forEach((x, i) => {
    cards.push(`<section class="card p">
  <div class="top"><span class="brand"><i></i>OZ BizLab</span><span>PART ${pad(p.part)} · ${p.name}</span></div>
  <div class="plabel"><span class="no">${pad(x.no)}</span><span class="lbl">PRINCIPLE</span></div>
  <h2>${x.title}</h2>
  <p class="body">${x.body}</p>
  <div class="vis">${visual(x.vis)}</div>
  <div class="key"><small>핵심</small><span>${x.key}</span></div>
  <p class="ask"><i>Q</i>${x.ask}</p>
  <div class="foot"><span>${pad(i + 2)} / ${pad(total)}</span>${dots(total, i + 1)}</div>
</section>`);
  });

  const next = PARTS.find((q) => q.part === p.part + 1);
  cards.push(`<section class="card last">
  <div class="top"><span class="brand"><i></i>OZ BizLab</span><span>${series}</span></div>
  <h2>${p.part}부 <em>셀프 체크</em></h2>
  <p class="lead2">원칙마다 스스로 던져 볼 질문이에요. 답할 수 있는 것에 체크해 보세요.</p>
  <div class="qs">${p.principles.map((x) => `<div><span>${pad(x.no)}</span><p>${x.ask}</p><i></i></div>`).join('')}</div>
  <div class="next">${next ? `<div><small>다음 편</small>PART ${pad(next.part)} · ${next.name}</div><span>→</span>` : `<div><small>완주</small>22가지 원칙을 모두 살펴봤어요</div><span>✓</span>`}</div>
  <div class="foot"><span>${pad(total)} / ${pad(total)}</span>${dots(total, total - 1)}</div>
</section>`);

  return { total, html: `<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><title>${series} ${p.name}</title><style>${CSS}</style></head><body>\n${cards.join('\n')}\n</body></html>` };
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 1 });
  const only = process.argv[2] ? Number(process.argv[2]) : null;
  for (const p of PARTS) {
    if (only && p.part !== only) continue;
    const dir = path.join(__dirname, `part-${p.part}`);
    fs.mkdirSync(dir, { recursive: true });
    const { total, html } = buildPart(p);
    fs.writeFileSync(path.join(dir, 'cards.html'), html);
    await page.goto('file://' + path.join(dir, 'cards.html'));
    await page.evaluate(() => document.fonts.ready);
    const els = await page.$$('section.card');
    for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: path.join(dir, `card-${pad(i + 1)}.png`) });
    // 넘침 검사: 카드 안 요소가 아래 여백을 침범하는지
    const over = await page.$$eval('section.card', (cs) => cs.map((c, i) => { const f = c.querySelector('.foot').getBoundingClientRect(); const r = c.getBoundingClientRect(); return f.bottom > r.bottom - 60 ? i + 1 : 0; }).filter(Boolean));
    console.log(`part ${p.part}: ${total} cards${over.length ? ' OVERFLOW ' + over : ''}`);
  }
  await browser.close();
})();
