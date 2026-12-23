// 프로젝트 신청서 — 지금은 수익화 프로젝트에만 씁니다.
// 글자 수 기준은 화면(src/pages/apply.js)과 데이터베이스 규칙(firebase/database.rules.example.json)이 함께 따릅니다.
// 사업자등록증 제출을 옮겨 적는 구글 시트 탭 (수익화 프로젝트 시트의 '사업자등록증' 탭). gid 는 주소 끝의 gid= 숫자입니다.
export const LICENSE_SHEET = { spreadsheetId: '1RspBfZnif6qZ6GSlC6XUo7vDPPn1WMACb8ac60F4iyU', tab: '사업자등록증', gid: 1425006856 };

export const APPLICATION = {
  program: 'monetization-camp', // 신청서를 저장하는 자리: applications/{program}/{회원 uid}
  title: '수익화 프로젝트',
  // 모집 마감: true 면 신청서를 받지 않습니다. 상세페이지와 신청서 화면에 들어갈 수 없고(프로그램 목록으로 돌려보냅니다), 그리로 가는 버튼도 사라집니다.
  // 다시 모집할 때는 false 로 바꾸고, src/data/bizcare.js 의 수익화 프로젝트 status 를 '모집 중' 으로, 데이터베이스 규칙의 마감 조건도 함께 풀어 주세요.
  closed: true,
  // 신청서를 옮겨 적는 구글 시트. 기수가 바뀌면 tab(탭 이름)과 gid(주소 끝의 gid= 숫자)를 새 탭으로 바꿉니다.
  sheet: { spreadsheetId: '1RspBfZnif6qZ6GSlC6XUo7vDPPn1WMACb8ac60F4iyU', tab: '1기(창업가 4,5기)', gid: 0 },
  motivation: { min: 50, max: 500 },
  plan: { min: 100, max: 1000 },
  // AI 툴 사용 · 마케팅비 지원금 사용 예정: 금액 합계는 total 을 넘을 수 없습니다.
  budget: {
    // 보관 중: false 면 신청서에 사용 예정 표가 보이지 않고 저장하지도 않습니다. 다시 쓰려면 true 로 바꾸면 됩니다.
    enabled: false,
    total: 500000,
    reasonMax: 200,
    // 비목 > 세목. 신청자는 쓸 세목에만 금액과 상세 근거를 적습니다. (데이터베이스 규칙상 최대 10줄)
    items: [
      ['소프트웨어 이용비', 'AI 툴 구독료(GPT, Claude 등)'],
      ['소프트웨어 이용비', 'SaaS 이용료(캔바, 피그마 / AWS 서버비 등)'],
      ['소프트웨어 이용비', 'API 이용료'],
      ['광고선전비', '온라인 마케팅 비용(메타광고, 당근 등)'],
      ['광고선전비', '실물 홍보물품(배너, 전단지 등) 제작비'],
      ['광고선전비', '인플루언서/체험단 비용'],
      ['재료비', '제품 개발비용(하드웨어)'],
      ['지급 수수료', '지식재산권 취득비'],
      ['지급 수수료', '세무 자문료'],
    ],
  },
};
