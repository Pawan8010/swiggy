// Let's Connect — demand-first campus food marketplace (Firebase Auth + Firestore).
import { auth, db } from './firebase.js';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendEmailVerification,
  sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithPopup, signInWithRedirect, RecaptchaVerifier,
  signInWithPhoneNumber, setPersistence, browserLocalPersistence, browserSessionPersistence, EmailAuthProvider,
  reauthenticateWithCredential, updatePassword, reload,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  doc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch, serverTimestamp,
  runTransaction, getDocs, Timestamp,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

// ───────────────────────── utilities ─────────────────────────
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const ms = (ts) => (ts && typeof ts.toMillis === 'function' ? ts.toMillis() : typeof ts === 'number' ? ts : 0);
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || 'there';
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?';
const randomCode = (len, alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') => {
  const b = crypto.getRandomValues(new Uint8Array(len));
  return [...b].map((x) => alphabet[x % alphabet.length]).join('');
};
function ago(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
function left(t) {
  const s = Math.floor((t - Date.now()) / 1000);
  if (s <= 0) return 'Expired';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}h ${m}m left` : m ? `${m}m ${String(sec).padStart(2, '0')}s left` : `${sec}s left`;
}

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  wallet: '<rect x="2" y="5" width="20" height="15" rx="2"/><path d="M16 13h2M2 9h20"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chef: '<path d="M6 13.9A4 4 0 1 1 8 6a4.5 4.5 0 0 1 8 0 4 4 0 1 1 2 7.9V20H6z"/><path d="M6 17h12"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  funnel: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h8"/>',
  trend: '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
  sparkle: '<path d="M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
};
const icon = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const GOOGLE_G = '<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

const ROLE = {
  student: { label: 'Student', title: 'Student app', emoji: '🎓' },
  restaurant: { label: 'Restaurant partner', title: 'Partner studio', emoji: '🍽️' },
  fulfilment: { label: 'Campus operations', title: 'Campus fulfilment', emoji: '🛵' },
  business: { label: 'Business intelligence', title: 'Business intelligence', emoji: '📊' },
};
const NAV = {
  student: [['home', 'home', 'Home'], ['cravings', 'radar', 'Cravings'], ['deals', 'tag', 'Deals'], ['orders', 'bag', 'Orders'], ['savings', 'wallet', 'Savings']],
  restaurant: [['overview', 'home', 'Overview'], ['demand', 'radar', 'Campus demand'], ['create', 'plus', 'Create offer'], ['offers', 'tag', 'My offers'], ['kitchen', 'chef', 'Kitchen'], ['economics', 'calc', 'Economics']],
  fulfilment: [['batches', 'truck', 'Delivery batches'], ['verify', 'shield', 'Verify pickup'], ['safeguards', 'clipboard', 'Safeguards']],
  business: [['executive', 'chart', 'Executive overview'], ['funnel', 'funnel', 'Conversion funnel'], ['unit', 'calc', 'Unit economics'], ['scale', 'trend', 'Scale simulator'], ['pilot', 'flag', 'Pilot scorecard'], ['data', 'database', 'Demo data']],
};
const DIETS = ['Vegetarian', 'Non-vegetarian', 'Vegan', 'Any'];
const PICKUPS = ['Main Campus Gate', 'Hostel Pickup Zone', 'Academic Block'];
const BATCH_FLOW = ['Scheduled', 'Partner assigned', 'Picked up', 'Out for delivery', 'Arrived at campus'];
const CATEGORIES = [
  { slug: 'veg-biryani', food: 'Biryani', icon: '🍛', words: ['biryani', 'pulao'] },
  { slug: 'pizza', food: 'Pizza', icon: '🍕', words: ['pizza', 'margherita'] },
  { slug: 'budget-dinner', food: 'Budget Dinner', icon: '🍱', words: ['thali', 'dinner', 'meal', 'rice', 'dal'] },
  { slug: 'evening-snacks', food: 'Evening Snacks', icon: '🥪', words: ['snack', 'sandwich', 'samosa', 'vada', 'pav', 'chaat'] },
  { slug: 'noodles', food: 'Noodles & Chinese', icon: '🍜', words: ['noodle', 'chinese', 'manchurian', 'fried rice', 'momo'] },
  { slug: 'burgers', food: 'Burgers', icon: '🍔', words: ['burger'] },
  { slug: 'south-indian', food: 'South Indian', icon: '🫓', words: ['dosa', 'idli', 'uttapam'] },
  { slug: 'rolls', food: 'Rolls & Wraps', icon: '🌯', words: ['roll', 'wrap', 'frankie', 'shawarma'] },
  { slug: 'desserts', food: 'Desserts', icon: '🍨', words: ['dessert', 'ice cream', 'cake', 'sweet', 'gulab'] },
  { slug: 'beverages', food: 'Chai & Coffee', icon: '☕', words: ['chai', 'tea', 'coffee', 'shake', 'juice'] },
];

// ───────────────────────── state ─────────────────────────
const S = {
  user: null, profile: null, data: {}, loaded: new Set(), need: [], unsubs: [], profileUnsub: null,
  authView: 'login', authMethod: 'email', phoneConfirm: null, recaptcha: null,
  pending: false, renderedRoute: '',
};

// ───────────────────────── feedback ─────────────────────────
function toast(title, type = 'info', body = '') {
  const host = $('#toasts');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-ic">${icon(type === 'error' ? 'x' : type === 'success' ? 'check' : 'sparkle')}</span><div><b>${esc(title)}</b>${body ? `<span>${esc(body)}</span>` : ''}</div>`;
  host.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, type === 'error' ? 5200 : 3400);
}

function friendly(err) {
  const code = err?.code || '';
  const map = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'Incorrect email or password.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/email-already-in-use': 'An account already exists with this email. Try signing in.',
    'auth/weak-password': 'Password is too weak — use at least 8 characters with letters and numbers.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed.',
    'auth/cancelled-popup-request': 'The Google sign-in window was closed.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled yet in the Firebase console.',
    'auth/invalid-phone-number': 'Enter a valid phone number with country code, e.g. +91 98765 43210.',
    'auth/missing-phone-number': 'Enter your phone number.',
    'auth/invalid-verification-code': 'That OTP is incorrect. Check the SMS and try again.',
    'auth/code-expired': 'The OTP has expired. Request a new code.',
    'auth/network-request-failed': 'Network error — check your connection.',
    'auth/requires-recent-login': 'Please sign in again to complete this action.',
    'auth/unauthorized-domain': 'This domain is not authorised for sign-in. Add it under Authentication → Settings → Authorized domains.',
    'auth/billing-not-enabled': 'Phone sign-in needs billing enabled on the Firebase project (or a test phone number).',
    'auth/quota-exceeded': 'SMS quota exceeded for today. Try a test phone number.',
    'auth/captcha-check-failed': 'reCAPTCHA check failed. Refresh and try again.',
    'permission-denied': 'You do not have permission for this action.',
    unavailable: 'Firestore is unreachable — check your connection.',
    'failed-precondition': 'Firestore is not ready. Make sure the database has been created.',
  };
  return map[code] || err?.message?.replace(/^Firebase:\s*/, '').replace(/\s*\(.*\)\.?$/, '') || 'Something went wrong.';
}

function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  btn.classList.toggle('busy', busy);
}
async function run(btn, fn) {
  if (btn?.disabled) return;
  setBusy(btn, true);
  try { return await fn(); } catch (e) { console.error(e); toast(e.userMessage || friendly(e), 'error'); } finally { setBusy(btn, false); }
}
const fail = (msg) => { const e = new Error(msg); e.userMessage = msg; throw e; };

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'), ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight; c.classList.add('on');
  const colors = ['#fc8019', '#ffb070', '#12a150', '#ffd166', '#ef476f', '#7b61ff'];
  const parts = Array.from({ length: 150 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colors[(Math.random() * colors.length) | 0],
  }));
  const start = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of parts) {
      p.vy += 0.42; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
    if (t - start < 2600) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, c.width, c.height); c.classList.remove('on'); }
  })(start);
}

// ───────────────────────── modal ─────────────────────────
function modal(html, cls = '') {
  const m = $('#modal');
  m.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true"><button class="x" data-action="close-modal" aria-label="Close">${icon('x')}</button>${html}</div>`;
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('input, textarea, select', m)?.focus(), 60);
}
function closeModal() {
  const m = $('#modal');
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  setTimeout(() => { if (!m.classList.contains('open')) m.innerHTML = ''; }, 250);
  flushRender();
}

// ───────────────────────── auth screens ─────────────────────────
function authLayout(inner) {
  return `<div class="auth-shell">
    <section class="auth-story">
      <div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
      <div class="brand light">${logo()}<span>Let's <strong>Connect</strong></span></div>
      <div class="auth-copy">
        <span class="eyebrow light">DEMAND-FIRST CAMPUS FOOD</span>
        <h1>Where collective cravings become <em>smarter savings.</em></h1>
        <p>Share what you crave, find your crowd, and unlock restaurant-approved prices together — delivered to your campus on schedule.</p>
        <div class="auth-steps">
          ${['Crave', 'Connect', 'Unlock', 'Collect'].map((s, i) => `<div style="--i:${i}"><b>${i + 1}</b><span>${s}</span></div>`).join('')}
        </div>
      </div>
      <div class="food-float" aria-hidden="true">${['🍛', '🍕', '🍜', '🥪', '🍔', '🍨'].map((f, i) => `<span style="--i:${i}">${f}</span>`).join('')}</div>
      <small class="auth-disclosure">Swiggy Food for Thought 2.0 · RIT Islampur · Prototype</small>
    </section>
    <section class="auth-panel"><div class="login-card">${inner}</div></section>
  </div>`;
}
const logo = (cls = '') => `<span class="logo-mark ${cls}"><i></i><i></i><i></i></span>`;

function strengthMeter() {
  return `<div class="strength" data-strength="0"><i></i><i></i><i></i><i></i><small>Use 8+ characters with letters & numbers</small></div>`;
}
function passwordScore(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  if (!(/[a-z]/i.test(p) && /\d/.test(p))) s = Math.min(s, 1);
  return s;
}

function renderAuth() {
  const v = S.authView;
  let inner;
  if (v === 'reset') {
    inner = `<div class="mobile-brand">${logo()}<span>Let's <b>Connect</b></span></div>
      <span class="welcome-icon">${icon('lock')}</span>
      <h2>Reset your password</h2><p class="muted">We'll email you a secure link to choose a new password.</p>
      <form data-form="reset" novalidate>
        ${field('Email address', `<input name="email" type="email" autocomplete="email" required placeholder="you@college.edu">`, 'mail')}
        <button class="btn primary full" type="submit"><span>Send reset link</span>${icon('arrow')}</button>
      </form>
      <button class="link-btn center" data-action="auth-view" data-view="login">← Back to sign in</button>`;
  } else {
    const signup = v === 'signup';
    const m = S.authMethod;
    inner = `<div class="mobile-brand">${logo()}<span>Let's <b>Connect</b></span></div>
      <h2>${signup ? 'Create your account' : 'Welcome back'}</h2>
      <p class="muted">${signup ? 'Join your campus food community in under a minute.' : 'Sign in to continue to Let’s Connect.'}</p>
      <div class="seg" role="tablist">
        <button class="${!signup ? 'on' : ''}" data-action="auth-view" data-view="login">Sign in</button>
        <button class="${signup ? 'on' : ''}" data-action="auth-view" data-view="signup">Create account</button>
        <i></i>
      </div>
      <button class="btn google full" data-action="google">${GOOGLE_G}<span>Continue with Google</span></button>
      <div class="or"><span>or</span></div>
      <div class="method-tabs">
        <button class="${m === 'email' ? 'on' : ''}" data-action="auth-method" data-method="email">${icon('mail')} Email</button>
        <button class="${m === 'phone' ? 'on' : ''}" data-action="auth-method" data-method="phone">${icon('phone')} Phone</button>
      </div>
      ${m === 'phone' ? phoneForm() : signup ? signupForm() : loginForm()}
      <div class="security-note">${icon('shield')}<p><b>Secured by Firebase Authentication</b>Passwords are never stored by this app. Data access is enforced by Firestore security rules.</p></div>`;
  }
  $('#app').innerHTML = authLayout(`<div class="auth-anim">${inner}</div>`);
}

function field(label, input, ic, extra = '') {
  return `<label class="field"><span class="field-label">${label}</span><div class="input-wrap">${ic ? icon(ic) : ''}${input}${extra}</div><small class="field-err"></small></label>`;
}
const eyeBtn = `<button type="button" class="eye" data-action="toggle-pass" aria-label="Show password">${icon('eye')}</button>`;

function loginForm() {
  return `<form data-form="login" novalidate>
    ${field('Email address', '<input name="email" type="email" autocomplete="email" required placeholder="you@college.edu">', 'mail')}
    ${field('Password', '<input name="password" type="password" autocomplete="current-password" required placeholder="Your password">', 'lock', eyeBtn)}
    <div class="row-between"><label class="check"><input type="checkbox" name="remember" checked><span></span>Keep me signed in</label>
    <button type="button" class="link-btn" data-action="auth-view" data-view="reset">Forgot password?</button></div>
    <div class="form-error" role="alert"></div>
    <button class="btn primary full" type="submit"><span>Sign in</span>${icon('arrow')}</button>
  </form>`;
}
function signupForm() {
  return `<form data-form="signup" novalidate>
    <div class="role-pick">
      <label><input type="radio" name="role" value="student" checked><span><i>🎓</i><b>Student</b><small>Crave & save</small></span></label>
      <label><input type="radio" name="role" value="restaurant"><span><i>🍽️</i><b>Restaurant</b><small>Serve demand</small></span></label>
    </div>
    ${field('Full name', '<input name="name" autocomplete="name" required placeholder="Your name" maxlength="60">', 'user')}
    <div class="org-field" hidden>${field('Restaurant name', '<input name="org" maxlength="60" placeholder="e.g. Campus Biryani Kitchen">', 'chef')}</div>
    ${field('Email address', '<input name="email" type="email" autocomplete="email" required placeholder="you@college.edu">', 'mail')}
    ${field('Password', '<input name="password" type="password" autocomplete="new-password" required placeholder="Create a password" data-input="strength">', 'lock', eyeBtn)}
    ${strengthMeter()}
    ${field('Confirm password', '<input name="confirm" type="password" autocomplete="new-password" required placeholder="Repeat password">', 'lock')}
    <label class="check"><input type="checkbox" name="terms"><span></span>I understand this is a competition prototype using simulated orders and payments.</label>
    <div class="form-error" role="alert"></div>
    <button class="btn primary full" type="submit"><span>Create account</span>${icon('arrow')}</button>
  </form>`;
}
function phoneForm() {
  if (S.phoneConfirm) {
    return `<form data-form="otp" novalidate>
      <p class="muted small">Enter the 6-digit code sent to <b>${esc(S.phoneNumber)}</b></p>
      <input class="otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required>
      <div class="form-error" role="alert"></div>
      <button class="btn primary full" type="submit"><span>Verify & continue</span>${icon('arrow')}</button>
      <button type="button" class="link-btn center" data-action="phone-reset">Use a different number</button>
    </form>`;
  }
  return `<form data-form="phone" novalidate>
    ${field('Mobile number', '<input name="phone" type="tel" autocomplete="tel" required placeholder="+91 98765 43210" value="+91 ">', 'phone')}
    <label class="check"><input type="checkbox" name="remember" checked><span></span>Keep me signed in</label>
    <div class="form-error" role="alert"></div>
    <button class="btn primary full" type="submit" id="phone-submit"><span>Send OTP</span>${icon('arrow')}</button>
    <div id="recaptcha-box"></div>
    <small class="muted small center-text">Protected by reCAPTCHA. Standard SMS rates may apply.</small>
  </form>`;
}

