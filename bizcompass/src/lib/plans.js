// 사업계획서 저장 (작성 툴 /bizplan/write/)
// 기록은 데이터베이스 businessPlans/{회원 uid}/{문서 id} = { form, title, body, createdAt, updatedAt } 입니다. (body: 적은 내용의 JSON)
// 본인만 읽고 쓸 수 있습니다. 서버에 아직 저장하지 못한 문서만 브라우저에 두고, 저장되면 브라우저에서는 지웁니다.
import { firebaseConfig } from './firebase-config.js';
import { getIdToken } from './auth.js';

const localKey = (uid) => `bizcompass.plans.${uid}`;
const BODY_LIMIT = 200000; // 데이터베이스 규칙의 body 길이 제한과 같습니다.

function readLocal(uid) {
  try {
    return JSON.parse(localStorage.getItem(localKey(uid)) || '{}') || {};
  } catch {
    return {};
  }
}

function writeLocal(uid, plans) {
  try {
    if (Object.keys(plans).length) localStorage.setItem(localKey(uid), JSON.stringify(plans));
    else localStorage.removeItem(localKey(uid));
    return true;
  } catch {
    return false; // 저장소를 쓸 수 없거나 가득 찬 환경
  }
}

async function request(uid, id, init) {
  const token = await getIdToken();
  if (!token) throw new Error('plan-login');
  const response = await fetch(`${firebaseConfig.databaseURL}/businessPlans/${encodeURIComponent(uid)}${id ? `/${id}` : ''}.json?auth=${encodeURIComponent(token)}`, init);
  if (!response.ok) throw new Error(`plan-${response.status}`);
  return response.json();
}

function fromRecord(id, record) {
  try {
    const { idea = '', values = {} } = JSON.parse(record.body);
    return { id, form: record.form, title: record.title || '', idea, values, createdAt: record.createdAt, updatedAt: record.updatedAt };
  } catch {
    return null;
  }
}

export function createPlan(form, idea = '') {
  const now = Date.now();
  const id = `${now.toString(36)}${Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => (byte % 36).toString(36)).join('')}`;
  return { id, form, title: idea.slice(0, 60), idea, values: {}, createdAt: now, updatedAt: now };
}

/** 내 문서 목록 (최근에 고친 순). synced 가 false 면 서버 목록을 읽지 못해 이 브라우저에 있는 것만 담겨 있습니다. */
export async function loadPlans(uid) {
  const local = readLocal(uid);
  let remote = {};
  let synced = true;
  try {
    remote = Object.fromEntries(Object.entries((await request(uid)) || {}).map(([id, record]) => [id, fromRecord(id, record)]).filter(([, plan]) => plan));
  } catch {
    synced = false;
  }
  const plans = { ...remote };
  Object.values(local).forEach((plan) => {
    if (!plans[plan.id] || plans[plan.id].updatedAt < plan.updatedAt) plans[plan.id] = { ...plan, localOnly: true };
  });
  return { plans: Object.values(plans).sort((a, b) => b.updatedAt - a.updatedAt), synced };
}

/** 이 브라우저에 바로 적어 둡니다. 저장했으면 true */
export function keepLocal(uid, { localOnly, ...plan }) {
  return writeLocal(uid, { ...readLocal(uid), [plan.id]: plan });
}

function dropLocal(uid, id, updatedAt = Infinity) {
  const plans = readLocal(uid);
  // 서버에 보내는 동안 더 고쳤다면 새 내용을 남겨 둡니다.
  if (!plans[id] || plans[id].updatedAt > updatedAt) return;
  delete plans[id];
  writeLocal(uid, plans);
}

let queue = Promise.resolve();
/** 서버에 저장합니다. 먼저 보낸 저장이 끝난 뒤에 보내 순서가 뒤집히지 않게 합니다. */
export function savePlan(uid, plan) {
  const { id, form, title, idea, values, createdAt, updatedAt } = plan;
  const body = JSON.stringify({ idea, values });
  const job = queue.then(async () => {
    if (body.length > BODY_LIMIT) throw new Error('plan-too-long');
    await request(uid, id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form, title, body, createdAt, updatedAt }) });
    dropLocal(uid, id, updatedAt);
  });
  queue = job.catch(() => {});
  return job;
}

/** 문서를 지웁니다. 서버에 있던 문서는 서버에서 지운 뒤에 브라우저에서도 지웁니다. */
export function removePlan(uid, plan) {
  const job = queue.then(async () => {
    try {
      await request(uid, plan.id, { method: 'DELETE' });
    } catch (error) {
      if (!plan.localOnly) throw error;
    }
    dropLocal(uid, plan.id);
  });
  queue = job.catch(() => {});
  return job;
}
