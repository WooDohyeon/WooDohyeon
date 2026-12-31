// 사업계획서 작성 툴 (/bizplan/, /bizplan/write/) 의 양식과 문구
// 항목 구성은 각 사업의 '2026년 공식 양식'을 옮겼습니다. 새 공고에서 양식이 바뀌면 이 파일만 고치면 됩니다.
//
// 칸(field) 종류
//   text  : 한 줄   · short : 몇 줄짜리 요약 · table : 표 (columns, 숫자 칸은 number: true 로 두면 합계를 냅니다)
//   body  : 본문. questions 에 답하면 '답변으로 초안 만들기' 가 ◦ / - 개조식으로 옮겨 줍니다.

// true: 관리자에게만 보입니다. (다른 공간의 링크를 숨기고, 주소로 직접 들어오면 준비 중 안내만 보여 줍니다)
// 모두에게 열 때는 false 로 바꿉니다. 메인은 누구나, 작성은 승인된 회원이 쓰게 됩니다.
export const PLAN_ADMIN_ONLY = true;

const TEAM_COLUMNS = [
  { key: 'role', label: '직위', hint: '공동대표' },
  { key: 'work', label: '담당 업무', hint: 'S/W 개발 총괄' },
  { key: 'skill', label: '보유 역량 (경력 · 학력)', hint: '○○학 학사, 관련 경력 3년' },
  { key: 'state', label: '구성 상태', hint: "완료 / 예정('27.5)" },
];
const SCHEDULE_COLUMNS = [
  { key: 'what', label: '추진 내용', hint: '시제품 제작' },
  { key: 'when', label: '추진 기간', hint: '27.05 ~ 27.07' },
  { key: 'detail', label: '세부 내용', hint: '핵심 기능 3개를 넣은 앱 1개' },
];
const PARTNER_COLUMNS = [
  { key: 'name', label: '파트너명', hint: '○○기업' },
  { key: 'skill', label: '보유 역량', hint: '웹 · 앱 개발' },
  { key: 'how', label: '협업 방안', hint: '결제 기능 개발 용역' },
  { key: 'when', label: '협력 시기', hint: '27.06' },
];
const BUDGET_COLUMNS = [
  { key: 'item', label: '비목', hint: '외주용역비' },
  { key: 'basis', label: '산출 근거', hint: '앱 디자인 외주 (20화면 × 100,000원)' },
  { key: 'amount', label: '정부지원사업비(원)', hint: '2000000', number: true },
];

const table = (key, label, columns, extra = {}) => ({ key, type: 'table', label, columns, ...extra });

const PROBLEM_QUESTIONS = [
  { key: 'who', title: '목표 고객과 문제', ask: '누가, 어떤 상황에서, 어떤 불편을 겪고 있나요?' },
  { key: 'size', title: '문제의 크기', ask: '그 문제가 크다는 것을 보여 주는 숫자나 조사가 있나요? 출처도 함께 적어 주세요.' },
  { key: 'now', title: '기존 해결 방식의 한계', ask: '지금은 어떻게 해결하고 있고, 무엇이 부족한가요?' },
  { key: 'why', title: '개발 필요성', ask: '왜 지금, 이 아이템으로 풀어야 하나요?' },
];
const SOLUTION_QUESTIONS = [
  { key: 'what', title: '제품 · 서비스 개요', ask: '무엇을 만드나요? 핵심 기능은 무엇인가요?' },
  { key: 'done', title: '현재까지 준비한 것', ask: '지금까지 직접 만들거나 확인한 것은 무엇인가요? (없으면 비워 두세요)' },
  { key: 'plan', title: '개발 · 구체화 계획', ask: '사업 기간 안에 무엇을, 어떤 순서로 완성하나요?' },
  { key: 'edge', title: '차별성과 경쟁력', ask: '비슷한 제품 · 서비스와 무엇이 다른가요?' },
];
const SCALE_QUESTIONS = [
  { key: 'rival', title: '경쟁사 분석', ask: '경쟁사는 어디이고, 각각 무엇을 잘하고 무엇을 못하나요?' },
  { key: 'enter', title: '목표 시장 진입 전략', ask: '첫 고객 100명을 어디서, 어떻게 만나나요?' },
  { key: 'model', title: '비즈니스 모델', ask: '누구에게 무엇을 얼마에 파나요?' },
  { key: 'fund', title: '투자 유치 전략', ask: '사업을 키우는 데 필요한 돈을 언제, 어떻게 마련하나요?' },
  { key: 'value', title: '사회적 가치 도입 계획', ask: '환경 · 사회 · 투명 경영 가운데 실천할 것은 무엇인가요?' },
];
const TEAM_QUESTIONS = [
  { key: 'ceo', title: '대표자 역량', ask: '이 아이템과 관련된 대표자의 경험 · 기술 · 교육 · 수상은 무엇인가요?' },
  { key: 'member', title: '팀원 역량', ask: '팀원은 무엇을 맡고, 어떤 경험이 있나요?' },
  { key: 'hire', title: '채용 · 보완 계획', ask: '부족한 역량은 언제, 어떻게 채우나요?' },
];