function formError(form, msg, fields = {}) {
  $$('.field', form).forEach((f) => f.classList.remove('bad'));
  for (const [name, m] of Object.entries(fields)) {
    const input = form.elements[name];
    const f = input?.closest('.field');
    if (f) { f.classList.add('bad'); $('.field-err', f).textContent = m; }
  }
  const box = $('.form-error', form);
  if (box) { box.textContent = msg || ''; box.classList.toggle('show', !!msg); }
  if (msg || Object.keys(fields).length) {
    const card = form.closest('.login-card, .modal, .panel');
    card?.classList.remove('shake'); void card?.offsetWidth; card?.classList.add('shake');
  }
}

async function persistence(remember) {
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
}

const FORMS = {};
FORMS.login = async (form, btn) => {
  const email = form.email.value.trim(), password = form.password.value;
  const fields = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fields.email = 'Enter a valid email address.';
  if (!password) fields.password = 'Enter your password.';
  if (Object.keys(fields).length) return formError(form, '', fields);
  setBusy(btn, true);
  try {
    await persistence(form.remember.checked);
    await signInWithEmailAndPassword(auth, email, password);
  } catch (e) { formError(form, friendly(e)); } finally { setBusy(btn, false); }
};
FORMS.signup = async (form, btn) => {
  const f = Object.fromEntries(new FormData(form));
  const fields = {};
  if (f.name.trim().length < 2) fields.name = 'Enter your name.';
  if (f.role === 'restaurant' && (f.org || '').trim().length < 2) fields.org = 'Enter your restaurant name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) fields.email = 'Enter a valid email address.';
  if (f.password.length < 8 || !/[a-z]/i.test(f.password) || !/\d/.test(f.password)) fields.password = 'Use 8+ characters with letters and numbers.';
  if (f.confirm !== f.password) fields.confirm = 'Passwords do not match.';
  if (Object.keys(fields).length) return formError(form, '', fields);
  if (!form.terms.checked) return formError(form, 'Please acknowledge the prototype notice to continue.');
  setBusy(btn, true);
  try {
    await persistence(true);
    S.signupProfile = { name: f.name.trim(), role: f.role, org: f.role === 'restaurant' ? f.org.trim() : 'RIT Islampur' };
    const cred = await createUserWithEmailAndPassword(auth, f.email.trim(), f.password);
    await updateProfile(cred.user, { displayName: f.name.trim() });
    sendEmailVerification(cred.user).catch(() => {});
  } catch (e) { S.signupProfile = null; formError(form, friendly(e)); } finally { setBusy(btn, false); }
};
FORMS.reset = async (form, btn) => {
  const email = form.email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return formError(form, '', { email: 'Enter a valid email address.' });
  await run(btn, async () => {
    await sendPasswordResetEmail(auth, email);
    toast('Check your inbox', 'success', 'If an account exists, a reset link is on its way.');
    S.authView = 'login'; renderAuth();
  });
};
FORMS.phone = async (form, btn) => {
  const phone = form.phone.value.replace(/[^\d+]/g, '');
  if (!/^\+\d{10,15}$/.test(phone)) return formError(form, '', { phone: 'Include country code, e.g. +919876543210.' });
  setBusy(btn, true);
  try {
    await persistence(form.remember.checked);
    if (S.recaptcha) { try { S.recaptcha.clear(); } catch { /* ignore */ } }
    S.recaptcha = new RecaptchaVerifier(auth, 'recaptcha-box', { size: 'invisible' });
    S.phoneConfirm = await signInWithPhoneNumber(auth, phone, S.recaptcha);
    S.phoneNumber = phone;
    toast('OTP sent', 'success', `Code sent to ${phone}`);
    renderAuth();
  } catch (e) {
    formError(form, friendly(e));
    try { S.recaptcha?.clear(); } catch { /* ignore */ }
    S.recaptcha = null;
  } finally { setBusy(btn, false); }
};
FORMS.otp = async (form, btn) => {
  const code = form.code.value.replace(/\D/g, '');
  if (code.length !== 6) return formError(form, 'Enter the 6-digit code.');
  setBusy(btn, true);
  try { await S.phoneConfirm.confirm(code); S.phoneConfirm = null; } catch (e) { formError(form, friendly(e)); } finally { setBusy(btn, false); }
};

async function googleSignIn(btn) {
  setBusy(btn, true);
  try {
    await persistence(true);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, provider); } catch (e) {
      if (e.code === 'auth/popup-blocked') return signInWithRedirect(auth, provider);
      throw e;
    }
  } catch (e) { toast(friendly(e), 'error'); } finally { setBusy(btn, false); }
}

// ───────────────────────── onboarding (new Google / phone users) ─────────────────────────
function renderOnboarding() {
  const u = S.user;
  const sp = S.signupProfile;
  $('#app').innerHTML = authLayout(`<div class="auth-anim">
    <span class="welcome-icon">${icon('sparkle')}</span>
    <h2>Complete your profile</h2>
    <p class="muted">Signed in as <b>${esc(u.email || u.phoneNumber || 'new user')}</b>. Tell us how you'll use Let's Connect.</p>
    <form data-form="onboard" novalidate>
      <div class="role-pick">
        <label><input type="radio" name="role" value="student" ${sp?.role !== 'restaurant' ? 'checked' : ''}><span><i>🎓</i><b>Student</b><small>Crave & save</small></span></label>
        <label><input type="radio" name="role" value="restaurant" ${sp?.role === 'restaurant' ? 'checked' : ''}><span><i>🍽️</i><b>Restaurant</b><small>Serve demand</small></span></label>
      </div>
      ${field('Full name', `<input name="name" required maxlength="60" value="${esc(sp?.name || u.displayName || '')}" placeholder="Your name">`, 'user')}
      <div class="org-field" ${sp?.role === 'restaurant' ? '' : 'hidden'}>${field('Restaurant name', `<input name="org" maxlength="60" value="${esc(sp?.role === 'restaurant' ? sp.org : '')}" placeholder="e.g. Campus Biryani Kitchen">`, 'chef')}</div>
      <div class="form-error" role="alert"></div>
      <button class="btn primary full" type="submit"><span>Continue</span>${icon('arrow')}</button>
    </form>
    <button class="link-btn center" data-action="logout">Sign out</button>
    <p class="muted small center-text">Operations and BI staff accounts are assigned by an administrator.</p>
  </div>`);
}
FORMS.onboard = async (form, btn) => {
  const f = Object.fromEntries(new FormData(form));
  const fields = {};
  if ((f.name || '').trim().length < 2) fields.name = 'Enter your name.';
  if (f.role === 'restaurant' && (f.org || '').trim().length < 2) fields.org = 'Enter your restaurant name.';
  if (Object.keys(fields).length) return formError(form, '', fields);
  await createProfile({ name: f.name.trim(), role: f.role, org: f.role === 'restaurant' ? f.org.trim() : 'RIT Islampur' }, btn);
};
async function createProfile(p, btn) {
  const u = S.user;
  return run(btn, async () => {
    await setDoc(doc(db, 'users', u.uid), {
      name: p.name, role: p.role, org: p.org, email: u.email || null, phone: u.phoneNumber || null, createdAt: serverTimestamp(),
    });
    if (!u.displayName) updateProfile(u, { displayName: p.name }).catch(() => {});
    S.signupProfile = null;
    toast(`Welcome, ${firstName(p.name)}!`, 'success', p.role === 'student' ? 'Share your first craving to get started.' : 'Check campus demand and publish an offer.');
    return true;
  });
}

// ───────────────────────── session & data ─────────────────────────
function stopListeners() {
  S.unsubs.forEach((u) => u());
  S.unsubs = [];
  S.data = {};
  S.loaded = new Set();
}
function listen(name, q) {
  S.need.push(name);
  S.unsubs.push(onSnapshot(q, (snap) => {
    S.data[name] = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
    S.loaded.add(name);
    scheduleRender();
  }, (err) => {
    console.error(name, err);
    S.data[name] = [];
    S.loaded.add(name);
    toast(`Could not load ${name}`, 'error', friendly(err));
    scheduleRender();
  }));
}
function startRoleListeners() {
  stopListeners();
  S.need = [];
  S.wasReady = false;
  const uid = S.user.uid, role = S.profile.role;
  const col = (c) => collection(db, c);
  if (role === 'student') {
    listen('clusters', col('clusters'));
    listen('offers', query(col('offers'), where('status', '==', 'active')));
    listen('commitments', query(col('commitments'), where('uid', '==', uid)));
    listen('orders', query(col('orders'), where('uid', '==', uid)));
    listen('cravings', query(col('cravings'), where('uid', '==', uid)));
  } else if (role === 'restaurant') {
    listen('clusters', col('clusters'));
    listen('offers', query(col('offers'), where('restaurantId', '==', uid)));
    listen('orders', query(col('orders'), where('restaurantId', '==', uid)));
  } else if (role === 'fulfilment') {
    listen('orders', col('orders'));
    listen('batches', col('batches'));
  } else if (role === 'business') {
    listen('clusters', col('clusters'));
    listen('offers', col('offers'));
    listen('orders', col('orders'));
    listen('commitments', col('commitments'));
    listen('users', col('users'));
  }
}

function demoData(role) {
  const now = Date.now();
  const clusters = [
    { id: 'veg-biryani', food: 'Veg Biryani', icon: '🍛', count: 24, diet: 'Vegetarian', timeSlot: '7–8 PM', budgetLabel: '₹100–₹130' },
    { id: 'pizza', food: 'Pizza', icon: '🍕', count: 17, diet: 'Vegetarian', timeSlot: '8–9 PM', budgetLabel: '₹120–₹150' },
    { id: 'budget-dinner', food: 'Budget Dinner', icon: '🍱', count: 31, diet: 'Any', timeSlot: '7–8 PM', budgetLabel: 'Under ₹100' },
    { id: 'evening-snacks', food: 'Evening Snacks', icon: '🥪', count: 14, diet: 'Vegetarian', timeSlot: '5–6 PM', budgetLabel: 'Under ₹80' },
    { id: 'noodles', food: 'Noodles & Chinese', icon: '🍜', count: 9, diet: 'Any', timeSlot: '8–9 PM', budgetLabel: '₹90–₹120' },
  ];
  const offers = [
    { id: 'offer-biryani', restaurantId: 'demo-restaurant', restaurantName: 'Campus Spice Co.', clusterId: 'veg-biryani', food: 'Special Veg Dum Biryani', icon: '🍛', regular: 169, tierQty: [10, 20, 30], tierPrices: [139, 119, 109], capacity: 40, count: 18, simulated: 4, window: '7:15–7:30 PM', location: 'Main Campus Gate', status: 'active', expiresAt: now + 4 * 3600000, createdAt: now - 3600000 },
    { id: 'offer-pizza', restaurantId: 'demo-restaurant', restaurantName: 'Slice Campus', clusterId: 'pizza', food: 'Margherita Pizza Duo', icon: '🍕', regular: 199, tierQty: [10, 20], tierPrices: [149, 129], capacity: 25, count: 12, simulated: 3, window: '8:00–8:20 PM', location: 'Hostel Pickup Zone', status: 'active', expiresAt: now + 5 * 3600000, createdAt: now - 5400000 },
    { id: 'offer-snacks', restaurantId: 'demo-restaurant', restaurantName: 'Evening Adda', clusterId: 'evening-snacks', food: 'Loaded Sandwich + Fries', icon: '🥪', regular: 149, tierQty: [15, 25], tierPrices: [119, 99], capacity: 30, count: 9, simulated: 2, window: '5:30–5:45 PM', location: 'Academic Block', status: 'active', expiresAt: now + 3 * 3600000, createdAt: now - 2700000 },
  ];
  const orders = [
    { id: 'demo-order-1', uid: 'demo-user', restaurantId: 'demo-restaurant', restaurantName: 'Campus Spice Co.', food: 'Special Veg Dum Biryani', icon: '🍛', regular: 169, price: 119, status: 'Preparing', window: '7:15–7:30 PM', location: 'Main Campus Gate', pickupCode: '7K2P', createdAt: now - 1800000, updatedAt: now - 300000 },
    { id: 'demo-order-2', uid: 'demo-user', restaurantId: 'demo-restaurant', restaurantName: 'Slice Campus', food: 'Margherita Pizza Duo', icon: '🍕', regular: 199, price: 149, status: 'Collected', window: '8:00–8:20 PM', location: 'Hostel Pickup Zone', pickupCode: '4R8M', createdAt: now - 86400000, updatedAt: now - 82000000 },
  ];
  const commitments = [
    { id: 'demo-commit-1', uid: 'demo-user', offerId: 'offer-biryani', food: 'Special Veg Dum Biryani', icon: '🍛', budget: 120, status: 'active', createdAt: now - 1200000 },
  ];
  const cravings = [
    { id: 'demo-craving-1', uid: 'demo-user', clusterId: 'veg-biryani', diet: 'Vegetarian', budget: 120, time: '7 PM', pickup: 'Main Campus Gate', quantity: 1 },
  ];
  const batches = [
    { id: 'demo-batch-1', code: 'LC-2401', restaurantName: 'Campus Spice Co.', location: 'Main Campus Gate', partner: 'Campus Courier', status: 'Scheduled', orderIds: ['demo-order-1'], createdAt: now - 900000 },
  ];
  const users = [
    { id: 'demo-user', name: 'Aarav Student', role: 'student', org: 'RIT Islampur' },
    { id: 'demo-restaurant', name: 'Campus Spice Co.', role: 'restaurant', org: 'Campus Spice Co.' },
  ];
  if (role === 'student') return { clusters, offers, commitments, orders, cravings };
  if (role === 'restaurant') return { clusters, offers, orders };
  if (role === 'fulfilment') return { orders, batches };
  return { clusters, offers, orders, commitments, users };
}

