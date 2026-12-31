// 사업계획서 작성 툴 메인 페이지 — 누구나 볼 수 있습니다. 작성은 /bizplan/write/ 에서 승인된 회원만 합니다.
import { BASE, watchAccess } from './common.js';

const START_KEY = 'bizcompass.plan.start';

document.getElementById('bp-start').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target.elements.form.value;
  const idea = event.target.elements.idea.value.trim();
  // 로그인하고 돌아와도 이어 쓸 수 있도록 이 탭에 적어 둡니다. (주소에는 아이디어를 남기지 않습니다)
  try {
    sessionStorage.setItem(START_KEY, JSON.stringify({ form, idea }));
  } catch { /* 저장소를 쓸 수 없으면 양식만 넘깁니다. */ }
  location.href = `${BASE}bizplan/write/?form=${encodeURIComponent(form)}`;
});

watchAccess(({ level }) => {
  const note = document.getElementById('bp-start-note');
  if (level === 'member') note.innerHTML = `<a href="${BASE}bizplan/write/">내 사업계획서 이어서 쓰기</a>`;
  else if (level === 'pending') note.textContent = '운영진 승인을 기다리는 중입니다. 승인되면 바로 작성할 수 있습니다.';
});
