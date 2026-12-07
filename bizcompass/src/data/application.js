// 프로젝트 신청서 — 지금은 수익화 프로젝트에만 씁니다.
// 글자 수 기준은 화면(src/pages/apply.js)과 데이터베이스 규칙(firebase/database.rules.example.json)이 함께 따릅니다.
export const APPLICATION = {
  program: 'monetization-camp', // 신청서를 저장하는 자리: applications/{program}/{회원 uid}
  title: '수익화 프로젝트',
  motivation: { min: 50, max: 500 },
  plan: { min: 100, max: 1000 },
  // 창업지원금 사용 예정: 금액 합계는 total 을 넘을 수 없습니다.
  budget: { total: 1000000, rows: 3, maxRows: 10, reasonMax: 200 },
};