onAuthStateChanged(auth, (user) => {
  S.profileUnsub?.(); S.profileUnsub = null;
  stopListeners();
  S.user = user; S.profile = null;
  const demoRole = new URLSearchParams(location.search).get('demo');
  if (demoRole && ROLE[demoRole]) {
    S.user = { uid: 'demo-user', email: null, emailVerified: true, phoneNumber: null, providerData: [] };
    S.profile = { id: 'demo-user', name: 'Demo ' + ROLE[demoRole].label, role: demoRole, org: 'RIT Islampur' };
    S.need = [];
    S.loaded = new Set();
    S.wasReady = false;
    S.data = demoData(demoRole);
    renderShell();
    return;
  }
  if (!user) { renderAuth(); return; }
  $('#app').innerHTML = splash();
  let lastRole = null;
  S.profileUnsub = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
    if (!snap.exists()) {
      S.profile = null; lastRole = null; stopListeners();
      if (S.signupProfile) { const p = S.signupProfile; S.signupProfile = null; if (await createProfile(p)) return; }
      return renderOnboarding();
    }
    S.profile = { id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) };
    if (!ROLE[S.profile.role]) { $('#app').innerHTML = authLayout('<h2>Account not configured</h2><p class="muted">Your account has an unknown role. Contact an administrator.</p><button class="btn ghost full" data-action="logout">Sign out</button>'); return; }
    if (S.profile.role !== lastRole) {
      lastRole = S.profile.role;
      startRoleListeners();
      renderShell();
    } else scheduleRender();
  }, (err) => {
    console.error(err);
    $('#app').innerHTML = authLayout(`<h2>Could not load your profile</h2><p class="muted">${esc(friendly(err))}</p><button class="btn ghost full" data-action="logout">Sign out</button>`);
  });
});

const splash = () => `<div class="splash">${logo('big')}<div class="splash-bar"><i></i></div></div>`;

// ───────────────────────── rendering ─────────────────────────
function route() {
  const r = location.hash.replace(/^#\/?/, '').split('?')[0];
  const nav = NAV[S.profile.role].map((n) => n[0]);
  return r === 'account' || nav.includes(r) ? r : nav[0];
}
function ready() { return S.need.every((n) => S.loaded.has(n)); }

function renderShell() {
  const p = S.profile, role = p.role;
  $('#app').innerHTML = `<div class="shell">
    <aside id="sidebar">
      <div class="brand light">${logo()}<span>Let's <strong>Connect</strong><small>Collective cravings. Smarter savings.</small></span></div>
      <div class="campus"><span>${ROLE[role].emoji}</span><div><small>${esc(ROLE[role].label.toUpperCase())}</small><b>${esc(p.org || 'RIT Islampur')}</b></div></div>
      <nav>${NAV[role].map(([id, ic, label]) => `<a href="#/${id}" data-nav="${id}">${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
      <div class="side-bottom">
        <a href="#/account" data-nav="account">${icon('user')}<span>Account & security</span></a>
        <div class="side-note"><small>PROTOTYPE</small><b>Demand first. Deals next.</b><p>Orders and payments are simulated.</p></div>
      </div>
    </aside>
    <div class="scrim" data-action="close-menu"></div>
    <div class="main">
      <header class="topbar">
        <button class="icon-btn menu" data-action="open-menu" aria-label="Open menu">${icon('menu')}</button>
        <div class="top-title"><b id="page-title">${ROLE[role].title}</b><small><span class="live-dot"></span>${new URLSearchParams(location.search).has('demo') ? 'Demo mode · fictional data' : 'Live · synced with Firestore'}</small></div>
        <div class="user-chip" tabindex="0">
          <span class="avatar">${esc(initials(p.name))}</span>
          <div><b>${esc(p.name)}</b><small>${esc(ROLE[role].label)}</small></div>
          <div class="user-menu">
            <a href="#/account">${icon('user')} Account & security</a>
            <button data-action="logout">${icon('logout')} Sign out</button>
          </div>
        </div>
      </header>
      ${verifyBanner()}
      <main id="view"></main>
    </div>
  </div>`;
  S.renderedRoute = '';
  renderView(true);
}
function verifyBanner() {
  const u = S.user;
  if (!u?.email || u.emailVerified || !(u.providerData || []).some((p) => p.providerId === 'password')) return '';
  return `<div class="banner">${icon('mail')}<span>Please verify <b>${esc(u.email)}</b> — check your inbox for the link.</span><button class="link-btn" data-action="resend-verify">Resend</button><button class="link-btn" data-action="check-verify">I've verified</button></div>`;
}

function scheduleRender() {
  if (!S.profile || !$('#view')) return;
  S.pending = true;
  if ($('#modal').classList.contains('open')) return;
  const a = document.activeElement;
  if (a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  requestAnimationFrame(() => { if (S.pending) renderView(false); });
}
function flushRender() { if (S.pending) setTimeout(() => scheduleRender(), 260); }
document.addEventListener('focusout', () => setTimeout(() => { if (S.pending && !$('#modal').classList.contains('open')) scheduleRender(); }, 50));

function renderView(animate) {
  const view = $('#view');
  if (!view || !S.profile) return;
  S.pending = false;
  const r = route();
  if (r !== S.renderedRoute) animate = true;
  S.renderedRoute = r;
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === r));
  const label = r === 'account' ? 'Account & security' : NAV[S.profile.role].find((n) => n[0] === r)[2];
  $('#page-title').textContent = label;
  document.title = `${label} · Let's Connect`;
  if (!ready()) { view.innerHTML = skeleton(); return; }
  if (!S.wasReady) { S.wasReady = true; animate = true; }
  const html = r === 'account' ? accountPage() : PAGES[S.profile.role][r]();
  view.innerHTML = html;
  view.classList.toggle('enter', animate);
  if (animate) { countUps(); window.scrollTo({ top: 0, behavior: 'instant' }); }
  tick();
  afterRender[r]?.();
}
function skeleton() {
  return `<div class="page"><div class="sk sk-title"></div><div class="metrics">${'<div class="sk sk-card"></div>'.repeat(4)}</div><div class="cards">${'<div class="sk sk-deal"></div>'.repeat(3)}</div></div>`;
}
function countUps() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count), isMoney = el.dataset.fmt === 'money';
    if (!Number.isFinite(target) || target === 0) return;
    const start = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min(1, (t - start) / dur), v = target * (1 - Math.pow(1 - k, 3));
      el.textContent = isMoney ? money(v) : Math.round(v).toLocaleString('en-IN');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function tick() { $$('[data-expires]').forEach((el) => { el.textContent = left(+el.dataset.expires); }); }
setInterval(tick, 1000);
window.addEventListener('hashchange', () => { if (S.profile) { closeMenu(); renderView(true); } });

// ───────────────────────── shared components ─────────────────────────
const metric = (label, value, sub, opts = {}) => `<div class="metric reveal" style="--i:${opts.i || 0}">
  <span class="metric-ic ${opts.tone || ''}">${icon(opts.icon || 'chart')}</span>
  <small>${label}</small>
  <b ${typeof value === 'number' ? `data-count="${value}" ${opts.money ? 'data-fmt="money"' : ''}` : ''}>${typeof value === 'number' ? (opts.money ? money(value) : value.toLocaleString('en-IN')) : esc(value)}</b>
  <span>${sub}</span></div>`;