const OVERVIEW = {
  id: 'overview',
  title: '창업 아이템 개요(요약)',
  heading: '□ 창업 아이템 개요(요약)',
  guide: ['본문을 다 쓴 뒤 마지막에 채우면 쉽습니다.', '심사하는 사람이 가장 먼저 읽는 부분입니다. 항목마다 핵심 2 ~ 3문장만 남기세요.'],
  fields: [
    { key: 'name', type: 'text', label: '명칭', hint: '제품 · 서비스 이름' },
    { key: 'category', type: 'text', label: '범주', hint: '예: 매장 관리 앱' },
    { key: 'summary', type: 'short', label: '아이템 개요', hint: '사용 용도 · 가격, 핵심 기능, 고객이 얻는 혜택', idea: true },
    { key: 'problem', type: 'short', label: '문제 인식 (Problem)', hint: '시장 현황과 문제점, 아이템이 필요한 이유' },
    { key: 'solution', type: 'short', label: '실현 가능성 (Solution)', hint: '사업 기간 안의 개발 계획, 차별성' },
    { key: 'scale', type: 'short', label: '성장전략 (Scale-up)', hint: '경쟁사, 시장 진입, 수익 모델, 투자 유치' },
    { key: 'team', type: 'short', label: '팀 구성 (Team)', hint: '대표자 · 팀원 · 협력 기관의 역량' },
  ],
};

const problem = {
  id: 'problem',
  title: '문제 인식 (Problem)',
  heading: '1. 문제 인식 (Problem)_창업 아이템의 필요성',
  guide: ['국내 · 외 시장 현황과 문제점을 제시하고, 문제를 풀기 위해 이 아이템이 필요한 이유를 씁니다.', '숫자를 쓸 때는 출처를 함께 적습니다.'],
  fields: [{ key: 'body', type: 'body', label: '본문', questions: PROBLEM_QUESTIONS }],
};
const solution = (budgets, guide) => ({
  id: 'solution',
  title: '실현 가능성 (Solution)',
  heading: '2. 실현 가능성 (Solution)_창업 아이템의 개발 계획',
  guide: ['아이디어를 제품 · 서비스로 만드는 계획과 차별성, 경쟁력 확보 전략을 씁니다.', '이미 만든 것과 앞으로 만들 것을 나눠 쓰세요.', ...guide],
  fields: [
    { key: 'body', type: 'body', label: '본문', questions: SOLUTION_QUESTIONS },
    table('schedule', '사업추진 일정(협약기간 내)', SCHEDULE_COLUMNS),
    ...budgets,
  ],
});
const scale = {
  id: 'scale',
  title: '성장전략 (Scale-up)',
  heading: '3. 성장전략 (Scale-up)_사업화 추진 전략',
  guide: ['경쟁사 분석, 목표 시장 진입 전략, 수익 모델, 투자 유치 전략을 씁니다.', '전체 로드맵과 중장기 사회적 가치 도입 계획도 들어갑니다.'],
  fields: [
    { key: 'body', type: 'body', label: '본문', questions: SCALE_QUESTIONS },
    table('roadmap', '사업추진 일정(전체 사업단계)', SCHEDULE_COLUMNS),
  ],
};
const team = {
  id: 'team',
  title: '팀 구성 (Team)',
  heading: '4. 팀 구성 (Team)_대표자 및 팀원 구성 계획',
  guide: ['이 팀이 이 사업을 해낼 수 있는 이유를 경험과 성과로 보여 줍니다.', '이름 · 성별 · 생년월일 · 학교명 · 직장명은 쓰지 않습니다. 전공, 직무, 경력 기간만 적으세요.'],
  fields: [
    { key: 'body', type: 'body', label: '본문', questions: TEAM_QUESTIONS },
    table('members', '팀 구성(안)', TEAM_COLUMNS),
    table('partners', '협력 기관 현황 및 협업 방안', PARTNER_COLUMNS, { optional: true }),
  ],
};

