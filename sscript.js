(function () {

'use strict';
if (window.__studyMateInit) return;
window.__studyMateInit = true;

/* ---------------------------------------------------------------------
   1. Konstantalar va yordamchilar
--------------------------------------------------------------------- */
const STORAGE_KEY = 'studymate:v1';
const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WD_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const PAGES = ['home', 'schedule', 'homework', 'pomodoro', 'exams', 'stats', 'planner', 'notes', 'ai', 'profile'];
const AVATARS = ['🎓', '🦊', '🐼', '🚀', '🦉', '🐯', '🌟', '📚', '🧠', '🦁'];
const EDU = ['5-sinf', '6-sinf', '7-sinf', '8-sinf', '9-sinf', '10-sinf', '11-sinf', 'Kollej', 'Universitet'];
const PALETTE = ['#8b5cf6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#f472b6', '#14b8a6', '#f97316'];
const DEFAULT_SUBJECTS = ['Matematika', 'Fizika', 'Ingliz tili', 'Ona tili', 'Tarix', 'Kimyo', 'Informatika', 'Biologiya']
  .map((name, i) => ({ name, color: PALETTE[i % PALETTE.length] }));
const PRIORITY = { high: { label: 'Yuqori', rank: 0, color: '#fb7185' }, medium: { label: "O'rta", rank: 1, color: '#fbbf24' }, low: { label: 'Past', rank: 2, color: '#34d399' } };
const MODES = { focus: 'Fokus vaqti', short: 'Qisqa dam', long: 'Uzoq dam' };
const XP = { task: 20, pomo: 25, goal: 30, ach: 40 };
const LEVEL_NAMES = ['Boshlovchi', "O'quvchi", 'Izlanuvchi', 'Bilimdon', 'Mohir', 'Ekspert', 'Ustoz', 'Dono', 'Afsona'];
const QUOTES = [
  "Kichik qadamlar ham katta yo'lga olib boradi.",
  "Bugungi mehnat — ertangi ishonch.",
  "Mukammal bo'lish shart emas, muntazam bo'lish yetarli.",
  "Eng qiyin qadam — boshlash. Qolgani odatga aylanadi.",
  "Bilim — ishlatilganda ko'payadigan yagona boylik.",
  "Har bir xato — o'rganish uchun yangi imkoniyat.",
  "Diqqatingizni jamlang: 25 daqiqa ham katta natija beradi."
];
const NOTIF_ICONS = { info: 'info', success: 'check-circle-2', warning: 'alert-triangle', error: 'x-circle', xp: 'zap', trophy: 'trophy' };
const TOAST_ICONS = { success: 'check-circle-2', error: 'x-circle', warning: 'alert-triangle', info: 'info' };
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RING = 603.19;
const BASE_TITLE = document.title;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const byId = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const clone = (v) => JSON.parse(JSON.stringify(v));
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMin = (n) => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dtLocal = (d) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayIdx = (d) => (d.getDay() + 6) % 7;
const parseYMD = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
};
const parseDT = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return Number.isNaN(d.getTime()) || d.getMonth() !== +m[2] - 1 ? null : d;
};
const fmtDate = (d) => `${d.getDate()}-${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
const fmtDT = (d) => `${fmtDate(d)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtHM = (min) => {
  min = Math.round(min);
  if (min < 60) return `${min} daq`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} soat ${m} daq` : `${h} soat`;
};
const fmtHours = (min) => `${+(min / 60).toFixed(1)} soat`;
let uidN = 0;
const uid = (p) => `${p}_${Date.now().toString(36)}${(uidN++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function relDue(d) {
  const ms = d - Date.now();
  if (ms < 0) return "Muddati o'tgan";
  const m = Math.floor(ms / 6e4);
  if (m < 60) return `${Math.max(m, 1)} daq`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} soat` : `${Math.floor(h / 24)} kun`;
}
function relTime(iso) {
  const t = new Date(iso).getTime();
  if (!t) return '';
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 1) return 'hozir';
  if (m < 60) return `${m} daq oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'kecha' : `${d} kun oldin`;
}

/* Xavfsiz DOM yaratish: foydalanuvchi matnlari faqat textContent orqali */
function append(n, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(n, k);
    else n.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  if (props) {
    for (const k in props) {
      const v = props[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'style' && typeof v === 'object') {
        for (const sk in v) { if (sk.startsWith('--')) n.style.setProperty(sk, v[sk]); else n.style[sk] = v[sk]; }
      } else n.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(n, kids);
  return n;
}
const icon = (name) => el('i', { 'data-lucide': name });
const mini = (action, ic, label, cls = '') =>
  el('button', { type: 'button', class: `mini-btn${cls ? ' ' + cls : ''}`, 'data-action': action, 'aria-label': label, title: label }, icon(ic));
const setText = (n, t) => { if (n && n.textContent !== t) n.textContent = t; };
let iconQ = 0;
function queueIcons() {
  if (iconQ) return;
  iconQ = requestAnimationFrame(() => {
    iconQ = 0;
    try { if (window.lucide) window.lucide.createIcons(); } catch (_) { /* ikonlar ixtiyoriy */ }
  });
}
function setNum(node, val) {
  if (!node) return;
  const target = Number(val);
  const prev = Number(node.dataset.v ?? 0);
  node.dataset.v = String(target);
  if (prev === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { node.textContent = String(target); return; }
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / 500);
    node.textContent = String(Math.round(prev + (target - prev) * p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------------------------------------------------------------------
   2. Ma'lumotlar: standart holat, tekshiruv (normalizatsiya), saqlash
--------------------------------------------------------------------- */
const emptyState = () => ({
  version: 1,
  profile: { name: 'Talaba', avatar: '🎓', level: '10-sinf', school: '', goal: 3 },
  settings: { theme: 'dark', notif: true, sound: true, collapsed: false },
  subjects: [], lessons: [], tasks: [], exams: [], notes: [], sessions: [],
  notifications: [], chat: [],
  pomo: { focus: 25, short: 5, long: 15 },
  timer: { mode: 'focus', status: 'idle', endAt: 0, remainingMs: 25 * 60000, totalMs: 25 * 60000, cycle: 0, subject: 'Umumiy' },
  xp: 0, awards: {}, achievements: {}, activeDays: [],
  planner: { settings: { goal: 3, start: '15:00', end: '20:00', block: 45, brk: 10, deadlines: true, subjects: {} }, plans: {} },
  counters: { chat: 0 }, reminded: {}
});

const needFor = (l) => 100 + 50 * (l - 1);
function levelInfo(xp) {
  let l = 1, rem = xp;
  while (rem >= needFor(l)) { rem -= needFor(l); l++; }
  const need = needFor(l);
  return { level: l, cur: rem, need, pct: Math.round((rem / need) * 100), name: LEVEL_NAMES[Math.min(l - 1, LEVEL_NAMES.length - 1)] };
}
function calcStreak(s) {
  const set = new Set(s.activeDays);
  let d = new Date();
  if (!set.has(ymd(d))) d = addDays(d, -1);
  let n = 0;
  while (set.has(ymd(d))) { n++; d = addDays(d, -1); }
  return n;
}

const ACH = [
  { id: 'first_task', icon: '✅', title: 'Birinchi qadam', desc: 'Birinchi vazifani bajaring', target: 1, value: (s) => s.tasks.filter((t) => t.done).length },
  { id: 'tasks_10', icon: '🏆', title: 'Vazifalar ustasi', desc: '10 ta vazifani bajaring', target: 10, value: (s) => s.tasks.filter((t) => t.done).length },
  { id: 'first_pomo', icon: '🍅', title: 'Fokus boshlandi', desc: 'Birinchi Pomodoro sessiyasi', target: 1, value: (s) => s.sessions.length },
  { id: 'pomo_10', icon: '🎯', title: 'Diqqat chempioni', desc: '10 ta fokus sessiyasi', target: 10, value: (s) => s.sessions.length },
  { id: 'focus_10h', icon: '⏳', title: "10 soat fokus", desc: 'Jami 600 daqiqa fokus', target: 600, value: (s) => s.sessions.reduce((a, x) => a + x.minutes, 0) },
  { id: 'streak_3', icon: '🔥', title: 'Seriya: 3 kun', desc: "3 kun ketma-ket faol bo'ling", target: 3, value: calcStreak },
  { id: 'streak_7', icon: '⚡', title: 'Haftalik seriya', desc: "7 kun ketma-ket faol bo'ling", target: 7, value: calcStreak },
  { id: 'notes_3', icon: '📝', title: 'Konspektchi', desc: '3 ta konspekt yarating', target: 3, value: (s) => s.notes.length },
  { id: 'exam_1', icon: '🎓', title: 'Imtihonga tayyor', desc: "Birinchi imtihonni qo'shing", target: 1, value: (s) => s.exams.length },
  { id: 'lessons_5', icon: '📅', title: 'Jadval tuzuvchi', desc: "5 ta dars qo'shing", target: 5, value: (s) => s.lessons.length },
  { id: 'planner_1', icon: '✨', title: 'Smart rejalashtiruvchi', desc: 'Kunlik rejani saqlang', target: 1, value: (s) => Object.keys(s.planner.plans).length },
  { id: 'level_5', icon: '⭐', title: '5-daraja', desc: '5-darajaga yeting', target: 5, value: (s) => levelInfo(s.xp).level },
  { id: 'chat_1', icon: '💬', title: 'Suhbatdosh', desc: 'AI yordamchiga savol bering', target: 1, value: (s) => s.counters.chat }
];

function demoState() {
  const now = new Date();
  const s = emptyState();
  s.subjects = DEFAULT_SUBJECTS.map((x) => ({ ...x }));
  const col = (n) => s.subjects.find((x) => x.name === n).color;
  const L = (day, subject, start, end, teacher, room) => ({ id: uid('l'), subject, teacher, room, day, start, end, color: col(subject) });
  s.lessons = [
    L(0, 'Matematika', '08:30', '09:15', 'Karimova D.', '204'), L(0, 'Fizika', '09:25', '10:10', 'Rahimov A.', '311'), L(0, 'Ingliz tili', '10:20', '11:05', 'Tursunova N.', '107'),
    L(1, 'Kimyo', '08:30', '09:15', 'Saidova M.', '215'), L(1, 'Tarix', '09:25', '10:10', 'Aliyev B.', '118'), L(1, 'Informatika', '10:20', '11:05', 'Yusupov O.', '302'),
    L(2, 'Matematika', '08:30', '09:15', 'Karimova D.', '204'), L(2, 'Ona tili', '09:25', '10:10', 'Nazarova S.', '110'), L(2, 'Biologiya', '10:20', '11:05', 'Saidova M.', '215'),
    L(3, 'Fizika', '08:30', '09:15', 'Rahimov A.', '311'), L(3, 'Ingliz tili', '09:25', '10:10', 'Tursunova N.', '107'), L(3, 'Matematika', '10:20', '11:05', 'Karimova D.', '204'),
    L(4, 'Informatika', '08:30', '09:15', 'Yusupov O.', '302'), L(4, 'Tarix', '09:25', '10:10', 'Aliyev B.', '118'), L(4, 'Ona tili', '10:20', '11:05', 'Nazarova S.', '110'),
    L(5, 'Ingliz tili', '09:00', '10:30', 'Tursunova N.', '107')
  ];
  const dl = (off, h, m) => dtLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + off, h, m));
  const T = (title, subject, priority, deadline, desc, done) => ({
    id: uid('t'), title, subject, priority, deadline, desc, done: !!done,
    doneAt: done ? addDays(now, -1).toISOString() : '', createdAt: addDays(now, -3).toISOString()
  });
  s.tasks = [
    T('Kvadrat tenglamalar — 12-mashq', 'Matematika', 'high', dl(1, 18, 0), "Darslikdagi 12-mashqning barcha misollari."),
    T('Nyuton qonunlari bo\'yicha masalalar', 'Fizika', 'medium', dl(2, 20, 0), '5 ta masala yechib, daftarga yozing.'),
    T('Essay: My future profession', 'Ingliz tili', 'medium', dl(4, 19, 0), '150–200 so\'zli insho.'),
    T('Amir Temur davri — qisqa konspekt', 'Tarix', 'low', dl(6, 21, 0), ''),
    T('Davriy jadval — test savollari', 'Kimyo', 'high', dl(-1, 12, 0), '20 ta test savoli.'),
    T('Python: sikllar bo\'yicha 5 ta dastur', 'Informatika', 'medium', dl(-1, 9, 0), '', true),
    T('Insho: Vatan', 'Ona tili', 'low', dl(-2, 9, 0), '', true)
  ];
  s.tasks.filter((t) => t.done).forEach((t) => { s.awards[`task:${t.id}`] = true; s.xp += XP.task; s.activeDays.push(ymd(addDays(now, -1))); });
  s.exams = [
    { id: uid('e'), subject: 'Matematika', title: 'Yarim yillik nazorat ishi', date: dl(2, 9, 0), location: '204-xona', notes: "Kvadrat tenglamalar, tengsizliklar va funksiyalarni takrorlang." },
    { id: uid('e'), subject: 'Fizika', title: 'Mexanika bo\'yicha test', date: dl(9, 10, 30), location: '311-xona', notes: '' },
    { id: uid('e'), subject: 'Ingliz tili', title: 'Speaking & Writing', date: dl(20, 11, 0), location: '107-xona', notes: 'Mavzular: Travel, Education, Technology.' },
    { id: uid('e'), subject: 'Kimyo', title: 'Oraliq nazorat', date: dl(-5, 9, 0), location: '215-xona', notes: '' }
  ];
  const nowIso = now.toISOString();
  s.notes = [
    { id: uid('n'), title: 'Kvadrat tenglama formulalari', subject: 'Matematika', body: 'D = b² − 4ac\nD > 0 — ikkita ildiz\nD = 0 — bitta ildiz\nD < 0 — haqiqiy ildiz yo\'q', pinned: true, createdAt: nowIso, updatedAt: nowIso },
    { id: uid('n'), title: 'Nyutonning uchta qonuni', subject: 'Fizika', body: "1) Inersiya qonuni\n2) F = m·a\n3) Ta'sir va aks ta'sir tengligi", pinned: false, createdAt: nowIso, updatedAt: nowIso },
    { id: uid('n'), title: 'Present Perfect qoidalari', subject: 'Ingliz tili', body: 'have/has + V3. Misol: I have finished my homework.', pinned: false, createdAt: nowIso, updatedAt: nowIso }
  ];
  const counts = [0, 2, 3, 1, 0, 2, 4, 1];
  for (let i = 1; i <= 7; i++) {
    for (let j = 0; j < counts[i]; j++) {
      const day = addDays(now, -i); day.setHours(16, j * 30, 0, 0);
      const id = `demo_s${i}_${j}`;
      s.sessions.push({ id, subject: s.subjects[(i + j) % 5].name, minutes: 25, date: ymd(day), at: day.toISOString() });
      s.awards[`pomo:${id}`] = true; s.xp += XP.pomo; s.activeDays.push(ymd(day));
    }
  }
  s.activeDays = [...new Set(s.activeDays)].sort();
  s.timer.subject = 'Matematika';
  s.notifications = [
    { id: uid('n'), type: 'success', title: "StudyMate'ga xush kelibsiz!", text: "Demo ma'lumotlar yuklandi. Ularni Profil bo'limidan tiklash yoki o'chirish mumkin.", at: nowIso, read: false },
    { id: uid('n'), type: 'info', title: 'Maslahat', text: "Smart Planner yordamida bugungi o'qish rejangizni tuzing.", at: nowIso, read: false }
  ];
  s.chat = [{ role: 'bot', text: botGreeting(), at: nowIso }];
  ACH.forEach((a) => { if (a.value(s) >= a.target) s.achievements[a.id] = nowIso; });
  return s;
}
function botGreeting() {
  return "Salom! Men StudyMate demo yordamchisiman. Muhim: men haqiqiy AI modeli emasman — oldindan tayyorlangan qoidalar asosida, ilovadagi ma'lumotlaringizga tayanib javob beraman.\nQuyidagi savollardan birini tanlang yoki o'zingiznikini yozing.";
}

/* --- tekshirish yordamchilari --- */
const S = (v, max, def = '') => (typeof v === 'string' ? v.trim().slice(0, max) : def);
const N = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const B = (v, def) => (typeof v === 'boolean' ? v : def);
const HEX = (v, def) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : def);
const IN = (v, list, def) => (list.includes(v) ? v : def);
function cleanList(arr, fn, max = 1000) {
  const out = [], seen = new Set();
  if (!Array.isArray(arr)) return out;
  for (const it of arr) {
    if (out.length >= max) break;
    if (!isObj(it)) continue;
    let r = null;
    try { r = fn(it); } catch (_) { r = null; }
    if (!r) continue;
    if (r.id !== undefined) { if (seen.has(r.id)) continue; seen.add(r.id); }
    out.push(r);
  }
  return out;
}
const cleanId = (v, p) => S(v, 60) || uid(p);
const isoOr = (v) => { const t = S(v, 40); return t && !Number.isNaN(new Date(t).getTime()) ? t : new Date().toISOString(); };

function cleanPlanItem(it) {
  const start = S(it.start, 5), end = S(it.end, 5);
  if (!isTime(start) || !isTime(end) || toMin(end) <= toMin(start)) return null;
  const title = S(it.title, 80);
  if (!title) return null;
  return { id: cleanId(it.id, 'p'), type: IN(it.type, ['lesson', 'break', 'study', 'urgent'], 'study'), title, sub: S(it.sub, 160), start, end, subject: S(it.subject, 40), done: B(it.done, false) };
}

function normalize(raw) {
  const b = emptyState();
  if (!isObj(raw)) return b;
  const p = isObj(raw.profile) ? raw.profile : {};
  b.profile = { name: S(p.name, 40, 'Talaba') || 'Talaba', avatar: IN(p.avatar, AVATARS, '🎓'), level: IN(p.level, EDU, '10-sinf'), school: S(p.school, 80), goal: N(p.goal, 0.5, 12, 3) };
  const st = isObj(raw.settings) ? raw.settings : {};
  b.settings = { theme: IN(st.theme, ['dark', 'light'], 'dark'), notif: B(st.notif, true), sound: B(st.sound, true), collapsed: B(st.collapsed, false) };

  const seenSub = new Set();
  b.subjects = cleanList(raw.subjects, (x) => {
    const name = S(x.name, 40); const k = name.toLowerCase();
    if (!name || seenSub.has(k)) return null;
    seenSub.add(k);
    return { name, color: HEX(x.color, PALETTE[seenSub.size % PALETTE.length]) };
  }, 60);
  if (!b.subjects.length) b.subjects = DEFAULT_SUBJECTS.map((x) => ({ ...x }));

  b.lessons = cleanList(raw.lessons, (x) => {
    const subject = S(x.subject, 40), start = S(x.start, 5), end = S(x.end, 5);
    const day = Math.round(N(x.day, 0, 6, -1));
    if (!subject || day < 0 || !isTime(start) || !isTime(end) || toMin(end) <= toMin(start)) return null;
    return { id: cleanId(x.id, 'l'), subject, teacher: S(x.teacher, 50), room: S(x.room, 20), day, start, end, color: HEX(x.color, '#8b5cf6') };
  }, 300);
  b.tasks = cleanList(raw.tasks, (x) => {
    const title = S(x.title, 80); const dl = parseDT(S(x.deadline, 16));
    if (!title || !dl) return null;
    return { id: cleanId(x.id, 't'), title, desc: S(x.desc, 400), subject: S(x.subject, 40, 'Umumiy') || 'Umumiy', priority: IN(x.priority, ['low', 'medium', 'high'], 'medium'), deadline: dtLocal(dl), done: B(x.done, false), doneAt: S(x.doneAt, 40), createdAt: isoOr(x.createdAt) };
  }, 1000);
  b.exams = cleanList(raw.exams, (x) => {
    const title = S(x.title, 80); const d = parseDT(S(x.date, 16));
    if (!title || !d) return null;
    return { id: cleanId(x.id, 'e'), subject: S(x.subject, 40, 'Umumiy') || 'Umumiy', title, date: dtLocal(d), location: S(x.location, 60), notes: S(x.notes, 400) };
  }, 300);
  b.notes = cleanList(raw.notes, (x) => {
    const title = S(x.title, 80); const body = S(x.body, 2000);
    if (!title) return null;
    return { id: cleanId(x.id, 'n'), title, subject: S(x.subject, 40, 'Umumiy') || 'Umumiy', body, pinned: B(x.pinned, false), createdAt: isoOr(x.createdAt), updatedAt: isoOr(x.updatedAt) };
  }, 500);
  b.sessions = cleanList(raw.sessions, (x) => {
    const date = S(x.date, 10);
    if (!parseYMD(date)) return null;
    return { id: cleanId(x.id, 's'), subject: S(x.subject, 40, 'Umumiy') || 'Umumiy', minutes: Math.round(N(x.minutes, 1, 240, 25)), date, at: isoOr(x.at) };
  }, 5000);
  b.notifications = cleanList(raw.notifications, (x) => {
    const title = S(x.title, 80);
    if (!title) return null;
    return { id: cleanId(x.id, 'n'), type: IN(x.type, Object.keys(NOTIF_ICONS), 'info'), title, text: S(x.text, 200), at: isoOr(x.at), read: B(x.read, false) };
  }, 50);
  b.chat = cleanList(raw.chat, (x) => {
    const text = S(x.text, 1200);
    return text ? { role: IN(x.role, ['user', 'bot'], 'bot'), text, at: isoOr(x.at) } : null;
  }, 60);

  const pm = isObj(raw.pomo) ? raw.pomo : {};
  b.pomo = { focus: Math.round(N(pm.focus, 1, 120, 25)), short: Math.round(N(pm.short, 1, 60, 5)), long: Math.round(N(pm.long, 1, 90, 15)) };
  const tm = isObj(raw.timer) ? raw.timer : {};
  const mode = IN(tm.mode, Object.keys(MODES), 'focus');
  const total = Math.round(N(tm.totalMs, 1000, 7.2e6, b.pomo[mode] * 60000));
  let status = IN(tm.status, ['idle', 'running', 'paused'], 'idle');
  const endAt = N(tm.endAt, 0, 8.64e15, 0);
  let remaining = Math.round(N(tm.remainingMs, 0, 7.2e6, total));
  if (status === 'running' && !endAt) status = 'idle';
  if (status === 'paused' && remaining <= 0) status = 'idle';
  if (status === 'idle') { remaining = b.pomo[mode] * 60000; }
  b.timer = { mode, status, endAt: status === 'running' ? endAt : 0, remainingMs: remaining, totalMs: status === 'idle' ? b.pomo[mode] * 60000 : total, cycle: Math.round(N(tm.cycle, 0, 1000, 0)), subject: S(tm.subject, 40, 'Umumiy') || 'Umumiy' };

  b.xp = Math.round(N(raw.xp, 0, 1e7, 0));
  if (isObj(raw.awards)) Object.keys(raw.awards).slice(0, 6000).forEach((k) => { if (!BAD_KEYS.has(k) && raw.awards[k]) b.awards[S(k, 100)] = true; });
  if (isObj(raw.achievements)) ACH.forEach((a) => { if (raw.achievements[a.id]) b.achievements[a.id] = isoOr(raw.achievements[a.id]); });
  if (Array.isArray(raw.activeDays)) b.activeDays = [...new Set(raw.activeDays.filter((d) => typeof d === 'string' && parseYMD(d)))].sort().slice(-500);

  const pl = isObj(raw.planner) ? raw.planner : {};
  const ps = isObj(pl.settings) ? pl.settings : {};
  b.planner.settings = {
    goal: N(ps.goal, 0.5, 12, b.profile.goal), start: isTime(ps.start) ? ps.start : '15:00', end: isTime(ps.end) ? ps.end : '20:00',
    block: Math.round(N(ps.block, 15, 120, 45)), brk: Math.round(N(ps.brk, 0, 30, 10)), deadlines: B(ps.deadlines, true), subjects: {}
  };
  if (isObj(ps.subjects)) {
    Object.keys(ps.subjects).slice(0, 100).forEach((k) => {
      const v = ps.subjects[k];
      if (!BAD_KEYS.has(k) && isObj(v)) b.planner.settings.subjects[S(k, 40)] = { on: B(v.on, true), w: Math.round(N(v.w, 1, 5, 3)) };
    });
  }
  if (isObj(pl.plans)) {
    Object.keys(pl.plans).slice(-60).forEach((k) => {
      if (BAD_KEYS.has(k) || !parseYMD(k)) return;
      const arr = cleanList(pl.plans[k], cleanPlanItem, 100);
      if (arr.length) b.planner.plans[k] = arr;
    });
  }
  b.counters = { chat: Math.round(N(raw.counters && raw.counters.chat, 0, 1e6, 0)) };
  if (isObj(raw.reminded)) Object.keys(raw.reminded).slice(-500).forEach((k) => { if (!BAD_KEYS.has(k)) b.reminded[S(k, 100)] = N(raw.reminded[k], 0, 8.64e15, 0); });

  /* Boshqa yozuvlarda ishlatilgan fanlar ro'yxatda bo'lsin */
  const have = new Set(b.subjects.map((x) => x.name.toLowerCase()));
  [...b.lessons, ...b.tasks, ...b.exams, ...b.notes].forEach((x) => {
    if (x.subject && !have.has(x.subject.toLowerCase()) && x.subject !== 'Umumiy') {
      have.add(x.subject.toLowerCase());
      b.subjects.push({ name: x.subject, color: x.color || PALETTE[b.subjects.length % PALETTE.length] });
    }
  });
  return b;
}

let state = null;
const ui = {
  page: 'home', scheduleDay: 'all', taskSearch: '', taskSubject: 'all', taskFilter: 'all', taskSort: 'deadline',
  noteSearch: '', noteSubject: 'all', planDate: '', planItems: [], pendingAvatar: null, confirmCb: null,
  chatBusy: false, pendingLevel: 0, subjSig: '', today: '', lastMinute: '', lastSecond: -1, saveWarned: false, examDirty: false
};

function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) { raw = null; }
  if (raw === null) return demoState();
  try {
    const parsed = JSON.parse(raw);
    if (!isObj(parsed)) throw new Error('format');
    return normalize(parsed);
  } catch (_) {
    try { localStorage.setItem(`${STORAGE_KEY}:corrupt`, raw); } catch (_e) { /* e'tiborsiz */ }
    ui.corrupted = true;
    return demoState();
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (_) {
    if (!ui.saveWarned) { ui.saveWarned = true; toast('warning', "Saqlab bo'lmadi", "Brauzer xotirasi to'lgan yoki o'chirilgan."); }
  }
}

/* ---------------------------------------------------------------------
   3. Fanlar, rang, umumiy hisoblar
--------------------------------------------------------------------- */
function subjectColor(name) {
  const f = state.subjects.find((s) => s.name === name);
  if (f) return f.color;
  if (name === 'Umumiy') return '#8790b9';
  let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
function ensureSubject(name, color) {
  const n = name.trim();
  const f = state.subjects.find((s) => s.name.toLowerCase() === n.toLowerCase());
  if (f) return f.name;
  state.subjects.push({ name: n, color: color || PALETTE[state.subjects.length % PALETTE.length] });
  return n;
}
const todayKey = () => ymd(new Date());
const todayMinutes = () => state.sessions.filter((s) => s.date === todayKey()).reduce((a, s) => a + s.minutes, 0);
function minutesByDay(days) {
  const map = {};
  state.sessions.forEach((s) => { map[s.date] = (map[s.date] || 0) + s.minutes; });
  const out = [], today = new Date();
  for (let i = days - 1; i >= 0; i--) { const d = addDays(today, -i); out.push({ date: d, min: map[ymd(d)] || 0 }); }
  return out;
}
function taskStatus(t, now = Date.now()) {
  if (t.done) return 'done';
  const d = parseDT(t.deadline);
  if (!d) return 'pending';
  const diff = d - now;
  if (diff < 0) return 'overdue';
  return diff <= 48 * 36e5 ? 'soon' : 'pending';
}
const upcomingExams = () => state.exams.filter((e) => parseDT(e.date) > new Date()).sort((a, b) => (a.date < b.date ? -1 : 1));
function productivity() {
  const goalMin = state.profile.goal * 60;
  const g = Math.min(1, todayMinutes() / goalMin);
  const total = state.tasks.length, done = state.tasks.filter((t) => t.done).length;
  const tp = total ? done / total : 0;
  const sp = Math.min(calcStreak(state), 7) / 7;
  return Math.round((g * 0.5 + tp * 0.3 + sp * 0.2) * 100);
}
function markActive() {
  const k = todayKey();
  if (!state.activeDays.includes(k)) { state.activeDays.push(k); if (state.activeDays.length > 500) state.activeDays.shift(); }
}

/* ---------------------------------------------------------------------
   4. Toast, bildirishnomalar, XP, yutuqlar
--------------------------------------------------------------------- */
function toast(type, title, text, ms) {
  const box = byId('toasts');
  if (!box) return;
  const t = IN(type, Object.keys(TOAST_ICONS), 'info');
  const node = el('div', { class: `toast ${t}`, role: t === 'error' ? 'alert' : 'status' },
    icon(TOAST_ICONS[t]), el('div', { class: 'toast-text' }, el('b', {}, title), text || ''));
  const kill = () => { if (!node.isConnected || node.classList.contains('leaving')) return; node.classList.add('leaving'); setTimeout(() => node.remove(), 300); };
  node.addEventListener('click', kill);
  box.appendChild(node);
  while (box.children.length > 4) box.firstElementChild.remove();
  queueIcons();
  setTimeout(kill, ms || (t === 'error' ? 6500 : 4000));
}
function browserNotify(title, body) {
  try {
    if (state.settings.notif && 'Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
  } catch (_) { /* e'tiborsiz */ }
}
function notify(type, title, text, opts = {}) {
  const n = { id: uid('n'), type: IN(type, Object.keys(NOTIF_ICONS), 'info'), title, text: text || '', at: new Date().toISOString(), read: false };
  state.notifications.unshift(n);
  if (state.notifications.length > 50) state.notifications.length = 50;
  if (opts.toast) toast(n.type === 'warning' ? 'warning' : n.type === 'error' ? 'error' : 'info', title, text);
  if (opts.browser) browserNotify(title, text);
  return n;
}
function awardXP(key, amount, reason, opts = {}) {
  if (state.awards[key]) return false;           // takroriy XP berilmaydi
  state.awards[key] = true;
  const before = levelInfo(state.xp).level;
  state.xp += amount;
  const after = levelInfo(state.xp).level;
  if (!opts.silent) toast('success', `+${amount} XP`, reason);
  if (after > before) queueLevelUp(after);
  return true;
}
function checkAchievements() {
  let changed = true, guard = 0;
  while (changed && guard++ < 5) {
    changed = false;
    for (const a of ACH) {
      if (state.achievements[a.id] || a.value(state) < a.target) continue;
      state.achievements[a.id] = new Date().toISOString();
      changed = true;
      awardXP(`ach:${a.id}`, XP.ach, `Yutuq: ${a.title}`, { silent: true });
      toast('success', 'Yutuq ochildi!', `${a.icon} ${a.title} (+${XP.ach} XP)`);
      notify('trophy', 'Yutuq ochildi', `${a.title} — ${a.desc}`);
    }
  }
}
function checkDailyGoal() {
  if (todayMinutes() >= state.profile.goal * 60) awardXP(`goal:${todayKey()}`, XP.goal, 'Kunlik maqsad bajarildi!');
}
function queueLevelUp(level) {
  ui.pendingLevel = Math.max(ui.pendingLevel, level);
  notify('xp', 'Yangi daraja!', `Siz ${level}-darajaga chiqdingiz.`);
  setTimeout(showLevelUp, 350);
}
function showLevelUp() {
  const dlg = byId('levelModal');
  if (!dlg || !ui.pendingLevel || dlg.open) return;
  const lvl = ui.pendingLevel; ui.pendingLevel = 0;
  const info = levelInfo(state.xp);
  setText(byId('luNum'), String(lvl));
  setText(byId('luText'), `Siz "${info.name}" darajasiga erishdingiz. Davom eting!`);
  const conf = byId('confetti');
  if (conf) {
    conf.replaceChildren(...Array.from({ length: 36 }, (_, i) =>
      el('i', { style: { '--x': `${(i * 37) % 100}%`, '--c': PALETTE[i % PALETTE.length], '--d': `${2 + (i % 5) * 0.3}s`, '--delay': `${(i % 9) * 0.08}s` } })));
  }
  openModal('levelModal');
}
function commit() { checkAchievements(); save(); renderAll(); }

/* ---------------------------------------------------------------------
   5. Modallar va forma yordamchilari
--------------------------------------------------------------------- */
function openModal(id) {
  const d = byId(id);
  if (!d) return null;
  try { if (!d.open) d.showModal(); } catch (_) { d.setAttribute('open', ''); }
  return d;
}
function closeModal(id) { const d = byId(id); if (d && d.open) d.close(); }
function resetErrors(form) {
  form.querySelectorAll('.invalid').forEach((x) => x.classList.remove('invalid'));
  form.querySelectorAll('.form-error').forEach((x) => { x.hidden = true; x.textContent = ''; });
}
function formError(form, msg, ...inputs) {
  resetErrors(form);
  const e = form.querySelector('.form-error');
  if (e) { e.textContent = msg; e.hidden = false; }
  inputs.forEach((i) => i && i.classList.add('invalid'));
  if (inputs[0]) inputs[0].focus();
  return false;
}
function focusLater(id) { setTimeout(() => { const n = byId(id); if (n) n.focus(); }, 60); }
function confirmAction(text, cb, okText) {
  setText(byId('confirmText'), text);
  const ok = byId('confirmOk');
  if (ok) ok.textContent = okText || 'Ha, davom etish';
  ui.confirmCb = cb;
  openModal('confirmModal');
}

/* ---------------------------------------------------------------------
   6. Navigatsiya, mavzu, yon panel
--------------------------------------------------------------------- */
const isMobile = () => window.matchMedia('(max-width: 900px)').matches;
function closeMenu() {
  const app = byId('app'), scrim = byId('scrim'), btn = byId('menuBtn');
  if (app) app.classList.remove('nav-open');
  if (scrim) scrim.hidden = true;
  if (btn && isMobile()) btn.setAttribute('aria-expanded', 'false');
}
function toggleMenu() {
  const app = byId('app'), scrim = byId('scrim'), btn = byId('menuBtn');
  if (!app) return;
  if (isMobile()) {
    const open = app.classList.toggle('nav-open');
    if (scrim) scrim.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', String(open));
  } else {
    const c = app.classList.toggle('collapsed');
    state.settings.collapsed = c; save();
    if (btn) btn.setAttribute('aria-expanded', String(!c));
    setTimeout(renderCharts, 350);
  }
}
function navigate(page, opts = {}) {
  if (!PAGES.includes(page)) page = 'home';
  ui.page = page;
  $$('.page').forEach((p) => { const on = p.dataset.page === page; p.classList.toggle('active', on); p.hidden = !on; });
  $$('#nav .nav-item').forEach((b) => {
    const on = b.dataset.nav === page;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  closeMenu(); closeNotifPanel();
  if (!opts.silent) {
    try { history.replaceState(null, '', `#${page}`); } catch (_) { /* e'tiborsiz */ }
    window.scrollTo({ top: 0 });
    const c = byId('content'); if (c) c.focus({ preventScroll: true });
  }
  renderCharts();
  if (page === 'ai') scrollChat();
}
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.settings.theme);
  const sel = byId('stTheme'); if (sel) sel.value = state.settings.theme;
}

/* ---------------------------------------------------------------------
   7. Render: yuqori panel va daraja
--------------------------------------------------------------------- */
function renderTopbar() {
  setText(byId('topStreak'), String(calcStreak(state)));
  setText(byId('topAvatar'), state.profile.avatar);
}
function updateClock() {
  const n = new Date();
  setText(byId('topClock'), `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`);
  setText(byId('topDate'), `${DAYS[dayIdx(n)]}, ${n.getDate()} ${MONTHS[n.getMonth()]} ${n.getFullYear()}`);
}
function renderLevel() {
  const i = levelInfo(state.xp);
  setText(byId('sideLvlNum'), String(i.level)); setText(byId('heroLvlNum'), String(i.level));
  setText(byId('sideLvlName'), i.name); setText(byId('heroLvlName'), i.name);
  setText(byId('sideXpText'), `${state.xp} XP · keyingisigacha ${i.need - i.cur}`);
  setText(byId('heroXpText'), `${i.cur} / ${i.need} XP`);
  [byId('sideXpBar'), byId('heroXpBar')].forEach((b) => { if (b) b.style.width = `${i.pct}%`; });
}

/* ---------------------------------------------------------------------
   8. Render: bosh sahifa
--------------------------------------------------------------------- */
function renderHome() {
  const now = new Date();
  const hr = now.getHours();
  const greet = hr < 5 ? 'Xayrli tun' : hr < 12 ? 'Xayrli tong' : hr < 18 ? 'Xayrli kun' : 'Xayrli kech';
  const h1 = byId('h-home');
  if (h1 && h1.firstChild && h1.firstChild.nodeType === 3) h1.firstChild.nodeValue = `${greet}, `;
  setText(byId('heroName'), state.profile.name);
  const doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  setText(byId('quote'), QUOTES[doy % QUOTES.length]);

  const nowM = now.getHours() * 60 + now.getMinutes();
  const lessons = state.lessons.filter((l) => l.day === dayIdx(now)).sort((a, b) => toMin(a.start) - toMin(b.start));
  const next = lessons.find((l) => toMin(l.end) > nowM);
  setNum(byId('statLessons'), lessons.length);
  setText(byId('statLessonsSub'), !lessons.length ? "Bugun dars yo'q" : next ? `Keyingi: ${next.subject}, ${next.start}` : 'Barcha darslar tugadi');

  const total = state.tasks.length, done = state.tasks.filter((t) => t.done).length;
  const overdue = state.tasks.filter((t) => taskStatus(t) === 'overdue').length;
  setNum(byId('statTasks'), done);
  setText(byId('statTasksSub'), `${total - done} ta qolgan${overdue ? `, ${overdue} ta muddati o'tgan` : ''}`);
  const tm = todayMinutes();
  setText(byId('statFocus'), tm ? fmtHours(tm) : '0 soat');
  setText(byId('statFocusSub'), `${tm} daqiqa · maqsad ${state.profile.goal} soat`);
  const pct = total ? Math.round((done / total) * 100) : 0;
  setText(byId('statProgress'), `${pct}%`);
  setText(byId('statProgressSub'), `${done} / ${total} vazifa`);

  const prod = productivity();
  setText(byId('prodScore'), `${prod}%`);
  const ring = byId('scoreRing'); if (ring) ring.style.setProperty('--p', String(prod));
  const goalMin = state.profile.goal * 60;
  setText(byId('goalText'), `${+(tm / 60).toFixed(1)} / ${state.profile.goal} soat`);
  const gb = byId('goalBar'); if (gb) gb.style.width = `${Math.min(100, (tm / goalMin) * 100)}%`;

  const empty = (t) => el('li', { class: 'list-empty' }, t);
  /* Bugungi reja (saqlangan) */
  const plan = (state.planner.plans[todayKey()] || []).filter((i) => i.type !== 'break').sort(byStart).slice(0, 7);
  const tp = byId('todayPlan');
  if (tp) {
    tp.replaceChildren(...(plan.length ? plan.map((i) => el('li', { class: i.done ? 'done' : '' },
      i.type === 'lesson' ? el('span', { class: 'li-dot', style: { color: '#38bdf8', background: '#38bdf8' } })
        : el('input', { type: 'checkbox', class: 'li-check', 'data-plan': i.id, 'aria-label': `${i.title} bajarildi` }),
      el('div', { class: 'li-main' }, el('b', {}, i.title), el('span', {}, i.sub || '')),
      el('span', { class: 'li-time' }, `${i.start}–${i.end}`))) : [empty("Bugun uchun saqlangan reja yo'q")]));
    $$('input[data-plan]', tp).forEach((c) => { c.checked = !!plan.find((p) => p.id === c.dataset.plan && p.done); });
  }
  const tl = byId('todayLessons');
  if (tl) {
    tl.replaceChildren(...(lessons.length ? lessons.map((l) => el('li', {},
      el('span', { class: 'li-dot', style: { color: l.color, background: l.color } }),
      el('div', { class: 'li-main' }, el('b', {}, l.subject), el('span', {}, [l.teacher, l.room && `${l.room}-xona`].filter(Boolean).join(' · ') || 'Dars')),
      el('span', { class: 'li-time' }, `${l.start}–${l.end}`))) : [empty("Bugun dars yo'q")]));
  }
  const due = state.tasks.filter((t) => !t.done).sort((a, b) => (a.deadline < b.deadline ? -1 : 1)).slice(0, 4);
  const dl = byId('dueList');
  if (dl) {
    dl.replaceChildren(...(due.length ? due.map((t) => el('li', {},
      el('span', { class: 'li-dot', style: { color: PRIORITY[t.priority].color, background: PRIORITY[t.priority].color } }),
      el('div', { class: 'li-main' }, el('b', {}, t.title), el('span', {}, t.subject)),
      el('span', { class: 'li-time' }, relDue(parseDT(t.deadline))))) : [empty('Barcha vazifalar bajarilgan 🎉')]));
  }
  const ex = upcomingExams().slice(0, 3);
  const em = byId('examMini');
  if (em) {
    em.replaceChildren(...(ex.length ? ex.map((e) => el('li', {},
      el('span', { class: 'li-dot', style: { color: subjectColor(e.subject), background: subjectColor(e.subject) } }),
      el('div', { class: 'li-main' }, el('b', {}, e.title), el('span', {}, e.subject)),
      el('span', { class: 'li-time' }, relDue(parseDT(e.date))))) : [empty("Yaqin imtihonlar yo'q")]));
  }
  const nb = byId('navTaskBadge');
  if (nb) { const p = total - done; nb.hidden = p === 0; setText(nb, String(p)); }
}
const byStart = (a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end);

/* ---------------------------------------------------------------------
   9. Dars jadvali (CRUD)
--------------------------------------------------------------------- */
function renderSchedule() {
  const tabs = byId('dayTabs'), tt = byId('timetable');
  if (!tabs || !tt) return;
  const now = new Date(), todayIdx = dayIdx(now), nowM = now.getHours() * 60 + now.getMinutes();
  const sel = ui.scheduleDay;
  tabs.replaceChildren(
    el('button', { type: 'button', class: `chip${sel === 'all' ? ' active' : ''}`, 'data-day': 'all', role: 'tab', 'aria-selected': String(sel === 'all') }, 'Butun hafta'),
    ...DAYS.map((n, i) => el('button', { type: 'button', class: `chip${sel === i ? ' active' : ''}${i === todayIdx ? ' today' : ''}`, 'data-day': String(i), role: 'tab', 'aria-selected': String(sel === i) }, n)));
  tt.dataset.view = sel === 'all' ? 'week' : 'day';
  const showIdx = sel === 'all' ? todayIdx : sel;
  const week = el('div', { class: 'tt-week' });
  DAYS.forEach((n, i) => {
    const col = el('div', { class: `tt-col${i === todayIdx ? ' today' : ''}${i === showIdx ? ' show' : ''}` }, el('div', { class: 'tt-head' }, n));
    const ls = state.lessons.filter((l) => l.day === i).sort(byStart);
    ls.forEach((l) => {
      const isNow = i === todayIdx && toMin(l.start) <= nowM && nowM < toMin(l.end);
      col.append(el('div', { class: `tt-lesson${isNow ? ' tt-now' : ''}`, style: { '--c': l.color }, 'data-id': l.id },
        el('div', { class: 'tt-time' }, `${l.start} – ${l.end}`), el('b', {}, l.subject),
        l.teacher && el('small', {}, l.teacher), l.room && el('small', {}, `Xona: ${l.room}`),
        el('div', { class: 'tt-actions' }, mini('lesson-edit', 'pencil', 'Tahrirlash'), mini('lesson-del', 'trash-2', "O'chirish", 'danger'))));
    });
    if (!ls.length) col.append(el('div', { class: 'tt-empty' }, "Dars yo'q"));
    week.append(col);
  });
  tt.replaceChildren(week);
}
function openLessonModal(lesson) {
  const f = byId('lessonForm'); resetErrors(f);
  setText(byId('lessonTitle'), lesson ? 'Darsni tahrirlash' : "Dars qo'shish");
  byId('lId').value = lesson ? lesson.id : '';
  byId('lSubject').value = lesson ? lesson.subject : '';
  byId('lTeacher').value = lesson ? lesson.teacher : '';
  byId('lRoom').value = lesson ? lesson.room : '';
  byId('lDay').value = String(lesson ? lesson.day : (ui.scheduleDay === 'all' ? dayIdx(new Date()) : ui.scheduleDay));
  byId('lColor').value = lesson ? lesson.color : PALETTE[state.lessons.length % PALETTE.length];
  byId('lStart').value = lesson ? lesson.start : '08:30';
  byId('lEnd').value = lesson ? lesson.end : '09:15';
  openModal('lessonModal'); focusLater('lSubject');
}
function submitLesson(form) {
  const id = byId('lId').value;
  const subject = byId('lSubject').value.trim(), day = parseInt(byId('lDay').value, 10);
  const start = byId('lStart').value, end = byId('lEnd').value;
  if (!subject) return formError(form, 'Fan nomini kiriting.', byId('lSubject'));
  if (!(day >= 0 && day <= 6)) return formError(form, 'Hafta kunini tanlang.', byId('lDay'));
  if (!isTime(start)) return formError(form, 'Boshlanish vaqtini kiriting.', byId('lStart'));
  if (!isTime(end)) return formError(form, 'Tugash vaqtini kiriting.', byId('lEnd'));
  if (toMin(end) <= toMin(start)) return formError(form, "Tugash vaqti boshlanishdan keyin bo'lishi kerak.", byId('lEnd'));
  const clash = state.lessons.find((l) => l.id !== id && l.day === day && toMin(start) < toMin(l.end) && toMin(l.start) < toMin(end));
  if (clash) return formError(form, `Bu vaqt "${clash.subject}" (${clash.start}–${clash.end}) darsi bilan kesishadi.`, byId('lStart'), byId('lEnd'));
  const color = byId('lColor').value;
  const data = { subject: ensureSubject(subject, color), teacher: byId('lTeacher').value.trim(), room: byId('lRoom').value.trim(), day, start, end, color: HEX(color, '#8b5cf6') };
  if (id) {
    const l = state.lessons.find((x) => x.id === id);
    if (l) Object.assign(l, data);
    toast('success', 'Dars yangilandi', `${data.subject} — ${DAYS[day]}`);
  } else {
    state.lessons.push({ id: uid('l'), ...data });
    toast('success', "Dars qo'shildi", `${data.subject} — ${DAYS[day]} ${start}`);
  }
  closeModal('lessonModal');
  commit();
  return true;
}

/* ---------------------------------------------------------------------
   10. Uy vazifalari (CRUD)
--------------------------------------------------------------------- */
function taskBase() {
  const q = ui.taskSearch.trim().toLowerCase();
  return state.tasks.filter((t) => (ui.taskSubject === 'all' || t.subject === ui.taskSubject)
    && (!q || `${t.title} ${t.desc} ${t.subject}`.toLowerCase().includes(q)));
}
function taskItem(t) {
  const st = taskStatus(t), d = parseDT(t.deadline);
  return el('li', { class: `task prio-${t.priority}${t.done ? ' done' : ''}${st === 'overdue' ? ' overdue' : ''}`, 'data-id': t.id },
    el('button', { type: 'button', class: 'task-check', 'data-action': 'task-toggle', 'aria-pressed': String(t.done), 'aria-label': t.done ? 'Bajarilmagan deb belgilash' : 'Bajarildi deb belgilash' }, icon('check')),
    el('div', { class: 'task-body' },
      el('div', { class: 'task-title' }, t.title),
      t.desc && el('div', { class: 'task-desc' }, t.desc),
      el('div', { class: 'task-meta' },
        el('span', { class: 'badge badge-subject', style: { '--c': subjectColor(t.subject) } }, t.subject),
        el('span', { class: `badge badge-${t.priority}` }, PRIORITY[t.priority].label),
        d && el('span', { class: 'badge' }, icon('clock-3'), fmtDT(d)),
        st === 'overdue' && el('span', { class: 'badge badge-overdue' }, "Muddati o'tgan"),
        st === 'soon' && el('span', { class: 'badge badge-soon' }, 'Yaqin'),
        t.done && el('span', { class: 'badge badge-done' }, 'Bajarildi'))),
    el('div', { class: 'task-actions' }, mini('task-edit', 'pencil', 'Tahrirlash'), mini('task-del', 'trash-2', "O'chirish", 'danger')));
}
function renderTasks() {
  const list = byId('taskList'); if (!list) return;
  const base = taskBase(), now = Date.now();
  const counts = {
    all: base.length, pending: base.filter((t) => !t.done).length, done: base.filter((t) => t.done).length,
    soon: base.filter((t) => taskStatus(t, now) === 'soon').length, overdue: base.filter((t) => taskStatus(t, now) === 'overdue').length
  };
  $$('#taskChips .chip').forEach((c) => {
    const f = c.dataset.filter, on = f === ui.taskFilter;
    c.classList.toggle('active', on); c.setAttribute('aria-selected', String(on));
    const b = c.querySelector('b'); if (b) b.textContent = String(counts[f] ?? 0);
  });
  let items = base.filter((t) => {
    const s = taskStatus(t, now);
    return ui.taskFilter === 'all' || (ui.taskFilter === 'pending' && !t.done) || (ui.taskFilter === 'done' && t.done) || s === ui.taskFilter;
  });
  const dlCmp = (a, b) => (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0);
  const sorters = {
    deadline: (a, b) => (a.done - b.done) || dlCmp(a, b),
    priority: (a, b) => (a.done - b.done) || (PRIORITY[a.priority].rank - PRIORITY[b.priority].rank) || dlCmp(a, b),
    subject: (a, b) => a.subject.localeCompare(b.subject) || dlCmp(a, b),
    created: (a, b) => (a.createdAt < b.createdAt ? 1 : -1)
  };
  items = items.sort(sorters[ui.taskSort] || sorters.deadline);
  list.replaceChildren(...items.map(taskItem));
  const empty = byId('taskEmpty'); if (empty) empty.hidden = items.length > 0;
}
function openTaskModal(task) {
  const f = byId('taskForm'); resetErrors(f);
  setText(byId('taskTitle'), task ? 'Vazifani tahrirlash' : "Vazifa qo'shish");
  byId('tId').value = task ? task.id : '';
  byId('tTitle').value = task ? task.title : '';
  const sel = byId('tSubject');
  if (task && ![...sel.options].some((o) => o.value === task.subject)) sel.append(new Option(task.subject, task.subject));
  sel.value = task ? task.subject : (ui.taskSubject !== 'all' ? ui.taskSubject : (state.subjects[0] && state.subjects[0].name) || '');
  byId('tPriority').value = task ? task.priority : 'medium';
  const tom = addDays(new Date(), 1); tom.setHours(18, 0, 0, 0);
  byId('tDeadline').value = task ? task.deadline : dtLocal(tom);
  byId('tDesc').value = task ? task.desc : '';
  openModal('taskModal'); focusLater('tTitle');
}
function submitTask(form) {
  const id = byId('tId').value;
  const title = byId('tTitle').value.trim(), subject = byId('tSubject').value;
  const dl = parseDT(byId('tDeadline').value);
  if (!title) return formError(form, 'Vazifa nomini kiriting.', byId('tTitle'));
  if (!subject) return formError(form, 'Fanni tanlang.', byId('tSubject'));
  if (!dl) return formError(form, "Muddatni to'g'ri kiriting.", byId('tDeadline'));
  const old = id ? state.tasks.find((t) => t.id === id) : null;
  if (!old && dl < new Date()) return formError(form, "Yangi vazifa muddati o'tgan vaqtda bo'lishi mumkin emas.", byId('tDeadline'));
  const deadline = dtLocal(dl);
  const dup = state.tasks.find((t) => t.id !== id && !t.done && t.title.toLowerCase() === title.toLowerCase() && t.subject === subject && t.deadline === deadline);
  if (dup) return formError(form, 'Bunday vazifa allaqachon mavjud.', byId('tTitle'));
  const data = { title, subject, priority: IN(byId('tPriority').value, ['low', 'medium', 'high'], 'medium'), deadline, desc: byId('tDesc').value.trim() };
  if (old) { Object.assign(old, data); toast('success', 'Vazifa yangilandi', title); }
  else { state.tasks.push({ id: uid('t'), ...data, done: false, doneAt: '', createdAt: new Date().toISOString() }); toast('success', "Vazifa qo'shildi", title); }
  closeModal('taskModal');
  commit();
  return true;
}
function toggleTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  if (t.done) {
    t.doneAt = new Date().toISOString();
    markActive();
    if (!awardXP(`task:${t.id}`, XP.task, `Vazifa bajarildi: ${t.title}`)) toast('info', 'Vazifa bajarildi', 'Bu vazifa uchun XP avval berilgan.');
  } else { t.doneAt = ''; toast('info', 'Vazifa qaytarildi', t.title); }
  commit();
}

/* ---------------------------------------------------------------------
   11. Pomodoro (vaqt belgisiga asoslangan taymer)
--------------------------------------------------------------------- */
let timerId = null, audioCtx = null;
const modeMs = (m) => state.pomo[m] * 60000;
const timerRemaining = () => { const t = state.timer; return t.status === 'running' ? Math.max(0, t.endAt - Date.now()) : t.remainingMs; };
function startLoop() { if (!timerId) timerId = setInterval(timerTick, 250); }
function stopLoop() { if (timerId) { clearInterval(timerId); timerId = null; } }
function unlockAudio() {
  try {
    if (!audioCtx) { const C = window.AudioContext || window.webkitAudioContext; if (C) audioCtx = new C(); }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch (_) { /* audio ixtiyoriy */ }
}
function beep() {
  if (!state.settings.sound) return;
  unlockAudio();
  if (!audioCtx) return;
  try {
    const t0 = audioCtx.currentTime;
    [660, 880, 1100].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), s = t0 + i * 0.22;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.25, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2);
      o.connect(g).connect(audioCtx.destination);
      o.start(s); o.stop(s + 0.22);
    });
  } catch (_) { /* e'tiborsiz */ }
}
function timerStart() {
  const t = state.timer;
  unlockAudio();
  if (t.status === 'running') return;
  if (t.status === 'idle') { t.totalMs = modeMs(t.mode); t.remainingMs = t.totalMs; }
  t.endAt = Date.now() + t.remainingMs; t.status = 'running';
  save(); startLoop(); renderTimer();
}
function timerPause() {
  const t = state.timer;
  if (t.status !== 'running') return;
  t.remainingMs = Math.max(0, t.endAt - Date.now()); t.endAt = 0; t.status = 'paused';
  stopLoop(); save(); renderTimer();
}
function timerReset() {
  const t = state.timer;
  t.status = 'idle'; t.endAt = 0; t.totalMs = modeMs(t.mode); t.remainingMs = t.totalMs;
  stopLoop(); save(); renderTimer();
}
function setMode(mode, force) {
  const t = state.timer;
  if (!MODES[mode] || mode === t.mode) return;
  const apply = () => { t.mode = mode; timerReset(); };
  if (!force && t.status !== 'idle') confirmAction("Joriy taymer to'xtatiladi va qayta o'rnatiladi. Rejimni almashtirasizmi?", apply);
  else apply();
}
function timerSkip() {
  const t = state.timer;
  const next = t.mode === 'focus' ? (t.cycle % 4 === 3 ? 'long' : 'short') : 'focus';
  const go = () => { t.mode = next; timerReset(); toast('info', "Sessiya o'tkazib yuborildi", "Bu sessiya uchun XP berilmaydi."); };
  if (t.status !== 'idle' && t.mode === 'focus') confirmAction("Fokus sessiyasi tugamagan. O'tkazib yuborsangiz, XP berilmaydi. Davom etasizmi?", go);
  else go();
}
function timerTick() {
  const t = state.timer;
  if (t.status !== 'running') { stopLoop(); return; }
  if (t.endAt - Date.now() <= 0) timerComplete(); else renderTimer();
}
function timerComplete() {
  const t = state.timer;
  if (t.status !== 'running') return;       // takroriy yakunlashdan himoya
  stopLoop();
  const finished = t.mode;
  t.status = 'idle'; t.endAt = 0;
  let next;
  if (finished === 'focus') {
    const minutes = Math.max(1, Math.round(t.totalMs / 60000));
    const now = new Date();
    const sess = { id: uid('s'), subject: t.subject || 'Umumiy', minutes, date: ymd(now), at: now.toISOString() };
    state.sessions.push(sess);
    if (state.sessions.length > 5000) state.sessions.shift();
    markActive();
    awardXP(`pomo:${sess.id}`, XP.pomo, `Fokus sessiyasi tugadi (${minutes} daq)`);
    t.cycle++;
    checkDailyGoal();
    next = t.cycle % 4 === 0 ? 'long' : 'short';
    notify('success', 'Fokus sessiyasi tugadi', `${sess.subject}: ${minutes} daqiqa. Endi ${next === 'long' ? 'uzoq' : 'qisqa'} dam oling.`, { browser: true });
  } else {
    next = 'focus';
    if (finished === 'long') t.cycle = 0;
    notify('info', 'Dam vaqti tugadi', 'Yangi fokus sessiyasini boshlashingiz mumkin.', { browser: true });
  }
  t.mode = next; t.totalMs = modeMs(next); t.remainingMs = t.totalMs;
  beep();
  toast('success', 'Sessiya yakunlandi', finished === 'focus' ? 'Zo\'r ish! Dam oling.' : 'Qaytishga tayyormisiz?');
  commit();
}
function setBtn(btn, ic, text) {
  if (!btn) return;
  const key = `${ic}|${text}`;
  if (btn.dataset.state === key) return;
  btn.dataset.state = key;
  btn.replaceChildren(icon(ic), el('span', {}, text));
  queueIcons();
}
function renderTimer() {
  const t = state.timer, card = $('.pomo-card');
  const rem = timerRemaining(), total = t.totalMs || modeMs(t.mode);
  const sec = Math.ceil(rem / 1000);
  const time = `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;
  setText(byId('pomoTime'), time);
  const label = MODES[t.mode] + (t.status === 'paused' ? ' (pauza)' : '');
  setText(byId('pomoLabel'), label);
  const ring = byId('ringFg');
  if (ring) ring.style.strokeDashoffset = (RING * (1 - Math.min(1, Math.max(0, rem / total)))).toFixed(2);
  if (card) { card.classList.toggle('running', t.status === 'running'); card.classList.toggle('break', t.mode !== 'focus'); }
  $$('#pomoModes .chip').forEach((c) => { const on = c.dataset.mode === t.mode; c.classList.toggle('active', on); c.setAttribute('aria-selected', String(on)); });
  const tg = byId('pomoToggle');
  if (t.status === 'running') setBtn(tg, 'pause', "To'xtatish");
  else if (t.status === 'paused') setBtn(tg, 'play', 'Davom ettirish');
  else setBtn(tg, 'play', 'Boshlash');
  const subj = byId('pomoSubject');
  if (subj) { if (subj.value !== t.subject && [...subj.options].some((o) => o.value === t.subject)) subj.value = t.subject; subj.disabled = t.mode !== 'focus'; }
  const inCycle = t.cycle % 4;
  setText(byId('pomoCycle'), `Sikl: ${inCycle}/4 fokus sessiya · uzoq dam ${4 - inCycle} sessiyadan keyin`);
  document.title = t.status === 'running' ? `${time} · ${MODES[t.mode]} — StudyMate` : BASE_TITLE;
}
function renderPomoStats() {
  const today = state.sessions.filter((s) => s.date === todayKey());
  setText(byId('pomoToday'), String(today.length));
  setText(byId('pomoMinutes'), String(today.reduce((a, s) => a + s.minutes, 0)));
  setText(byId('pomoTotal'), String(state.sessions.length));
  const h = byId('pomoHistory'); if (!h) return;
  const last = [...state.sessions].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8);
  h.replaceChildren(...(last.length ? last.map((s) => el('li', {},
    el('span', { class: 'li-dot', style: { color: subjectColor(s.subject), background: subjectColor(s.subject) } }),
    el('div', { class: 'li-main' }, el('b', {}, s.subject), el('span', {}, `${s.minutes} daqiqa`)),
    el('span', { class: 'li-time' }, fmtDT(new Date(s.at))))) : [el('li', { class: 'list-empty' }, 'Hali sessiyalar yo\'q')]));
}
function submitPomoSettings(form) {
  const f = byId('setFocus'), s = byId('setShort'), l = byId('setLong');
  const chk = (inp, min, max, name) => { const v = Number(inp.value); return Number.isInteger(v) && v >= min && v <= max ? v : (formError(form, `${name} ${min}–${max} daqiqa oralig'ida butun son bo'lishi kerak.`, inp), null); };
  const fv = chk(f, 1, 120, 'Fokus'); if (fv === null) return false;
  const sv = chk(s, 1, 60, 'Qisqa dam'); if (sv === null) return false;
  const lv = chk(l, 1, 90, 'Uzoq dam'); if (lv === null) return false;
  resetErrors(form);
  state.pomo = { focus: fv, short: sv, long: lv };
  if (state.timer.status === 'idle') { state.timer.totalMs = modeMs(state.timer.mode); state.timer.remainingMs = state.timer.totalMs; }
  toast('success', 'Sozlamalar saqlandi', state.timer.status === 'idle' ? '' : "Yangi vaqtlar keyingi sessiyadan boshlab amal qiladi.");
  save(); renderTimer();
  return true;
}

/* ---------------------------------------------------------------------
   12. Imtihonlar (CRUD + teskari sanoq)
--------------------------------------------------------------------- */
function fillCountdown(card, ms) {
  const v = Math.max(0, ms);
  const vals = [Math.floor(v / 864e5), Math.floor(v / 36e5) % 24, Math.floor(v / 6e4) % 60, Math.floor(v / 1e3) % 60];
  card.querySelectorAll('.cd-cell b').forEach((b, i) => setText(b, pad(vals[i])));
}
function examCard(e, past) {
  const d = parseDT(e.date), ms = d - Date.now();
  const card = el('article', { class: `card exam-card${!past && ms < 72 * 36e5 ? ' urgent' : ''}`, style: { '--c': subjectColor(e.subject) }, 'data-id': e.id },
    el('div', { class: 'exam-top' },
      el('div', {}, el('h3', {}, e.title), el('small', {}, e.subject)),
      el('div', { class: 'tt-actions', style: { marginTop: '0' } }, mini('exam-edit', 'pencil', 'Tahrirlash'), mini('exam-del', 'trash-2', "O'chirish", 'danger'))),
    el('div', { class: 'exam-info' },
      el('span', {}, icon('calendar-days'), fmtDT(d)),
      e.location && el('span', {}, icon('map-pin'), e.location),
      past && el('span', {}, icon('check-circle-2'), "Imtihon o'tgan")),
    e.notes && el('div', { class: 'exam-notes' }, e.notes),
    past ? null : el('div', { class: 'exam-count' }, ...['Kun', 'Soat', 'Daq', 'Son'].map((l) => el('div', { class: 'cd-cell' }, el('b', {}, '00'), el('small', {}, l)))));
  if (!past) fillCountdown(card, ms);
  return card;
}
function renderExams() {
  const up = byId('examUpcoming'), pa = byId('examPast');
  if (!up || !pa) return;
  const now = new Date();
  const upcoming = state.exams.filter((e) => parseDT(e.date) > now).sort((a, b) => (a.date < b.date ? -1 : 1));
  const past = state.exams.filter((e) => parseDT(e.date) <= now).sort((a, b) => (a.date < b.date ? 1 : -1));
  up.replaceChildren(...(upcoming.length ? upcoming.map((e) => examCard(e, false)) : [
    el('div', { class: 'empty' }, el('div', { class: 'empty-art' }, icon('graduation-cap')), el('h3', {}, "Yaqin imtihonlar yo'q"), el('p', {}, "Imtihon qo'shing — teskari sanoq avtomatik boshlanadi."),
      el('button', { type: 'button', class: 'btn btn-primary', 'data-action': 'add-exam' }, icon('plus'), "Imtihon qo'shish"))]));
  pa.replaceChildren(...(past.length ? past.map((e) => examCard(e, true)) : [el('div', { class: 'empty small' }, el('p', {}, "O'tgan imtihonlar yo'q"))]));
}
function updateCountdowns() {
  $$('#examUpcoming .exam-card[data-id]').forEach((card) => {
    const e = state.exams.find((x) => x.id === card.dataset.id); if (!e) return;
    const ms = parseDT(e.date) - Date.now();
    if (ms <= 0) { ui.examDirty = true; return; }
    fillCountdown(card, ms);
    card.classList.toggle('urgent', ms < 72 * 36e5);
  });
  if (ui.examDirty) { ui.examDirty = false; renderExams(); renderHome(); queueIcons(); }
}
function openExamModal(exam) {
  const f = byId('examForm'); resetErrors(f);
  setText(byId('examTitleH'), exam ? 'Imtihonni tahrirlash' : "Imtihon qo'shish");
  byId('eId').value = exam ? exam.id : '';
  const sel = byId('eSubject');
  if (exam && ![...sel.options].some((o) => o.value === exam.subject)) sel.append(new Option(exam.subject, exam.subject));
  sel.value = exam ? exam.subject : (state.subjects[0] && state.subjects[0].name) || '';
  byId('eTitle').value = exam ? exam.title : '';
  const d = addDays(new Date(), 7); d.setHours(9, 0, 0, 0);
  byId('eDate').value = exam ? exam.date : dtLocal(d);
  byId('eLocation').value = exam ? exam.location : '';
  byId('eNotes').value = exam ? exam.notes : '';
  openModal('examModal'); focusLater('eTitle');
}
function submitExam(form) {
  const id = byId('eId').value;
  const subject = byId('eSubject').value, title = byId('eTitle').value.trim(), d = parseDT(byId('eDate').value);
  if (!subject) return formError(form, 'Fanni tanlang.', byId('eSubject'));
  if (!title) return formError(form, 'Imtihon nomini kiriting.', byId('eTitle'));
  if (!d) return formError(form, "Sana va vaqtni to'g'ri kiriting.", byId('eDate'));
  const date = dtLocal(d);
  if (state.exams.some((e) => e.id !== id && e.subject === subject && e.title.toLowerCase() === title.toLowerCase() && e.date === date)) return formError(form, 'Bunday imtihon allaqachon mavjud.', byId('eTitle'));
  const data = { subject, title, date, location: byId('eLocation').value.trim(), notes: byId('eNotes').value.trim() };
  const old = id ? state.exams.find((e) => e.id === id) : null;
  if (old) { Object.assign(old, data); toast('success', 'Imtihon yangilandi', title); }
  else { state.exams.push({ id: uid('e'), ...data }); toast('success', "Imtihon qo'shildi", title); }
  closeModal('examModal');
  commit();
  return true;
}

/* ---------------------------------------------------------------------
   13. Konspektlar (CRUD)
--------------------------------------------------------------------- */
function renderNotes() {
  const grid = byId('noteGrid'); if (!grid) return;
  const q = ui.noteSearch.trim().toLowerCase();
  const items = state.notes.filter((n) => (ui.noteSubject === 'all' || n.subject === ui.noteSubject) && (!q || `${n.title} ${n.body} ${n.subject}`.toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || (a.updatedAt < b.updatedAt ? 1 : -1));
  grid.replaceChildren(...items.map((n) => el('article', { class: `card note-card${n.pinned ? ' pinned' : ''}`, style: { '--c': subjectColor(n.subject) }, 'data-id': n.id },
    el('div', { class: 'note-top' }, el('h3', {}, n.title),
      el('button', { type: 'button', class: `mini-btn pin-btn${n.pinned ? ' on' : ''}`, 'data-action': 'note-pin', 'aria-pressed': String(n.pinned), 'aria-label': n.pinned ? 'Muhimlikni olib tashlash' : 'Muhim deb belgilash', title: n.pinned ? 'Muhimlikni olib tashlash' : 'Muhim deb belgilash' }, icon('pin'))),
    el('div', { class: 'note-body' }, n.body),
    el('div', { class: 'note-foot' },
      el('span', { class: 'badge badge-subject', style: { '--c': subjectColor(n.subject) } }, n.subject),
      el('small', {}, fmtDate(new Date(n.updatedAt))),
      el('span', { class: 'tt-actions', style: { marginTop: '0' } }, mini('note-edit', 'pencil', 'Tahrirlash'), mini('note-del', 'trash-2', "O'chirish", 'danger'))))));
  const empty = byId('noteEmpty'); if (empty) empty.hidden = items.length > 0;
}
function openNoteModal(note) {
  const f = byId('noteForm'); resetErrors(f);
  setText(byId('noteTitleH'), note ? 'Konspektni tahrirlash' : "Konspekt qo'shish");
  byId('nId').value = note ? note.id : '';
  byId('nTitle').value = note ? note.title : '';
  const sel = byId('nSubject');
  if (note && ![...sel.options].some((o) => o.value === note.subject)) sel.append(new Option(note.subject, note.subject));
  sel.value = note ? note.subject : (ui.noteSubject !== 'all' ? ui.noteSubject : (state.subjects[0] && state.subjects[0].name) || '');
  byId('nPinned').checked = note ? note.pinned : false;
  byId('nBody').value = note ? note.body : '';
  openModal('noteModal'); focusLater('nTitle');
}
function submitNote(form) {
  const id = byId('nId').value;
  const title = byId('nTitle').value.trim(), body = byId('nBody').value.trim(), subject = byId('nSubject').value;
  if (!title) return formError(form, 'Sarlavhani kiriting.', byId('nTitle'));
  if (!subject) return formError(form, 'Fanni tanlang.', byId('nSubject'));
  if (!body) return formError(form, 'Konspekt mazmunini kiriting.', byId('nBody'));
  const now = new Date().toISOString();
  const data = { title, subject, body, pinned: byId('nPinned').checked };
  const old = id ? state.notes.find((n) => n.id === id) : null;
  if (old) { Object.assign(old, data, { updatedAt: now }); toast('success', 'Konspekt yangilandi', title); }
  else { state.notes.push({ id: uid('n'), ...data, createdAt: now, updatedAt: now }); toast('success', 'Konspekt yaratildi', title); }
  closeModal('noteModal');
  commit();
  return true;
}

/* ---------------------------------------------------------------------
   14. Smart Planner (deterministik algoritm)
--------------------------------------------------------------------- */
function renderPlannerSubjects() {
  const box = byId('plSubjects'); if (!box) return;
  const cfgs = state.planner.settings.subjects;
  box.replaceChildren(...state.subjects.map((s) => {
    const cfg = cfgs[s.name] || { on: true, w: 3 };
    const cb = el('input', { type: 'checkbox', 'aria-label': `${s.name} — rejaga qo'shish` });
    cb.checked = cfg.on;
    const range = el('input', { type: 'range', min: '1', max: '5', step: '1', value: String(cfg.w), 'aria-label': `${s.name} muhimligi` });
    range.disabled = !cfg.on;
    return el('div', { class: 'plan-row', 'data-subject': s.name }, el('label', {}, cb, el('span', {}, s.name)), range, el('output', {}, String(cfg.w)));
  }));
}
function syncPlannerSubjects() {
  const subs = {};
  $$('#plSubjects .plan-row').forEach((r) => {
    const cb = r.querySelector('input[type=checkbox]'), rg = r.querySelector('input[type=range]'), out = r.querySelector('output');
    rg.disabled = !cb.checked; out.textContent = rg.value;
    subs[r.dataset.subject] = { on: cb.checked, w: Math.round(Number(rg.value)) || 3 };
  });
  state.planner.settings.subjects = subs;
}
function syncPlannerSettings() {
  const ps = state.planner.settings;
  const g = parseFloat(byId('plGoal').value), bl = parseInt(byId('plBlock').value, 10), br = parseInt(byId('plBreak').value, 10);
  if (g >= 0.5 && g <= 12) ps.goal = g;
  if (isTime(byId('plStart').value)) ps.start = byId('plStart').value;
  if (isTime(byId('plEnd').value)) ps.end = byId('plEnd').value;
  if (bl >= 15 && bl <= 120) ps.block = bl;
  if (br >= 0 && br <= 30) ps.brk = br;
  ps.deadlines = byId('plDeadlines').checked;
  syncPlannerSubjects();
  save();
}
function fillPlannerForm() {
  const ps = state.planner.settings;
  byId('plDate').value = ui.planDate;
  byId('plGoal').value = ps.goal; byId('plStart').value = ps.start; byId('plEnd').value = ps.end;
  byId('plBlock').value = ps.block; byId('plBreak').value = ps.brk; byId('plDeadlines').checked = ps.deadlines;
}
function loadPlanForDate(date) {
  ui.planDate = date;
  ui.planItems = clone(state.planner.plans[date] || []);
}
function buildPlan(v) {
  const d = parseYMD(v.date), dow = dayIdx(d), nowD = new Date();
  let ws = toMin(v.start); const we = toMin(v.end);
  if (v.date === ymd(nowD)) { const nm = Math.ceil((nowD.getHours() * 60 + nowD.getMinutes()) / 5) * 5; if (nm > ws) ws = nm; }
  if (we - ws < 15) return { error: "Tanlangan vaqt oralig'ida bo'sh vaqt qolmadi." };

  const lessons = state.lessons.filter((l) => l.day === dow).sort(byStart);
  const items = lessons.map((l) => ({ id: uid('p'), type: 'lesson', title: l.subject, sub: [l.teacher, l.room && `Xona: ${l.room}`].filter(Boolean).join(' · ') || 'Dars', start: l.start, end: l.end, subject: l.subject, done: false }));

  /* 1) Bo'sh oraliqlar = oyna − darslar */
  let free = [], cur = ws;
  for (const l of lessons) {
    const bs = toMin(l.start), be = toMin(l.end);
    if (be <= cur) continue;
    if (bs > cur) free.push([cur, Math.min(bs, we)]);
    cur = Math.max(cur, be);
    if (cur >= we) break;
  }
  if (cur < we) free.push([cur, we]);
  free = free.filter(([a, b]) => b - a >= 15);

  /* 2) Fanlar ballari: muhimlik × 10 + muddat shoshilinchligi */
  const now = Date.now();
  const scored = v.subjects.map((p) => {
    let score = p.w * 10, extra = 0, urgent = null;
    if (v.deadlines) {
      for (const t of state.tasks) {
        if (t.done || t.subject !== p.name) continue;
        const dd = parseDT(t.deadline); if (!dd) continue;
        const h = (dd - now) / 36e5;
        extra += h < 0 ? 30 : h <= 24 ? 24 : h <= 48 ? 16 : h <= 72 ? 10 : h <= 168 ? 5 : 0;
        if (h <= 48 && (!urgent || dd < parseDT(urgent.deadline))) urgent = t;
      }
    }
    return { name: p.name, w: p.w, score: score + Math.min(extra, 60), urgent };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  /* 3) Bloklar davomiyligi */
  const goalMin = Math.round(v.goal * 60), dur = [];
  let rem = goalMin;
  while (rem > 0) { const x = Math.min(v.block, rem); if (x < 15 && dur.length) dur[dur.length - 1] += x; else dur.push(x); rem -= x; }

  /* 4) Kvotalar (eng katta qoldiq usuli) */
  const nB = dur.length, total = scored.reduce((a, s) => a + s.score, 0);
  const raw = scored.map((s) => { const q = (nB * s.score) / total; return { s, n: Math.floor(q), f: q - Math.floor(q) }; });
  const left = nB - raw.reduce((a, r) => a + r.n, 0);
  [...raw].sort((a, b) => b.f - a.f || b.s.score - a.s.score || a.s.name.localeCompare(b.s.name)).slice(0, left).forEach((r) => { r.n++; });

  /* 5) Ketma-ketlik: bir xil fan ketma-ket kelmasin */
  const seq = []; let prev = null;
  for (let i = 0; i < nB; i++) {
    const c = raw.filter((r) => r.n > 0).sort((a, b) => b.n - a.n || b.s.score - a.s.score || a.s.name.localeCompare(b.s.name));
    const pick = c.find((r) => r.s.name !== prev) || c[0];
    pick.n--; prev = pick.s.name; seq.push(pick.s);
  }

  /* 6) Joylashtirish: kesishmasdan, tanaffuslar bilan */
  let fi = 0, cursor = free.length ? free[0][0] : 0, count = 0, placed = 0, unplaced = 0;
  const usedUrgent = new Set();
  for (let i = 0; i < seq.length; i++) {
    const dd = dur[i];
    while (fi < free.length && cursor + dd > free[fi][1]) { fi++; if (fi < free.length) cursor = free[fi][0]; }
    if (fi >= free.length) { unplaced += dur.slice(i).reduce((a, b) => a + b, 0); break; }
    const s = seq[i];
    const isUrg = !!s.urgent && !usedUrgent.has(s.name);
    if (isUrg) usedUrgent.add(s.name);
    items.push({ id: uid('p'), type: isUrg ? 'urgent' : 'study', title: `${s.name} — o'qish`, sub: isUrg ? `Muddat: ${s.urgent.title} (${relDue(parseDT(s.urgent.deadline))})` : `Muhimlik: ${s.w}/5`, start: fromMin(cursor), end: fromMin(cursor + dd), subject: s.name, done: false });
    cursor += dd; placed += dd; count++;
    if (v.brk > 0 && i < seq.length - 1) {
      const want = count % 3 === 0 ? v.brk * 2 : v.brk;
      const slack = free[fi][1] - (cursor + dur[i + 1]);
      const b5 = Math.floor(Math.min(want, slack) / 5) * 5;
      if (b5 >= 5) { items.push({ id: uid('p'), type: 'break', title: 'Tanaffus', sub: `${b5} daqiqa`, start: fromMin(cursor), end: fromMin(cursor + b5), subject: '', done: false }); cursor += b5; }
    }
  }
  items.sort(byStart);
  return { items, placed, unplaced };
}
function submitPlanner(form) {
  syncPlannerSettings();
  const v = { date: byId('plDate').value, goal: parseFloat(byId('plGoal').value), start: byId('plStart').value, end: byId('plEnd').value, block: parseInt(byId('plBlock').value, 10), brk: parseInt(byId('plBreak').value, 10), deadlines: byId('plDeadlines').checked };
  if (!parseYMD(v.date)) return formError(form, 'Sanani tanlang.', byId('plDate'));
  if (!(v.goal >= 0.5 && v.goal <= 12)) return formError(form, "Kunlik maqsad 0.5–12 soat oralig'ida bo'lishi kerak.", byId('plGoal'));
  if (!isTime(v.start)) return formError(form, 'Boshlanish vaqtini kiriting.', byId('plStart'));
  if (!isTime(v.end)) return formError(form, 'Tugash vaqtini kiriting.', byId('plEnd'));
  if (toMin(v.end) <= toMin(v.start)) return formError(form, "Tugash vaqti boshlanishdan keyin bo'lishi kerak.", byId('plEnd'));
  if (!(v.block >= 15 && v.block <= 120)) return formError(form, "Sessiya 15–120 daqiqa oralig'ida bo'lishi kerak.", byId('plBlock'));
  if (!(v.brk >= 0 && v.brk <= 30)) return formError(form, "Tanaffus 0–30 daqiqa oralig'ida bo'lishi kerak.", byId('plBreak'));
  const subjects = [];
  $$('#plSubjects .plan-row').forEach((r) => {
    if (r.querySelector('input[type=checkbox]').checked) subjects.push({ name: r.dataset.subject, w: Math.round(Number(r.querySelector('input[type=range]').value)) || 3 });
  });
  if (!subjects.length) return formError(form, "Kamida bitta fanni tanlang.", $('#plSubjects input'));
  resetErrors(form);
  v.subjects = subjects;
  const res = buildPlan(v);
  if (res.error) return formError(form, res.error, byId('plStart'), byId('plEnd'));
  if (!res.placed) return formError(form, "Bo'sh vaqt yetarli emas: o'qish bloklarini joylashtirib bo'lmadi.", byId('plStart'), byId('plEnd'));
  ui.planDate = v.date; ui.planItems = res.items;
  if (res.unplaced > 0) toast('warning', 'Vaqt yetmadi', `${fmtHM(res.unplaced)} joylashtirilmadi. Oraliqni kengaytiring yoki maqsadni kamaytiring.`);
  else toast('success', 'Reja tayyor', `${fmtHM(res.placed)} o'qish rejalashtirildi.`);
  renderPlanner(); queueIcons();
  return true;
}
function renderPlanner() {
  const list = byId('planTimeline'), empty = byId('planEmpty'), sum = byId('plSummary');
  if (!list) return;
  const items = [...ui.planItems].sort(byStart);
  list.replaceChildren(...items.map((it) => el('li', { class: `tl-item type-${it.type}`, 'data-id': it.id },
    el('div', { class: 'tl-time' }, it.start, el('small', {}, it.end)),
    el('div', { class: 'tl-body' },
      el('div', { class: 'tl-info' }, el('b', {}, it.title), it.sub && el('small', {}, it.sub)),
      it.type === 'lesson' ? null : el('div', { class: 'tl-actions' }, mini('plan-edit', 'pencil', 'Tahrirlash'), mini('plan-del', 'trash-2', "O'chirish", 'danger'))))));
  if (empty) empty.hidden = items.length > 0;
  if (sum) {
    const study = items.filter((i) => i.type === 'study' || i.type === 'urgent');
    const mins = study.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0);
    const saved = state.planner.plans[ui.planDate];
    const same = saved && JSON.stringify(saved) === JSON.stringify(items);
    sum.textContent = items.length ? `${fmtHM(mins)} o'qish · ${study.length} blok · ${same ? 'saqlangan' : 'saqlanmagan'}` : '';
  }
}
function savePlan() {
  if (!ui.planItems.length) { toast('warning', "Reja bo'sh", "Avval «Reja tuzish» tugmasini bosing."); return; }
  state.planner.plans[ui.planDate] = clone([...ui.planItems].sort(byStart));
  const keys = Object.keys(state.planner.plans).sort();
  while (keys.length > 60) delete state.planner.plans[keys.shift()];
  toast('success', 'Reja saqlandi', `${fmtDate(parseYMD(ui.planDate))} kuni uchun.`);
  commit();
}
function openPlanBlockModal(item) {
  const f = byId('planBlockForm'); resetErrors(f);
  setText(byId('planBlockTitle'), item ? 'Blokni tahrirlash' : "Blok qo'shish");
  byId('pbId').value = item ? item.id : '';
  byId('pbTitle').value = item ? item.title : '';
  const st = isTime(byId('plStart').value) ? byId('plStart').value : '15:00';
  byId('pbStart').value = item ? item.start : st;
  byId('pbEnd').value = item ? item.end : fromMin(Math.min(1439, toMin(st) + 45));
  openModal('planBlockModal'); focusLater('pbTitle');
}
function submitPlanBlock(form) {
  const id = byId('pbId').value, title = byId('pbTitle').value.trim(), start = byId('pbStart').value, end = byId('pbEnd').value;
  if (!title) return formError(form, 'Blok nomini kiriting.', byId('pbTitle'));
  if (!isTime(start)) return formError(form, 'Boshlanish vaqtini kiriting.', byId('pbStart'));
  if (!isTime(end)) return formError(form, 'Tugash vaqtini kiriting.', byId('pbEnd'));
  if (toMin(end) <= toMin(start)) return formError(form, "Tugash vaqti boshlanishdan keyin bo'lishi kerak.", byId('pbEnd'));
  const clash = ui.planItems.find((i) => i.id !== id && toMin(start) < toMin(i.end) && toMin(i.start) < toMin(end));
  if (clash) return formError(form, `Bu vaqt "${clash.title}" (${clash.start}–${clash.end}) bilan kesishadi.`, byId('pbStart'), byId('pbEnd'));
  const old = id ? ui.planItems.find((i) => i.id === id) : null;
  if (old) Object.assign(old, { title, start, end });
  else ui.planItems.push({ id: uid('p'), type: 'study', title, sub: "Qo'lda qo'shilgan blok", start, end, subject: '', done: false });
  closeModal('planBlockModal');
  renderPlanner(); queueIcons();
  return true;
}

/* ---------------------------------------------------------------------
   15. Statistika va Chart.js
--------------------------------------------------------------------- */
const charts = {};
function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  return { text: cs.getPropertyValue('--text-2').trim() || '#b9c0e3', grid: cs.getPropertyValue('--border').trim() || 'rgba(255,255,255,.12)' };
}
function chartFallback(canvas) {
  const box = canvas.parentElement;
  if (box && !box.querySelector('.chart-fallback')) box.append(el('p', { class: 'muted center chart-fallback' }, "Grafik yuklanmadi: Chart.js kutubxonasi topilmadi (internet aloqasini tekshiring)."));
}
function upsertChart(key, canvasId, type, labels, datasets, extra = {}) {
  const canvas = byId(canvasId);
  if (!canvas || !canvas.closest('.page.active')) return;
  if (!window.Chart) { chartFallback(canvas); return; }
  const c = themeColors();
  const tipLabel = type === 'doughnut'
    ? (ctx) => (extra.empty ? " Ma'lumot yo'q" : ` ${ctx.label}: ${ctx.parsed} daq`)
    : (ctx) => ` ${ctx.parsed.y} daqiqa`;
  const options = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 500 },
    plugins: { legend: { display: type === 'doughnut', position: 'bottom', labels: { color: c.text, boxWidth: 12, padding: 14 } }, tooltip: { callbacks: { label: tipLabel } } },
    ...(type === 'doughnut' ? { cutout: '62%' } : {
      scales: {
        x: { grid: { display: false }, ticks: { color: c.text, maxRotation: 0, autoSkip: true, maxTicksLimit: extra.maxTicks || 12 } },
        y: { beginAtZero: true, grid: { color: c.grid }, ticks: { color: c.text, precision: 0 } }
      }
    })
  };
  const ch = charts[key];
  if (ch && ch.canvas === canvas) {          // mavjud grafikni yangilaymiz — dublikat yaratilmaydi
    ch.data.labels = labels; ch.data.datasets = datasets; ch.options = options; ch.update();
  } else {
    if (ch) ch.destroy();
    charts[key] = new window.Chart(canvas, { type, data: { labels, datasets }, options });
  }
}
function renderCharts() {
  if (ui.page === 'home') {
    const w = minutesByDay(7);
    upsertChart('weekHome', 'chartWeekHome', 'bar', w.map((x) => WD_SHORT[dayIdx(x.date)]), [{ label: 'Daqiqa', data: w.map((x) => x.min), backgroundColor: '#8b5cf6', borderRadius: 8, maxBarThickness: 38 }]);
  }
  if (ui.page === 'stats') {
    const w = minutesByDay(7);
    upsertChart('week', 'chartWeek', 'bar', w.map((x) => WD_SHORT[dayIdx(x.date)]), [{ label: 'Daqiqa', data: w.map((x) => x.min), backgroundColor: '#8b5cf6', borderRadius: 8, maxBarThickness: 38 }]);
    const by = {};
    state.sessions.forEach((s) => { by[s.subject] = (by[s.subject] || 0) + s.minutes; });
    const names = Object.keys(by).sort((a, b) => by[b] - by[a] || a.localeCompare(b));
    const empty = !names.length;
    upsertChart('subjects', 'chartSubjects', 'doughnut', empty ? ["Ma'lumot yo'q"] : names,
      [{ data: empty ? [1] : names.map((n) => by[n]), backgroundColor: empty ? ['#8790b9'] : names.map(subjectColor), borderWidth: 0 }], { empty });
    const m = minutesByDay(30);
    upsertChart('month', 'chartMonth', 'line', m.map((x) => `${x.date.getDate()}.${pad(x.date.getMonth() + 1)}`),
      [{ label: 'Daqiqa', data: m.map((x) => x.min), borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,.18)', fill: true, tension: 0.35, pointRadius: 2, borderWidth: 2 }], { maxTicks: 10 });
  }
}
function renderStats() {
  const total = state.sessions.reduce((a, s) => a + s.minutes, 0);
  const week = minutesByDay(7).reduce((a, x) => a + x.min, 0), month = minutesByDay(30).reduce((a, x) => a + x.min, 0);
  setText(byId('kTotal'), fmtHM(total)); setText(byId('kWeek'), fmtHM(week)); setText(byId('kMonth'), fmtHM(month));
  setText(byId('kTasks'), String(state.tasks.filter((t) => t.done).length));
  setText(byId('kPomo'), String(state.sessions.length));
  setText(byId('kProd'), `${productivity()}%`);
  const by = {};
  state.sessions.forEach((s) => { by[s.subject] = (by[s.subject] || 0) + s.minutes; });
  const top = Object.keys(by).sort((a, b) => by[b] - by[a] || a.localeCompare(b))[0];
  setText(byId('kTop'), top ? `${top} — ${fmtHM(by[top])}` : '—');
}

/* ---------------------------------------------------------------------
   16. Bildirishnomalar markazi
--------------------------------------------------------------------- */
function renderNotifs() {
  const list = byId('notifList'), badge = byId('notifBadge'); if (!list) return;
  const unread = state.notifications.filter((n) => !n.read).length;
  if (badge) { badge.hidden = unread === 0; setText(badge, unread > 9 ? '9+' : String(unread)); }
  const items = [...state.notifications].sort((a, b) => (a.at < b.at ? 1 : -1));
  list.replaceChildren(...(items.length ? items.map((n) => el('li', { class: `notif-item${n.read ? '' : ' unread'}`, 'data-id': n.id },
    el('span', { class: 'notif-ic' }, icon(NOTIF_ICONS[n.type] || 'bell')),
    el('div', { class: 'notif-body' }, el('div', { class: 'notif-title' }, n.title), n.text && el('div', { class: 'notif-text' }, n.text), el('div', { class: 'notif-time' }, relTime(n.at))),
    el('div', { class: 'notif-actions' }, !n.read && mini('notif-read', 'check', "O'qilgan deb belgilash"), mini('notif-del', 'x', "O'chirish", 'danger'))))
    : [el('li', { class: 'notif-empty' }, "Bildirishnomalar yo'q")]));
}
function openNotifPanel() {
  const p = byId('notifPanel'), b = byId('notifBtn'); if (!p) return;
  p.hidden = false; if (b) b.setAttribute('aria-expanded', 'true'); renderNotifs(); queueIcons();
}
function closeNotifPanel() {
  const p = byId('notifPanel'), b = byId('notifBtn');
  if (p && !p.hidden) { p.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
}
function checkReminders() {
  if (!state.settings.notif) return;
  const now = Date.now(), R = state.reminded;
  let changed = false;
  const once = (key, fn) => { if (R[key]) return; R[key] = now; changed = true; fn(); };
  for (const t of state.tasks) {
    if (t.done) continue;
    const d = parseDT(t.deadline); if (!d) continue;
    const diff = d - now;
    if (diff < 0) once(`task:${t.id}:over`, () => notify('warning', "Vazifa muddati o'tdi", `${t.title} (${t.subject})`));
    else if (diff <= 24 * 36e5) once(`task:${t.id}:24h`, () => notify('warning', 'Muddat yaqin', `${t.title} — ${relDue(d)} qoldi`));
  }
  for (const e of state.exams) {
    const d = parseDT(e.date); if (!d) continue;
    const diff = d - now;
    if (diff > 0 && diff <= 24 * 36e5) once(`exam:${e.id}:1d`, () => notify('warning', 'Imtihon ertaga yoki bugun', `${e.title} — ${relDue(d)} qoldi`));
    else if (diff > 0 && diff <= 72 * 36e5) once(`exam:${e.id}:3d`, () => notify('info', 'Imtihon yaqinlashmoqda', `${e.title} — ${relDue(d)} qoldi`));
  }
  const n = new Date(), nowM = n.getHours() * 60 + n.getMinutes();
  for (const l of state.lessons) {
    if (l.day !== dayIdx(n)) continue;
    const diff = toMin(l.start) - nowM;
    if (diff > 0 && diff <= 15) once(`lesson:${l.id}:${todayKey()}`, () => notify('info', 'Dars boshlanmoqda', `${l.subject} — ${l.start}${l.room ? `, ${l.room}-xona` : ''}`, { toast: true, browser: true }));
  }
  const keys = Object.keys(R);
  keys.forEach((k) => { if (k.startsWith('lesson:') && now - R[k] > 14 * 864e5) delete R[k]; });
  if (keys.length > 500) keys.sort((a, b) => R[a] - R[b]).slice(0, keys.length - 500).forEach((k) => delete R[k]);
  if (changed) { save(); renderNotifs(); queueIcons(); }
}

/* ---------------------------------------------------------------------
   17. AI yordamchi (qoidalarga asoslangan DEMO)
--------------------------------------------------------------------- */
const SUGGESTIONS = ["Bugun nimani o'qishim kerak?", 'Imtihonga qanday tayyorlanaman?', 'Pomodoro nima?', 'Vazifalarim holati', "Meni rag'batlantir", 'Statistikam qanday?', "Eslab qolish usullari"];
function botReply(raw) {
  const q = raw.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");
  const has = (re) => re.test(q);
  const pending = state.tasks.filter((t) => !t.done).sort((a, b) => (a.deadline < b.deadline ? -1 : 1));
  const overdue = pending.filter((t) => taskStatus(t) === 'overdue');
  const ex = upcomingExams()[0];
  const info = levelInfo(state.xp);
  const tm = todayMinutes();

  if (has(/salom|assalom|hayrli|qalaysan|qalaysiz/)) return `Salom, ${state.profile.name}! Bugun nimadan boshlaymiz? Vazifalar, imtihonlar yoki o'qish rejasi haqida so'rashingiz mumkin.`;
  if (has(/kim san|sen kim|haqiqiy|chatgpt|ai model|sun'iy|suniy/)) return "Men StudyMate ichidagi DEMO yordamchiman. Haqiqiy AI modeli ulanmagan: javoblarim oldindan yozilgan qoidalar va sizning ilovadagi ma'lumotlaringiz (vazifa, imtihon, statistika) asosida shakllanadi.";
  if (has(/yordam|nima qila olasan|nimalar qila|help/)) return "Men quyidagilar haqida javob bera olaman:\n• vazifalar holati\n• imtihonga tayyorgarlik\n• Pomodoro usuli\n• bugungi reja tavsiyasi\n• XP, daraja va seriya\n• statistika\n• eslab qolish usullari va motivatsiya";
  if (has(/vazif|uy ishi|topshiriq/)) {
    if (!pending.length) return "Hozir bajarilmagan vazifa yo'q — ajoyib! Yangi vazifa qo'shish yoki konspekt yozish uchun vaqt topishingiz mumkin.";
    const n = pending[0];
    return `Sizda ${pending.length} ta bajarilmagan vazifa bor${overdue.length ? `, ulardan ${overdue.length} tasining muddati o'tgan` : ''}.\nEng yaqini: «${n.title}» (${n.subject}) — ${relDue(parseDT(n.deadline))}.\nMaslahat: avval muddati o'tgan yoki eng yaqin vazifadan boshlang, keyin qolganlarini muhimlik bo'yicha tartiblang.`;
  }
  if (has(/imtihon|nazorat|test/)) {
    const base = ex ? `Eng yaqin imtihon: «${ex.title}» (${ex.subject}) — ${relDue(parseDT(ex.date))} qoldi.\n` : "Hozircha yaqin imtihon qo'shilmagan.\n";
    return `${base}Tayyorgarlik uchun:\n• mavzularni 3 ta kichik blokka bo'ling\n• har kuni 1–2 ta Pomodoro sessiyasi ajrating\n• konspektdan o'zingizga savol tuzib, yopiq holda javob bering\n• imtihondan oldingi kechada yangi mavzu o'rganmang, takrorlang`;
  }
  if (has(/pomodoro|fokus|diqqat|chalg/)) return `Pomodoro — qisqa fokus sessiyalari va dam almashinishiga asoslangan usul. Sizning sozlamalaringiz: ${state.pomo.focus} daqiqa fokus, ${state.pomo.short} daqiqa qisqa dam, ${state.pomo.long} daqiqa uzoq dam (har 4 sessiyadan keyin).\nMaslahat: sessiya vaqtida telefonni uzoqroqqa qo'ying va bitta vazifaga e'tibor bering.`;
  if (has(/reja|jadval|bugun|nimani o'qi|nimani oqi/)) {
    const best = pending[0];
    return `Bugun ${tm} daqiqa fokus qildingiz (maqsad: ${state.profile.goal} soat).\n${best ? `Birinchi navbatda «${best.title}» (${best.subject}) vazifasiga e'tibor bering.\n` : ''}Aniq vaqtlar bilan reja kerak bo'lsa, Smart Planner bo'limida «Reja tuzish» tugmasini bosing — u darslaringiz va muddatlarni hisobga oladi.`;
  }
  if (has(/xp|daraja|level|yutuq|seriya|streak|ball/)) return `Sizning darajangiz: ${info.level} («${info.name}»), jami ${state.xp} XP. Keyingi darajagacha ${info.need - info.cur} XP qoldi.\nKunlik seriya: ${calcStreak(state)} kun. XP olish: vazifa bajarish (+${XP.task}), fokus sessiyasi (+${XP.pomo}), kunlik maqsad (+${XP.goal}).`;
  if (has(/statistika|natija|samarad|progress/)) {
    const wk = minutesByDay(7).reduce((a, x) => a + x.min, 0);
    return `Oxirgi 7 kunda ${fmtHM(wk)} fokus qildingiz, jami ${state.sessions.length} ta sessiya. Samaradorlik: ${productivity()}%.\nBatafsil grafiklar «Statistikalar» bo'limida.`;
  }
  if (has(/eslab|xotira|yodla|konspekt|yozuv|o'rgan|organ/)) return "Eslab qolish uchun samarali usullar:\n• Faol eslash: yopiq holda o'zingizni sinang\n• Oraliqli takrorlash: 1, 3, 7 kunlik takrorlar\n• Mavzuni boshqa odamga tushuntirib ko'ring\n• Konspektni qisqa, o'z so'zlaringiz bilan yozing";
  if (has(/uyqu|dam ol|charch|sog'liq|ovqat/)) return "Yaxshi o'qish uchun uyqu muhim: kuniga 7–9 soat uxlashga harakat qiling. Sessiyalar orasida qisqa yurib oling, suv iching va ekrandan ko'zingizni dam oldiring.";
  if (has(/rag'bat|motiv|zerik|ilhom|ishonch|qiyin/)) {
    const m = ["Kichik qadamlar ham natija beradi. Hozir bor-yo'g'i bitta qisqa sessiyani boshlang.", "Qiyinchilik — o'sish belgisi. Katta vazifani 3 ta kichik qismga bo'ling.", "Bugungi mehnatingiz ertangi o'zingizga sovg'a. Davom eting!", "Mukammallikni kutmang — boshlang, keyin yaxshilaysiz."];
    return `${m[state.counters.chat % m.length]}\nSiz hozir ${calcStreak(state)} kunlik seriyadasiz va ${state.xp} XP to'pladingiz.`;
  }
  if (has(/rahmat|raxmat|sag'ol/)) return "Arzimaydi! Omad tilayman. 🙂";
  return "Kechirasiz, bu savolga tayyor javobim yo'q — men oddiy demo yordamchiman. Quyidagi mavzularda so'rab ko'ring: vazifalar, imtihon, Pomodoro, reja, XP/daraja, statistika yoki eslab qolish usullari.";
}
const hhmm = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function msgNode(m) {
  const isUser = m.role === 'user';
  return el('div', { class: `msg${isUser ? ' user' : ' bot'}` },
    el('span', { class: 'msg-av' }, isUser ? state.profile.avatar : icon('bot')),
    el('div', { class: 'bubble' }, m.text, el('small', {}, hhmm(m.at))));
}
function scrollChat() { const l = byId('chatLog'); if (l) l.scrollTop = l.scrollHeight; }
function renderChat() {
  const log = byId('chatLog'); if (!log) return;
  if (!state.chat.length) state.chat.push({ role: 'bot', text: botGreeting(), at: new Date().toISOString() });
  log.replaceChildren(...state.chat.map(msgNode));
  queueIcons(); scrollChat();
}
function renderSuggest() {
  const box = byId('chatSuggest'); if (!box) return;
  box.replaceChildren(...SUGGESTIONS.map((s) => el('button', { type: 'button', 'data-q': s }, s)));
}
function pushChat(role, text) {
  const m = { role, text, at: new Date().toISOString() };
  state.chat.push(m);
  if (state.chat.length > 60) state.chat.splice(0, state.chat.length - 60);
  return m;
}
function sendChat(text) {
  text = text.trim();
  if (!text || ui.chatBusy) return;
  const log = byId('chatLog'); if (!log) return;
  ui.chatBusy = true;
  const um = pushChat('user', text.slice(0, 300));
  state.counters.chat++;
  save();
  log.append(msgNode(um));
  const typing = el('div', { class: 'msg bot' }, el('span', { class: 'msg-av' }, icon('bot')), el('div', { class: 'bubble' }, el('span', { class: 'typing' }, el('span'), el('span'), el('span'))));
  log.append(typing); queueIcons(); scrollChat();
  setTimeout(() => {
    typing.remove();
    const bm = pushChat('bot', botReply(text));
    log.append(msgNode(bm)); queueIcons(); scrollChat();
    ui.chatBusy = false;
    commit();
  }, 600 + Math.min(900, text.length * 15));
}

/* ---------------------------------------------------------------------
   18. Profil, sozlamalar, yutuqlar, eksport/import
--------------------------------------------------------------------- */
function renderAvatarPick() {
  const box = byId('avatarPick'); if (!box) return;
  box.replaceChildren(...AVATARS.map((a) => el('button', { type: 'button', class: a === ui.pendingAvatar ? 'selected' : '', 'data-avatar': a, 'aria-label': `Avatar ${a}`, 'aria-pressed': String(a === ui.pendingAvatar) }, a)));
}
function renderProfile() {
  const p = state.profile, i = levelInfo(state.xp);
  setText(byId('profAvatar'), p.avatar); setText(byId('profName'), p.name);
  setText(byId('profMeta'), [p.level, p.school].filter(Boolean).join(' · '));
  setText(byId('profXp'), `Daraja ${i.level} · ${state.xp} XP`);
  const grid = byId('achGrid');
  if (grid) {
    const got = ACH.filter((a) => state.achievements[a.id]).length;
    setText(byId('achCount'), `${got} / ${ACH.length}`);
    grid.replaceChildren(...ACH.map((a) => {
      const done = !!state.achievements[a.id], val = Math.min(a.value(state), a.target);
      return el('div', { class: `ach${done ? '' : ' locked'}` },
        el('span', { class: 'ach-ic' }, a.icon), el('b', {}, a.title), el('small', {}, a.desc),
        done ? el('small', {}, `Ochilgan: ${fmtDate(new Date(state.achievements[a.id]))}`)
          : [el('div', { class: 'bar' }, el('span', { style: { width: `${Math.round((val / a.target) * 100)}%` } })), el('small', {}, `${val} / ${a.target}`)]);
    }));
  }
}
function fillForms() {
  const p = state.profile;
  byId('pfName').value = p.name; byId('pfLevel').value = p.level; byId('pfSchool').value = p.school; byId('pfGoal').value = p.goal;
  ui.pendingAvatar = p.avatar; renderAvatarPick();
  byId('stTheme').value = state.settings.theme; byId('stNotif').checked = state.settings.notif; byId('stSound').checked = state.settings.sound;
  byId('setFocus').value = state.pomo.focus; byId('setShort').value = state.pomo.short; byId('setLong').value = state.pomo.long;
  fillPlannerForm(); renderBrowserPerm();
}
function submitProfile(form) {
  const name = byId('pfName').value.trim(), goal = parseFloat(byId('pfGoal').value);
  if (!name) return formError(form, 'Ismingizni kiriting.', byId('pfName'));
  if (!(goal >= 0.5 && goal <= 12)) return formError(form, "Kunlik maqsad 0.5–12 soat oralig'ida bo'lishi kerak.", byId('pfGoal'));
  resetErrors(form);
  state.profile = { name, avatar: IN(ui.pendingAvatar, AVATARS, '🎓'), level: IN(byId('pfLevel').value, EDU, '10-sinf'), school: byId('pfSchool').value.trim(), goal: Math.round(goal * 2) / 2 };
  toast('success', 'Profil saqlandi', name);
  renderChat();
  commit();
  return true;
}
function renderBrowserPerm() {
  const n = byId('stBrowserText'); if (!n) return;
  if (!('Notification' in window)) { n.textContent = "Brauzer qo'llab-quvvatlamaydi"; return; }
  n.textContent = { granted: 'Ruxsat berilgan', denied: "Rad etilgan (brauzer sozlamalarida o'zgartiring)", default: "Ruxsat so'ralmagan" }[Notification.permission] || '';
}
function requestBrowserPerm() {
  if (!('Notification' in window)) { toast('warning', "Qo'llab-quvvatlanmaydi", 'Bu brauzer bildirishnomalarni qo\'llamaydi.'); return; }
  try {
    const r = Notification.requestPermission(() => renderBrowserPerm());
    if (r && typeof r.then === 'function') r.then(renderBrowserPerm);
  } catch (_) { renderBrowserPerm(); }
}
function exportData() {
  const payload = { app: 'StudyMate', version: 1, exportedAt: new Date().toISOString(), data: state };
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const a = el('a', { href: url, download: `studymate-backup-${todayKey()}.json` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('success', 'Eksport tayyor', 'Zaxira fayli yuklab olindi.');
}
function importFromFile(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { toast('error', 'Fayl juda katta', "5 MB dan oshmasligi kerak."); return; }
  const r = new FileReader();
  r.onerror = () => toast('error', 'Xatolik', "Faylni o'qib bo'lmadi.");
  r.onload = () => {
    let obj;
    try { obj = JSON.parse(String(r.result)); } catch (_) { toast('error', "Noto'g'ri fayl", 'Fayl JSON formatida emas.'); return; }
    const data = isObj(obj) && obj.app === 'StudyMate' && isObj(obj.data) ? obj.data : (isObj(obj) && Array.isArray(obj.tasks) ? obj : null);
    if (!data) { toast('error', "Noto'g'ri fayl", "Bu StudyMate eksport fayli emas."); return; }
    const next = normalize(data);
    confirmAction("Joriy ma'lumotlar import qilinayotgan ma'lumotlar bilan almashtiriladi. Davom etasizmi?", () => { replaceState(next); toast('success', 'Import yakunlandi', "Ma'lumotlar yuklandi."); });
  };
  r.readAsText(file);
}
function replaceState(next) {
  stopLoop();
  state = next;
  ui.subjSig = '';
  loadPlanForDate(todayKey());
  bootUI();
  save();
}

/* ---------------------------------------------------------------------
   19. Umumiy render va ishga tushirish
--------------------------------------------------------------------- */
function renderSubjectSelects(force) {
  const sig = state.subjects.map((s) => s.name).join('|');
  if (!force && sig === ui.subjSig) return;
  ui.subjSig = sig;
  const fill = (id, withAll, extra) => {
    const sel = byId(id); if (!sel) return;
    const cur = sel.value;
    sel.replaceChildren();
    if (withAll) sel.append(new Option('Barcha fanlar', 'all'));
    state.subjects.forEach((s) => sel.append(new Option(s.name, s.name)));
    if (extra) sel.append(new Option(extra, extra));
    if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
  };
  fill('taskSubjectFilter', true); fill('noteSubjectFilter', true);
  fill('tSubject'); fill('eSubject'); fill('nSubject'); fill('pomoSubject', false, 'Umumiy');
  const ts = byId('taskSubjectFilter'); if (ts) { if (![...ts.options].some((o) => o.value === ui.taskSubject)) ui.taskSubject = 'all'; ts.value = ui.taskSubject; }
  const ns = byId('noteSubjectFilter'); if (ns) { if (![...ns.options].some((o) => o.value === ui.noteSubject)) ui.noteSubject = 'all'; ns.value = ui.noteSubject; }
  const ps = byId('pomoSubject'); if (ps && [...ps.options].some((o) => o.value === state.timer.subject)) ps.value = state.timer.subject;
  renderPlannerSubjects();
}
function renderAll() {
  renderSubjectSelects();
  renderTopbar(); renderLevel(); renderHome(); renderSchedule(); renderTasks();
  renderTimer(); renderPomoStats(); renderExams(); renderStats(); renderPlanner();
  renderNotes(); renderProfile(); renderNotifs();
  renderCharts(); queueIcons();
}
function applyCollapsed() {
  const app = byId('app'); if (app) app.classList.toggle('collapsed', state.settings.collapsed && !isMobile());
}
function bootUI() {
  applyTheme(); applyCollapsed();
  renderSubjectSelects(true);
  fillForms(); renderChat(); renderAll();
  if (state.timer.status === 'running') {
    if (state.timer.endAt <= Date.now()) timerComplete(); else startLoop();
  }
}

/* ---------------------------------------------------------------------
   20. Hodisalar (delegatsiya orqali — bir marta ulanadi)
--------------------------------------------------------------------- */
function handleAction(action, node) {
  const row = node.closest('[data-id]');
  const id = row ? row.dataset.id : null;
  switch (action) {
    case 'add-task': openTaskModal(); break;
    case 'add-lesson': openLessonModal(); break;
    case 'add-exam': openExamModal(); break;
    case 'add-note': openNoteModal(); break;
    case 'notif-read-all': state.notifications.forEach((n) => { n.read = true; }); save(); renderNotifs(); queueIcons(); break;
    case 'notif-clear': state.notifications = []; save(); renderNotifs(); break;
    case 'notif-read': { const n = state.notifications.find((x) => x.id === id); if (n) { n.read = true; save(); renderNotifs(); queueIcons(); } break; }
    case 'notif-del': state.notifications = state.notifications.filter((x) => x.id !== id); save(); renderNotifs(); queueIcons(); break;
    case 'task-toggle': toggleTask(id); break;
    case 'task-edit': { const t = state.tasks.find((x) => x.id === id); if (t) openTaskModal(t); break; }
    case 'task-del': { const t = state.tasks.find((x) => x.id === id); if (t) confirmAction(`"${t.title}" vazifasini o'chirasizmi?`, () => { state.tasks = state.tasks.filter((x) => x.id !== t.id); toast('info', "Vazifa o'chirildi", t.title); commit(); }); break; }
    case 'lesson-edit': { const l = state.lessons.find((x) => x.id === id); if (l) openLessonModal(l); break; }
    case 'lesson-del': { const l = state.lessons.find((x) => x.id === id); if (l) confirmAction(`"${l.subject}" (${DAYS[l.day]} ${l.start}) darsini o'chirasizmi?`, () => { state.lessons = state.lessons.filter((x) => x.id !== l.id); toast('info', "Dars o'chirildi", l.subject); commit(); }); break; }
    case 'exam-edit': { const e = state.exams.find((x) => x.id === id); if (e) openExamModal(e); break; }
    case 'exam-del': { const e = state.exams.find((x) => x.id === id); if (e) confirmAction(`"${e.title}" imtihonini o'chirasizmi?`, () => { state.exams = state.exams.filter((x) => x.id !== e.id); toast('info', "Imtihon o'chirildi", e.title); commit(); }); break; }
    case 'note-pin': { const n = state.notes.find((x) => x.id === id); if (n) { n.pinned = !n.pinned; save(); renderNotes(); queueIcons(); } break; }
    case 'note-edit': { const n = state.notes.find((x) => x.id === id); if (n) openNoteModal(n); break; }
    case 'note-del': { const n = state.notes.find((x) => x.id === id); if (n) confirmAction(`"${n.title}" konspektini o'chirasizmi?`, () => { state.notes = state.notes.filter((x) => x.id !== n.id); toast('info', "Konspekt o'chirildi", n.title); commit(); }); break; }
    case 'plan-save': savePlan(); break;
    case 'plan-add': openPlanBlockModal(); break;
    case 'plan-clear':
      if (!ui.planItems.length && !state.planner.plans[ui.planDate]) { toast('info', "Reja bo'sh", ''); break; }
      confirmAction("Tanlangan kun rejasi (saqlangani ham) tozalansinmi?", () => { ui.planItems = []; delete state.planner.plans[ui.planDate]; save(); renderPlanner(); renderHome(); queueIcons(); });
      break;
    case 'plan-edit': { const it = ui.planItems.find((x) => x.id === id); if (it) openPlanBlockModal(it); break; }
    case 'plan-del': ui.planItems = ui.planItems.filter((x) => x.id !== id); renderPlanner(); queueIcons(); break;
    case 'chat-clear': confirmAction("Suhbat tarixi tozalansinmi?", () => { state.chat = []; renderChat(); save(); }); break;
    case 'browser-notif': requestBrowserPerm(); break;
    case 'export': exportData(); break;
    case 'import': { const f = byId('importFile'); if (f) f.click(); break; }
    case 'reset':
      confirmAction("Barcha ma'lumotlar o'chirilib, demo ma'lumotlar qayta tiklanadi. Bu amalni qaytarib bo'lmaydi.", () => {
        replaceState(demoState()); toast('success', 'Tiklandi', "Demo ma'lumotlar qayta yuklandi.");
      }, 'Ha, tiklash');
      break;
    default: break;
  }
}

function bindEvents() {
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest('.notif-wrap')) closeNotifPanel();
    const nav = t.closest('[data-nav]');
    if (nav) { e.preventDefault(); navigate(nav.dataset.nav); return; }
    const closeBtn = t.closest('[data-close]');
    if (closeBtn) { const dlg = closeBtn.closest('dialog'); if (dlg) dlg.close(); return; }
    const act = t.closest('[data-action]');
    if (act) { handleAction(act.dataset.action, act); if (act.closest('.notif-wrap')) return; return; }
    if (t.closest('#menuBtn')) { toggleMenu(); return; }
    if (t.closest('#scrim')) { closeMenu(); return; }
    if (t.closest('#themeBtn')) { state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark'; applyTheme(); save(); renderCharts(); return; }
    if (t.closest('#notifBtn')) { const p = byId('notifPanel'); if (p && p.hidden) openNotifPanel(); else closeNotifPanel(); return; }
    const item = t.closest('.notif-item');
    if (item) { const n = state.notifications.find((x) => x.id === item.dataset.id); if (n && !n.read) { n.read = true; save(); renderNotifs(); queueIcons(); } return; }
    if (t.closest('#pomoToggle')) { if (state.timer.status === 'running') timerPause(); else timerStart(); return; }
    if (t.closest('#pomoReset')) { timerReset(); return; }
    if (t.closest('#pomoSkip')) { timerSkip(); return; }
    if (t.closest('#confirmOk')) { const cb = ui.confirmCb; ui.confirmCb = null; closeModal('confirmModal'); if (cb) cb(); return; }
    const day = t.closest('#dayTabs [data-day]');
    if (day) { ui.scheduleDay = day.dataset.day === 'all' ? 'all' : parseInt(day.dataset.day, 10); renderSchedule(); queueIcons(); return; }
    const chip = t.closest('#taskChips [data-filter]');
    if (chip) { ui.taskFilter = chip.dataset.filter; renderTasks(); queueIcons(); return; }
    const mode = t.closest('#pomoModes [data-mode]');
    if (mode) { setMode(mode.dataset.mode); return; }
    const av = t.closest('#avatarPick [data-avatar]');
    if (av) { ui.pendingAvatar = av.dataset.avatar; renderAvatarPick(); return; }
    const sug = t.closest('#chatSuggest [data-q]');
    if (sug) { sendChat(sug.dataset.q); return; }
  });

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement)) return;
    e.preventDefault();
    const map = {
      lessonForm: submitLesson, taskForm: submitTask, examForm: submitExam, noteForm: submitNote, planBlockForm: submitPlanBlock,
      plannerForm: submitPlanner, pomoSettings: submitPomoSettings, profileForm: submitProfile
    };
    if (map[f.id]) { map[f.id](f); return; }
    if (f.id === 'chatForm') { const i = byId('chatInput'); const v = i.value; i.value = ''; sendChat(v); }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'taskSearch') { ui.taskSearch = t.value; renderTasks(); queueIcons(); }
    else if (t.id === 'noteSearch') { ui.noteSearch = t.value; renderNotes(); queueIcons(); }
    else if (t.matches('#plSubjects input[type=range]')) { syncPlannerSubjects(); save(); }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    switch (t.id) {
      case 'taskSubjectFilter': ui.taskSubject = t.value; renderTasks(); queueIcons(); return;
      case 'taskSort': ui.taskSort = t.value; renderTasks(); queueIcons(); return;
      case 'noteSubjectFilter': ui.noteSubject = t.value; renderNotes(); queueIcons(); return;
      case 'pomoSubject': state.timer.subject = t.value; save(); return;
      case 'stTheme': state.settings.theme = IN(t.value, ['dark', 'light'], 'dark'); applyTheme(); save(); renderCharts(); return;
      case 'stNotif': state.settings.notif = t.checked; save(); toast('info', t.checked ? 'Bildirishnomalar yoqildi' : "Bildirishnomalar o'chirildi", ''); if (t.checked) checkReminders(); return;
      case 'stSound': state.settings.sound = t.checked; save(); if (t.checked) beep(); return;
      case 'importFile': importFromFile(t.files && t.files[0]); t.value = ''; return;
      case 'plDate': {
        const v = t.value;
        if (parseYMD(v)) { loadPlanForDate(v); renderPlanner(); queueIcons(); }
        return;
      }
      default: break;
    }
    if (t.closest('#plannerForm') && t.id !== 'plDate') { syncPlannerSettings(); return; }
    if (t.matches('#todayPlan input[data-plan]')) {
      const arr = state.planner.plans[todayKey()];
      const it = arr && arr.find((x) => x.id === t.dataset.plan);
      if (it) {
        it.done = t.checked;
        const dr = ui.planItems.find((x) => x.id === it.id); if (dr) dr.done = t.checked;
        save(); renderHome(); renderPlanner(); queueIcons();
      }
    }
  });

  document.addEventListener('close', (e) => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement)) return;
    if (d.id === 'confirmModal') ui.confirmCb = null;
    if (d.id === 'levelModal') setTimeout(showLevelUp, 250);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeNotifPanel(); closeMenu(); }
  });
  window.addEventListener('hashchange', () => { const p = location.hash.replace('#', ''); if (PAGES.includes(p) && p !== ui.page) navigate(p, { silent: true }); });
  window.addEventListener('resize', () => { if (!isMobile()) closeMenu(); applyCollapsed(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { timerTick(); tick(); } });
  document.addEventListener('pointerdown', unlockAudio, { once: true });
}

/* Har soniyalik tick: soat, imtihon sanog'i, kun almashishi, eslatmalar */
function tick() {
  const now = new Date();
  if (now.getSeconds() === ui.lastSecond && now.getMinutes() === ui.lastMinute) return;
  ui.lastSecond = now.getSeconds();
  updateClock();
  if (ui.page === 'exams' || ui.page === 'home' || ui.examDirty) updateCountdowns();
  else if (state.exams.some((x) => { const d = parseDT(x.date); return d && d - now <= 0 && d - now > -2000; })) updateCountdowns();
  const minute = `${now.getHours()}:${now.getMinutes()}`;
  if (minute !== ui.lastMinute) {
    ui.lastMinute = minute;
    if (todayKey() !== ui.today) { ui.today = todayKey(); renderAll(); }
    else { renderSchedule(); renderHome(); renderTasks(); queueIcons(); }
    checkReminders();
  }
}

function init() {
  try {
    state = loadState();
    ui.today = todayKey();
    loadPlanForDate(ui.today);
    const dayEl = byId('lDay');
    if (dayEl && !dayEl.options.length) DAYS.forEach((n, i) => dayEl.append(new Option(n, String(i))));
    renderSuggest();
    bindEvents();
    bootUI();
    const start = location.hash.replace('#', '');
    navigate(PAGES.includes(start) ? start : 'home', { silent: true });
    updateClock();
    setInterval(tick, 500);
    if (ui.corrupted) { toast('warning', "Saqlangan ma'lumotlar buzilgan", "Demo ma'lumotlar yuklandi. Eski nusxa zaxirada saqlandi."); }
    if (!window.Chart) toast('warning', 'Chart.js topilmadi', "Grafiklar ko'rsatilmaydi: kutubxona yuklanmadi.");
    save();
    setTimeout(checkReminders, 1200);
  } catch (err) {
    console.error('StudyMate init xatosi:', err);
    toast('error', 'Ishga tushirishda xatolik', 'Sahifani yangilab ko\'ring.');
  } finally {
    const loader = byId('loader');
    if (loader) {
      setTimeout(() => {
        loader.classList.add('hide');
        loader.style.opacity = '0';
        loader.style.pointerEvents = 'none';
        setTimeout(() => { loader.style.display = 'none'; }, 400);
      }, 350);
    }
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();