const pageHead = (eyebrow, title, sub, actions = '') => `<div class="page-head reveal"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="head-actions">${actions}</div>` : ''}</div>`;
const empty = (emoji, title, sub, action = '') => `<div class="empty reveal"><span>${emoji}</span><b>${title}</b><p>${sub}</p>${action}</div>`;
const statusPill = (s) => {
  const tone = s === 'Collected' || s === 'Completed' ? 'green' : s === 'Confirmed' ? 'blue' : s === 'Preparing' ? 'amber' : s === 'Ready for pickup' ? 'violet' : 'orange';
  return `<span class="pill ${tone}">${esc(s)}</span>`;
};

function offerInfo(o) {
  const total = (o.count || 0) + (o.simulated || 0);
  const tiers = (o.tierQty || []).map((q, i) => [q, o.tierPrices[i]]);
  let unlocked = null;
  tiers.forEach((t) => { if (total >= t[0]) unlocked = t; });
  const next = tiers.find((t) => t[0] > total) || null;
  const exp = ms(o.expiresAt);
  const state = o.status === 'closed' ? 'closed' : exp <= Date.now() ? 'expired' : total >= o.capacity ? 'full' : 'active';
  return { ...o, total, tiers, unlocked, next, exp, state };
}
function eligibleIndex(o, budget) {
  const total = (o.count || 0) + (o.simulated || 0);
  let best = -1;
  (o.tierQty || []).forEach((q, i) => {
    if (total >= q && o.tierPrices[i] <= budget && (best < 0 || o.tierPrices[i] < o.tierPrices[best])) best = i;
  });
  return best;
}
function tierTrack(o) {
  const max = Math.max(o.capacity, o.tiers.at(-1)?.[0] || 1);
  const pct = Math.min(100, (o.total / max) * 100);
  return `<div class="track"><i class="fill" style="--w:${pct}%"></i>${o.tiers.map((t) => `<span class="mark ${o.total >= t[0] ? 'on' : ''}" style="left:${(t[0] / max) * 100}%"><em>${money(t[1])}</em></span>`).join('')}</div>`;
}
function dealCard(raw, i = 0, mode = 'student') {
  const o = offerInfo(raw);
  const mine = mode === 'student' ? (S.data.commitments || []).find((c) => c.offerId === o.id && c.status !== 'cancelled') : null;
  const price = o.unlocked ? o.unlocked[1] : o.tiers[0]?.[1];
  let action = '';
  if (mode === 'student') {
    action = mine ? `<a class="btn soft sm" href="#/orders">${icon('check')} ${mine.status === 'confirmed' ? 'Ordered' : 'Joined'}</a>`
      : o.state === 'active' ? `<button class="btn primary sm" data-action="join" data-id="${o.id}">Join deal</button>` : `<span class="pill gray">${o.state}</span>`;
  } else {
    action = o.state === 'active' || o.state === 'full'
      ? `<button class="btn ghost sm" data-action="simulate" data-id="${o.id}" title="Adds simulated commitments for demo purposes">${icon('bolt')} +5 demo</button><button class="btn soft sm" data-action="close-offer" data-id="${o.id}">Close</button>`
      : `<span class="pill gray">${o.state}</span>`;
  }
  return `<article class="deal reveal ${o.state !== 'active' ? 'dim' : ''}" style="--i:${i}">
    <div class="food-art"><span class="food-emoji">${esc(o.icon || '🍽️')}</span><span class="live-tag">${o.state === 'active' ? '<i></i> LIVE DEAL' : o.state.toUpperCase()}</span>
      ${o.unlocked ? `<span class="save-tag">Save ${money(o.regular - o.unlocked[1])}</span>` : ''}</div>
    <div class="deal-body">
      <small>${esc(o.restaurantName)} · ${esc(o.location)}</small>
      <h3>${esc(o.food)}</h3>
      <div class="price"><b>${money(price)}</b><s>${money(o.regular)}</s>${o.unlocked ? '<em>Unlocked</em>' : `<em class="lock">Unlocks at ${o.tiers[0]?.[0]}</em>`}</div>
      ${tierTrack(o)}
      <div class="between small"><span><b>${o.total}</b> / ${o.capacity} joined</span><span>${o.next ? `${o.next[0] - o.total} more → ${money(o.next[1])}` : '🎉 Best price unlocked'}</span></div>
      <div class="deal-foot"><span class="muted small">${icon('clock')} <span data-expires="${o.exp}">${left(o.exp)}</span> · ${esc(o.window)}</span><div class="btns">${action}</div></div>
    </div>
  </article>`;
}

// ───────────────────────── student pages ─────────────────────────
const PAGES = { student: {}, restaurant: {}, fulfilment: {}, business: {} };
const afterRender = {};

function studentStats() {
  const orders = S.data.orders || [];
  const saved = orders.reduce((a, o) => a + (o.regular - o.price), 0);
  return { orders, saved };
}

PAGES.student.home = () => {
  const clusters = [...(S.data.clusters || [])].sort((a, b) => b.count - a.count);
  const total = clusters.reduce((a, c) => a + (c.count || 0), 0);
  const offers = (S.data.offers || []).map(offerInfo).filter((o) => o.state === 'active');
  const active = (S.data.commitments || []).filter((c) => c.status === 'active');
  const { saved } = studentStats();
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `<section class="hero reveal">
      <div class="hero-copy">
        <span class="chip"><i class="live-dot"></i> ${greet}, ${esc(firstName(S.profile.name))} 👋</span>
        <h1>Your cravings.<br><span class="grad">Our collective power.</span></h1>
        <p>Tell us what you're craving. When enough classmates want the same thing, restaurants unlock prices nobody gets alone.</p>
        <button class="ai-cta" data-action="craving"><span class="ai-ic">${icon('sparkle')}</span><div><small>AI CRAVING ASSISTANT</small><b>“I want veg biryani under ₹120 at 7 PM”</b></div>${icon('arrow')}</button>
        <div class="hero-stats">
          <div><b data-count="${total}">${total}</b><small>campus cravings</small></div>
          <div><b data-count="${offers.length}">${offers.length}</b><small>live deals</small></div>
          <div><b data-count="${saved}" data-fmt="money">${money(saved)}</b><small>you've saved</small></div>
        </div>
      </div>
      <div class="pulse" aria-hidden="true">
        <i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i>
        <div class="pulse-core"><small>LIVE AT RIT</small><b>${total}</b><span>cravings</span></div>
        ${clusters.slice(0, 4).map((c, i) => `<div class="orb o${i + 1}"><span>${esc(c.icon)}</span><b>${c.count}</b><small>${esc(c.food)}</small></div>`).join('')}
      </div>
    </section>
    ${active.length ? `<section class="pad reveal" style="--i:1"><div class="heading"><div><span class="eyebrow">YOUR COMMITMENTS</span><h2>Waiting on your crowd</h2></div><a class="link" href="#/orders">Manage →</a></div>
      <div class="mini-list">${active.map((c) => commitmentRow(c)).join('')}</div></section>` : ''}
    <section class="pad"><div class="heading reveal"><div><span class="eyebrow">COLLECTIVE DEALS</span><h2>Your campus is unlocking</h2></div><a class="link" href="#/deals">View all →</a></div>
      ${offers.length ? `<div class="cards">${offers.slice(0, 3).map((o, i) => dealCard(o, i)).join('')}</div>` : empty('🍽️', 'No live deals yet', 'Share a craving — restaurants publish offers when demand builds up.', `<button class="btn primary" data-action="craving">${icon('sparkle')} Share a craving</button>`)}
    </section>
    <section class="how reveal">${[['🗣️', 'Crave', 'Tell the assistant what, when and your max budget.'], ['🤝', 'Connect', 'Your craving joins an anonymous campus demand cluster.'], ['🔓', 'Unlock', 'More people → lower restaurant-approved price tiers.'], ['🛍️', 'Collect', 'Scheduled campus delivery with a secure pickup code.']].map((s, i) => `<div style="--i:${i}"><span>${s[0]}</span><b>${s[1]}</b><p>${s[2]}</p></div>`).join('')}</section>`;
};

function commitmentRow(c) {
  const raw = (S.data.offers || []).find((o) => o.id === c.offerId);
  if (!raw) return `<div class="mini"><span class="mini-ic">${esc(c.icon)}</span><div><b>${esc(c.food)}</b><small>Deal no longer live · budget ${money(c.budget)}</small></div><button class="btn soft sm" data-action="cancel-commit" data-id="${c.id}">Cancel</button></div>`;
  const o = offerInfo(raw);
  const idx = eligibleIndex(o, c.budget);
  const target = o.tiers.find((t) => t[1] <= c.budget);
  const msg = idx >= 0 ? `${money(o.tierPrices[idx])} unlocked within your ${money(c.budget)} budget`
    : target ? `Activates at ${target[0]} people (${money(target[1])}) · ${target[0] - o.total} to go` : `No tier fits ${money(c.budget)} — raise your budget`;
  return `<div class="mini ${idx >= 0 ? 'ok' : ''}"><span class="mini-ic">${esc(o.icon)}</span>
    <div><b>${esc(o.food)}</b><small>${esc(o.restaurantName)} · ${msg}</small>${tierTrack(o)}</div>
    <div class="btns">${idx >= 0 ? `<button class="btn primary sm" data-action="checkout" data-id="${c.id}">Confirm order</button>` : `<button class="btn ghost sm" data-action="edit-budget" data-id="${c.id}">Raise budget</button>`}
    <button class="btn soft sm" data-action="cancel-commit" data-id="${c.id}">Cancel</button></div></div>`;
}

PAGES.student.cravings = () => {
  const clusters = [...(S.data.clusters || [])].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...clusters.map((c) => c.count));
  const mine = new Set((S.data.cravings || []).map((k) => k.clusterId));
  return `<div class="page">${pageHead('LIVE CAMPUS DEMAND', 'Craving radar', 'Anonymous, aggregated interest from your campus. Interest is not an order — you only pay after you confirm.', `<button class="btn primary" data-action="craving">${icon('plus')} Share a craving</button>`)}
    ${clusters.length ? `<div class="radar-list">${clusters.map((c, i) => `<article class="reveal ${mine.has(c.id) ? 'mine' : ''}" style="--i:${i}">
      <span class="big-icon">${esc(c.icon)}</span>
      <div class="grow"><h3>${esc(c.food)} ${mine.has(c.id) ? '<span class="pill green">You\'re in</span>' : ''}</h3><p>${esc(c.diet)} · ${esc(c.budgetLabel)} · ${esc(c.timeSlot)}</p><div class="bar"><i style="--w:${(c.count / max) * 100}%"></i></div></div>
      <div class="demand"><b>${c.count}</b><small>interested</small></div>
      <button class="btn ${mine.has(c.id) ? 'soft' : 'ghost'} sm" data-action="craving" data-food="${esc(c.food)}">${mine.has(c.id) ? 'Update' : 'Join demand'}</button>
    </article>`).join('')}</div>` : empty('📡', 'No cravings yet', 'Be the first on campus to share what you want to eat.', `<button class="btn primary" data-action="craving">${icon('sparkle')} Share a craving</button>`)}</div>`;
};

PAGES.student.deals = () => {
  const offers = (S.data.offers || []).map(offerInfo).filter((o) => o.state !== 'expired').sort((a, b) => b.total - a.total);
  return `<div class="page">${pageHead('ACTIVE CAMPUS DEALS', 'More people. Better prices.', 'Restaurant-approved price tiers unlock as eligible commitments grow. Your budget lock means you never pay more than you authorise.')}
    ${offers.length ? `<div class="cards">${offers.map((o, i) => dealCard(o, i)).join('')}</div>` : empty('🏷️', 'No live deals right now', 'Deals appear here the moment a restaurant responds to campus demand.')}</div>`;
};

const ORDER_STAGES = [['Confirmed', ['Confirmed']], ['Preparing', ['Preparing']], ['Ready', ['Ready for pickup', 'Scheduled', 'Partner assigned']], ['On the way', ['Picked up', 'Out for delivery']], ['At campus', ['Arrived at campus']], ['Collected', ['Collected']]];
function orderTimeline(status) {
  const idx = ORDER_STAGES.findIndex((s) => s[1].includes(status));
  return `<div class="timeline">${ORDER_STAGES.map((s, i) => `<div class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i>${i <= idx ? icon('check') : ''}</i><span>${s[0]}</span></div>`).join('')}</div>`;
}
PAGES.student.orders = () => {
  const active = (S.data.commitments || []).filter((c) => c.status === 'active');
  const orders = [...(S.data.orders || [])].sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return `<div class="page">${pageHead('CONNECTED ORDER TRACKING', 'Orders & commitments', 'Commitments become orders only when you explicitly confirm at an unlocked price.')}
    ${active.length ? `<h3 class="sub-h reveal">Active commitments</h3><div class="mini-list">${active.map(commitmentRow).join('')}</div>` : ''}
    <h3 class="sub-h reveal">Your orders</h3>
    ${orders.length ? orders.map((o, i) => `<article class="order reveal ${o.status === 'Arrived at campus' ? 'glow' : ''}" style="--i:${i}">
      <div class="order-top"><span class="mini-ic lg">${esc(o.icon)}</span><div class="grow"><div class="row">${statusPill(o.status)}<small class="muted">#${esc(o.id.slice(-6).toUpperCase())} · ${ago(ms(o.createdAt))}</small></div><h2>${esc(o.food)}</h2><p>${esc(o.restaurantName)} · ${esc(o.window)} · ${esc(o.location)}</p></div>
        <div class="price-col"><small>YOU PAID</small><b>${money(o.price)}</b><span class="green-text">Saved ${money(o.regular - o.price)}</span></div>
        ${o.status !== 'Collected' ? `<div class="pickup"><small>PICKUP CODE</small><b>${esc(o.pickupCode)}</b><span>Show at handover</span></div>` : ''}</div>
      ${orderTimeline(o.status)}
    </article>`).join('') : empty('🛍️', 'No orders yet', 'Join a deal and confirm once your price unlocks.', '<a class="btn primary" href="#/deals">Browse deals</a>')}</div>`;
};

PAGES.student.savings = () => {
  const { orders, saved } = studentStats();
  const done = orders.filter((o) => o.status === 'Collected');
  const spend = orders.reduce((a, o) => a + o.price, 0);
  const counts = {};
  orders.forEach((o) => { counts[o.food] = (counts[o.food] || 0) + 1; });
  const fav = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  const maxSave = Math.max(1, ...orders.map((o) => o.regular - o.price));
  const badges = [['🥇', 'First collective order', orders.length >= 1], ['💰', 'Saved ₹100+', saved >= 100], ['🔥', '3 orders', orders.length >= 3], ['📡', 'Shared 3 cravings', (S.data.cravings || []).length >= 3], ['✅', 'Picked up an order', done.length >= 1]];
  return `<div class="page">${pageHead('YOUR IMPACT', `Hello, ${esc(firstName(S.profile.name))}.`, 'Calculated live from your orders.')}
    <div class="metrics">${metric('TOTAL SAVED', saved, 'vs regular menu price', { money: true, icon: 'wallet', tone: 'green' })}${metric('ORDERS', orders.length, `${done.length} collected`, { i: 1, icon: 'bag' })}${metric('AVERAGE MEAL', orders.length ? Math.round(spend / orders.length) : 0, 'per order', { money: true, i: 2, icon: 'tag' })}${metric('FAVOURITE', fav, 'most ordered', { i: 3, icon: 'sparkle', tone: 'violet' })}</div>
    <div class="split">
      <div class="panel reveal"><h3>Savings per order</h3>${orders.length ? orders.slice(0, 8).map((o) => `<div class="chart-row"><span>${esc(o.icon)} ${esc(o.food)}</span><div class="bar"><i style="--w:${((o.regular - o.price) / maxSave) * 100}%"></i></div><b>${money(o.regular - o.price)}</b></div>`).join('') : '<p class="muted">Your savings chart appears after your first order.</p>'}</div>
      <div class="panel reveal"><h3>Achievements</h3><div class="badges">${badges.map((b) => `<div class="badge ${b[2] ? 'on' : ''}"><span>${b[0]}</span><small>${b[1]}</small></div>`).join('')}</div></div>
    </div>
    <div class="panel reveal"><h3>My cravings</h3>${(S.data.cravings || []).length ? `<div class="mini-list">${S.data.cravings.map((k) => {
      const c = (S.data.clusters || []).find((x) => x.id === k.clusterId);
      return `<div class="mini"><span class="mini-ic">${esc(c?.icon || '🍽️')}</span><div><b>${esc(c?.food || k.clusterId)}</b><small>${esc(k.diet)} · up to ${money(k.budget)} · ${esc(k.time)} · ${esc(k.pickup)} · ×${k.quantity}</small></div><button class="btn soft sm" data-action="delete-craving" data-id="${k.id}">${icon('trash')} Remove</button></div>`;
    }).join('')}</div>` : '<p class="muted">No cravings shared yet.</p>'}</div>
    <div class="notice reveal">${icon('shield')}<div><b>Privacy by design</b><p>Restaurants only see aggregated demand counts — never your name or contact details.</p></div></div></div>`;
};

// craving assistant
function cravingModal(pref = '') {
  const food = pref || 'Veg Biryani';
  modal(`<span class="eyebrow">AI CRAVING ASSISTANT · RULE-BASED · EDITABLE</span><h2>What are you craving?</h2>
    <p class="muted">Describe it naturally — we'll extract the details for you to review.</p>
    <form data-form="craving" novalidate>
      <div class="ai-box"><textarea name="text" rows="2" maxlength="300">I want ${esc(food.toLowerCase())} under ₹120 at 7 PM</textarea><button type="button" class="btn ghost sm" data-action="parse-craving">${icon('sparkle')} Extract</button></div>
      <div class="form-grid">
        ${field('Food', `<input name="food" required maxlength="40" value="${esc(food)}">`)}
        ${field('Diet', `<select name="diet">${DIETS.map((d) => `<option>${d}</option>`).join('')}</select>`)}
        ${field('Max budget (₹, all-inclusive)', '<input name="budget" type="number" min="50" max="2000" value="120" required>')}
        ${field('Preferred time', '<input name="time" type="time" value="19:00" required>')}
        ${field('Pickup point', `<select name="pickup">${PICKUPS.map((p) => `<option>${p}</option>`).join('')}</select>`)}
        ${field('Quantity', '<input name="quantity" type="number" min="1" max="5" value="1" required>')}
      </div>
      <div class="notice compact">${icon('lock')}<div><b>Budget lock</b><p>You'll never be charged above your authorised total.</p></div></div>
      <div class="form-error" role="alert"></div>
      <button class="btn primary full" type="submit">${icon('users')}<span>Submit & find my crowd</span></button>
    </form>`);
}
function parseCraving(text) {
  const out = {};
  const b = text.match(/(?:₹|rs\.?\s*|inr\s*|under\s*₹?|below\s*₹?|budget\s*₹?)\s*(\d{2,4})/i);
  if (b) out.budget = +b[1];
  const t = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (t) { let h = +t[1] % 12; if (t[3].toLowerCase() === 'pm') h += 12; out.time = `${String(h).padStart(2, '0')}:${t[2] || '00'}`; }
  if (/non[- ]?veg|chicken|mutton|egg|fish/i.test(text)) out.diet = 'Non-vegetarian';
  else if (/vegan/i.test(text)) out.diet = 'Vegan';
  else if (/\bveg/i.test(text)) out.diet = 'Vegetarian';
  const foods = [['veg biryani', 'Veg Biryani'], ['chicken biryani', 'Chicken Biryani'], ['biryani', 'Biryani'], ['pizza', 'Pizza'], ['burger', 'Burger'], ['thali', 'Thali'], ['noodle', 'Noodles'], ['fried rice', 'Fried Rice'], ['momo', 'Momos'], ['dosa', 'Dosa'], ['idli', 'Idli'], ['sandwich', 'Sandwich'], ['samosa', 'Samosa'], ['roll', 'Rolls'], ['shawarma', 'Shawarma'], ['ice cream', 'Ice Cream'], ['cake', 'Cake'], ['coffee', 'Coffee'], ['chai', 'Chai'], ['shake', 'Milkshake']];
  const f = foods.find(([k]) => text.toLowerCase().includes(k));
  if (f) out.food = f[1];
  const q = text.match(/(\d)\s*(?:plates?|portions?|people|meals?|x\b)/i);
  if (q) out.quantity = Math.min(5, Math.max(1, +q[1]));
  if (/hostel/i.test(text)) out.pickup = 'Hostel Pickup Zone';
  else if (/academic|class|block/i.test(text)) out.pickup = 'Academic Block';
  return out;
}
function categorize(food) {
  const lower = food.toLowerCase();
  const cat = CATEGORIES.find((c) => c.words.some((w) => lower.includes(w)));
  if (cat) return cat;
  const slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'other';
  return { slug, food: food.replace(/\b\w/g, (m) => m.toUpperCase()), icon: '🍽️' };
}
FORMS.craving = async (form, btn) => {
  if (new URLSearchParams(location.search).has('demo')) {
    closeModal();
    toast('Demo mode', 'info', 'Sign in to save a new craving.');
    return;
  }
  const f = Object.fromEntries(new FormData(form));
  const fields = {};
  if (f.food.trim().length < 2) fields.food = 'What are you craving?';
  const budget = +f.budget, quantity = +f.quantity;
  if (!Number.isInteger(budget) || budget < 50 || budget > 2000) fields.budget = 'Between ₹50 and ₹2,000.';
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) fields.quantity = '1 to 5.';
  if (!/^\d{2}:\d{2}$/.test(f.time)) fields.time = 'Pick a time.';
  if (Object.keys(fields).length) return formError(form, '', fields);
  const cat = categorize(f.food.trim());
  const uid = S.user.uid;
  const h = +f.time.slice(0, 2);
  const slot = `${((h + 11) % 12) + 1}–${((h + 12) % 12) + 1} ${h + 1 >= 12 && h + 1 < 24 ? 'PM' : 'AM'}`;
  await run(btn, async () => {
    const cRef = doc(db, 'clusters', cat.slug), kRef = doc(db, 'cravings', `${uid}_${cat.slug}`);
    const details = { text: f.text.slice(0, 300), budget, time: f.time, diet: f.diet, pickup: f.pickup, quantity };
    const result = await runTransaction(db, async (t) => {
      const c = await t.get(cRef), k = await t.get(kRef);
      if (k.exists()) { t.update(kRef, details); return { updated: true, count: c.data()?.count || 0 }; }
      t.set(kRef, { uid, clusterId: cat.slug, ...details, createdAt: serverTimestamp() });
      if (c.exists()) t.update(cRef, { count: c.data().count + 1 });
      else t.set(cRef, { food: cat.food, icon: cat.icon, diet: f.diet, timeSlot: slot, budgetLabel: `Under ${money(budget)}`, count: 1 });
      return { updated: false, count: (c.data()?.count || 0) + 1 };
    });
    closeModal();
    toast(result.updated ? 'Craving updated' : 'Craving added!', 'success', `${cat.food}: ${result.count} student${result.count === 1 ? '' : 's'} interested`);
  });
};

function joinModal(id) {
  const raw = (S.data.offers || []).find((o) => o.id === id);
  if (!raw) return;
  const o = offerInfo(raw);
  const suggested = Math.min(o.regular, Math.max(50, o.tiers.at(-1)?.[1] || 120) + 10);
  modal(`<span class="eyebrow">CONDITIONAL BUDGET COMMITMENT</span><h2>${esc(o.icon)} Join ${esc(o.food)}</h2>
    <p class="muted">${esc(o.restaurantName)} · ${esc(o.window)} · ${esc(o.location)}</p>
    <div class="tier-ladder">${o.tiers.map((t) => `<div class="${o.total >= t[0] ? 'on' : ''}"><small>${t[0]}+ people</small><b>${money(t[1])}</b><span>${o.total >= t[0] ? 'Unlocked' : `${t[0] - o.total} to go`}</span></div>`).join('')}</div>
    <form data-form="join" data-id="${o.id}" novalidate>
      <label class="field"><span class="field-label">Your maximum all-inclusive budget</span>
        <div class="budget-row"><input type="range" name="range" min="50" max="${o.regular}" value="${suggested}" data-input="budget-sync"><div class="input-wrap budget-num"><input name="budget" type="number" min="50" max="2000" value="${suggested}" data-input="budget-sync"></div></div></label>
      <div class="preview" id="join-preview"></div>
      <div class="notice compact">${icon('shield')}<div><b>No automatic charge</b><p>You confirm explicitly once a price within your budget unlocks.</p></div></div>
      <button class="btn primary full" type="submit">${icon('users')}<span>Authorise commitment</span></button>
    </form>`);
  joinPreview();
}
function joinPreview() {
  const form = $('form[data-form="join"]');
  if (!form) return;
  const o = offerInfo((S.data.offers || []).find((x) => x.id === form.dataset.id) || {});
  const b = +form.budget.value;
  const idx = eligibleIndex({ ...o, count: o.total, simulated: 0 }, b);
  const target = o.tiers.find((t) => t[1] <= b && t[0] > o.total);
  $('#join-preview').innerHTML = idx >= 0
    ? `<span class="pill green">Eligible now</span> You can order at <b>${money(o.tierPrices[idx])}</b> — saving ${money(o.regular - o.tierPrices[idx])}.`
    : target ? `<span class="pill amber">Conditional</span> You'll be eligible when <b>${target[0]}</b> people join (${money(target[1])} tier).`
      : `<span class="pill red">Too low</span> No tier is within ${money(b)}. The lowest tier is ${money(Math.min(...o.tierPrices))}.`;
}
FORMS.join = async (form, btn) => {
  if (new URLSearchParams(location.search).has('demo')) {
    closeModal();
    toast('Demo mode', 'info', 'Sign in to join a live deal.');
    return;
  }
  const id = form.dataset.id, budget = +form.budget.value, uid = S.user.uid;
  if (!Number.isInteger(budget) || budget < 50 || budget > 2000) return formError(form, 'Budget must be between ₹50 and ₹2,000.');
  await run(btn, async () => {
    const oRef = doc(db, 'offers', id), cRef = doc(db, 'commitments', `${id}_${uid}`);
    await runTransaction(db, async (t) => {
      const o = await t.get(oRef), c = await t.get(cRef);
      if (!o.exists()) fail('This deal no longer exists.');
      const info = offerInfo({ id, ...o.data() });
      if (c.exists() && c.data().status !== 'cancelled') fail('You have already joined this deal.');
      if (info.state !== 'active') fail(`This deal is ${info.state} and cannot accept new commitments.`);
      if (c.exists()) t.update(cRef, { status: 'active', budget, updatedAt: serverTimestamp() });
      else t.set(cRef, { uid, offerId: id, budget, status: 'active', food: info.food, icon: info.icon, restaurantName: info.restaurantName, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      t.update(oRef, { count: (info.count || 0) + 1 });
    });
    closeModal();
    toast('You’re in!', 'success', 'Commitment authorised. We’ll keep your price locked within budget.');
  });
};

async function cancelCommitment(id, btn) {
  if (new URLSearchParams(location.search).has('demo')) { toast('Demo mode', 'info', 'Sign in to manage commitments.'); return; }
  await run(btn, async () => {
    const c0 = (S.data.commitments || []).find((c) => c.id === id);
    const cRef = doc(db, 'commitments', id), oRef = doc(db, 'offers', c0.offerId);
    await runTransaction(db, async (t) => {
      const c = await t.get(cRef), o = await t.get(oRef);
      if (!c.exists() || c.data().status !== 'active') fail('This commitment is no longer active.');
      t.update(cRef, { status: 'cancelled', updatedAt: serverTimestamp() });
      t.update(oRef, { count: Math.max(0, (o.data().count || 0) - 1) });
    });
    toast('Commitment cancelled', 'info');
  });
}
function budgetModal(id) {
  const c = (S.data.commitments || []).find((x) => x.id === id);
  modal(`<span class="eyebrow">BUDGET LOCK</span><h2>Change your maximum budget</h2><p class="muted">${esc(c.food)} · currently ${money(c.budget)}</p>
    <form data-form="budget" data-id="${id}" novalidate>${field('New maximum budget (₹)', `<input name="budget" type="number" min="50" max="2000" value="${c.budget + 20}">`)}
    <div class="form-error"></div><button class="btn primary full" type="submit"><span>Update budget</span></button></form>`);
}
FORMS.budget = async (form, btn) => {
  if (new URLSearchParams(location.search).has('demo')) { closeModal(); toast('Demo mode', 'info', 'Sign in to update your budget.'); return; }
  const budget = +form.budget.value;
  if (!Number.isInteger(budget) || budget < 50 || budget > 2000) return formError(form, '', { budget: 'Between ₹50 and ₹2,000.' });
  await run(btn, async () => {
    await updateDoc(doc(db, 'commitments', form.dataset.id), { budget });
    closeModal(); toast('Budget updated', 'success');
  });
};

async function checkout(id, btn) {
  if (new URLSearchParams(location.search).has('demo')) { toast('Demo mode', 'info', 'Sign in to confirm an order.'); return; }
  const uid = S.user.uid;
  await run(btn, async () => {
    const c0 = (S.data.commitments || []).find((c) => c.id === id);
    const cRef = doc(db, 'commitments', id), oRef = doc(db, 'offers', c0.offerId), ordRef = doc(db, 'orders', id);
    const order = await runTransaction(db, async (t) => {
      const c = await t.get(cRef), o = await t.get(oRef);
      if (!c.exists() || c.data().status !== 'active') fail('This commitment is no longer active.');
      const od = o.data();
      const idx = eligibleIndex(od, c.data().budget);
      if (idx < 0) fail(`Budget lock protected you: no unlocked price is within ${money(c.data().budget)} yet.`);
      const data = {
        uid, customerName: S.profile.name, offerId: c0.offerId, restaurantId: od.restaurantId, restaurantName: od.restaurantName,
        food: od.food, icon: od.icon, price: od.tierPrices[idx], regular: od.regular, tierIndex: idx, pickupCode: randomCode(4),
        window: od.window, location: od.location, status: 'Confirmed', batchId: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      };
      t.set(ordRef, data);
      t.update(cRef, { status: 'confirmed', updatedAt: serverTimestamp() });
      return data;
    });
    confetti();
    toast('Order confirmed! 🎉', 'success', `${order.food} at ${money(order.price)} · pickup code ${order.pickupCode}`);
    location.hash = '#/orders';
  });
}

async function deleteCraving(id, btn) {
  await run(btn, async () => {
    const k0 = (S.data.cravings || []).find((k) => k.id === id);
    const kRef = doc(db, 'cravings', id), cRef = doc(db, 'clusters', k0.clusterId);
    await runTransaction(db, async (t) => {
      const c = await t.get(cRef), k = await t.get(kRef);
      if (!k.exists()) return;
      t.delete(kRef);
      if (c.exists()) t.update(cRef, { count: Math.max(0, c.data().count - 1) });
    });
    toast('Craving removed', 'info');
  });
}

// ───────────────────────── restaurant pages ─────────────────────────
const score = (c) => Math.min(98, Math.round(40 + c.count * 1.6 + (c.offers ? 0 : 6)));

PAGES.restaurant.overview = () => {
  const clusters = [...(S.data.clusters || [])].sort((a, b) => b.count - a.count);
  const offers = (S.data.offers || []).map(offerInfo);
  const orders = S.data.orders || [];
  const open = orders.filter((o) => ['Confirmed', 'Preparing'].includes(o.status));
  const revenue = orders.reduce((a, o) => a + o.price, 0);
  const max = Math.max(1, ...clusters.map((c) => c.count));
  return `<div class="page">${pageHead('PARTNER STUDIO', `Hello, ${esc(S.profile.org || S.profile.name)}`, 'Turn visible campus demand into planned, profitable volume.', `<a class="btn primary" href="#/create">${icon('plus')} Create offer</a>`)}
    <div class="metrics">${metric('CAMPUS DEMAND', clusters.reduce((a, c) => a + c.count, 0), 'anonymous cravings', { icon: 'radar' })}${metric('LIVE OFFERS', offers.filter((o) => o.state === 'active').length, `${offers.length} total`, { i: 1, icon: 'tag', tone: 'violet' })}${metric('TO PREPARE', open.length, 'confirmed orders', { i: 2, icon: 'chef', tone: 'amber' })}${metric('LOCKED REVENUE', revenue, 'at confirmed prices', { money: true, i: 3, icon: 'wallet', tone: 'green' })}</div>
    <div class="split">
      <div class="panel reveal"><div class="row-between"><h3>Demand by category</h3><a class="link" href="#/demand">Details →</a></div>${clusters.length ? clusters.slice(0, 6).map((c) => `<div class="chart-row"><span>${esc(c.icon)} ${esc(c.food)}</span><div class="bar"><i style="--w:${(c.count / max) * 100}%"></i></div><b>${c.count}</b></div>`).join('') : '<p class="muted">No demand yet.</p>'}</div>
      <div class="panel reveal"><div class="row-between"><h3>Kitchen queue</h3><a class="link" href="#/kitchen">Open kitchen →</a></div>${open.length ? `<div class="mini-list">${open.slice(0, 4).map((o) => `<div class="mini"><span class="mini-ic">${esc(o.icon)}</span><div><b>${esc(o.food)}</b><small>#${esc(o.id.slice(-6).toUpperCase())} · ${esc(o.window)}</small></div>${statusPill(o.status)}</div>`).join('')}</div>` : '<p class="muted">No orders waiting. 🎉</p>'}</div>
    </div>
    ${offers.length ? '' : `<div class="notice reveal">${icon('sparkle')}<div><b>New here?</b><p>Load two sample offers to see how collective pricing works, then publish your own.</p></div><button class="btn ghost sm" data-action="sample-offers">Load sample offers</button></div>`}
  </div>`;
};
PAGES.restaurant.demand = () => {
  const clusters = [...(S.data.clusters || [])].sort((a, b) => b.count - a.count);
  return `<div class="page">${pageHead('CAMPUS DEMAND INTELLIGENCE', 'Where demand is building', 'Aggregated signals only — no student identities are ever shared with partners.')}
    ${clusters.length ? `<div class="table reveal"><div class="tr th"><span>Opportunity</span><span>Interested</span><span>Budget</span><span>Time</span><span>Score</span><span></span></div>
    ${clusters.map((c, i) => `<div class="tr reveal" style="--i:${i}"><span><b>${esc(c.icon)} ${esc(c.food)}</b><small>${esc(c.diet)}</small></span><span><b>${c.count}</b></span><span>${esc(c.budgetLabel)}</span><span>${esc(c.timeSlot)}</span><span><div class="score"><i style="--w:${score(c)}%"></i></div><small>${score(c)}/100</small></span><a class="btn ghost sm" href="#/create?c=${encodeURIComponent(c.id)}">Respond</a></div>`).join('')}</div>` : empty('📡', 'No demand yet', 'Student cravings will appear here in real time.')}
    <div class="notice reveal">${icon('chart')}<div><b>Explainable opportunity score</b><p>Rule-based: weighted by demand volume and whether the cluster is already served. Not a trained prediction.</p></div></div></div>`;
};
PAGES.restaurant.create = () => {
  const clusters = [...(S.data.clusters || [])].sort((a, b) => b.count - a.count);
  const pre = decodeURIComponent((location.hash.split('?c=')[1] || ''));
  const c = clusters.find((x) => x.id === pre) || clusters[0];
  const name = c ? `Special ${c.food.replace(/s$/, '')}` : 'Special Veg Biryani';
  return `<div class="page">${pageHead('MERCHANT-CONTROLLED PRICING', 'Create a collective offer', 'You set the price tiers. Students unlock them together.')}
    <div class="create-grid">
      <form class="panel reveal" data-form="offer" novalidate>
        <div class="form-grid">
          ${field('Target demand', `<select name="clusterId"><option value="">— No specific cluster —</option>${clusters.map((x) => `<option value="${esc(x.id)}" ${x === c ? 'selected' : ''}>${esc(x.icon)} ${esc(x.food)} · ${x.count} interested</option>`).join('')}</select>`)}
          ${field('Meal name', `<input name="food" maxlength="60" value="${esc(name)}" data-input="offer-preview" required>`)}
          ${field('Emoji', `<select name="icon" data-input="offer-preview">${['🍛', '🍕', '🍱', '🥪', '🍜', '🍔', '🫓', '🌯', '🍨', '☕', '🍽️'].map((e) => `<option ${e === (c?.icon || '🍛') ? 'selected' : ''}>${e}</option>`).join('')}</select>`)}
          ${field('Regular price (₹)', '<input name="regular" type="number" min="50" max="2000" value="169" data-input="offer-preview" required>')}
          ${field('Max capacity', '<input name="capacity" type="number" min="5" max="1000" value="40" data-input="offer-preview" required>')}
          ${field('Your cost per meal (₹)', '<input name="cost" type="number" min="0" value="82" data-input="offer-preview">')}
          ${field('Pickup window', '<input name="window" maxlength="40" value="7:15–7:30 PM" required>')}
          ${field('Pickup point', `<select name="location">${PICKUPS.map((p) => `<option>${p}</option>`).join('')}</select>`)}
          ${field('Offer open for', '<select name="duration"><option value="60">1 hour</option><option value="120">2 hours</option><option value="240" selected>4 hours</option><option value="480">8 hours</option><option value="1440">24 hours</option></select>')}
        </div>
        <h3>Quantity price tiers</h3>
        <div class="tiers-edit" id="tiers">${[[10, 139], [20, 119], [30, 109]].map((t) => tierRow(t)).join('')}</div>
        <button type="button" class="link-btn" data-action="add-tier">${icon('plus')} Add tier</button>
        <div id="margin" class="warning"></div>
        <div class="form-error" role="alert"></div>
        <button class="btn primary" type="submit">${icon('bolt')}<span>Publish offer</span></button>
      </form>
      <div class="preview-col reveal"><small class="eyebrow">LIVE PREVIEW</small><div id="offer-preview"></div></div>
    </div></div>`;
};
const tierRow = (t = ['', '']) => `<div class="tier-row"><label>${icon('users')}<input name="tq" type="number" min="2" value="${t[0]}" placeholder="Qty" data-input="offer-preview"><span>people →</span></label><label>₹<input name="tp" type="number" min="10" value="${t[1]}" placeholder="Price" data-input="offer-preview"></label><button type="button" class="icon-btn" data-action="remove-tier" aria-label="Remove tier">${icon('x')}</button></div>`;
function readOfferForm(form) {
  const tq = $$('input[name="tq"]', form).map((i) => +i.value), tp = $$('input[name="tp"]', form).map((i) => +i.value);
  return {
    clusterId: form.clusterId.value || null, food: form.food.value.trim(), icon: form.icon.value, regular: +form.regular.value,
    capacity: +form.capacity.value, cost: +form.cost.value, window: form.window.value.trim(), location: form.location.value,
    duration: +form.duration.value, tierQty: tq, tierPrices: tp,
  };
}
function validateOffer(d) {
  const fields = {};
  if (d.food.length < 3) fields.food = 'At least 3 characters.';
  if (!Number.isInteger(d.regular) || d.regular < 50 || d.regular > 2000) fields.regular = '₹50 – ₹2,000.';
  if (!Number.isInteger(d.capacity) || d.capacity < 5 || d.capacity > 1000) fields.capacity = '5 – 1,000.';
  if (d.window.length < 3) fields.window = 'Required.';
  let tierErr = '';
  if (d.tierQty.length < 1 || d.tierQty.length > 4) tierErr = 'Use 1 to 4 tiers.';
  d.tierQty.forEach((q, i) => {
    const p = d.tierPrices[i];
    if (!Number.isInteger(q) || q < 2 || q > d.capacity) tierErr = `Tier ${i + 1}: quantity must be 2 – ${d.capacity}.`;
    else if (!Number.isInteger(p) || p < 10 || p >= d.regular) tierErr = `Tier ${i + 1}: price must be below the regular price.`;
    else if (i && (q <= d.tierQty[i - 1] || p >= d.tierPrices[i - 1])) tierErr = 'Each tier needs more people and a lower price than the one before.';
  });
  return { fields, tierErr };
}
function offerPreview() {
  const form = $('form[data-form="offer"]');
  if (!form) return;
  const d = readOfferForm(form);
  const fake = { id: 'preview', food: d.food || 'Your meal', icon: d.icon, restaurantName: S.profile.org || S.profile.name, location: d.location, regular: d.regular || 0, tierQty: d.tierQty, tierPrices: d.tierPrices, capacity: d.capacity || 1, count: Math.round((d.tierQty[0] || 10) * 0.7), simulated: 0, window: d.window, expiresAt: Date.now() + d.duration * 60000, status: 'active' };
  $('#offer-preview').innerHTML = dealCard(fake, 0, 'preview').replace(/<div class="btns">.*?<\/div>/s, '<div class="btns"><span class="btn primary sm">Join deal</span></div>');
  const low = Math.min(...d.tierPrices.filter(Boolean));
  const contrib = Math.round(low - d.cost - low * 0.2);
  $('#margin').innerHTML = Number.isFinite(low) ? `${icon('calc')} At the lowest tier (${money(low)}), estimated contribution is <b class="${contrib < 0 ? 'red-text' : ''}">${money(contrib)}/meal</b> after cost and an assumed 20% commission.` : '';
}
afterRender.create = offerPreview;
FORMS.offer = async (form, btn) => {
  const d = readOfferForm(form);
  const { fields, tierErr } = validateOffer(d);
  if (Object.keys(fields).length || tierErr) return formError(form, tierErr, fields);
  await run(btn, async () => {
    await setDoc(doc(collection(db, 'offers')), {
      restaurantId: S.user.uid, restaurantName: S.profile.org || S.profile.name, clusterId: d.clusterId, food: d.food, icon: d.icon,
      regular: d.regular, tierQty: d.tierQty, tierPrices: d.tierPrices, capacity: d.capacity, count: 0, simulated: 0,
      window: d.window, location: d.location, expiresAt: Timestamp.fromMillis(Date.now() + d.duration * 60000), status: 'active', createdAt: serverTimestamp(),
    });
    confetti();
    toast('Offer published!', 'success', 'Students can see and join it right now.');
    location.hash = '#/offers';
  });
};
PAGES.restaurant.offers = () => {
  const offers = (S.data.offers || []).map(offerInfo).sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return `<div class="page">${pageHead('YOUR OFFERS', 'Active & past offers', 'Track thresholds, capacity and expiry in real time.', `<a class="btn primary" href="#/create">${icon('plus')} New offer</a>`)}
    ${offers.length ? `<div class="cards">${offers.map((o, i) => dealCard(o, i, 'merchant')).join('')}</div>` : empty('🏷️', 'No offers yet', 'Respond to campus demand with your first collective offer.', `<a class="btn primary" href="#/create">Create offer</a> <button class="btn ghost" data-action="sample-offers">Load samples</button>`)}
    <div class="notice reveal">${icon('bolt')}<div><b>“+5 demo” button</b><p>Adds clearly-labelled simulated commitments so judges can see price tiers unlock without needing many real students.</p></div></div></div>`;
};
PAGES.restaurant.kitchen = () => {
  const orders = [...(S.data.orders || [])].sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
  const cols = [['New', ['Confirmed'], 'Start preparing', 'Preparing'], ['Preparing', ['Preparing'], 'Mark ready', 'Ready for pickup'], ['Handed to ops', ['Ready for pickup', ...BATCH_FLOW], null], ['Collected', ['Collected'], null]];
  return `<div class="page">${pageHead('ORDER OPERATIONS', 'Kitchen board', 'Orders move across the board as you prepare them. Updates reach students instantly.')}
    <div class="kanban">${cols.map(([title, sts, label, next], ci) => {
      const list = orders.filter((o) => sts.includes(o.status));
      return `<div class="col reveal" style="--i:${ci}"><h4>${title}<span>${list.length}</span></h4>${list.map((o) => `<div class="kcard"><div class="row"><span class="mini-ic">${esc(o.icon)}</span><div class="grow"><b>${esc(o.food)}</b><small>#${esc(o.id.slice(-6).toUpperCase())} · ${esc(o.window)}</small></div></div><div class="row-between"><small class="muted">${ago(ms(o.updatedAt))}</small>${label ? `<button class="btn ${next === 'Preparing' ? 'ghost' : 'primary'} sm" data-action="order-status" data-id="${o.id}" data-status="${next}">${label}</button>` : statusPill(o.status)}</div></div>`).join('') || '<p class="muted small">Nothing here</p>'}</div>`;
    }).join('')}</div></div>`;
};
PAGES.restaurant.economics = () => `<div class="page">${pageHead('ILLUSTRATIVE ASSUMPTIONS', 'Merchant economics', 'Model your contribution per collective batch.')}
  <div class="calculator panel reveal" data-calc="merchant">
    ${field('Selling price (₹)', '<input name="sell" type="number" value="119" data-input="calc">')}${field('Ingredient cost (₹)', '<input name="ing" type="number" value="65" data-input="calc">')}
    ${field('Packaging (₹)', '<input name="pack" type="number" value="8" data-input="calc">')}${field('Commission %', '<input name="comm" type="number" value="20" data-input="calc">')}
    ${field('Quantity', '<input name="quant" type="number" value="20" data-input="calc">')}
    <div class="result"><small>ESTIMATED CONTRIBUTION</small><b data-out="total">—</b><span data-out="per">—</span></div></div></div>`;
afterRender.economics = () => calc($('[data-calc]'));

async function setOrderStatus(id, status, btn) {
  await run(btn, async () => {
    await updateDoc(doc(db, 'orders', id), { status, updatedAt: serverTimestamp() });
    toast(`Order ${status === 'Preparing' ? 'in preparation' : 'ready for pickup'}`, 'success');
  });
}
async function simulate(id, btn) {
  await run(btn, async () => {
    const o = offerInfo((S.data.offers || []).find((x) => x.id === id));
    const add = Math.min(5, o.capacity - o.total);
    if (add <= 0) fail('This offer is at capacity.');
    await updateDoc(doc(db, 'offers', id), { simulated: (o.simulated || 0) + add });
    toast(`+${add} simulated commitments`, 'info', 'Labelled demo data for judging.');
  });
}
async function closeOffer(id, btn) {
  await run(btn, async () => { await updateDoc(doc(db, 'offers', id), { status: 'closed' }); toast('Offer closed', 'info', 'Existing commitments can still check out.'); });
}
async function sampleOffers(btn) {
  await run(btn, async () => {
    const b = writeBatch(db);
    const now = Date.now();
    const name = S.profile.org || S.profile.name;
    [['Special Veg Biryani', '🍛', 'veg-biryani', 169, [10, 20, 30], [139, 119, 109], 40, 17, '7:15–7:30 PM', 'Main Campus Gate'],
      ['Margherita Pizza Duo', '🍕', 'pizza', 199, [10, 20], [149, 129], 25, 0, '8:00–8:20 PM', 'Hostel Pickup Zone']].forEach((s) => {
      b.set(doc(collection(db, 'offers')), {
        restaurantId: S.user.uid, restaurantName: name, clusterId: (S.data.clusters || []).some((c) => c.id === s[2]) ? s[2] : null, food: s[0], icon: s[1], regular: s[3],
        tierQty: s[4], tierPrices: s[5], capacity: s[6], count: 0, simulated: 0, window: s[8], location: s[9],
        expiresAt: Timestamp.fromMillis(now + 4 * 3600 * 1000), status: 'active', createdAt: serverTimestamp(),
      });
    });
    await b.commit();
    toast('Sample offers published', 'success');
  });
}

// ───────────────────────── fulfilment pages ─────────────────────────
PAGES.fulfilment.batches = () => {
  const orders = S.data.orders || [];
  const ready = orders.filter((o) => o.status === 'Ready for pickup' && !o.batchId);
  const kitchen = orders.filter((o) => ['Confirmed', 'Preparing'].includes(o.status)).length;
  const batches = [...(S.data.batches || [])].sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const activeB = batches.filter((b) => b.status !== 'Completed');
  const collected = orders.filter((o) => o.status === 'Collected' && Date.now() - ms(o.updatedAt) < 86400000).length;
  return `<div class="page">${pageHead('CAMPUS FULFILMENT', 'Delivery batches', 'Ready orders are grouped by restaurant and pickup point into scheduled campus drops.', `<button class="btn primary" data-action="build-batches" ${ready.length ? '' : 'disabled'}>${icon('truck')} Build batches (${ready.length})</button>`)}
    <div class="metrics">${metric('READY TO DISPATCH', ready.length, 'orders', { icon: 'bag', tone: 'violet' })}${metric('IN KITCHENS', kitchen, 'being prepared', { i: 1, icon: 'chef', tone: 'amber' })}${metric('ACTIVE BATCHES', activeB.length, 'on the move', { i: 2, icon: 'truck' })}${metric('COLLECTED · 24H', collected, 'verified handovers', { i: 3, icon: 'check', tone: 'green' })}</div>
    ${batches.length ? batches.map((b, i) => {
      const idx = b.status === 'Completed' ? BATCH_FLOW.length : BATCH_FLOW.indexOf(b.status);
      const bo = orders.filter((o) => o.batchId === b.id);
      return `<article class="batch reveal" style="--i:${i}"><div class="batch-head"><div><div class="row">${statusPill(b.status)}<small class="muted">${ago(ms(b.createdAt))}</small></div><h2>${esc(b.code)} · ${esc(b.restaurantName)}</h2><p>${icon('pin')} ${esc(b.location)} · ${bo.length} meal${bo.length === 1 ? '' : 's'} · ${esc(b.partner || 'Unassigned')}</p></div>
        ${b.status === 'Completed' ? `<span class="done-badge">${icon('check')} Completed</span>` : b.status === 'Arrived at campus' ? '<a class="btn ghost sm" href="#/verify">Verify pickups →</a>' : `<button class="btn primary sm" data-action="advance-batch" data-id="${b.id}">Advance → ${BATCH_FLOW[idx + 1]}</button>`}</div>
        <div class="stepper">${BATCH_FLOW.map((s, k) => `<div class="${k < idx ? 'done' : k === idx ? 'now' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>
        <div class="chips">${bo.map((o) => `<span class="chip-sm ${o.status === 'Collected' ? 'ok' : ''}">${esc(o.icon)} #${esc(o.id.slice(-6).toUpperCase())}${o.status === 'Collected' ? ' ✓' : ''}</span>`).join('')}</div></article>`;
    }).join('') : empty('🛵', 'No batches yet', ready.length ? 'Orders are ready — build your first batch.' : 'Batches appear once restaurants mark orders ready.')}</div>`;
};
PAGES.fulfilment.verify = () => {
  const waiting = (S.data.orders || []).filter((o) => o.status === 'Arrived at campus');
  return `<div class="page">${pageHead('SECURE HANDOVER', 'Verify pickup', 'Ask the student for their 4-character pickup code. Codes only work once the order has arrived on campus.')}
    <div class="split">
      <form class="panel verify-card reveal" data-form="verify" novalidate>
        <span class="verify-ic">${icon('shield')}</span>
        <input class="otp code" name="code" maxlength="4" autocomplete="off" placeholder="4G7K" required>
        <div class="form-error" role="alert"></div>
        <button class="btn primary full" type="submit">${icon('check')}<span>Verify & mark collected</span></button>
      </form>
      <div class="panel reveal"><h3>Awaiting handover <span class="pill orange">${waiting.length}</span></h3>${waiting.length ? `<div class="mini-list">${waiting.map((o) => `<div class="mini"><span class="mini-ic">${esc(o.icon)}</span><div><b>${esc(o.food)}</b><small>#${esc(o.id.slice(-6).toUpperCase())} · ${esc(o.location)} · ${esc(firstName(o.customerName))}</small></div></div>`).join('')}</div>` : '<p class="muted">No orders waiting at campus.</p>'}</div>
    </div></div>`;
};
PAGES.fulfilment.safeguards = () => `<div class="page">${pageHead('PROPOSED OPERATING CONTROLS', 'Fulfilment safeguards', 'How a campus pilot keeps food safe, fair and accountable.')}
  <div class="guard-grid">${[['🌡️', 'Food quality', 'Insulated bags and a 45-minute maximum from kitchen to handover.'], ['🏷️', 'Tamper-evident packaging', 'Sealed labels tied to each order’s pickup code.'], ['🛵', 'Fair compensation', 'Batch pay is shown to partners before assignment.'], ['🏫', 'Campus permissions', 'Approved pickup zones with crowd-capacity limits.'], ['🔐', 'Verified handover', 'One-time pickup codes, valid only after arrival on campus.'], ['☎️', 'Support playbooks', 'Missing-order and failed-delivery escalation paths.']].map((x, i) => `<div class="reveal" style="--i:${i}"><span>${x[0]}</span><b>${x[1]}</b><p>${x[2]}</p></div>`).join('')}</div></div>`;

async function buildBatches(btn) {
  await run(btn, async () => {
    const ready = (S.data.orders || []).filter((o) => o.status === 'Ready for pickup' && !o.batchId);
    if (!ready.length) fail('No orders are ready for dispatch yet.');
    const groups = new Map();
    ready.forEach((o) => { const k = `${o.restaurantName}|${o.location}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); });
    const b = writeBatch(db);
    for (const list of groups.values()) {
      const ref = doc(collection(db, 'batches'));
      b.set(ref, { code: 'BAT-' + randomCode(3, '0123456789'), restaurantName: list[0].restaurantName, location: list[0].location, status: 'Scheduled', partner: null, orderIds: list.map((o) => o.id), createdAt: serverTimestamp() });
      list.forEach((o) => b.update(doc(db, 'orders', o.id), { status: 'Scheduled', batchId: ref.id, updatedAt: serverTimestamp() }));
    }
    await b.commit();
    toast(`${groups.size} batch${groups.size === 1 ? '' : 'es'} created`, 'success', `${ready.length} orders scheduled`);
  });
}
async function advanceBatch(id, btn) {
  await run(btn, async () => {
    const bt = (S.data.batches || []).find((x) => x.id === id);
    const i = BATCH_FLOW.indexOf(bt.status);
    if (i < 0 || i >= BATCH_FLOW.length - 1) fail('This batch cannot be advanced further.');
    const status = BATCH_FLOW[i + 1];
    const partner = bt.partner || `Delivery Partner ${String(1 + Math.floor(Math.random() * 12)).padStart(2, '0')}`;
    const b = writeBatch(db);
    b.update(doc(db, 'batches', id), { status, partner });
    (S.data.orders || []).filter((o) => o.batchId === id && o.status !== 'Collected').forEach((o) => b.update(doc(db, 'orders', o.id), { status, updatedAt: serverTimestamp() }));
    await b.commit();
    toast(`${bt.code}: ${status}`, 'success');
  });
}
FORMS.verify = async (form, btn) => {
  const code = form.code.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) return formError(form, 'Enter the 4-character code.');
  const o = (S.data.orders || []).find((x) => x.pickupCode === code && x.status !== 'Collected');
  if (!o) return formError(form, 'No open order matches this pickup code.');
  if (o.status !== 'Arrived at campus') return formError(form, `This order is “${o.status}” — hand over once it has arrived at campus.`);
  await run(btn, async () => {
    const b = writeBatch(db);
    b.update(doc(db, 'orders', o.id), { status: 'Collected', updatedAt: serverTimestamp() });
    const rest = (S.data.orders || []).filter((x) => x.batchId === o.batchId && x.id !== o.id && x.status !== 'Collected');
    if (o.batchId && !rest.length) b.update(doc(db, 'batches', o.batchId), { status: 'Completed' });
    await b.commit();
    confetti();
    toast('Pickup verified ✅', 'success', `${o.food} handed to ${firstName(o.customerName)}`);
  });
};