const modooQuestion = (id, no, title, sub, guide, questions, tables = []) => ({
  id,
  title: `Q${no}. ${title}`,
  heading: `Q${no}. ${title} (${sub})`,
  guide,
  fields: [{ key: 'body', type: 'body', label: '본문', min: 1000, questions }, ...tables],
});

export const PLAN_FORMS = [
  {
    id: 'pre',
    name: '예비창업패키지',
    year: 2026,
    target: '사업자등록 전인 예비창업자',
    limit: '10쪽 이내',
    pages: 10,
    docTitle: '예비창업패키지 예비창업자 사업계획서',
    sections: [
      {
        id: 'general',
        title: '일반현황',
        heading: '□ 일반현황',
        guide: ['아이템명은 “어떤 기술로, 누구에게, 무엇을 주는 제품”인지 한 줄로 드러나게 씁니다.', '산출물은 협약기간 안에 완성할 것의 형태와 수량을 적습니다.'],
        fields: [
          { key: 'item', type: 'text', label: '창업아이템명', hint: '○○ 기술이 적용된 ○○ 기능의 ○○ 서비스' },
          { key: 'output', type: 'text', label: '산출물 (협약기간 내 목표)', hint: '모바일 앱 1개, 관리자 웹 1개' },
          { key: 'job', type: 'text', label: '직업 (직장명 기재 불가)', hint: '일반인' },
          { key: 'company', type: 'text', label: '기업(예정)명', hint: '정하지 않았다면 비워 두세요', optional: true },
          table('members', '(예비)창업팀 구성 현황 (대표자 본인 제외)', TEAM_COLUMNS, { optional: true }),
        ],
      },
      OVERVIEW,
      problem,
      solution([
        table('budget1', '1단계 정부지원사업비 집행계획', BUDGET_COLUMNS, { target: 20000000 }),
        table('budget2', '2단계 정부지원사업비 집행계획', BUDGET_COLUMNS, { target: 20000000 }),
      ], ['정부지원사업비는 1단계와 2단계를 각각 2,000만 원 내외로 나눠 씁니다.']),
      scale,
      team,
    ],
  },
  {
    id: 'early',
    name: '초기창업패키지 (일반형)',
    year: 2026,
    target: '창업 3년 이내 기업',
    limit: '15쪽 내외',
    pages: 15,
    docTitle: '초기창업패키지 창업기업 사업계획서',
    sections: [
      {
        id: 'general',
        title: '일반현황',
        heading: '□ 일반현황',
        guide: ['기업명과 소재지는 사업자등록증과 똑같이 적습니다.', '사업자등록번호와 지방우대 지역 해당 여부는 여기에 저장하지 않습니다. 제출할 양식에 직접 적어 주세요.'],
        fields: [
          { key: 'company', type: 'text', label: '기업명', hint: '사업자등록증의 상호' },
          { key: 'opened', type: 'text', label: '개업연월일', hint: '26.03.02' },
          { key: 'bizType', type: 'text', label: '사업자 구분', hint: '개인사업자 / 법인사업자' },
          { key: 'ceoType', type: 'text', label: '대표자 유형', hint: '단독 / 공동 / 각자대표' },
          { key: 'place', type: 'text', label: '사업자 소재지 (본점)', hint: '○○도 ○○시' },
          { key: 'item', type: 'text', label: '창업아이템명', hint: '○○ 기술이 적용된 ○○ 기능의 ○○ 서비스' },
          { key: 'output', type: 'text', label: '산출물 (협약기간 내 목표)', hint: '모바일 앱 1개, 관리자 웹 1개' },
          { key: 'field', type: 'text', label: '지원 분야 (택 1)', hint: '제조 / 지식서비스' },
          { key: 'tech', type: 'text', label: '전문기술분야 (택 1)', hint: '정보 · 통신, 공예 · 디자인 등' },
          table('members', '팀 구성 현황 (대표자 본인 제외)', TEAM_COLUMNS, { optional: true }),
        ],
      },
      OVERVIEW,
      problem,
      solution([
        table('budget', '사업비 집행 계획', [
          BUDGET_COLUMNS[0],
          { key: 'basis', label: '집행 계획', hint: '앱 디자인 외주 (20화면 × 100,000원)' },
          { key: 'amount', label: '정부지원사업비(원)', hint: '2000000', number: true },
          { key: 'cash', label: '자기부담 현금(원)', hint: '0', number: true },
          { key: 'kind', label: '자기부담 현물(원)', hint: '0', number: true },
        ], { max: 100000000 }),
      ], ['정부지원사업비는 최대 1억 원입니다. 자기부담 비율은 사업장 소재지에 따라 다르니 공고에서 확인하세요.']),
      scale,
      team,
    ],
  },
  {
    id: 'modoo',
    name: '모두의 창업 2차 일반트랙 1R',
    year: 2026,
    target: '1라운드 진출자',
    limit: '본문 8쪽 이내',
    pages: 8,
    docTitle: '2026년 2차 모두의 창업 프로젝트 1R 사업계획서',
    sections: [
      {
        id: 'general',
        title: '기본 정보',
        heading: '기본 정보',
        guide: ['이름은 여기에 저장하지 않습니다. 제출할 양식에 직접 적어 주세요.'],
        fields: [
          { key: 'mentor', type: 'text', label: '멘토기관', hint: '배정받은 멘토기관' },
          { key: 'nick', type: 'text', label: '닉네임', hint: '플랫폼에서 쓰는 닉네임' },
        ],
      },
      modooQuestion('problem', 1, '문제 인식', 'problem', ['누가 어떤 문제를 겪고, 왜 해결해야 하는지가 드러나게 씁니다.', '1라운드를 하며 고객이나 문제가 달라졌다면 지금 기준으로 쓰세요.'], [
        { key: 'start', title: '착안 계기와 해결할 문제', ask: '이 아이디어를 떠올린 계기와 풀고 싶은 문제는 무엇인가요?', idea: true },
        { key: 'who', title: '목표 고객과 문제의 크기', ask: '누가 이 문제를 겪고, 얼마나 크고 급한가요? 통계 · 조사 · 인터뷰와 출처를 적어 주세요.' },
        { key: 'market', title: '목표 시장과 기존 방식의 한계', ask: '시장은 얼마나 크고, 지금 쓰는 해결 방법은 무엇이 부족한가요?' },
      ]),
      modooQuestion('solution', 2, '실현 가능성', 'solution', ['아이디어의 장점만 쓰지 말고, 실제로 만들 수 있다는 것을 보여 줍니다.', '끝낸 일과 앞으로 할 일을 나눠 쓰세요.'], [
        { key: 'what', title: '핵심 기능과 해결 방식', ask: '핵심 기능은 무엇이고, 문제를 어떻게 해결하나요?' },
        { key: 'how', title: '개발 방법과 준비 정도', ask: '어떻게 만드나요? 끝낸 것과 앞으로 할 것은 무엇인가요?' },
        { key: 'edge', title: '차별성과 팀의 역량', ask: '경쟁 제품과 무엇이 다르고, 왜 이 팀이 할 수 있나요?' },
      ]),
      modooQuestion('scale', 3, '성장전략', 'scale-up', ['어떤 고객에게 어떻게 들어가 돈을 버는지 구체적으로 씁니다.', '금액을 쓸 때는 산출 근거를 함께 적습니다.'], [
        { key: 'model', title: '수익 구조와 시장 진입 전략', ask: '누구에게, 무엇을, 얼마에 파나요? 첫 고객은 어떻게 만나나요?' },
        { key: 'step', title: '단계별 목표', ask: '단계마다 이루려는 목표는 무엇인가요? (일정은 아래 표에 적어도 됩니다)' },
        { key: 'money', title: '자금 조달 계획', ask: '돈이 얼마나 필요하고, 어떻게 마련하나요?' },
      ], [table('schedule', '사업화 단계별 추진 일정', SCHEDULE_COLUMNS), table('budget', '필요 자금과 사용 계획', [BUDGET_COLUMNS[0], BUDGET_COLUMNS[1], { key: 'amount', label: '금액(원)', hint: '2000000', number: true }])]),
      modooQuestion('development', 4, '향후 발전방안', 'development', ['지금의 아이템을 중장기로 어떻게 키울지 씁니다.'], [
        { key: 'goal', title: '중장기 발전 방향과 목표', ask: '3년 뒤 어떤 사업이 되어 있나요?' },
        { key: 'upgrade', title: '제품 · 서비스 고도화 계획', ask: '기능과 제공 방식을 어떻게 넓혀 가나요?' },
        { key: 'expand', title: '고객 · 시장 확대 방향', ask: '다음으로 넓혀 갈 고객이나 시장은 어디인가요?' },
        { key: 'need', title: '필요한 자원과 확보 방향', ask: '더 필요한 기술 · 인력 · 협력 기관은 무엇이고, 어떻게 확보하나요?' },
      ]),
    ],
  },
];

