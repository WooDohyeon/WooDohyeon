// 2027년 주요 정부지원사업 목록 (정부지원사업 로드맵 화면).
// 공고 예정 달별로 묶어 보여 주고, 사업을 누르면 detail 의 내용으로 상세 모달이 열립니다.
//   eligibility : 목록에 보이는 한 줄 지원 대상
//   month       : 공고 예정 달 (1 ~ 12). null 이면 '일정 미정' 묶음에 들어갑니다.
//   note        : 달 옆에 덧붙일 말 (예: '2 ~ 3월'). 없어도 됩니다.
//   budget      : 목록에 보이는 공고예산
//   tags        : 분류 탭 (ROADMAP_FILTERS 의 id)
//   detail.summary / period(신청 시기) / scale(규모) / conditions(자격 조건)
//   detail.links : 원문 링크 버튼. 여러 개를 넣으면 버튼이 각각 생깁니다. [{ label, url }]
// 내용은 「2027 중앙부처 및 지방정부 창업지원사업 통합공고」(2026.12.30) 기준입니다. (LIPS 만 2026년 공고 기준)
// 통합공고는 한 해 동안 진행될 사업을 미리 안내하는 공고라, 사업별 세부 공고가 나오면 이 파일의 일정 · 자격 · 링크를 그 내용으로 고쳐 주세요.
export const ROADMAP_YEAR = 2027;

// 분류 탭. 순서대로 보이고, 해당하는 사업이 없는 탭은 나오지 않습니다.
export const ROADMAP_FILTERS = [
  { id: 'pre', label: '예비창업자' },
  { id: 'early', label: '창업 3년 이내' },
  { id: 'growth', label: '창업 3년 초과' },
  { id: 'restart', label: '재창업' },
  { id: 'youth', label: '청년' },
];