// ───────────────────────── business pages ─────────────────────────
function analytics() {
  const clusters = S.data.clusters || [], offers = (S.data.offers || []).map(offerInfo), orders = S.data.orders || [], commits = S.data.commitments || [], users = S.data.users || [];
  const demand = clusters.reduce((a, c) => a + (c.count || 0), 0);
  const commitments = commits.filter((c) => c.status !== 'cancelled').length + offers.reduce((a, o) => a + (o.simulated || 0), 0);
  const completed = orders.filter((o) => o.status === 'Collected').length;
  const gmv = orders.reduce((a, o) => a + o.price, 0), savings = orders.reduce((a, o) => a + o.regular - o.price, 0);
  return { clusters, offers, orders, users, demand, commitments, completed, gmv, savings, avg: orders.length ? Math.round(savings / orders.length) : 0, live: offers.filter((o) => o.state === 'active').length };
}
function funnel(a) {
  const v = [['Cravings', a.demand], ['Commitments', a.commitments], ['Orders', a.orders.length], ['Collected', a.completed]];
  const m = Math.max(1, v[0][1], ...v.map((x) => x[1]));
  return `<div class="funnel">${v.map((x, i) => `<div style="--i:${i}"><span>${x[0]}</span><div class="bar big"><i style="--w:${Math.max(2, (x[1] / m) * 100)}%"></i></div><b>${x[1]}</b>${i ? `<small>${v[i - 1][1] ? Math.round((x[1] / v[i - 1][1]) * 100) : 0}%</small>` : '<small></small>'}</div>`).join('')}</div>`;
}
PAGES.business.executive = () => {
  const a = analytics();
  const byStatus = {};
  a.orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
  const rest = {};
  a.orders.forEach((o) => { rest[o.restaurantName] = rest[o.restaurantName] || { n: 0, gmv: 0 }; rest[o.restaurantName].n++; rest[o.restaurantName].gmv += o.price; });
  const roles = {};
  a.users.forEach((u) => { roles[u.role] = (roles[u.role] || 0) + 1; });
  return `<div class="page">${pageHead("LET'S CONNECT · BUSINESS INTELLIGENCE", 'Executive overview', 'Live metrics computed from Firestore records.', '<span class="pill green">● Live data</span>')}
    <div class="metrics six">${metric('STUDENT DEMAND', a.demand, 'craving signals', { icon: 'radar' })}${metric('LIVE OFFERS', a.live, `${a.offers.length} total`, { i: 1, icon: 'tag', tone: 'violet' })}${metric('COMMITMENTS', a.commitments, 'incl. simulated', { i: 2, icon: 'users' })}${metric('ORDERS', a.orders.length, `${a.completed} collected`, { i: 3, icon: 'bag', tone: 'amber' })}${metric('FOOD GMV', a.gmv, 'not revenue', { money: true, i: 4, icon: 'wallet', tone: 'green' })}${metric('AVG. SAVINGS', a.avg, 'per order', { money: true, i: 5, icon: 'sparkle', tone: 'green' })}</div>
    <div class="split">
      <div class="panel reveal"><h3>Demand conversion</h3>${funnel(a)}</div>
      <div class="panel reveal"><h3>Orders by status</h3>${Object.keys(byStatus).length ? Object.entries(byStatus).map(([s, n]) => `<div class="chart-row"><span>${statusPill(s)}</span><div class="bar"><i style="--w:${(n / a.orders.length) * 100}%"></i></div><b>${n}</b></div>`).join('') : '<p class="muted">No orders yet.</p>'}</div>
    </div>
    <div class="split">
      <div class="panel reveal"><h3>Restaurant leaderboard</h3>${Object.keys(rest).length ? Object.entries(rest).sort((x, y) => y[1].gmv - x[1].gmv).map(([n, r], i) => `<div class="mini"><span class="rank">${i + 1}</span><div><b>${esc(n)}</b><small>${r.n} orders</small></div><b>${money(r.gmv)}</b></div>`).join('') : '<p class="muted">No orders yet.</p>'}</div>
      <div class="panel reveal"><h3>Accounts by role</h3>${Object.keys(ROLE).map((r) => `<div class="chart-row"><span>${ROLE[r].emoji} ${ROLE[r].label}</span><div class="bar"><i style="--w:${((roles[r] || 0) / Math.max(1, a.users.length)) * 100}%"></i></div><b>${roles[r] || 0}</b></div>`).join('')}
        <div class="integration"><small>BACKEND</small><b>Firebase · food-for-hackathon</b><p>Auth + Firestore with role-based security rules. No external Swiggy APIs are called.</p></div></div>
    </div></div>`;
};
PAGES.business.funnel = () => {
  const a = analytics();
  return `<div class="page">${pageHead('CONVERSION FUNNEL', 'From craving to collection', 'Stage-to-stage conversion from live records.')}<div class="panel reveal">${funnel(a)}</div>
    <div class="panel reveal"><h3>Top demand clusters</h3>${[...a.clusters].sort((x, y) => y.count - x.count).slice(0, 8).map((c) => `<div class="chart-row"><span>${esc(c.icon)} ${esc(c.food)}</span><div class="bar"><i style="--w:${(c.count / Math.max(1, a.clusters[0] ? Math.max(...a.clusters.map((z) => z.count)) : 1)) * 100}%"></i></div><b>${c.count}</b></div>`).join('') || '<p class="muted">No demand yet.</p>'}</div></div>`;
};
PAGES.business.unit = () => `<div class="page">${pageHead('HYPOTHETICAL COMMERCIAL ASSUMPTIONS', 'Unit economics simulator', 'Illustrative only — not Swiggy financial data.')}
  <div class="calculator panel reveal" data-calc="unit">
    ${field('Food subtotal (₹)', '<input name="food" type="number" value="120" data-input="calc">')}${field('Commission %', '<input name="comm" type="number" value="20" data-input="calc">')}
    ${field('Delivery fee (₹)', '<input name="del" type="number" value="10" data-input="calc">')}${field('Platform fee (₹)', '<input name="plat" type="number" value="10" data-input="calc">')}
    ${field('Fulfilment cost (₹)', '<input name="ful" type="number" value="25" data-input="calc">')}${field('Other costs (₹)', '<input name="other" type="number" value="8" data-input="calc">')}
    <div class="result"><small>CONTRIBUTION MARGIN / ORDER</small><b data-out="total">—</b><span data-out="per">Income less modelled variable costs</span></div></div></div>`;