export const planForm = (id) => PLAN_FORMS.find((form) => form.id === id);

// ── 메인 페이지 문구 ────────────────────────────────────────────
// 예시는 모두 지어낸 것입니다.
export const PLAN_SAMPLE = {
  idea: '1인 카페 사장님이 원두가 떨어지기 전에 알림을 받는 재고 앱',
  person: { name: '한도윤', job: '예비창업자 · 카페 바리스타 6년', story: '바쁜 날마다 원두가 떨어지는 일을 겪고 창업을 준비합니다.' },
  // key 는 예비창업패키지 양식의 질문입니다. AI 요청문 예시도 이 답변으로 만듭니다.
  answers: [
    { key: 'problem.body.who', ask: '누가, 어떤 상황에서, 어떤 불편을 겪고 있나요?', answer: '혼자 카페를 운영하는 사장님. 주문이 몰리면 재고를 못 세서 원두가 갑자기 떨어진다.' },
    { key: 'problem.body.now', ask: '지금은 어떻게 해결하고 있고, 무엇이 부족한가요?', answer: '종이에 적거나 눈대중으로 확인한다. 바쁜 날일수록 빼먹는다.' },
  ],
  body: [
    { title: '목표 고객과 문제', lines: ['혼자 카페를 운영하는 사장님.', '주문이 몰리면 재고를 못 세서 원두가 갑자기 떨어진다.'] },
    { title: '기존 해결 방식의 한계', lines: ['종이에 적거나 눈대중으로 확인한다.', '바쁜 날일수록 빼먹는다.'] },
  ],
};

