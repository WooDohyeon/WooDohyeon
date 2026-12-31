// HTML 안의 <!--@이름 속성="값"--> 자리표시자를 채우는 렌더러 모음 (vite.config.js 에서 사용)
import { head, header, footer, programsHero } from './layout.js';
import { roadmap } from './roadmap.js';
import { commonDocs, applicantDocs, docsPreview } from './documents.js';
import { referencePlaceholders, GUEST_REFERENCE_LIMIT } from './references.js';
import { referenceCount, referenceCategoryCount, referencePreview, referenceGridGuest } from './references.build.js';
import { formGridSeed, formCount } from './forms.js';
import { ROADMAP_PROGRAM_COUNT } from '../data/roadmap.js';
import { HOME_BANNERS, HOME_BANNER_SECONDS } from '../data/banners.js';
import { COMMON_DOCS } from '../data/documents.js';
import { FORM_CATALOG } from '../data/forms.catalog.js';
import { CAMPS, COHORTS } from '../data/membership.js';
import { esc, icon, brandMark } from './util.js';
import { pjFacts, pjTabs, pjNow, pjLicense, pjLectures, pjOverview, pjWeek, pjAfter, pjMeet, pjReward, pjDates, pjHeader, pjFooter } from './project.js';
import { bpHeader, bpFooter, bpFormOptions, bpFormCount, bpSampleIdea, bpExamples, bpPerson, bpAi, bpSteps, bpForms, bpFaq } from './plan.js';
import { KAKAO_MENTORING_URL } from '../data/bizcare.js';
import { careHeader, careFooter, careMark, careRuler, careHeroCard, careProgramRows, careProgramRule, carePrograms, careProgramNotes, careRoadmap, mentorAreas, mentorMethods, mentorFaq, mzFacts, mzStatus, mzApplyButton, mzClosedRedirect, mzReward, mzWorries, mzChanges, mzLoop, mzRequirement, mzCurriculum, mzFaq, rsFacts, rsFlow, rsViews, rsWeek, rsItems, rsCompare, nxFacts, nxChanges, nxBenefits, nxRules, nxRequirement, plFacts, plWorries, plSteps, plParts, plFaq } from './bizcare.js';

// 메인 첫 화면의 배너 (둘째 장부터). 내용은 src/data/banners.js 에서 정합니다.
function homeBanners({ base }) {
  return HOME_BANNERS.map((banner) => {
    const outside = /^https?:\/\//.test(banner.path);
    return `<div class="hero-slide" data-slide>
      ${banner.eyebrow ? `<p class="eyebrow">${esc(banner.eyebrow)}</p>` : ''}
      <h2 class="hero-title">${esc(banner.title)}${banner.em ? `<em>${esc(banner.em)}</em>` : ''}</h2>
      ${banner.text ? `<p class="hero-lead">${esc(banner.text)}</p>` : ''}
      ${banner.button ? `<div class="hero-actions"><a class="btn" href="${esc(outside ? banner.path : base + banner.path)}"${outside ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(banner.button)}</a></div>` : ''}
    </div>`;
  }).join('');
}

// 배너를 넘기는 버튼과 점. 배너가 한 장뿐이면 나오지 않고, 화면 스크립트(src/pages/home.js)가 켜질 때 보입니다.
function homeBannerNav() {
  const total = HOME_BANNERS.length + 1;
  if (total < 2) return '';
  const dots = Array.from({ length: total }, (_, index) => `<button type="button" class="hero-dot" data-slide-to="${index}" aria-label="${index + 1}번째 배너 보기"${index === 0 ? ' aria-current="true"' : ''}></button>`).join('');
  return `<div class="hero-slider-nav" data-slider-nav data-seconds="${Number(HOME_BANNER_SECONDS) || 6}" hidden>
    <button type="button" class="hero-arrow" data-slide-step="-1" aria-label="이전 배너"><svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div class="hero-dots">${dots}</div>
    <button type="button" class="hero-arrow" data-slide-step="1" aria-label="다음 배너"><svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
    <button type="button" class="hero-pause" data-slide-pause aria-pressed="false">멈춤</button>
  </div>`;
}

