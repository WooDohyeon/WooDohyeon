// 수익화 프로젝트 상세페이지 — 커리큘럼의 주차 탭
import './common.js';

const tabs = [...document.querySelectorAll('.mz-week-tab')];
const panels = [...document.querySelectorAll('.mz-week')];

function show(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  panels.forEach((panel, i) => { panel.hidden = i !== index; });
}

if (tabs.length) {
  // 스크립트가 켜져 있을 때만 한 주차씩 보여 줍니다.
  document.querySelector('.mz-curriculum').classList.add('is-tabbed');
  show(0);
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + tabs.length) % tabs.length;
      show(next);
      tabs[next].focus();
    });
  });
}
