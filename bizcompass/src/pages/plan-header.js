// 사업계획서 작성 공간의 헤더: 펼친 메뉴를 바깥 클릭 · Esc · 메뉴 선택으로 닫습니다.
const drops = [...document.querySelectorAll('.bp-header details')];

document.addEventListener('click', ({ target }) => {
  drops.forEach((drop) => {
    if (drop.open && (!drop.contains(target) || target.closest('a'))) drop.open = false;
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  drops.filter((drop) => drop.open).forEach((drop) => {
    drop.open = false;
    drop.querySelector('summary').focus();
  });
});