function stats() {
  const items = [
    { value: ROADMAP_PROGRAM_COUNT, unit: '개', label: '2027 주요 지원사업' },
    { value: referenceCount(), unit: '곳', label: '실무 레퍼런스' },
    { value: COMMON_DOCS.length, unit: '종', label: '공통 준비서류' },
    { value: FORM_CATALOG.length, unit: '종', label: '실무 서식' },
  ];
  return `<dl class="stats">${items.map((item) => `<div><dt>${item.label}</dt><dd>${item.value}<small>${item.unit}</small></dd></div>`).join('')}</dl>`;
}

export const renderers = {
  head,
  header,
  footer,
  'programs-hero': programsHero,
  icon: ({ name, size }) => icon(name, Number(size) || 18),
  'brand-mark': ({ size }) => brandMark(Number(size) || 32),
  roadmap,
  'common-docs': commonDocs,
  'applicant-docs': applicantDocs,
  'docs-preview': docsPreview,
  'reference-grid-guest': referenceGridGuest,
  'reference-placeholders': () => referencePlaceholders(8),
  'reference-guest-limit': () => String(GUEST_REFERENCE_LIMIT),
  'reference-count': referenceCount,
  'reference-category-count': referenceCategoryCount,
  'reference-preview': referencePreview,
  'form-grid': formGridSeed,
  'form-count': formCount,
  'roadmap-count': () => String(ROADMAP_PROGRAM_COUNT),
  'camp-options': () => CAMPS.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join(''),
  'cohort-options': () => COHORTS.map((number) => `<option value="${number}">${number}기</option>`).join(''),
  stats,
  'home-banners': homeBanners,
  'home-banner-nav': homeBannerNav,
  // 사업계획서 작성 (작성 툴 공간)
  'bp-header': bpHeader,
  'bp-footer': bpFooter,
  'bp-form-options': bpFormOptions,
  'bp-form-count': bpFormCount,
  'bp-sample-idea': bpSampleIdea,
  'bp-examples': bpExamples,
  'bp-person': bpPerson,
  'bp-ai': bpAi,
  'bp-steps': bpSteps,
  'bp-forms': bpForms,
  'bp-faq': bpFaq,
  // OZ BizCare (수료생 공간)
  'care-header': careHeader,
  'care-footer': careFooter,
  'care-mark': ({ size }) => careMark(Number(size) || 32),
  'care-ruler': careRuler,
  'care-hero-card': careHeroCard,
  'care-program-rows': careProgramRows,
  'care-program-rule': careProgramRule,
  'care-programs': carePrograms,
  'care-program-notes': careProgramNotes,
  'care-roadmap': careRoadmap,
  'mentor-areas': mentorAreas,
  'mentor-methods': mentorMethods,
  'kakao-mentoring-url': () => KAKAO_MENTORING_URL,
  'mentor-faq': mentorFaq,
  // 수익화 프로젝트 상세페이지
  'pj-facts': pjFacts,
  'pj-now': pjNow,
  'pj-license': pjLicense,
  'pj-lectures': pjLectures,
  'pj-tabs': pjTabs,
  'pj-overview': pjOverview,
  'pj-week': pjWeek,
  'pj-after': pjAfter,
  'pj-meet': pjMeet,
  'pj-reward': pjReward,
  'pj-dates': pjDates,
  'pj-header': pjHeader,
  'pj-footer': pjFooter,
  'mz-facts': mzFacts,
  'mz-status': mzStatus,
  'mz-apply-button': mzApplyButton,
  'mz-closed-redirect': mzClosedRedirect,
  'mz-reward': mzReward,
  'mz-worries': mzWorries,
  'mz-changes': mzChanges,
  'mz-loop': mzLoop,
  'mz-requirement': mzRequirement,
  'mz-curriculum': mzCurriculum,
  'mz-faq': mzFaq,
  // 사업 리서치 프로젝트 상세페이지
  'rs-facts': rsFacts,
  'rs-flow': rsFlow,
  'rs-views': rsViews,
  'rs-week': rsWeek,
  'rs-items': rsItems,
  'rs-compare': rsCompare,
  // NXR-LAB 상세페이지
  'nx-facts': nxFacts,
  'nx-changes': nxChanges,
  'nx-benefits': nxBenefits,
  'nx-rules': nxRules,
  'nx-requirement': nxRequirement,
  // 사업계획서 특화 프로젝트 상세페이지
  'pl-facts': plFacts,
  'pl-worries': plWorries,
  'pl-steps': plSteps,
  'pl-parts': plParts,
  'pl-faq': plFaq,
};