// 첫 화면 아래 양식 예시 (모두 가상의 내용)
export const PLAN_EXAMPLES = [
  {
    tab: '1인 카페 재고 알림 앱', item: '1인 카페용 원두 · 부자재 재고 알림 앱', output: '사장님용 모바일 앱, 발주 관리 웹', job: '예비창업자(전 카페 바리스타)', company: '원두체크(예정)',
    category: 'IT/소프트웨어(매장 관리)', summary: '혼자 카페를 운영하는 사장님이 판매 기록만 입력하면 남은 원두와 부자재를 계산해, 떨어지기 전에 발주 시점을 알려 주는 재고 관리 앱임.',
  },
  {
    tab: '동네 반찬가게 예약 서비스', item: '동네 반찬가게 당일 반찬 예약 · 픽업 서비스', output: '주문용 모바일 웹, 가게용 예약 관리 화면', job: '예비창업자(전 식품 유통 MD)', company: '오늘반찬(예정)',
    category: 'IT/소프트웨어(지역 상거래)', summary: '퇴근이 늦은 직장인이 동네 반찬가게의 당일 메뉴를 미리 예약하고 정해진 시간에 찾아가는 서비스임. 가게는 예약 수량을 보고 만들 양을 정할 수 있음.',
  },
  {
    tab: '어르신 병원 동행 매칭', item: '어르신 병원 동행 매니저 매칭 플랫폼', output: '보호자용 모바일 앱, 매니저용 일정 관리 앱', job: '예비창업자(전 병원 원무과 직원)', company: '함께가요(예정)',
    category: 'IT/소프트웨어(돌봄)', summary: '떨어져 사는 자녀가 부모님의 진료 일정에 맞춰 동행 매니저를 예약하고, 접수부터 귀가까지의 진행 상황과 진료 메모를 앱으로 받아 보는 플랫폼임.',
  },
];

