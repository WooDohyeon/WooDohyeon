// 서식 목록 만들기 (서버 전용) — Firebase Storage 의 forms/ 폴더(문서 서식)와 IR 자료/ 폴더(IR자료)를 읽습니다.
import { FORM_CATALOG, FORMAT_ORDER } from '../src/data/forms.catalog.js';
import { FORMS_FOLDER, IR_FOLDER, IR_CATEGORY } from '../src/lib/firebase-config.js';
import { listFiles, fileMetadata } from './firebase-service.js';

// 같은 서식인지 가릴 때 쓰는 이름: 한글 자모 표기(NFC)를 맞추고 띄어쓰기는 무시합니다.
// (예: '개인정보 제3자 제공동의서.docx' 와 '개인정보 제3자 제공 동의서.pdf' 는 한 서식)
const keyOf = (id) => id.normalize('NFC').replace(/\s+/g, '');
const catalogByKey = new Map(FORM_CATALOG.map((form) => [keyOf(form.id), form]));

// 읽는 폴더들. category 가 있으면 그 폴더의 파일은 모두 그 분류가 됩니다.
// 목록 맨 앞에 고정할 서식 id(파일 이름). 적은 순서대로 앞에 옵니다.
const PINNED_FORMS = ['coffit IR 자료(압축버전)'];

// 파일 이름과 다르게 보여 줄 제목 (서식 id → 제목)
const TITLES = { 'coffit IR 자료(압축버전)': 'COFFIT' };

const FOLDERS = [{ folder: FORMS_FOLDER }, { folder: IR_FOLDER, category: IR_CATEGORY }];

/** 서식 · IR자료 폴더 안의 파일 경로만 허용합니다. */
export function isFormPath(path) {
  return typeof path === 'string' && FOLDERS.some(({ folder }) => path.startsWith(`${folder}/`)) && path.length <= 200 && !path.includes('..') && !/[\u0000-\u001f\\]/.test(path) && !path.endsWith('/');
}

function formatMonth(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function sortFormats(files) {
  return Object.keys(files).sort((a, b) => {
    const ia = FORMAT_ORDER.indexOf(a);
    const ib = FORMAT_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
}

/**
 * Storage 의 forms/ 폴더를 읽어 서식 목록을 만듭니다.
 *  - forms/<이름>.<확장자>            : 같은 이름의 파일은 한 서식의 여러 형식으로 묶습니다.
 *  - forms/<분류>/<이름>.<확장자>     : 하위 폴더 이름을 분류로 씁니다.
 * 파일 주소는 넣지 않고 경로만 담습니다. 파일은 /api/form-file, /api/form-preview 로만 받을 수 있습니다.
 */
export async function loadForms() {
  const groups = new Map();
  // 문서 서식 폴더를 읽지 못하면 실패로 보고, IR자료 폴더는 읽지 못해도 문서 서식은 그대로 보여 줍니다.
  const lists = await Promise.all(FOLDERS.map(({ folder, category }) => (category
    ? listFiles(folder).catch((error) => { console.error('[forms]', folder, error); return []; })
    : listFiles(folder))));
  FOLDERS.forEach(({ folder, category }, index) => lists[index].forEach((path) => {
    const parts = path.slice(folder.length + 1).split('/');
    const fileName = parts.pop();
    const dot = fileName.lastIndexOf('.');
    if (dot <= 0 || !isFormPath(path)) return;
    const name = fileName.slice(0, dot);
    const key = keyOf(name);
    if (!groups.has(key)) groups.set(key, { id: name, files: {}, category: category || parts[0] || '' });
    const group = groups.get(key);
    // 띄어쓰기만 다른 이름이 섞여 있으면 더 띄어 쓴 이름을 서식 이름으로 씁니다.
    if (name.length > group.id.length) group.id = name;
    group.files[fileName.slice(dot + 1).toLowerCase()] = { path };
  }));

  const forms = await Promise.all([...groups.entries()].map(async ([key, group]) => {
    const known = catalogByKey.get(key);
    // 카탈로그에 있는 서식은 카탈로그의 id 를 씁니다. (화면의 '준비 중' 카드와 겹치지 않도록)
    const id = known?.id || group.id;
    // 파일 정보: 올린 날(정렬)과 수정한 달(카탈로그에 없는 서식의 '업데이트' 표시)에 씁니다.
    const metas = (await Promise.all(Object.values(group.files).map((file) => fileMetadata(file.path)))).filter(Boolean);
    let updated = known?.updated || '';
    if (!updated) {
      const latest = metas.map((meta) => meta.updated).sort().pop();
      if (latest) updated = formatMonth(latest);
    }
    // 서식을 처음 올린 날 (한국 시간 'YYYY-MM-DD'). 형식이 여러 개면 가장 먼저 올린 파일 기준입니다.
    const first = metas.map((meta) => meta.timeCreated).filter(Boolean).sort()[0];
    const uploaded = first ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(first)) : '';
    return {
      id,
      title: TITLES[id.normalize('NFC')] || known?.title || id.replace(/[_-]+/g, ' '),
      // 폴더로 정해진 분류(IR자료)가 카탈로그보다 우선합니다.
      category: group.category === IR_CATEGORY ? IR_CATEGORY : known?.category || group.category || '기타',
      description: known?.description || '',
      updated,
      uploaded,
      pages: known?.pages || null,
      files: group.files, // { pdf: { path }, docx: { path } }
      formats: sortFormats(group.files),
      available: true,
    };
  }));

  // 맨 앞에 고정한 서식 → 최근에 올린 날 순 → 같은 날 올린 서식은 카탈로그 순서 → 제목순
  const pinned = (form) => {
    const index = PINNED_FORMS.indexOf(form.id.normalize('NFC'));
    return index < 0 ? PINNED_FORMS.length : index;
  };
  const order = (form) => {
    const index = FORM_CATALOG.findIndex((item) => keyOf(item.id) === keyOf(form.id));
    return index < 0 ? FORM_CATALOG.length : index;
  };
  return forms.sort((a, b) => pinned(a) - pinned(b) || b.uploaded.localeCompare(a.uploaded) || order(a) - order(b) || a.title.localeCompare(b.title, 'ko'));
}