afterRender.unit = () => calc($('[data-calc]'));
PAGES.business.scale = () => `<div class="page">${pageHead('ILLUSTRATIVE PROJECTION', 'Campus scale simulator', 'Real campuses differ. GMV is not revenue or profit.')}
  <div class="calculator panel reveal" data-calc="scale">
    ${field('Campuses', '<select name="campuses" data-input="calc"><option>1</option><option>10</option><option>50</option><option>100</option></select>')}
    ${field('Students per campus', '<input name="size" type="number" value="3000" data-input="calc">')}
    ${field('Adoption %', '<input name="adoption" type="number" value="20" data-input="calc">')}
    ${field('Orders / active student / month', '<input name="freq" type="number" value="4" data-input="calc">')}
    ${field('Incremental share %', '<input name="inc" type="number" value="30" data-input="calc">')}
    ${field('Average order (₹)', '<input name="aov" type="number" value="120" data-input="calc">')}
  </div><div class="metrics" data-out="scale"></div></div>`;
afterRender.scale = () => calc($('[data-calc]'));
PAGES.business.pilot = () => {
  const x = [['Participating students', '200–300'], ['Restaurant partners', '5–10'], ['Demand → order conversion', '30%'], ['Average student savings', '15%'], ['Repeat usage (30 days)', '40%'], ['On-time fulfilment', '90%'], ['Merchant continuation', '70%']];
  return `<div class="page">${pageHead('30-DAY RIT PILOT', 'Pilot scorecard', 'Proposed validation thresholds — not actual results.')}<div class="scorecard">${x.map((a, i) => `<div class="reveal" style="--i:${i}"><span>${a[0]}</span><b>${a[1]}</b><em>Proposed target</em></div>`).join('')}</div></div>`;
};
PAGES.business.data = () => `<div class="page">${pageHead('DEMO DATA CONTROLS', 'Manage demo data', 'Seed realistic demand for a judging session, or wipe marketplace data. User accounts are never deleted.')}
  <div class="split">
    <div class="panel reveal"><span class="verify-ic">${icon('sparkle')}</span><h3>Seed campus demand</h3><p class="muted">Creates five demand clusters with realistic baseline interest counts (labelled simulated).</p><button class="btn primary" data-action="seed-demand">${icon('database')} Seed demand</button></div>
    <div class="panel reveal danger-zone"><span class="verify-ic red">${icon('trash')}</span><h3>Reset marketplace</h3><p class="muted">Deletes all clusters, cravings, offers, commitments, orders and batches.</p><button class="btn danger" data-action="reset-data">${icon('refresh')} Reset everything</button></div>
  </div></div>`;