export const ROADMAP_PROGRAMS = [
  {
    "id": "early-startup",
    "title": "초기창업패키지",
    "eligibility": "창업 후 3년 이내",
    "month": 1,
    "budget": "공고예산 469.2억 원",
    "tags": [
      "early"
    ],
    "detail": {
      "summary": "유망한 창업 아이템과 기술을 보유한 업력 3년 이내 초기기업에 사업화 자금과 프로그램을 지원해 시장 진입과 성장을 돕는 사업입니다. 2027년에도 모두의 창업과 별개 사업으로 유지됩니다.",
      "period": [
        "2027년 1월 공고 예정"
      ],
      "scale": [
        "공고예산 469.2억 원",
        "사업화 자금",
        "시장 진입, 투자유치 등 창업 프로그램"
      ],
      "conditions": [
        "업력 3년 이내 창업기업",
        "일반 · 딥테크 · 투자연계 트랙 구분을 없애고 520개사로 조정하는 방안이 보도되었습니다. 세부 공고에서 확인해 주세요.",
        "전문기관: 창업진흥원(초기도약실)"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "startup-leap",
    "title": "창업도약패키지",
    "eligibility": "창업 3년 초과 ~ 7년 이내",
    "month": 1,
    "budget": "공고예산 585억 원",
    "tags": [
      "growth"
    ],
    "detail": {
      "summary": "도약기 창업기업의 성장과 도약을 지원하는 사업입니다. 2027년 통합공고에서는 '단계별 창업기업 성장 지원' 분류의 대표 사업으로 안내되었습니다.",
      "period": [
        "2027년 1월 공고 예정"
      ],
      "scale": [
        "공고예산 585억 원",
        "사업화 자금과 창업 프로그램 (세부 내용은 공고문 참조)"
      ],
      "conditions": [
        "창업 후 3년 초과 7년 이내 기업 (2026년 공고 기준)",
        "신산업 분야는 업력 10년 이내까지 인정하는 사업이 많습니다. 세부 공고에서 확인해 주세요."
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "restart",
    "title": "재도전성공패키지",
    "eligibility": "재창업 7년 이내",
    "month": 1,
    "budget": "공고예산 469억 원",
    "tags": [
      "restart"
    ],
    "detail": {
      "summary": "검증된 재창업자의 성장을 위해 마케팅 전략, 기술 고도화, 글로벌 진출, 투자유치 등 기업 성장 프로그램을 제공하는 사업입니다.",
      "period": [
        "2027년 1월 공고 예정"
      ],
      "scale": [
        "공고예산 469억 원",
        "사업화 자금, 마케팅, 기술 고도화, 투자유치"
      ],
      "conditions": [
        "7년 이내 재창업자",
        "전문기관: 중소벤처기업진흥공단"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "dips",
    "title": "초격차 스타트업 프로젝트(DIPS)",
    "eligibility": "딥테크 · 창업 10년 이내",
    "month": 1,
    "budget": "공고예산 1,563.2억 원",
    "tags": [
      "growth"
    ],
    "detail": {
      "summary": "전략 신산업 분야의 딥테크 창업기업을 육성하는 초격차 스타트업 프로젝트입니다. 2027년 중앙부처 사업 가운데 공고예산이 세 번째로 큽니다.",
      "period": [
        "2027년 1월 공고 예정"
      ],
      "scale": [
        "공고예산 1,563.2억 원",
        "사업화 자금 + 기술개발(R&D)",
        "투자유치 등 창업 프로그램"
      ],
      "conditions": [
        "업력 10년 이내 창업기업 (전략 신산업 분야 딥테크)",
        "전문기관: 창업진흥원(딥테크전략실)"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "tips",
    "title": "팁스(TIPS)",
    "eligibility": "팁스 R&D 선정 기업",
    "month": 1,
    "budget": "공고예산 732억 원 · R&D 1,390.6억 원",
    "tags": [
      "early",
      "growth"
    ],
    "detail": {
      "summary": "팁스 R&D에 선정된 유망 기술 창업기업에 창업사업화와 해외마케팅 자금을 지원하는 사업입니다. 기술개발 자금인 팁스 R&D는 별도로 공고됩니다.",
      "period": [
        "창업사업화 · 해외마케팅: 2027년 1월 공고 예정",
        "팁스 R&D: 2027년 1월 공고 예정",
        "글로벌 팁스: 2027년 1월 공고 예정"
      ],
      "scale": [
        "창업사업화 · 해외마케팅: 공고예산 732억 원",
        "팁스 R&D: 공고예산 1,390.6억 원 (민간투자와 정부자금 매칭, 기술개발 + 창업 프로그램)",
        "글로벌 팁스: 공고예산 178억 원"
      ],
      "conditions": [
        "창업사업화 · 해외마케팅: 2026년까지 팁스 R&D 협약을 완료한 창업 7년 이내 기업 (신산업 분야는 10년 이내)",
        "팁스 R&D: 투자를 받은 창업기업 (업력 7년 이내, 신산업 분야는 10년 이내)",
        "전문기관: 창업진흥원(민관협력실), 팁스 R&D는 중소기업기술정보진흥원"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "post-tips",
    "title": "포스트팁스(Post-TIPS)",
    "eligibility": "TIPS 성공 · 창업 7년 이내",
    "month": 1,
    "budget": "공고예산 132억 원",
    "tags": [
      "growth"
    ],
    "detail": {
      "summary": "팁스 R&D 성공기업 가운데 성장 가능성이 높은 기업의 스케일업을 집중 지원해 미래 유니콘 기업으로 육성하는 사업입니다.",
      "period": [
        "2027년 1월 공고 예정"
      ],
      "scale": [
        "공고예산 132억 원",
        "사업화 자금",
        "시장 진입 · 투자유치 등 창업 프로그램"
      ],
      "conditions": [
        "팁스 R&D '성공(보통 이상)' 판정을 받은 창업기업",
        "업력 7년 이내 (신산업 분야는 10년 이내)",
        "전문기관: 창업진흥원(민관협력실)"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "modoo",
    "title": "모두의 창업 프로젝트",
    "eligibility": "예비창업자 · 이종 창업 희망 기창업자",
    "month": 2,
    "budget": "공고예산 4,221억 원",
    "tags": [
      "pre"
    ],
    "detail": {
      "summary": "창의적인 창업 아이디어를 가진 예비창업자가 혁신에 자유롭게 도전하도록 지원해 창업 인재를 육성하는 사업입니다. 2027년에는 예비창업자 대표 사업으로, 예비창업패키지가 폐지되고 이 사업으로 흡수되는 것으로 보도되었습니다.",
      "period": [
        "2027년 2월 또는 3월 공고 예정"
      ],
      "scale": [
        "공고예산 4,221억 원 (사업예산 4,411억 원)",
        "창업 코칭부터 사업화 자금까지, 아이디어 고도화를 위한 원스톱 지원"
      ],
      "conditions": [
        "예비창업자",
        "이종 창업을 희망하는 기창업자",
        "전문기관: 창업진흥원(모두의 창업실)"
      ],
      "links": [
        {
          "label": "모두의 창업 바로가기",
          "url": "https://www.modoo.or.kr/"
        },
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    },
    "note": "2 ~ 3월"
  },
  {
    "id": "startup-university",
    "title": "창업중심대학",
    "eligibility": "창업 7년 이내",
    "month": 2,
    "budget": "공고예산 876.88억 원",
    "tags": [
      "early",
      "growth"
    ],
    "detail": {
      "summary": "우수한 기술과 비즈니스모델을 보유한 대학 및 지역 기반 창업기업의 사업화와 성장을 지원해 지역의 혁신 성장 동력을 만드는 사업입니다.",
      "period": [
        "2027년 2월 공고 예정"
      ],
      "scale": [
        "공고예산 876.88억 원 (사업예산 1,082.33억 원)",
        "사업화 자금",
        "성장 프로그램 지원"
      ],
      "conditions": [
        "7년 이내 창업기업",
        "예비창업자가 대상에 포함되는지는 아직 확정되지 않았습니다. 세부 공고에서 확인해 주세요.",
        "전문기관: 창업진흥원(청년창업실)"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "youth-startup",
    "title": "청년창업사관학교",
    "eligibility": "만 39세 이하 · 창업 3년 이내",
    "month": 3,
    "budget": "공고예산 300억 원",
    "tags": [
      "early",
      "youth"
    ],
    "detail": {
      "summary": "유망 기술을 보유한 청년창업가를 선발해, 다년제(학년제) 성과 연계형 승급 체계로 사업화 자금 · 코칭 · 투자유치를 단계별로 집중 지원하는 사업입니다. 2027년 통합공고에는 청년창업패키지로 안내되어 있습니다. (2026년 사업명: 창업성공패키지)",
      "period": [
        "2027년 3월 공고 예정"
      ],
      "scale": [
        "공고예산 300억 원",
        "창업 코칭 · 교육, 사업화 자금",
        "실증 · 판로 · 해외 진출, 민간투자 유치 연계",
        "졸업 후 5년 후속 지원"
      ],
      "conditions": [
        "39세 이하, 창업 3년 이내",
        "딥테크 분야는 창업 7년 이내",
        "전문기관: 중소벤처기업진흥공단"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "pre-tips",
    "title": "프리팁스(Pre-TIPS)",
    "eligibility": "비수도권 · 창업 3년 이내",
    "month": 3,
    "budget": "공고예산 59억 원",
    "tags": [
      "early"
    ],
    "detail": {
      "summary": "투자(Seed)를 유치한 비수도권 소재 창업기업을 발굴해 글로벌 경쟁력을 갖춘 예비 팁스(TIPS) 기업으로 육성하는 사업입니다.",
      "period": [
        "2027년 3월 공고 예정"
      ],
      "scale": [
        "공고예산 59억 원 (사업예산 65억 원)",
        "사업화 자금",
        "시장 진입 · 투자유치 등 창업 프로그램"
      ],
      "conditions": [
        "투자를 받은 창업기업 (업력 3년 이내)",
        "비수도권 소재",
        "전문기관: 창업진흥원(민관협력실)"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "restart-school",
    "title": "재도전성공학교",
    "eligibility": "예비 ~ 재창업 3년 이내",
    "month": 4,
    "budget": "공고예산 595억 원",
    "tags": [
      "restart"
    ],
    "detail": {
      "summary": "우수한 초기 (예비)재창업자를 선발해 실패 원인 분석, 교육 · 코칭, 사업모델(BM) 수립, 제품 검증 등 재도전 창업의 기초를 보육하는 사업입니다.",
      "period": [
        "2027년 4월 공고 예정"
      ],
      "scale": [
        "공고예산 595억 원",
        "시장 검증, 교육, 코칭, 심리치유, 사업화"
      ],
      "conditions": [
        "예비재창업자 및 3년 이내 재창업자",
        "전문기관: 중소벤처기업진흥공단"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "restart-cheer",
    "title": "재도전응원프로젝트",
    "eligibility": "우수 재창업 · 사업전환 기업",
    "month": 4,
    "budget": "공고예산 334억 원",
    "tags": [
      "restart"
    ],
    "detail": {
      "summary": "성실 실패 재창업기업과 사업전환 선도기업 가운데 성장 가능성이 높은 우수 기업을 선별해 추가로 집중 지원하는 사업입니다.",
      "period": [
        "2027년 4월 공고 예정"
      ],
      "scale": [
        "공고예산 334억 원",
        "재도전 바우처, 컨설팅"
      ],
      "conditions": [
        "우수 재창업기업 및 사업전환 선도기업",
        "전문기관: 중소벤처기업진흥공단"
      ],
      "links": [
        {
          "label": "K-Startup에서 공고 확인",
          "url": "https://www.k-startup.go.kr/"
        }
      ]
    }
  },
  {
    "id": "lips",
    "title": "LIPS",
    "eligibility": "업력 1년 이상 소상공인",
    "month": null,
    "budget": "2026년 공고 기준",
    "tags": [
      "growth"
    ],
    "detail": {
      "summary": "민간투자와 연계해 생활기반(비기술)의 창의적 아이템을 가진 소상공인의 성장과 도약을 지원하는 소상공인 투자연계 지원사업입니다. 아래 내용은 2026년 공고 기준입니다.",
      "period": [
        "2026년: 4월 1일 ~ 12월 31일 18시 (예산 소진 시까지)",
        "2027년 일정은 공고가 나오면 반영합니다."
      ],
      "scale": [
        "LIPSⅠ 민간투자 연계형 매칭융자: 운영사 선투자금의 최대 5배, 최대 5억 원 한도의 정책자금",
        "LIPSⅡ 혁신소상공인 투자연계지원: 사업화 자금 지원 (세부 내용은 공고문 참조)"
      ],
      "conditions": [
        "중소벤처기업부가 지정한 운영사로부터 먼저 투자를 받은 유망 소상공인",
        "업력 1년 미만, 7년 이상 소상공인은 제외"
      ],
      "links": [
        {
          "label": "2026년 공고 보기",
          "url": "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000120117"
        }
      ]
    }
  }
];

// 공고 예정 달별 묶음: [{ month, title, programs }]. 달이 없는 사업은 맨 뒤 '일정 미정'으로 모읍니다.
export const ROADMAP_GROUPS = [...new Set(ROADMAP_PROGRAMS.map((program) => program.month))]
  .sort((a, b) => (a ?? 99) - (b ?? 99))
  .map((month) => ({
    month,
    title: month ? `${month}월 공고 예정` : '일정 미정',
    programs: ROADMAP_PROGRAMS.filter((program) => program.month === month),
  }));

export const ROADMAP_NOTE =
  '공고 달과 공고예산은 2027년 창업지원사업 통합공고(2026.12.30) 기준의 예정 사항입니다. 아직 사업별 공고가 나온 것이 아니므로 지금 바로 접수할 수 없습니다. 실제 신청 자격과 지원 내용은 사업별 세부 공고를 확인해 주세요.';

export const ROADMAP_PROGRAM_COUNT = ROADMAP_PROGRAMS.length;