export const PLAN_STEPS = [
  { title: '아이디어 한 줄 적기', text: '지원할 사업을 고르고 아이디어를 한 줄 적으면 양식의 항목이 그대로 열립니다.' },
  { title: '질문에 답하기', text: '항목마다 준비된 질문에 짧게 답합니다. 모르는 것은 비워 두어도 됩니다.' },
  { title: '초안으로 정리하기', text: '버튼을 누르면 내가 답한 말을 그대로 살려 개조식 본문으로 정리합니다.' },
  { title: '점검하고 파일로 받기', text: '빈 항목 · 개인정보 · 분량을 확인한 뒤 PDF나 Word 파일로 받습니다.' },
];

export const PLAN_AI_STEPS = [
  { title: '요청문을 복사합니다', text: '항목마다 있는 ‘AI 요청문 복사’를 누르면 작성 요령과 내 답변이 함께 담깁니다.' },
  { title: '쓰던 AI에 붙여 넣습니다', text: 'Claude, ChatGPT, Gemini 등 평소 쓰는 AI면 됩니다.' },
  { title: '받은 글을 다시 가져옵니다', text: '본문 칸에 붙여 넣고, 숫자와 사실이 맞는지 확인하며 고칩니다.' },
];

export const PLAN_FAQ = [
  { q: '누가 쓸 수 있나요?', a: '운영진이 승인한 회원이면 수강생과 수료생 모두 쓸 수 있습니다. 이 소개 페이지는 로그인하지 않아도 볼 수 있습니다.' },
  { q: '받은 파일을 그대로 제출해도 되나요?', a: '공식 양식과 같은 항목 순서로 정리한 초안입니다. 제출할 때는 공고에 첨부된 양식 파일에 옮겨 담고, 그해 공고에서 바뀐 항목이 없는지 확인해 주세요.' },
  { q: 'AI가 대신 써 주나요?', a: '툴 안에서 AI가 직접 쓰지는 않습니다. 대신 내 답변과 작성 요령을 담은 요청문을 만들어 드리니, 쓰던 AI에 붙여 넣어 활용하세요.' },
  { q: '쓴 내용은 누가 볼 수 있나요?', a: '작성한 본인만 볼 수 있습니다. 회원 계정에 저장되며, 서버에 저장하지 못한 동안에는 쓰던 브라우저에 보관합니다.' },
];
