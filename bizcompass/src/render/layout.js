import { esc, brandMark, icon } from './util.js';
import { PLAN_ADMIN_ONLY } from '../data/plan.js';

export const SITE = {
  name: 'OZ BizLab',
  tagline: '아이디어를 사업으로',
  description: '정부지원사업, 창업 절차, 지역별 기관 정보를 한곳에서 확인하는 창업 정보 플랫폼',
  footer: '아이디어를 사업으로 만드는 창업 실험실',
};

// OZ BizCare: 수료생을 위한 별도 공간 (/bizcare/). 메뉴와 조각은 render/bizcare.js 에 있습니다.
export const CARE = {
  name: 'OZ BizCare',
  tagline: '수료 후에도, 창업의 곁에서',
  description: 'OZ 캠프 수료생을 위한 창업 후속 지원 공간. 프로그램, 수료 후 창업 로드맵, 멘토링을 한곳에서 확인하세요.',
  footer: '수료 후에도 창업의 곁을 지키는 수료생 공간',
};

// 사업계획서 작성 공간 (/bizplan/). 메뉴와 조각은 render/plan.js 에 있습니다.
export const BIZPLAN = {
  name: '사업계획서 작성',
  tagline: '질문에 답하며 쓰는 사업계획서',
  description: '공식 양식의 항목별 질문에 답하며 사업계획서 초안을 쓰는 툴. 승인된 수강생과 수료생이 이용할 수 있습니다.',
  footer: '질문에 답하며 쓰는 사업계획서 작성 공간',
};

export const NAV = [
  { id: 'programs', label: '정부지원사업', path: 'programs/' },
  { id: 'references', label: '레퍼런스', path: 'references/' },
  { id: 'forms', label: '서식', path: 'forms/' },
  { id: 'insights', label: '인사이트', path: 'insights/' },
  { id: 'bizplan', label: '사업계획서 작성', path: 'bizplan/', end: true, admin: PLAN_ADMIN_ONLY }, // end: 아랫줄 오른쪽 끝에 붙입니다. admin: 관리자에게만 보입니다.
  // soon: 아직 열지 않은 메뉴. 누르면 '추후 오픈 예정' 안내가 뜹니다. 연결할 때는 soon 을 지우고 path 를 넣으면 됩니다.
  // switch: 다른 공간으로 넘어가는 메뉴. 다른 메뉴와 달리 네모 박스로 강조합니다.
  { id: 'bizcare', label: 'OZ BizCare', note: '수료생 공간', path: 'bizcare/', switch: true },
];

// 상단 메뉴에는 넣지 않고(윗줄의 공간 이동 링크로 따로 보여 줍니다) 바닥글에만 넣는 메뉴: switch
function navItem(item, base, active) {
  if (item.soon) return `<button type="button" class="nav-soon" data-soon="${esc(item.label)}" aria-haspopup="dialog">${esc(item.label)}</button>`;
  const names = [item.end && 'nav-end', item.admin && 'admin-only'].filter(Boolean).join(' ');
  return `<a${names ? ` class="${names}"` : ''} href="${base}${item.path}"${item.id === active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`;
}

/**
 * 두 줄 헤더 (OZ BizLab · OZ BizCare · 사업계획서 작성 공용)
 * - 윗줄: 로고 · 지금 공간 · 다른 공간으로 가는 링크 · 로그인
 * - 아랫줄: 메뉴 · (있으면) 신청 버튼
 */
/** 오즈코딩스쿨 로고 + 공간 이름(BizLab · BizCare) */
export const brandLogo = (base, name) => `<img src="${base}brand/oz.png" width="135" height="18" alt="오즈코딩스쿨" /><span>${esc(name.replace(/^OZ\s+/, ''))}</span>`;

