// HTML 안의 <!--@이름 속성="값"--> 자리표시자를 채우는 렌더러 모음 (vite.config.js 에서 사용)
import { head, header, footer, programsHero } from './layout.js';
import { roadmap } from './roadmap.js';
import { commonDocs, applicantDocs, docsPreview } from './documents.js';
import { referencePlaceholders, GUEST_REFERENCE_LIMIT } from './references.js';
import { referenceCount, referenceCategoryCount, referencePreview, referenceGridGuest } from './references.build.js';
import { formGridSeed, formCount } from './forms.js';
import { ROADMAP_PROGRAM_COUNT } from '../data/roadmap.js';
import { COMMON_DOCS } from '../data/documents.js';
import { FORM_CATALOG } from '../data/forms.catalog.js';
import { CAMPS, COHORTS } from '../data/membership.js';
import { esc, icon, brandMark } from './util.js';
import { pjFacts, pjTabs, pjNow, pjLicense, pjLectures, pjOverview, pjWeek, pjAfter, pjMeet, pjReward, pjDates, pjHeader, pjFooter } from './project.js';
import { bpHeader, bpFooter, bpFormOptions, bpFormCount, bpSampleIdea, bpExamples, bpPerson, bpAi, bpSteps, bpForms, bpFaq } from './plan.js';
import { KAKAO_MENTORING_URL } from '../data/bizcare.js';
import { careHeader, careFooter, careMark, careRuler, careHeroCard, careProgramRows, careProgramRule, carePrograms, careProgramNotes, careRoadmap, mentorAreas, mentorMethods, mentorFaq, mzFacts, mzStatus, mzApplyButton, mzClosedRedirect, mzReward, mzWorries, mzChanges, mzLoop, mzRequirement, mzCurriculum, mzFaq, rsFacts, rsFlow, rsViews, rsWeek, rsItems, rsCompare, nxFacts, nxChanges, nxBenefits, nxRules, nxRequirement, plFacts, plWorries, plSteps, plParts, plLinks, plFaq } from './bizcare.js';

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
  'pl-links': plLinks,
  'pl-faq': plFaq,
};
