// 메인 페이지에도 로드맵이 있어, 사업 카드를 누르면 같은 상세 모달이 열립니다.
import './roadmap.js';
import { BASE } from './common.js';
import { loadInsights } from '../lib/insights.js';
import { cardnewsLink, articleItem } from '../render/insights.js';

// 인사이트: 최신 카드뉴스 3편과 아티클 1편을 보여 줍니다.
const section = document.getElementById('home-insights');
if (section) {
  loadInsights(BASE).then(({ cardnews, articles }) => {
    if (!cardnews.length && !articles.length) return; // 올라온 글이 없으면 섹션을 숨긴 채 둡니다.
    const cards = document.getElementById('home-cardnews');
    const list = document.getElementById('home-articles');
    cards.innerHTML = cardnews.slice(0, 3).map((post) => cardnewsLink(post, BASE)).join('');
    cards.hidden = cardnews.length === 0;
    list.innerHTML = articles.slice(0, 1).map((post) => articleItem(post, BASE)).join('');
    list.hidden = articles.length === 0;
    section.hidden = false;
  });
}

// ── 첫 화면 배너 ──
// 몇 초마다 다음 배너로 넘어갑니다. 화살표 · 점으로 직접 넘길 수 있고, 마우스를 올리거나 '멈춤'을 누르면 멈춥니다.
// 움직임을 줄이도록 설정한 기기에서는 자동으로 넘기지 않습니다.
const slider = document.getElementById('hero-slider');
const sliderNav = slider?.querySelector('[data-slider-nav]');
if (sliderNav) {
  const slides = [...slider.querySelectorAll('[data-slide]')];
  const dots = [...sliderNav.querySelectorAll('[data-slide-to]')];
  const pause = sliderNav.querySelector('[data-slide-pause]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = 0;
  let stopped = still; // '멈춤'을 눌렀거나 움직임 줄이기 설정
  let held = false; // 마우스를 올렸거나 안쪽을 조작하는 중

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, order) => {
      slide.classList.toggle('is-active', order === current);
      slide.inert = order !== current;
    });
    dots.forEach((dot, order) => {
      if (order === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }
  function schedule() {
    clearTimeout(timer);
    if (stopped || held || document.hidden) return;
    timer = setTimeout(() => { show(current + 1); schedule(); }, Number(sliderNav.dataset.seconds) * 1000);
  }
  function setStopped(value) {
    stopped = value;
    pause.setAttribute('aria-pressed', String(stopped));
    pause.textContent = stopped ? '재생' : '멈춤';
    schedule();
  }

  sliderNav.addEventListener('click', (event) => {
    const step = event.target.closest('[data-slide-step]');
    const dot = event.target.closest('[data-slide-to]');
    if (step) show(current + Number(step.dataset.slideStep));
    else if (dot) show(Number(dot.dataset.slideTo));
    else if (event.target.closest('[data-slide-pause]')) return setStopped(!stopped);
    else return undefined;
    return schedule();
  });
  const hold = (value) => () => { held = value; schedule(); };
  slider.addEventListener('mouseenter', hold(true));
  slider.addEventListener('mouseleave', hold(false));
  slider.addEventListener('focusin', hold(true));
  slider.addEventListener('focusout', hold(false));
  document.addEventListener('visibilitychange', schedule);

  sliderNav.hidden = false;
  show(0);
  setStopped(still);
}
