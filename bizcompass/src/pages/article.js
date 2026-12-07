// 인사이트 아티클 한 편
import { BASE, watchAccess, gateBox } from './common.js';
import { loadArticle, loadInsights, fileSrc } from '../lib/insights.js';
import { renderArticle, readMinutes } from '../lib/articles.js';
import { esc, icon } from '../render/util.js';

const id = new URLSearchParams(location.search).get('id') || '';
const $ = (name) => document.getElementById(name);
const backLink = `<p><a class="btn" href="${BASE}insights/#articles">${icon('back', 18)} 아티클 목록으로</a></p>`;

function show(post) {
  document.title = `${post.title} | OZ BizLab`;
  $('article-meta').innerHTML = `${post.category ? `<span class="tag tag--second">${esc(post.category)}</span>` : ''}<span>${[post.date, post.author, `읽는 시간 ${readMinutes(post.body)}분`].filter(Boolean).map(esc).join(' · ')}</span>`;
  $('article-title').textContent = post.title;
  $('article-summary').textContent = post.summary || '';
  if (post.cover) {
    $('article-cover').innerHTML = `<img src="${esc(fileSrc(post, post.cover, BASE))}" alt="" />`;
    $('article-cover').hidden = false;
  }
  $('article-body').innerHTML = renderArticle(post.body, (file) => fileSrc(post, file, BASE));
}

// ── 비회원 · 승인 대기: 본문의 40% 지점까지 읽으면 그 아래를 흐리게 가리고 로그인을 안내합니다. ──
const READ_LIMIT = 0.4;
let level = null;
let shown = false;
let locked = false;

function updateLock() {
  const body = $('article-body');
  if (!shown || level === null) return;
  if (level === 'member') {
    if (!locked) return;
    locked = false;
    body.classList.remove('is-locked');
    body.style.maxHeight = '';
    document.getElementById('article-gate')?.remove();
    return;
  }
  if (locked) return;
  const rect = body.getBoundingClientRect();
  const limit = rect.height * READ_LIMIT;
  // 40% 지점이 화면 아래쪽 끝에 닿으면 가립니다. 한 번 가려지면 다시 올라가도 그대로 둡니다.
  if (rect.top + limit > innerHeight) return;
  locked = true;
  body.style.maxHeight = `${Math.round(limit)}px`;
  body.classList.add('is-locked');
  const gate = document.createElement('div');
  gate.id = 'article-gate';
  gate.className = 'article-gate';
  gate.innerHTML = gateBox(level, { title: '이어지는 내용은 로그인 후 볼 수 있어요', text: '로그인하면 아티클 전체를 읽을 수 있습니다.' });
  body.after(gate);
}
addEventListener('scroll', updateLock, { passive: true });
addEventListener('resize', updateLock);
watchAccess((access) => {
  level = access.level;
  updateLock();
});

async function showOthers() {
  const { articles } = await loadInsights(BASE);
  const others = articles.filter((item) => item.id !== id).slice(0, 2);
  if (!others.length) return;
  $('article-more').innerHTML = `<h2>다른 아티클</h2>${others.map((item) => `<a href="${BASE}insights/post/?id=${encodeURIComponent(item.id)}"><small>${esc([item.category, item.date].filter(Boolean).join(' · '))}</small><strong>${esc(item.title)}</strong></a>`).join('')}`;
  $('article-more').hidden = false;
}

loadArticle(id, BASE).then((post) => {
  if (!post) {
    $('article-title').textContent = '글을 찾을 수 없어요';
    $('article-summary').textContent = '삭제되었거나 주소가 바뀌었을 수 있습니다.';
    $('article-body').innerHTML = backLink;
    return;
  }
  show(post);
  shown = true;
  // 이미지가 늦게 뜨면 본문 길이가 달라지므로, 다 뜬 뒤에도 한 번 더 확인합니다.
  updateLock();
  addEventListener('load', updateLock);
  showOthers();
}).catch((error) => {
  console.error(error);
  $('article-title').textContent = '글을 불러오지 못했어요';
  $('article-summary').textContent = '잠시 후 새로고침해 주세요.';
  $('article-body').innerHTML = backLink;
});
