import { BASE, showSession } from './common.js';
import { signUp, authMessage, readHint } from '../lib/auth.js';
import { CAMPS, COHORTS, MEMBER_TYPES } from '../data/membership.js';

const form = document.getElementById('signup-form');
const message = document.getElementById('signup-message');
const submit = document.getElementById('signup-submit');
const done = document.getElementById('signup-done');

// 이미 로그인한 상태라면 내 계정으로 보냅니다.
if (readHint()) location.replace(`${BASE}login/`);

function fail(text, field) {
  message.textContent = text;
  message.hidden = false;
  field?.focus();
}

function readForm() {
  const data = new FormData(form);
  return {
    email: String(data.get('email') || '').trim(),
    password: String(data.get('password') || ''),
    memberType: String(data.get('memberType') || ''),
    camp: String(data.get('camp') || ''),
    cohort: Number(data.get('cohort')),
    name: String(data.get('name') || '').trim(),
  };
}

/** 입력값을 확인하고, 문제가 있으면 [안내 문구, 입력란] 을 돌려줍니다. */
function validate(values) {
  if (!values.email) return ['이메일을 입력해 주세요.', form.elements.email];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return ['이메일 주소 형식을 확인해 주세요.', form.elements.email];
  if (values.password.length < 6) return ['비밀번호는 6자 이상으로 입력해 주세요.', form.elements.password];
  if (!MEMBER_TYPES.includes(values.memberType)) return ['가입 유형을 선택해 주세요.', form.elements.memberType[0]];
  if (!CAMPS.includes(values.camp)) return ['캠프를 선택해 주세요.', form.elements.camp];
  if (!COHORTS.includes(values.cohort)) return ['기수를 선택해 주세요.', form.elements.cohort];
  if (!values.name) return ['이름을 입력해 주세요.', form.elements.name];
  return null;
}

// ── 이메일 중복 확인 ──
// state: '' (확인 전) · 'checking' · 'free'(사용 가능) · 'taken'(이미 가입됨) · 'unknown'(확인하지 못함)
const emailInput = form.elements.email;
const emailButton = document.getElementById('signup-email-check');
const emailStatus = document.getElementById('signup-email-status');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_TEXT = {
  checking: '확인하는 중입니다…',
  free: '사용할 수 있는 이메일입니다.',
  taken: '이미 가입된 이메일입니다. 로그인해 주세요.',
  unknown: '지금은 중복 여부를 확인하지 못했습니다. 가입할 때 다시 확인합니다.',
  invalid: '이메일 주소 형식을 확인해 주세요.',
};
const checked = { email: '', state: '' };

function showEmailState(state) {
  emailStatus.textContent = EMAIL_TEXT[state] || '';
  emailStatus.hidden = !EMAIL_TEXT[state];
  emailStatus.dataset.state = state;
  emailInput.toggleAttribute('aria-invalid', state === 'taken' || state === 'invalid');
}

/** 이메일이 이미 가입되어 있는지 확인합니다. 결과: 'free' · 'taken' · 'unknown' · 'invalid' */
async function checkEmail() {
  const email = emailInput.value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    showEmailState(email ? 'invalid' : '');
    return 'invalid';
  }
  if (checked.email === email && (checked.state === 'free' || checked.state === 'taken')) return checked.state;
  checked.email = email;
  checked.state = 'checking';
  showEmailState('checking');
  emailButton.disabled = true;
  let state = 'unknown';
  try {
    const response = await fetch(`${BASE}api/email-check/?email=${encodeURIComponent(email)}`);
    if (response.ok) state = (await response.json()).taken ? 'taken' : 'free';
  } catch { /* 확인하지 못하면 가입할 때 다시 걸러집니다. */ }
  emailButton.disabled = false;
  // 확인하는 사이 이메일을 고쳤으면 결과를 버립니다.
  if (checked.email !== emailInput.value.trim().toLowerCase()) return 'unknown';
  checked.state = state;
  showEmailState(state);
  refresh();
  return state;
}

emailButton.addEventListener('click', checkEmail);
emailInput.addEventListener('blur', () => { if (emailInput.value.trim()) checkEmail(); });
emailInput.addEventListener('input', () => {
  if (checked.email !== emailInput.value.trim().toLowerCase()) {
    checked.email = '';
    checked.state = '';
    showEmailState('');
  }
});

// ── 회원가입 버튼: 모든 항목을 채워야 파란색이 됩니다. (비어 있어도 누르면 빠진 항목을 알려 줍니다) ──
function refresh() {
  const ready = !validate(readForm()) && checked.state !== 'taken';
  submit.classList.toggle('btn--accent', ready);
}
form.addEventListener('input', refresh);
form.addEventListener('change', refresh);
refresh();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.hidden = true;
  const values = readForm();
  const problem = validate(values);
  if (problem) {
    fail(...problem);
    return;
  }
  if ((await checkEmail()) === 'taken') {
    fail(EMAIL_TEXT.taken, emailInput);
    return;
  }

  submit.disabled = true;
  submit.querySelector('span').textContent = '가입 처리 중…';
  try {
    const session = await signUp(values);
    showSession(session);
    form.hidden = true;
    document.querySelector('.auth-head > p:last-child').hidden = true;
    document.getElementById('signup-done-name').textContent = session.name;
    done.hidden = false;
    done.focus();
  } catch (error) {
    if (error?.code === 'auth/email-already-in-use') {
      checked.email = values.email.toLowerCase();
      checked.state = 'taken';
      showEmailState('taken');
      refresh();
    }
    fail(authMessage(error));
  } finally {
    submit.disabled = false;
    submit.querySelector('span').textContent = '회원가입';
  }
});