function calc(el) {
  if (!el) return;
  const v = (n) => +(el.querySelector(`[name="${n}"]`)?.value || 0);
  const out = (k, h) => { const o = el.querySelector(`[data-out="${k}"]`) || $(`[data-out="${k}"]`); if (o) o.innerHTML = h; };
  if (el.dataset.calc === 'merchant') {
    const per = v('sell') - v('ing') - v('pack') - v('sell') * (v('comm') / 100);
    out('total', money(per * v('quant'))); out('per', `${money(per)} per meal`);
  } else if (el.dataset.calc === 'unit') {
    out('total', money(v('food') * (v('comm') / 100) + v('del') + v('plat') - v('ful') - v('other')));
  } else if (el.dataset.calc === 'scale') {
    const s = v('campuses') * v('size'), act = s * (v('adoption') / 100), o = act * v('freq') * (v('inc') / 100);
    out('scale', metric('ADDRESSABLE', Math.round(s), 'students', { icon: 'users' }) + metric('ACTIVE', Math.round(act), 'students', { icon: 'user' }) + metric('INCREMENTAL ORDERS', Math.round(o), 'per month', { icon: 'bag' }) + metric('INCREMENTAL GMV', Math.round(o * v('aov')), 'per month', { money: true, icon: 'wallet', tone: 'green' }));
  }
}