export function siteHeader({ base, home, name, mark, pill, other, links, cta = '' }) {
  return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
  <div class="site-top">
    <div class="wrap">
      <a class="brand brand--oz" href="${home}" aria-label="${name} 홈">${brandLogo(base, name)}</a>
      <span class="site-pill">${pill}</span>
      <a class="site-other" href="${other.href}">${other.label}</a>
      <div class="site-auth" data-auth>
        <a class="auth-link" href="${base}login/">${icon('user', 18)}<span>로그인</span></a>
        <a class="auth-join" href="${base}signup/">회원가입</a>
      </div>
    </div>
  </div>
  <div class="site-sub">
    <div class="wrap">
      <nav class="site-nav" aria-label="주요 메뉴">${links}</nav>
      ${cta}
    </div>
  </div>`;
}

// Google 태그 (방문 통계). 관리자 페이지에는 넣지 않습니다.
const GOOGLE_TAG = 'G-S1228VB0MG';
const googleTag = `<script async src="https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>`;

export function head({ title = '', description, robots = '', site = '', analytics = '', base }) {
  // site="bizcare" 이면 OZ BizCare 이름 · 색상 · 스타일을 씁니다. (<html data-site="bizcare"> 와 함께)
  // site="bizplan" 은 사업계획서 작성 공간입니다. (<html data-site="bizplan"> 와 함께)
  const care = site === 'bizcare';
  const plan = site === 'bizplan';
  const brand = care ? CARE : plan ? BIZPLAN : SITE;
  description ??= brand.description;
  if (plan && PLAN_ADMIN_ONLY) robots = 'noindex';
  const fullTitle = title ? `${title} | ${brand.name}` : `${brand.name} | ${brand.tagline}`;
  return `<meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(fullTitle)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="theme-color" content="${care ? '#F4EFE6' : '#ECEBE6'}" />${robots ? `
    <meta name="robots" content="${esc(robots)}" />` : ''}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(brand.name)}" />
    <meta property="og:title" content="${esc(fullTitle)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta name="twitter:card" content="summary" />
    <link rel="icon" type="image/svg+xml" href="${base}favicon.svg" />
    <script>try{var h=JSON.parse(localStorage.getItem('bizcompass.auth')||'null');if(h&&h.status==='approved')document.documentElement.setAttribute('data-member','');if(h&&h.admin)document.documentElement.setAttribute('data-admin','');document.documentElement.setAttribute('data-tier',(h&&h.tier)||'guest')}catch(e){}</script>
    <link rel="stylesheet" href="/src/styles/main.css" />${care ? `
    <link rel="stylesheet" href="/src/styles/bizcare.css" />` : ''}${plan ? `
    <link rel="stylesheet" href="/src/styles/plan.css" />` : ''}${analytics === 'off' ? '' : `
    ${googleTag}`}`;
}

export function header({ active = '', base }) {
  const links = NAV.filter((item) => !item.switch).map((item) => navItem(item, base, active)).join('');
  return siteHeader({
    base,
    home: base,
    name: SITE.name,
    mark: brandMark(28),
    pill: '수강생 공간',
    other: { href: `${base}bizcare/`, label: CARE.name },
    links,
  });
}

/** 바닥글의 운영사(넥스트러너스) 표시 */
export const companyMark = (base) => `<span class="footer-run"><img src="${base}brand/nextrunners.png" width="147" height="12" alt="NEXT.RUNNERS" loading="lazy" /></span>`;

export function footer({ base }) {
  const links = NAV.map((item) => navItem(item, base, '')).join('');
  return `<footer class="site-footer">
    <div class="wrap">
      <div class="footer-top">
        <div class="footer-brand">
          <a class="brand brand--oz" href="${base}" aria-label="${SITE.name} 홈">${brandLogo(base, SITE.name)}</a>
          <p>${SITE.footer}</p>
        </div>
        <nav class="footer-nav" aria-label="바닥글 메뉴">
          ${links}
          <a href="${base}programs/documents/">준비서류</a>
        </nav>
      </div>
      <div class="footer-bottom">
        <small class="footer-company">${companyMark(base)}<span>© 2026 OZ BizLab.</span></small>
        <small>지원사업 정보 출처:
          <a href="https://www.bizinfo.go.kr" target="_blank" rel="noopener noreferrer">기업마당</a> ·
          <a href="https://www.k-startup.go.kr" target="_blank" rel="noopener noreferrer">K-Startup</a>
        </small>
      </div>
    </div>
  </footer>`;
}

// 정부지원사업 하위 메뉴
const PROGRAM_TABS = [
  { id: 'roadmap', label: '로드맵', path: 'programs/' },
  { id: 'notices', label: '지원사업 공고', path: 'programs/notices/' },
  { id: 'documents', label: '준비서류', path: 'programs/documents/' },
];

export function programsHero({ active = 'roadmap', base }) {
  const tabs = PROGRAM_TABS.map((tab) => `<a href="${base}${tab.path}"${tab.id === active ? ' aria-current="page"' : ''}>${esc(tab.label)}</a>`).join('');
  return `<section class="page-hero">
    <div class="wrap">
      <p class="eyebrow">정부지원사업</p>
      <h1>내 단계에 맞는 <span class="hl">지원사업</span>을 찾아보세요</h1>
      <p class="page-hero-lead">2027년 주요 지원사업 로드맵과 최신 지원사업 공고, 신청 전에 챙길 준비서류를 한곳에 정리했습니다.</p>
      <nav class="subnav" aria-label="정부지원사업 하위 메뉴">${tabs}</nav>
    </div>
  </section>`;
}

export { icon };