async function seedDemand(btn) {
  await run(btn, async () => {
    const b = writeBatch(db);
    [['veg-biryani', 'Biryani', '🍛', 'Vegetarian', '7–8 PM', '₹100–₹130', 24], ['pizza', 'Pizza', '🍕', 'Vegetarian', '8–9 PM', '₹120–₹150', 17], ['budget-dinner', 'Budget Dinner', '🍱', 'Any', '7–8 PM', 'Under ₹100', 31], ['evening-snacks', 'Evening Snacks', '🥪', 'Vegetarian', '5–6 PM', 'Under ₹80', 14], ['noodles', 'Noodles & Chinese', '🍜', 'Any', '8–9 PM', '₹90–₹120', 9]]
      .forEach((c) => b.set(doc(db, 'clusters', c[0]), { food: c[1], icon: c[2], diet: c[3], timeSlot: c[4], budgetLabel: c[5], count: c[6] }));
    await b.commit();
    toast('Campus demand seeded', 'success');
  });
}
function resetConfirm() {
  modal(`<span class="verify-ic red">${icon('trash')}</span><h2>Reset all marketplace data?</h2><p class="muted">This permanently deletes every cluster, craving, offer, commitment, order and batch. Accounts are kept. Type <b>RESET</b> to confirm.</p>
    <form data-form="reset-data" novalidate>${field('Confirmation', '<input name="confirm" autocomplete="off" placeholder="RESET">')}<div class="form-error"></div><button class="btn danger full" type="submit"><span>Delete marketplace data</span></button></form>`);
}
FORMS['reset-data'] = async (form, btn) => {
  if (form.confirm.value.trim() !== 'RESET') return formError(form, 'Type RESET to confirm.');
  await run(btn, async () => {
    let total = 0;
    for (const name of ['orders', 'batches', 'commitments', 'cravings', 'offers', 'clusters']) {
      const snap = await getDocs(collection(db, name));
      for (let i = 0; i < snap.docs.length; i += 400) {
        const b = writeBatch(db);
        snap.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
        await b.commit();
      }
      total += snap.size;
    }
    closeModal();
    toast('Marketplace reset', 'success', `${total} documents deleted`);
  });
};

// ───────────────────────── account page ─────────────────────────
function accountPage() {
  const u = S.user, p = S.profile;
  const providers = (u.providerData || []).map((x) => x.providerId);
  const hasPassword = providers.includes('password');
  const pName = { password: `${icon('mail')} Email & password`, 'google.com': `${GOOGLE_G} Google`, phone: `${icon('phone')} Phone` };
  return `<div class="page">${pageHead('ACCOUNT & SECURITY', 'Your account', 'Manage your profile and sign-in security.')}
    <div class="split">
      <div class="panel profile-card reveal">
        <span class="avatar xl">${esc(initials(p.name))}</span>
        <h2>${esc(p.name)}</h2><p class="muted">${esc(ROLE[p.role].emoji)} ${esc(ROLE[p.role].label)} · ${esc(p.org || '')}</p>
        <dl>
          <dt>Email</dt><dd>${esc(u.email || '—')} ${u.email ? (u.emailVerified ? '<span class="pill green">Verified</span>' : '<span class="pill amber">Unverified</span>') : ''}</dd>
          <dt>Phone</dt><dd>${esc(u.phoneNumber || '—')}</dd>
          <dt>Sign-in methods</dt><dd class="providers">${providers.map((x) => `<span class="chip-sm">${pName[x] || esc(x)}</span>`).join('')}</dd>
          <dt>Member since</dt><dd>${new Date(u.metadata.creationTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
          <dt>Last sign-in</dt><dd>${new Date(u.metadata.lastSignInTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</dd>
        </dl>
        <form data-form="profile" class="inline-form" novalidate>${field('Display name', `<input name="name" maxlength="60" value="${esc(p.name)}">`)}<button class="btn ghost" type="submit">Save</button></form>
      </div>
      <div class="panel reveal">
        <h3>${icon('lock')} Change password</h3>
        ${hasPassword ? `<form data-form="password" novalidate>
          ${field('Current password', '<input name="current" type="password" autocomplete="current-password">', 'lock', eyeBtn)}
          ${field('New password', '<input name="next" type="password" autocomplete="new-password" data-input="strength">', 'lock', eyeBtn)}
          ${strengthMeter()}
          ${field('Confirm new password', '<input name="confirm" type="password" autocomplete="new-password">', 'lock')}
          <div class="form-error" role="alert"></div>
          <button class="btn primary" type="submit"><span>Update password</span></button></form>`
    : '<p class="muted">You sign in with Google or phone, so there is no password to manage here.</p>'}
        <hr>
        <h3>${icon('logout')} Sessions</h3>
        <p class="muted">Signing out ends your session on this device.</p>
        <button class="btn danger" data-action="logout">${icon('logout')} Sign out</button>
      </div>
    </div></div>`;
}
FORMS.profile = async (form, btn) => {
  const name = form.name.value.trim();
  if (name.length < 2) return formError(form, '', { name: 'At least 2 characters.' });
  await run(btn, async () => {
    await updateDoc(doc(db, 'users', S.user.uid), { name });
    await updateProfile(S.user, { displayName: name });
    toast('Profile updated', 'success');
  });
};
FORMS.password = async (form, btn) => {
  const f = Object.fromEntries(new FormData(form));
  const fields = {};
  if (!f.current) fields.current = 'Enter your current password.';
  if (f.next.length < 8 || !/[a-z]/i.test(f.next) || !/\d/.test(f.next)) fields.next = 'Use 8+ characters with letters and numbers.';
  else if (f.next === f.current) fields.next = 'Choose a different password.';
  if (f.confirm !== f.next) fields.confirm = 'Passwords do not match.';
  if (Object.keys(fields).length) return formError(form, '', fields);
  setBusy(btn, true);
  try {
    await reauthenticateWithCredential(S.user, EmailAuthProvider.credential(S.user.email, f.current));
    await updatePassword(S.user, f.next);
    form.reset(); formError(form, '');
    toast('Password updated', 'success', 'Use your new password next time you sign in.');
  } catch (e) {
    if (['auth/invalid-credential', 'auth/wrong-password'].includes(e.code)) formError(form, '', { current: 'Current password is incorrect.' });
    else formError(form, friendly(e));
  } finally { setBusy(btn, false); }
};

// ───────────────────────── menu ─────────────────────────
function closeMenu() { $('#sidebar')?.classList.remove('open'); $('.scrim')?.classList.remove('on'); }

// ───────────────────────── event delegation ─────────────────────────
const ACTIONS = {
  'auth-view': (el) => { S.authView = el.dataset.view; S.phoneConfirm = null; renderAuth(); },
  'auth-method': (el) => { S.authMethod = el.dataset.method; renderAuth(); },
  google: (el) => googleSignIn(el),
  'phone-reset': () => { S.phoneConfirm = null; renderAuth(); },
  'toggle-pass': (el) => { const i = el.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.classList.toggle('on'); },
  logout: async () => {
    if (new URLSearchParams(location.search).has('demo')) { location.href = 'app.html'; return; }
    await signOut(auth); S.authView = 'login'; location.hash = ''; toast('Signed out', 'info');
  },
  'resend-verify': (el) => run(el, async () => { await sendEmailVerification(S.user); toast('Verification email sent', 'success'); }),
  'check-verify': (el) => run(el, async () => {
    await reload(S.user);
    if (S.user.emailVerified) { toast('Email verified 🎉', 'success'); $('.banner')?.remove(); } else toast('Not verified yet', 'info', 'Click the link in your inbox, then try again.');
  }),
  'open-menu': () => { $('#sidebar').classList.add('open'); $('.scrim').classList.add('on'); },
  'close-menu': closeMenu,
  'close-modal': closeModal,
  craving: (el) => cravingModal(el.dataset.food),
  'parse-craving': () => {
    const form = $('form[data-form="craving"]');
    const p = parseCraving(form.text.value);
    for (const [k, v] of Object.entries(p)) if (form[k]) { form[k].value = v; form[k].closest('.field')?.classList.add('flash'); }
    setTimeout(() => $$('.flash', form).forEach((x) => x.classList.remove('flash')), 900);
    toast(Object.keys(p).length ? 'Preferences extracted' : 'Nothing to extract', Object.keys(p).length ? 'success' : 'info', 'Review and edit before submitting.');
  },
  join: (el) => joinModal(el.dataset.id),
  checkout: (el) => checkout(el.dataset.id, el),
  'cancel-commit': (el) => cancelCommitment(el.dataset.id, el),
  'edit-budget': (el) => budgetModal(el.dataset.id),
  'delete-craving': (el) => deleteCraving(el.dataset.id, el),
  'add-tier': () => { const t = $('#tiers'); if (t.children.length < 4) { t.insertAdjacentHTML('beforeend', tierRow()); offerPreview(); } else toast('Maximum 4 tiers', 'info'); },
  'remove-tier': (el) => { if ($('#tiers').children.length > 1) { el.closest('.tier-row').remove(); offerPreview(); } },
  simulate: (el) => simulate(el.dataset.id, el),
  'close-offer': (el) => closeOffer(el.dataset.id, el),
  'sample-offers': (el) => sampleOffers(el),
  'order-status': (el) => setOrderStatus(el.dataset.id, el.dataset.status, el),
  'build-batches': (el) => buildBatches(el),
  'advance-batch': (el) => advanceBatch(el.dataset.id, el),
  'seed-demand': (el) => seedDemand(el),
  'reset-data': resetConfirm,
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  e.preventDefault();
  ACTIONS[el.dataset.action]?.(el, e);
});
document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  FORMS[form.dataset.form]?.(form, form.querySelector('button[type="submit"]'));
});
document.addEventListener('input', (e) => {
  const t = e.target;
  const kind = t.dataset?.input;
  if (kind === 'strength') {
    const meter = t.closest('form').querySelector('.strength');
    const s = passwordScore(t.value);
    meter.dataset.strength = t.value ? Math.max(1, s) : 0;
    meter.querySelector('small').textContent = !t.value ? 'Use 8+ characters with letters & numbers' : ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][s];
  } else if (kind === 'budget-sync') {
    const form = t.closest('form');
    if (t.name === 'range') form.budget.value = t.value; else form.range.value = t.value;
    joinPreview();
  } else if (kind === 'offer-preview') offerPreview();
  else if (kind === 'calc') calc(t.closest('[data-calc]'));
  t.closest('.field')?.classList.remove('bad');
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'role' && e.target.type === 'radio') {
    const org = e.target.closest('form').querySelector('.org-field');
    if (org) org.hidden = e.target.value !== 'restaurant';
  }
  if (e.target.dataset?.input === 'calc') calc(e.target.closest('[data-calc]'));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#modal').classList.contains('open')) closeModal(); });
$('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeModal(); });
