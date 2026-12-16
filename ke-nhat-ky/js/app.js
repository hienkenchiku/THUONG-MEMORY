// app.js — giao diện Kệ Nhật Ký
import * as db from './db.js';
import * as drive from './drive.js';
import { syncNow, fetchBlob } from './sync.js';
import { icon, emblemSVG, logoSVG, ornament, sprig, EMBLEMS, EMBLEM_TO_EMOJI, EMOJI_TO_EMBLEM, hasEmblem, DECOR, decorSVG } from './icons.js';

// ================= Tiện ích =================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => dayKey(new Date());
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const isNarrow = () => window.matchMedia('(max-width: 760px)').matches;

const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const parseD = s => { const [y, m, d] = String(s || todayStr()).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtShort = s => { const d = parseD(s); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const fmtMonth = s => { const d = parseD(s); return `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`; };
const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const fmtDur = sec => { const s = Math.round(+sec || 0); return isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${pad(s % 60)}` : '0:00'; };
function fmtAgo(ts) {
  if (!ts) return 'chưa bao giờ';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return Math.round(s / 60) + ' phút trước';
  if (s < 86400) return Math.round(s / 3600) + ' giờ trước';
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// ---------- Màu sắc ----------
const hexRGB = hex => {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return isNaN(n) ? [136, 136, 136] : [n >> 16, (n >> 8) & 255, n & 255];
};
const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
function lum(hex) {
  const [r, g, b] = hexRGB(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
}
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const safeColor = c => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || '') ? c : '#7d2a2a';
const INK_LIGHT = '#fbf3e3', INK_DARK = '#2a2016';
const textColorFor = hex => contrast(hex, INK_LIGHT) >= contrast(hex, INK_DARK) ? INK_LIGHT : INK_DARK;
const foilFor = hex => lum(hex) < .13 ? '#e3c78b' : textColorFor(hex); // nhũ vàng trên bìa sẫm
function accentOn(hex, paper) { // màu của cuốn sách, chỉnh cho đủ rõ trên nền giấy
  const toward = lum(paper) > .4 ? '#140e08' : '#fff8ec';
  let c = hex;
  for (let t = .1; contrast(c, paper) < 4.5 && t <= 1; t += .1) c = mixHex(hex, toward, t);
  return c;
}
const ribbonFor = hex => { const [r, g, b] = hexRGB(hex); return r > g * 1.3 && r > b * 1.3 ? '#d6ae58' : '#b23a32'; };
function bookVars(b) {
  const c = safeColor(b.color);
  return `--c:${c};--tc:${textColorFor(c)};--foil:${foilFor(c)};--acc-l:${accentOn(c, '#fbf7ef')};--acc-d:${accentOn(c, '#29231d')};--rb:${ribbonFor(c)}`;
}

// ---------- Hằng số ----------
const COLORS = ['#7d2a2a', '#a4462e', '#b8576f', '#d4907e', '#5b2d55', '#1f3557', '#4b7aa3', '#1e6863',
  '#2e5638', '#87a083', '#6e7a3c', '#c08a2d', '#6a4227', '#2a2723', '#d8c6a3', '#ebe1cf'];
const MOODS = ['😊', '😄', '🥰', '😌', '🤔', '😢', '😤', '😴', '🤒', '🎉', '🙏', '🌧️'];
const STYLES = [['classic', 'Cổ điển'], ['leather', 'Bìa da'], ['stripe', 'Sọc ngang'], ['modern', 'Hiện đại']];
const FONTS = [['hand', 'Viết tay'], ['serif', 'Cổ điển'], ['sans', 'Hiện đại']];
const UNCAT = 'Chưa phân loại';
const KIND = { text: ['text', 'Đoạn văn'], poem: ['feather', 'Bài thơ'], image: ['image', 'Ảnh'], audio: ['mic', 'Âm thanh'] };
const PROMPTS = [
  'Điều gì khiến bạn mỉm cười hôm nay?', 'Hôm nay bạn biết ơn ai, vì điều gì?', 'Một mùi hương gợi nhớ tuổi thơ của bạn…',
  'Khoảnh khắc bình yên nhất trong ngày là lúc nào?', 'Một điều nhỏ bạn muốn nhớ mãi.', 'Câu nói nào đọng lại trong bạn hôm nay?',
  'Hôm nay trời thế nào, và lòng bạn thế nào?', 'Viết vài dòng cho chính mình của mười năm sau.', 'Điều mới mẻ bạn vừa học được là gì?',
  'Bài hát nào đang ngân nga trong đầu bạn?', 'Kể về một bữa cơm đáng nhớ với gia đình.', 'Nơi bạn muốn đến nhất lúc này.',
  'Chọn một tấm ảnh bạn thích và kể chuyện về nó.', 'Điều gì đang làm bạn trăn trở?', 'Một việc tử tế bạn thấy hôm nay.',
  'Ba điều nhỏ làm nên ngày hôm nay.', 'Nếu hôm nay là một màu, đó là màu gì?', 'Viết một lá thư ngắn gửi người thương.',
  'Hồi bé, bạn mơ lớn lên làm gì?', 'Góc nhỏ yêu thích nhất trong nhà bạn.', 'Hôm nay bạn đã chăm sóc bản thân thế nào?',
  'Một cuốn sách hay bộ phim từng chạm đến bạn.', 'Điều bạn mong chờ vào ngày mai.', 'Mùa nào gợi cho bạn nhiều kỷ niệm nhất?',
  'Kể về một chuyến đi đáng nhớ.', 'Một bài học bạn rút ra từ lần vấp ngã.', 'Một lời hứa với chính mình.',
  'Viết vài câu thơ về ngày hôm nay.', 'Ai là người bạn muốn gặp lại nhất?', 'Món ăn nào là “vị nhà” với bạn?',
];

// ================= Trạng thái =================
const S = {
  books: [],
  entries: [],
  editEntry: null,     // trang đang sửa
  openAnim: null,      // id sách vừa mở (để chạy hiệu ứng lật bìa)
  turnDir: null,       // 'next' | 'prev' khi lật trang
  sync: { status: 'off', msg: '' },
  urls: new Map(),     // mediaId -> Promise<objectURL|null>
  lastRouteKey: '',
  prompt: null,        // { entryId, text } — gợi ý viết cho trang vừa tạo
};

async function loadState() {
  [S.books, S.entries] = await Promise.all([db.getAll('books'), db.getAll('entries')]);
  if (S.editEntry) upsert(S.entries, S.editEntry);
}
const liveBooks = () => S.books.filter(b => !b.deleted);
const bookById = id => S.books.find(b => b.id === id && !b.deleted);
const entriesOf = id => S.entries
  .filter(e => e.bookId === id && !e.deleted)
  .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));

function upsert(arr, rec) {
  const i = arr.findIndex(x => x.id === rec.id);
  if (i >= 0) arr[i] = rec; else arr.push(rec);
}

let changeSeq = 0;
async function saveBook(b) { b.updatedAt = Date.now(); upsert(S.books, b); await db.put('books', b); changed(); }
async function saveEntry(e) { e.updatedAt = Date.now(); upsert(S.entries, e); await db.put('entries', e); changed(); }
function changed() { changeSeq++; db.setMeta('dirty', true); scheduleSync(); }

async function addMedia(blob, kind, name = '') {
  const id = uid();
  const mime = (blob.type || (kind === 'audio' ? 'audio/mp4' : 'image/jpeg')).split(';')[0];
  const data = await blob.arrayBuffer();
  await db.put('blobs', { id, data });
  const m = { id, kind, mime, name, size: blob.size, driveId: null, createdAt: Date.now(), updatedAt: Date.now() };
  await db.put('media', m);
  return m;
}

function getMediaURL(id) {
  if (!S.urls.has(id)) {
    S.urls.set(id, (async () => {
      const meta = await db.get('media', id);
      if (!meta) return null;
      const rec = await db.get('blobs', id);
      let data = rec && rec.data;
      if (!data && meta.driveId && drive.hasToken()) {
        try { data = await fetchBlob(meta); } catch (e) { console.warn('Không tải được tệp từ Drive', e); }
      }
      if (!data) { S.urls.delete(id); return null; }
      return URL.createObjectURL(new Blob([data], { type: meta.mime }));
    })());
  }
  return S.urls.get(id);
}

function hydrateMedia(root) {
  for (const el of $$('[data-media]', root)) {
    if (el.dataset.loaded || !el.dataset.media) continue;
    el.dataset.loaded = '1';
    getMediaURL(el.dataset.media).then(url => {
      if (url) el.src = url;
      else el.closest('figure, .voice')?.classList.add('missing');
    });
  }
}

// Đọc độ dài và dạng sóng của đoạn âm thanh (để vẽ trình phát). Không đọc được thì trả về rỗng.
async function analyzeAudio(blob) {
  const out = { duration: 0, peaks: null };
  if (!blob || blob.size > 6 * 1048576) return out;
  try {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return out;
    const buf = await blob.arrayBuffer();
    const ctx = new OAC(1, 2, 44100);
    const audio = await new Promise((res, rej) => {
      const p = ctx.decodeAudioData(buf, res, rej);
      if (p && typeof p.then === 'function') p.then(res, rej);
    });
    out.duration = Math.round(audio.duration * 10) / 10;
    const ch = audio.getChannelData(0), N = 44, step = Math.max(1, Math.floor(ch.length / N));
    const peaks = [];
    for (let i = 0; i < N; i++) {
      let mx = 0;
      const end = Math.min(ch.length, (i + 1) * step);
      for (let j = i * step; j < end; j += 8) { const v = Math.abs(ch[j]); if (v > mx) mx = v; }
      peaks.push(mx);
    }
    const top = Math.max(...peaks) || 1;
    out.peaks = peaks.map(p => Math.round(Math.pow(p / top, .75) * 100) / 100);
  } catch { /* định dạng trình duyệt không giải mã được — dùng sóng giả */ }
  return out;
}

// ================= Giao diện sáng / tối =================
const THEME_BAR = { light: '#2a221b', dark: '#15110d' };
const themePref = () => localStorage.getItem('nk_theme') || 'auto';
const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const p = themePref();
  const t = p === 'dark' || (p === 'auto' && darkMQ && darkMQ.matches) ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  for (const m of $$('meta[name="theme-color"]')) m.setAttribute('content', THEME_BAR[t]);
}

// ================= Đồng bộ Google Drive =================
const getClientId = () => (localStorage.getItem('nk_client_id') || (window.NHATKY_CONFIG && window.NHATKY_CONFIG.googleClientId) || '').trim();
const autoSyncOn = () => localStorage.getItem('nk_autosync') !== '0';
let syncing = false, syncAgain = false;
const scheduleSync = debounce(() => {
  if (autoSyncOn() && getClientId() && drive.hasToken()) runSync();
}, 15000);

function syncTitle() {
  const { status, msg } = S.sync;
  return ({
    off: 'Chưa kết nối Google Drive — dữ liệu đang lưu trên máy này',
    idle: 'Đã kết nối Google Drive',
    syncing: msg || 'Đang đồng bộ…',
    ok: 'Đã đồng bộ với Google Drive',
    auth: 'Cần đăng nhập lại Google để đồng bộ — chạm để đăng nhập',
    error: 'Lỗi đồng bộ: ' + msg,
  })[status] || '';
}
function setSync(status, msg = '') { S.sync = { status, msg }; paintSync(); }
function paintSync() {
  for (const el of $$('.sync-btn')) { el.dataset.status = S.sync.status; el.title = syncTitle(); }
  for (const el of $$('.st-dot')) el.dataset.status = S.sync.status;
  const t = $('#sync-text');
  if (t) t.textContent = syncTitle();
}

async function runSync({ interactive = false } = {}) {
  if (!getClientId()) {
    if (interactive) { toast('Hãy nhập Google Client ID trong Cài đặt trước (xem HUONG_DAN).'); go('#/settings'); }
    return;
  }
  if (!drive.hasToken()) {
    setSync(localStorage.getItem('nk_email') ? 'auth' : 'off');
    if (interactive) await startSignIn();
    return;
  }
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  await flushSave();
  const seq = changeSeq;
  setSync('syncing', 'Đang đồng bộ…');
  try {
    const res = await syncNow(msg => setSync('syncing', msg));
    if (changeSeq === seq) await db.setMeta('dirty', false);
    await loadState();
    setSync('ok');
    if (!S.editEntry && (res.changed || parseRoute().view === 'settings')) render();
    if (interactive) toast(res.changed ? `Đã đồng bộ — nhận ${res.changed} thay đổi từ Drive` : 'Đã đồng bộ với Google Drive');
  } catch (e) {
    console.error(e);
    if (e.name === 'AuthError') { setSync('auth'); if (interactive) await startSignIn(); }
    else { setSync('error', e.message); if (interactive) toast('Lỗi đồng bộ: ' + e.message, 5000); }
  } finally {
    syncing = false;
    if (syncAgain) { syncAgain = false; setTimeout(() => runSync(), 1500); }
  }
}

async function startSignIn() {
  const id = getClientId();
  if (!id) return go('#/settings');
  await flushSave();
  drive.signIn(id, localStorage.getItem('nk_email') || '');
}

// ================= Điều hướng =================
function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] === 'book' && parts[1]) return { view: 'book', bookId: parts[1], entryId: parts[2] === 'e' ? parts[3] || null : null };
  if (parts[0] === 'settings') return { view: 'settings' };
  return { view: 'shelf' };
}
function go(hash) {
  if (location.hash === hash) render(); else location.hash = hash;
}
const bookHash = (bid, eid) => `#/book/${encodeURIComponent(bid)}` + (eid ? `/e/${encodeURIComponent(eid)}` : '');

async function onRoute() {
  const r = parseRoute();
  if (S.editEntry && !(r.view === 'book' && r.entryId === S.editEntry.id)) {
    await flushSave();
    S.editEntry = null;
  }
  render();
}

// ================= Vẽ giao diện =================
const app = () => $('#app');

function render() {
  const r = parseRoute();
  const key = r.view + '|' + (r.bookId || '') + '|' + (r.entryId || '');
  const sameRoute = key === S.lastRouteKey;
  const y = window.scrollY;
  let html = '';
  if (r.view === 'book') html = viewBook(r);
  else if (r.view === 'settings') html = viewSettings();
  else html = viewShelf();
  app().innerHTML = html;
  S.lastRouteKey = key;
  S.turnDir = null;
  window.scrollTo(0, sameRoute ? y : 0);
  afterRender(r);
}

function afterRender(r) {
  const root = app();
  hydrateMedia(root);
  $$('textarea', root).forEach(autosize);
  const flap = $('.cover-flap', root);
  if (flap) flap.addEventListener('animationend', () => flap.remove(), { once: true });
  if (r.view === 'settings') fillUsage();
  paintSync();
}

function autosize(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }

// Biểu tượng của cuốn sách: hình in nhũ (mới) hoặc emoji (sách tạo từ bản cũ / người dùng tự chọn)
function emblemOf(b) {
  if (typeof b.icon === 'string') return hasEmblem(b.icon) ? b.icon : '';
  if (!b.emoji) return 'book';
  return EMOJI_TO_EMBLEM[b.emoji] || '';
}
function bookMark(b) {
  const k = emblemOf(b);
  if (k) return emblemSVG(k);
  return b.emoji ? `<span class="emo">${esc(b.emoji)}</span>` : emblemSVG('book');
}
const medal = (b, cls) => `<span class="medal ${cls}" style="${bookVars(b)}">${bookMark(b)}</span>`;

function topbar({ title = '', back = false, home = false, book = null }) {
  return `<header class="topbar">
    ${back ? `<button class="icon-btn" data-act="back" aria-label="Quay lại">${icon('back')}</button>` : ''}
    ${home
      ? `<div class="brand">${logoSVG()}<span>Kệ <em>Nhật Ký</em></span></div>`
      : `<h1>${book ? medal(book, 'tb-emb') : ''}<span class="tb-title">${esc(title)}</span></h1>`}
    <div class="tb-actions">
      <button class="icon-btn" data-act="search" aria-label="Tìm trong nhật ký" title="Tìm trong nhật ký">${icon('search')}</button>
      <button class="icon-btn sync-btn" data-act="sync" data-status="${S.sync.status}" aria-label="Đồng bộ Google Drive" title="${esc(syncTitle())}">${icon('cloud')}<i class="dot"></i></button>
      ${home ? `<button class="icon-btn" data-act="go" data-href="#/settings" aria-label="Cài đặt" title="Cài đặt">${icon('sliders')}</button>` : ''}
    </div>
  </header>`;
}

// ---------- Kệ sách ----------
function greeting() {
  const h = new Date().getHours();
  if (h < 4) return 'Đêm đã khuya';
  if (h < 11) return 'Chào buổi sáng';
  if (h < 13) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

// Cuốn sách vừa được viết gần nhất (bỏ qua trang mẫu chưa sửa)
function recentBookId() {
  const live = new Set(liveBooks().map(b => b.id));
  let best = null, ts = 1;
  for (const e of S.entries) if (!e.deleted && (e.updatedAt || 0) > ts && live.has(e.bookId)) { ts = e.updatedAt; best = e.bookId; }
  return best;
}

function writingStreak() {
  const days = new Set(S.entries.filter(e => !e.deleted && (e.updatedAt || 0) > 1).map(e => e.date));
  const d = new Date();
  const today = days.has(dayKey(d));
  if (!today) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d)) && n < 5000) { n++; d.setDate(d.getDate() - 1); }
  return { n, today };
}

function todayPrompt() {
  const d = new Date();
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  return PROMPTS[(doy + d.getFullYear()) % PROMPTS.length];
}

function viewShelf() {
  const books = liveBooks();
  const counts = new Map();
  for (const e of S.entries) if (!e.deleted) counts.set(e.bookId, (counts.get(e.bookId) || 0) + 1);
  const pages = books.reduce((n, b) => n + (counts.get(b.id) || 0), 0);
  const groups = new Map();
  for (const b of books) {
    const t = (b.topic || '').trim() || UNCAT;
    if (!groups.has(t)) groups.set(t, []);
    groups.get(t).push(b);
  }
  const topics = [...groups.keys()].sort((a, b) => (a === UNCAT) - (b === UNCAT) || a.localeCompare(b, 'vi'));
  const recent = recentBookId();
  return `${topbar({ home: true })}
  <main class="library">
    ${heroHTML(books, pages, recent)}
    ${books.length
      ? topics.map((t, i) => shelfHTML(t, groups.get(t).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)), counts, i, recent)).join('')
      : emptyShelfHTML()}
  </main>
  ${books.length ? `<button class="fab" data-act="new-book">${icon('plus')}<span>Cuốn mới</span></button>` : ''}`;
}

function heroHTML(books, pages, recent) {
  const d = new Date();
  const st = writingStreak();
  const target = bookById(recent) || [...books].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  const streak = st.n >= 2 ? `<span class="streak">${icon('flame')}${st.n} ngày viết liền</span>`
    : st.today ? `<span class="streak">${icon('flame')}Đã viết hôm nay</span>` : '';
  return `<section class="hero">
    <div class="hero-main">
      <div class="hero-date">${WD[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}</div>
      <h2 class="hero-greet">${greeting()}</h2>
      <div class="hero-stats">
        <span>${icon('bookOpen')}${books.length} cuốn sách</span>
        <span>${icon('pen')}${pages} trang viết</span>
        ${streak}
      </div>
    </div>
    ${target ? `<button class="prompt" data-act="prompt-write" data-id="${esc(target.id)}">
      <span class="prompt-k">${icon('sparkle')}Gợi ý viết hôm nay</span>
      <span class="prompt-q">${esc(todayPrompt())}</span>
      <span class="prompt-go"><span>Viết vào “${esc(target.title)}”</span>${icon('next')}</span>
    </button>` : ''}
  </section>`;
}

function shelfHTML(topic, books, counts, idx, recentId) {
  const t = topic === UNCAT ? '' : topic;
  const decor = DECOR[idx % DECOR.length];
  return `<section class="shelf">
    <header class="shelf-head">
      <h3>${esc(topic)}</h3><span class="shelf-n">${books.length} cuốn</span><span class="shelf-line"></span>
      <button class="shelf-add" data-act="new-book" data-topic="${esc(t)}" aria-label="Thêm sách vào ngăn ${esc(topic)}" title="Thêm sách vào ngăn này">${icon('plus')}</button>
    </header>
    <div class="shelf-scroll"><div class="shelf-row">
      ${books.map((b, i) => spineHTML(b, counts.get(b.id) || 0, { recent: b.id === recentId, lean: books.length >= 3 && i === books.length - 1 })).join('')}
      <span class="decor decor-${decor}" aria-hidden="true">${decorSVG(decor)}</span>
    </div></div>
  </section>`;
}

function emptyShelfHTML() {
  return `<section class="shelf empty">
    <div class="shelf-scroll"><div class="shelf-row">
      <span class="decor decor-plant" aria-hidden="true">${decorSVG('plant')}</span>
      <div class="empty-card">
        <h3>Kệ sách còn trống</h3>
        <p>Hãy đặt lên đây cuốn nhật ký đầu tiên — cho gia đình, cho những chuyến đi, hay cho những bài thơ.</p>
        <button class="btn primary" data-act="new-book">${icon('plus')} Tạo cuốn sách đầu tiên</button>
      </div>
      <span class="decor decor-candle" aria-hidden="true">${decorSVG('candle')}</span>
    </div></div>
  </section>`;
}

function spineHTML(b, n, { recent = false, lean = false, preview = false } = {}) {
  // sách có tên dài thì cao hơn, để gáy hiện đủ tên (mỗi kiểu gáy chừa chỗ khác nhau); nhiều trang thì dày hơn
  const style = STYLES.some(([v]) => v === b.style) ? b.style : 'classic';
  const L = [...(b.title || '')].length * 8.2;
  const need = style === 'stripe' ? (L + 25) / .69 : L + ({ leather: 134, modern: 100 }[style] || 110);
  const h = Math.round(Math.min(276, Math.max(186 + (hash(b.id) % 40), need)));
  const w = Math.round(40 + Math.min(32, Math.sqrt(n) * 5.5) + (hash(b.id + 'w') % 6));
  const attrs = preview ? 'tabindex="-1" aria-hidden="true"' : `data-act="open-book" data-id="${esc(b.id)}" title="${esc(b.title)} — ${n} trang"`;
  const extra = lean ? `;margin-right:${Math.round(h * .07) + 6}px` : '';
  return `<button class="spine st-${style}${recent ? ' recent' : ''}${lean ? ' lean' : ''}" ${attrs}
    style="${bookVars(b)};--h:${h}px;--w:${w}px${extra}">
    <span class="sp-emb">${bookMark(b)}</span>
    <span class="sp-title">${esc(b.title)}</span>
    <span class="sp-n">${n || ''}</span>
    ${recent ? '<span class="sp-ribbon"></span>' : ''}
  </button>`;
}

// ---------- Cuốn sách ----------
function viewBook({ bookId, entryId }) {
  const book = bookById(bookId);
  if (!book) { setTimeout(() => go('#/'), 0); return ''; }
  const list = entriesOf(bookId);
  let entry = null;
  if (entryId) {
    entry = S.editEntry && S.editEntry.id === entryId ? S.editEntry : list.find(e => e.id === entryId);
    if (!entry) { setTimeout(() => go(bookHash(bookId)), 0); return ''; }
  }
  const anim = S.openAnim === bookId;
  S.openAnim = null;
  const editing = !!(entry && S.editEntry && S.editEntry.id === entry.id);
  let right;
  if (entry) right = editing ? entryEditHTML(book, entry) : entryReadHTML(book, entry, list);
  else right = titlePageHTML(book, list);
  const font = FONTS.some(([v]) => v === book.font) ? book.font : 'hand';
  return `${topbar({ title: book.title, back: true, book })}
  <main class="book-wrap">
    <div class="book font-${font} ${entry ? 'has-entry' : ''}" style="${bookVars(book)}">
      <section class="page page-left"><div class="page-inner">${tocHTML(book, list, entry)}</div></section>
      <section class="page page-right"><div class="page-inner">${right}</div></section>
      <span class="ribbon" aria-hidden="true"></span>
      ${anim ? coverFlapHTML(book) : ''}
    </div>
  </main>`;
}

function coverFlapHTML(book) {
  return `<div class="cover-flap" aria-hidden="true"><div class="cf-face">
    ${medal(book, 'cf-emb')}
    <div class="cf-title">${esc(book.title)}</div>
    ${book.topic ? `<div class="cf-topic">${esc(book.topic)}</div>` : ''}
  </div></div>`;
}

function firstText(e) {
  for (const b of e.blocks || []) if ((b.type === 'text' || b.type === 'poem') && (b.text || '').trim()) return b.text.trim().split('\n')[0].slice(0, 60);
  return '';
}

function tocHTML(book, list, cur) {
  const first = list[0], last = list[list.length - 1];
  let html = `<div class="cover-info">
    ${medal(book, 'ci-emb')}
    <h2 class="ci-title">${esc(book.title)}</h2>
    ${book.topic ? `<div class="ci-topic">${esc(book.topic)}</div>` : ''}
    ${book.description ? `<p class="ci-desc">${esc(book.description)}</p>` : ''}
    <div class="ci-stats">${list.length} trang${first ? ` · ${fmtShort(first.date)} – ${fmtShort(last.date)}` : ''}</div>
    <div class="ci-actions">
      <button class="btn primary book-btn" data-act="new-entry">${icon('pen')} Viết trang mới</button>
      <button class="btn ghost" data-act="edit-book">${icon('sliders')} Tùy chỉnh</button>
      <button class="btn ghost" data-act="pdf-book" title="Xuất cuốn sách này ra tệp PDF">${icon('file')} Xuất PDF</button>
    </div>
  </div>
  <h3 class="toc-h"><span>Mục lục</span></h3>`;
  if (!list.length) return html + `<p class="toc-empty">Cuốn sách còn trống.<br>Hãy viết trang đầu tiên!</p>`;
  let month = '';
  for (const e of [...list].reverse()) {
    const m = fmtMonth(e.date);
    if (m !== month) { month = m; html += `<div class="toc-month">${m}</div>`; }
    const d = parseD(e.date);
    const cnt = t => (e.blocks || []).filter(b => b.type === t).length;
    const nImg = cnt('image'), nAud = cnt('audio'), nPoem = cnt('poem');
    const meta = [
      nImg ? `${icon('image')}${nImg > 1 ? nImg : ''}` : '',
      nAud ? `${icon('mic')}${nAud > 1 ? nAud : ''}` : '',
      nPoem ? icon('feather') : '',
    ].filter(Boolean).map(x => `<span class="tm">${x}</span>`).join('');
    html += `<button class="toc-row ${cur && cur.id === e.id ? 'cur' : ''}" data-act="open-entry" data-entry="${esc(e.id)}">
      <span class="toc-day">${d.getDate()}</span>
      <span class="toc-main"><span class="toc-title">${esc(e.title || firstText(e) || 'Không tiêu đề')}</span>
      <span class="toc-meta">${WD[d.getDay()]}${meta}</span></span>
      ${e.mood ? `<span class="toc-mood">${esc(e.mood)}</span>` : ''}
    </button>`;
  }
  return html;
}

function titlePageHTML(book, list) {
  return `<div class="title-page">
    ${ornament()}
    ${medal(book, 'tp-emb')}
    <h2 class="tp-title">${esc(book.title)}</h2>
    ${book.topic ? `<div class="tp-topic">${esc(book.topic)}</div>` : ''}
    <p class="tp-desc${book.description ? '' : ' muted'}">${esc(book.description || 'Mỗi ngày một trang, thành một cuốn sách của riêng bạn.')}</p>
    <div class="tp-actions">
      <button class="btn primary book-btn" data-act="new-entry">${icon('pen')} Viết trang mới</button>
      ${list.length ? `<button class="btn ghost" data-act="open-entry" data-entry="${esc(list[list.length - 1].id)}">Trang mới nhất ${icon('next')}</button>
      <button class="btn ghost" data-act="open-entry" data-entry="${esc(list[0].id)}">Đọc từ đầu</button>` : ''}
    </div>
    ${ornament('flip')}
  </div>`;
}

const rot = id => ((hash(id) % 5) - 2) * 0.9;

// Trình phát âm thanh: nút phát, dạng sóng (bấm để tua), thời gian
function fakePeaks(seed, n = 44) {
  let h = hash(seed) || 1;
  const out = [];
  for (let k = 0; k < n; k++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h ^= h >>> 13;
    const env = .55 + .45 * Math.sin((k / (n - 1)) * Math.PI);
    out.push(+(.18 + .82 * ((h % 1000) / 1000) * env).toFixed(2));
  }
  return out;
}
function voiceHTML(b, i = null) {
  const peaks = Array.isArray(b.peaks) && b.peaks.length >= 8 ? b.peaks : fakePeaks(b.mediaId || b.id || 'x');
  const bars = peaks.map(p => `<i style="--v:${Math.max(.14, Math.min(1, +p || 0)).toFixed(2)}"></i>`).join('');
  const cap = i != null
    ? `<input class="v-cap" data-bind="caption" data-i="${i}" value="${esc(b.caption)}" placeholder="Tên đoạn ghi âm…">`
    : `<div class="v-cap">${esc(b.caption || 'Đoạn ghi âm')}</div>`;
  return `<div class="voice" data-dur="${+b.duration || 0}">
    <button class="v-play" data-act="v-toggle" aria-label="Phát / tạm dừng">${icon('play', 'i-play')}${icon('pause', 'i-pause')}</button>
    <div class="v-main">${cap}
      <div class="v-wave" data-act="v-seek" role="slider" tabindex="0" aria-label="Vị trí phát" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="v-bars">${bars}</div><div class="v-bars v-on">${bars}</div>
      </div>
    </div>
    <span class="v-time">${fmtDur(b.duration)}</span>
    <audio preload="metadata" data-media="${esc(b.mediaId || '')}"></audio>
  </div>`;
}

function polaroidHTML(b) {
  return `<figure class="polaroid" style="--rot:${rot(b.id)}deg">
    <img data-media="${esc(b.mediaId)}" alt="${esc(b.caption || 'Ảnh')}" data-act="zoom">
    ${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`;
}

function blockReadHTML(b) {
  switch (b.type) {
    case 'text':
      return (b.text || '').trim() ? `<div class="blk blk-text">${esc(b.text)}</div>` : '';
    case 'poem':
      return ((b.text || '').trim() || b.title)
        ? `<div class="blk blk-poem">${sprig()}${b.title ? `<h4>${esc(b.title)}</h4>` : ''}<div class="poem-body">${esc(b.text)}</div>${sprig()}</div>` : '';
    case 'audio':
      return `<div class="blk blk-audio">${voiceHTML(b)}</div>`;
  }
  return '';
}

// Ảnh liền nhau được xếp thành một mảng ảnh hai cột
function bodyReadHTML(blocks) {
  let out = '', run = [];
  const flush = () => {
    if (!run.length) return;
    out += `<div class="blk blk-image${run.length > 1 ? ' gallery' : ''}">${run.map(polaroidHTML).join('')}</div>`;
    run = [];
  };
  for (const b of blocks) {
    if (b.type === 'image') { run.push(b); continue; }
    flush();
    out += blockReadHTML(b);
  }
  flush();
  return out;
}

function entryReadHTML(book, e, list) {
  const i = list.findIndex(x => x.id === e.id);
  const prev = list[i - 1], next = list[i + 1];
  const d = parseD(e.date);
  const body = bodyReadHTML(e.blocks || []);
  return `<article class="entry ${S.turnDir ? 'turn-' + S.turnDir : 'turn-in'}">
    <div class="entry-tools"><button class="btn small ghost" data-act="edit-entry">${icon('pen')} Sửa trang</button></div>
    <header class="entry-head">
      <div class="eh-date">
        <span class="eh-day">${d.getDate()}</span>
        <span class="eh-rest"><span class="eh-wd">${WD[d.getDay()]}</span><span class="eh-my">tháng ${d.getMonth() + 1}, ${d.getFullYear()}</span></span>
        ${e.mood ? `<span class="eh-mood" title="Tâm trạng">${esc(e.mood)}</span>` : ''}
      </div>
      ${e.title ? `<h2 class="entry-title">${esc(e.title)}</h2>` : ''}
    </header>
    <div class="entry-body">${body || '<p class="empty-page">Trang này còn trống — bấm “Sửa trang” để viết.</p>'}</div>
    <footer class="entry-foot">
      <button class="pg-btn" data-act="open-entry" data-dir="prev" data-entry="${esc(prev ? prev.id : '')}" ${prev ? '' : 'disabled'}>${icon('back')}<span>Trang trước</span></button>
      <span class="pg-num">${i + 1} / ${list.length}</span>
      <button class="pg-btn" data-act="open-entry" data-dir="next" data-entry="${esc(next ? next.id : '')}" ${next ? '' : 'disabled'}><span>Trang sau</span>${icon('next')}</button>
    </footer>
  </article>`;
}

function blockEditHTML(b, i, n, e, firstTextIdx) {
  const [ic, label] = KIND[b.type] || ['text', ''];
  const tools = `<div class="blk-tools"><span class="blk-kind">${icon(ic)}${label}</span>
    <button data-act="blk-up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Đưa lên" title="Đưa lên">${icon('up')}</button>
    <button data-act="blk-down" data-i="${i}" ${i === n - 1 ? 'disabled' : ''} aria-label="Đưa xuống" title="Đưa xuống">${icon('down')}</button>
    <button data-act="blk-del" data-i="${i}" aria-label="Xóa khối" title="Xóa khối">${icon('trash')}</button></div>`;
  switch (b.type) {
    case 'text': {
      const ph = S.prompt && S.prompt.entryId === e.id && i === firstTextIdx ? S.prompt.text : 'Hôm nay của bạn thế nào…';
      return `<div class="blk blk-text edit">${tools}<textarea data-bind="text" data-i="${i}" rows="3" placeholder="${esc(ph)}">${esc(b.text)}</textarea></div>`;
    }
    case 'poem':
      return `<div class="blk blk-poem edit">${tools}<input data-bind="title" data-i="${i}" value="${esc(b.title)}" placeholder="Tên bài thơ (không bắt buộc)">
        <textarea data-bind="text" data-i="${i}" rows="4" placeholder="Những vần thơ…">${esc(b.text)}</textarea></div>`;
    case 'image':
      return `<div class="blk blk-image edit">${tools}<figure class="polaroid"><img data-media="${esc(b.mediaId)}" alt="">
        <input data-bind="caption" data-i="${i}" value="${esc(b.caption)}" placeholder="Chú thích ảnh…"></figure></div>`;
    case 'audio':
      return `<div class="blk blk-audio edit">${tools}${voiceHTML(b, i)}</div>`;
  }
  return '';
}

function entryEditHTML(book, e) {
  const blocks = e.blocks || [];
  const fti = blocks.findIndex(b => b.type === 'text');
  return `<article class="entry editing">
    <div class="entry-tools">
      <span class="save-hint" id="save-hint">${icon('check')}<span>Tự động lưu</span></span>
      <button class="icon-btn subtle danger" data-act="del-entry" aria-label="Xóa trang" title="Xóa trang">${icon('trash')}</button>
      <button class="btn small primary book-btn" data-act="done-edit">${icon('check')} Xong</button>
    </div>
    <header class="entry-head">
      <label class="in-date-wrap">${icon('calendar')}<input type="date" class="in-date" data-bind="date" value="${esc(e.date)}" aria-label="Ngày"></label>
      <input class="in-title" data-bind="title" value="${esc(e.title)}" placeholder="Tiêu đề trang nhật ký…" maxlength="120">
      <div class="mood-row" role="group" aria-label="Tâm trạng"><span class="mood-k">Tâm trạng</span>${MOODS.map(m =>
        `<button class="mood-opt ${e.mood === m ? 'on' : ''}" data-act="mood" data-mood="${m}" aria-pressed="${e.mood === m}">${m}</button>`).join('')}</div>
    </header>
    <div class="entry-body">${blocks.map((b, i, a) => blockEditHTML(b, i, a.length, e, fti)).join('')}</div>
    <div class="add-bar" role="toolbar" aria-label="Thêm vào trang">
      <button data-act="add-text">${icon('text')}<span>Đoạn văn</span></button>
      <button data-act="add-poem">${icon('feather')}<span>Bài thơ</span></button>
      <button data-act="add-image">${icon('image')}<span>Ảnh</span></button>
      <button data-act="add-rec">${icon('mic')}<span>Ghi âm</span></button>
      <button data-act="add-audio" title="Chọn tệp âm thanh có sẵn trong máy">${icon('music')}<span>Âm thanh</span></button>
    </div>
  </article>`;
}

// ---------- Cài đặt ----------
function viewSettings() {
  const cid = getClientId();
  const email = localStorage.getItem('nk_email');
  const connected = !!(email && drive.hasToken());
  const pinOn = !!localStorage.getItem('nk_pin');
  const theme = themePref();
  const sec = (ic, title) => `<h2><span class="sec-ic">${icon(ic)}</span>${title}</h2>`;
  return `${topbar({ title: 'Cài đặt', back: true })}
  <main class="settings">
    <section class="card">
      ${sec('sun', 'Giao diện')}
      <div class="seg" role="radiogroup" aria-label="Giao diện">
        ${[['auto', 'auto', 'Tự động'], ['light', 'sun', 'Sáng'], ['dark', 'moon', 'Tối']].map(([v, ic, l]) =>
          `<button role="radio" aria-checked="${theme === v}" class="${theme === v ? 'on' : ''}" data-act="theme" data-val="${v}">${icon(ic)}<span>${l}</span></button>`).join('')}
      </div>
      <p class="hint">“Tự động” đổi theo chế độ sáng / tối của điện thoại hoặc máy tính.</p>
    </section>

    <section class="card">
      ${sec('cloud', 'Google Drive')}
      <p class="muted">Nhật ký luôn được lưu ngay trên máy và dùng được khi không có mạng. Kết nối Google Drive để sao lưu miễn phí và dùng chung giữa iPhone với máy tính.
      Ứng dụng chỉ thấy thư mục <b>“Kệ Nhật Ký”</b> do chính nó tạo, không đọc được tệp khác của bạn.</p>
      <div class="acct">
        <span class="st-dot" data-status="${S.sync.status}"></span>
        <div class="acct-main">
          <div class="acct-name">${email ? esc(email) : 'Chưa kết nối'}${email && !connected ? ' <span class="tag warn">cần đăng nhập lại</span>' : ''}</div>
          <div id="sync-text" class="acct-sub"></div>
          <div class="acct-sub">Lần đồng bộ cuối: <span id="st-last">…</span></div>
        </div>
      </div>
      <div class="btn-row">
        ${connected
          ? `<button class="btn primary" data-act="sync">${icon('refresh')} Đồng bộ ngay</button><button class="btn danger-ghost" data-act="disconnect">${icon('logout')} Ngắt kết nối</button>`
          : `<button class="btn primary" data-act="connect">${icon('cloud')} Kết nối Google Drive</button>`}
      </div>
      <label class="switch"><input type="checkbox" id="st-auto" ${autoSyncOn() ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span>Tự động đồng bộ khi mở ứng dụng và sau khi viết</span></label>
      ${connected ? `<button class="btn ghost small" data-act="download-all">${icon('download')} Tải mọi ảnh & âm thanh về máy để xem khi không có mạng</button>` : ''}
      <details class="adv"${cid ? '' : ' open'}>
        <summary>${icon('next')}Thiết lập Google Client ID</summary>
        <label class="fld"><span>Google OAuth Client ID</span>
          <input id="st-cid" value="${esc(cid)}" placeholder="xxxxxxxx.apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
        <p class="hint">Khai báo địa chỉ này trong Google Cloud (mục “Authorized redirect URIs”):<br>
          <code>${esc(drive.redirectUri())}</code> <button class="link" data-act="copy" data-text="${esc(drive.redirectUri())}">${icon('copy')}Chép</button><br>
          và “Authorized JavaScript origins”: <code>${esc(location.origin)}</code></p>
        <button class="btn ghost small" data-act="save-cid">Lưu Client ID</button>
      </details>
    </section>

    <section class="card">
      ${sec('download', 'Sao lưu bằng tệp')}
      <p class="muted">Xuất toàn bộ nhật ký (kể cả ảnh, âm thanh) ra một tệp để cất giữ, hoặc chuyển sang máy khác mà không cần Google.</p>
      <div class="btn-row">
        <button class="btn ghost" data-act="export">${icon('download')} Xuất tệp sao lưu</button>
        <button class="btn ghost" data-act="import">${icon('upload')} Nhập từ tệp sao lưu</button>
      </div>
    </section>

    <section class="card">
      ${sec('file', 'Xuất PDF')}
      <p class="muted">Biến các cuốn nhật ký thành sách PDF — có bìa, mục lục bấm được, chữ, thơ và ảnh — để đọc trên máy, gửi người thân hoặc mang đi in.
      Tệp được tạo ngay trên máy này, không gửi đi đâu.</p>
      <div class="btn-row">
        <button class="btn ghost" data-act="pdf">${icon('file')} Xuất PDF…</button>
      </div>
    </section>

    <section class="card">
      ${sec('lock', 'Khóa nhật ký')}
      <p class="muted">Hỏi mã PIN mỗi khi mở ứng dụng trên máy này. Mã PIN chỉ lưu trên máy này; dữ liệu trên Drive vẫn nằm trong tài khoản Google của bạn.</p>
      <div class="btn-row">
        <button class="btn ghost" data-act="set-pin">${pinOn ? 'Đổi mã PIN' : 'Đặt mã PIN'}</button>
        ${pinOn ? '<button class="btn danger-ghost" data-act="remove-pin">Bỏ khóa</button>' : ''}
      </div>
    </section>

    <section class="card">
      ${sec('phone', 'Cài lên iPhone / iPad')}
      <ol class="steps">
        <li>Mở trang này bằng <b>Safari</b>.</li>
        <li>Bấm nút <b>Chia sẻ</b> ${icon('share', 'inline')} ở thanh công cụ của Safari.</li>
        <li>Chọn <b>“Thêm vào MH chính”</b> (Add to Home Screen) → <b>Thêm</b>.</li>
        <li>Mở “Kệ Nhật Ký” từ biểu tượng trên màn hình chính — chạy toàn màn hình như ứng dụng thật, không tốn phí.</li>
      </ol>
      <p class="muted">Trên máy tính (Chrome / Edge): bấm biểu tượng “Cài đặt ứng dụng” ở thanh địa chỉ.</p>
    </section>

    <section class="card">
      ${sec('database', 'Dung lượng trên máy')}
      <div id="st-usage" class="muted">Đang tính…</div>
    </section>
    <p class="about">${logoSVG()}<span>Kệ Nhật Ký — miễn phí, dữ liệu là của bạn. · <a href="rieng-tu.html">Quyền riêng tư</a></span></p>
  </main>`;
}

async function fillUsage() {
  const last = await db.getMeta('lastSync');
  const l = $('#st-last'); if (l) l.textContent = fmtAgo(last);
  const media = (await db.getAll('media')).filter(m => !m.deleted);
  const imgs = media.filter(m => m.kind === 'image'), auds = media.filter(m => m.kind === 'audio');
  const total = media.reduce((n, m) => n + (m.size || 0), 0);
  let est = '';
  try {
    const q = await navigator.storage.estimate();
    est = `<br>Trình duyệt đang dùng ${fmtSize(q.usage || 0)} cho ứng dụng này.`;
  } catch { /* */ }
  const u = $('#st-usage');
  if (u) u.innerHTML = `${liveBooks().length} cuốn sách · ${S.entries.filter(e => !e.deleted).length} trang · ${imgs.length} ảnh · ${auds.length} đoạn âm thanh (${fmtSize(total)}).${est}`;
}

// ================= Hộp thoại =================
function modal(html, { onClose, cls = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-bg' + (cls ? ' bg-' + cls.split(' ')[0] : '');
  wrap.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  $('#modal-root').append(wrap);
  let closed = false;
  const close = (silent) => {
    if (closed) return;
    closed = true;
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 200);
    if (!silent && onClose) onClose();
  };
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  wrap._close = close;
  return { el: wrap, close };
}
const modalHead = title => `<div class="modal-head"><h3>${title}</h3><button class="icon-btn subtle" data-close aria-label="Đóng">${icon('x')}</button></div>`;

function confirmDialog(msg, okText = 'Đồng ý', danger = false) {
  return new Promise(res => {
    const m = modal(`<p class="confirm-msg">${msg}</p><div class="modal-actions"><span class="sp"></span>
      <button class="btn ghost" data-close>Hủy</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okText)}</button></div>`,
      { onClose: () => res(false), cls: 'confirm' });
    $('[data-ok]', m.el).onclick = () => { m.close(true); res(true); };
  });
}

let toastTimer;
function toast(msg, ms = 2800) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- Sửa / tạo sách ----------
function openBookEditor(book, topic = '') {
  const isNew = !book;
  const b = book ? { ...book } : {
    id: uid(), title: '', topic, description: '',
    color: COLORS[Math.floor(Math.random() * 12)], icon: 'book', emoji: '📔', style: 'classic', font: 'hand',
    createdAt: Date.now(),
  };
  b.color = safeColor(b.color);
  if (!STYLES.some(([v]) => v === b.style)) b.style = 'classic';
  if (!FONTS.some(([v]) => v === b.font)) b.font = 'hand';
  const emb = emblemOf(b);
  const topics = [...new Set(liveBooks().map(x => (x.topic || '').trim()).filter(Boolean))];
  const m = modal(`
    ${modalHead(isNew ? 'Cuốn nhật ký mới' : 'Tùy chỉnh cuốn sách')}
    <div class="be-top">
      <div class="be-stage"><div class="be-preview" id="be-prev"></div></div>
      <div class="be-fields">
        <label class="fld"><span>Tên cuốn sách</span><input id="be-title" maxlength="60" value="${esc(b.title)}" placeholder="VD: Nhật ký 2026, Con yêu, Thơ…"></label>
        <label class="fld"><span>Ngăn kệ (chủ đề)</span><input id="be-topic" list="be-topics" maxlength="40" value="${esc(b.topic)}" placeholder="VD: Gia đình, Du lịch, Thơ ca…">
          <datalist id="be-topics">${topics.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist></label>
      </div>
    </div>
    <label class="fld"><span>Lời đề tựa <i>(không bắt buộc)</i></span><textarea id="be-desc" rows="2" maxlength="300" placeholder="Vài dòng mở đầu cho cuốn sách…">${esc(b.description)}</textarea></label>
    <div class="fld"><span>Màu bìa</span><div class="color-grid">${COLORS.map(c =>
      `<button type="button" data-color="${c}" class="${c.toLowerCase() === b.color.toLowerCase() ? 'on' : ''}" style="--sw:${c};color:${textColorFor(c)}" aria-label="Màu ${c}">${icon('check')}</button>`).join('')}</div></div>
    <div class="fld"><span>Biểu tượng in trên gáy</span><div class="emb-grid">${EMBLEMS.map(({ key, label }) =>
      `<button type="button" data-emb="${key}" class="${key === emb ? 'on' : ''}" aria-label="${esc(label)}" title="${esc(label)}">${emblemSVG(key)}</button>`).join('')}
      <input id="be-emoji" maxlength="8" placeholder="emoji" value="${emb ? '' : esc(b.emoji)}" aria-label="Hoặc dùng một emoji bất kỳ" title="Hoặc gõ một emoji bất kỳ"></div></div>
    <div class="fld"><span>Kiểu gáy sách</span><div class="chip-row">${STYLES.map(([v, n]) =>
      `<button type="button" data-style="${v}" class="chip ${b.style === v ? 'on' : ''}"><span class="mini-spine ms-${v}"></span>${n}</button>`).join('')}</div></div>
    <div class="fld"><span>Kiểu chữ khi viết</span><div class="chip-row">${FONTS.map(([v, n]) =>
      `<button type="button" data-font="${v}" class="chip font-chip f-${v} ${b.font === v ? 'on' : ''}"><b>Aa</b>${n}</button>`).join('')}</div></div>
    <div class="modal-actions">
      ${isNew ? '' : `<button class="btn danger-ghost" id="be-del">${icon('trash')} Xóa sách</button>`}
      <span class="sp"></span>
      <button class="btn ghost" data-close>Hủy</button>
      <button class="btn primary" id="be-save">${isNew ? 'Đặt lên kệ' : 'Lưu'}</button>
    </div>`, { cls: 'wide editor' });
  const el = m.el, box = $('.modal', el);
  const mark = (sel, on) => $$(sel, el).forEach(x => x.classList.toggle('on', x === on));
  const paint = () => {
    b.title = $('#be-title', el).value;
    $('#be-prev', el).innerHTML = spineHTML({ ...b, title: b.title || 'Tên sách' }, 0, { preview: true });
    box.setAttribute('style', bookVars(b));
  };
  paint();
  $('#be-title', el).addEventListener('input', paint);
  el.addEventListener('click', e => {
    const em = e.target.closest('[data-emb]');
    if (em) { b.icon = em.dataset.emb; b.emoji = EMBLEM_TO_EMOJI[b.icon] || '📔'; $('#be-emoji', el).value = ''; mark('[data-emb]', em); paint(); }
    const co = e.target.closest('[data-color]');
    if (co) { b.color = co.dataset.color; mark('[data-color]', co); paint(); }
    const st = e.target.closest('[data-style]');
    if (st) { b.style = st.dataset.style; mark('[data-style]', st); paint(); }
    const fo = e.target.closest('[data-font]');
    if (fo) { b.font = fo.dataset.font; mark('[data-font]', fo); }
  });
  $('#be-emoji', el).addEventListener('input', e => {
    const v = e.target.value.trim();
    if (v) { b.icon = ''; b.emoji = v; mark('[data-emb]', null); paint(); }
  });
  setTimeout(() => isNew && $('#be-title', el).focus(), 60);
  $('#be-save', el).onclick = async () => {
    b.title = $('#be-title', el).value.trim() || 'Nhật ký không tên';
    b.topic = $('#be-topic', el).value.trim();
    b.description = $('#be-desc', el).value.trim();
    await saveBook(b);
    m.close(true);
    if (isNew) { S.openAnim = b.id; go(bookHash(b.id)); toast('Đã đặt cuốn sách lên kệ'); }
    else render();
  };
  const del = $('#be-del', el);
  if (del) del.onclick = async () => {
    const n = entriesOf(b.id).length;
    if (!await confirmDialog(`Xóa cuốn <b>“${esc(book.title)}”</b> cùng ${n} trang nhật ký bên trong?<br><small>Không thể hoàn tác (trừ khi bạn có tệp sao lưu).</small>`, 'Xóa sách', true)) return;
    for (const e of entriesOf(b.id)) { e.deleted = true; e.blocks = []; await saveEntry(e); }
    book.deleted = true;
    await saveBook(book);
    m.close(true);
    go('#/');
    toast('Đã xóa cuốn sách');
  };
}

// ---------- Ghi âm ----------
function openRecorder() {
  return new Promise(resolve => {
    let rec = null, stream = null, chunks = [], blob = null, t0 = 0, timer = null, actx = null, raf = 0, previewURL = '', dur = 0, peaks = null;
    const cleanup = () => {
      clearInterval(timer); cancelAnimationFrame(raf);
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch { /* */ }
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (actx) actx.close().catch(() => {});
      if (previewURL) URL.revokeObjectURL(previewURL);
    };
    const m = modal(`${modalHead('Ghi âm')}
      <div class="rec">
        <button class="rec-btn" id="rec-btn" aria-label="Bắt đầu / dừng ghi"><span></span></button>
        <div class="rec-time" id="rec-time">0:00</div>
        <div class="rec-status" id="rec-status">Chạm vào nút đỏ để bắt đầu ghi</div>
        <div class="rec-prev" id="rec-prev" hidden></div>
      </div>
      <div class="modal-actions"><span class="sp"></span><button class="btn ghost" data-close>Hủy</button>
        <button class="btn primary" id="rec-use" disabled>${icon('check')} Thêm vào trang</button></div>`,
      { onClose: () => { cleanup(); resolve(null); } });
    const el = m.el, btn = $('#rec-btn', el), timeEl = $('#rec-time', el), st = $('#rec-status', el), pv = $('#rec-prev', el), use = $('#rec-use', el);
    const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); timeEl.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; };
    const showPreview = () => {
      pv.innerHTML = voiceHTML({ id: 'rec-preview', caption: 'Bản ghi vừa rồi', duration: dur, peaks });
      const a = $('audio', pv);
      a.removeAttribute('data-media');
      a.src = previewURL;
      pv.hidden = false;
    };
    btn.onclick = async () => {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { st.textContent = 'Trình duyệt này không hỗ trợ ghi âm. Hãy dùng “Tệp âm thanh”.'; return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        st.textContent = 'Không dùng được micro — hãy cho phép quyền micro cho trang này.';
        return;
      }
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks = [];
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = () => {
        clearInterval(timer); cancelAnimationFrame(raf);
        dur = Math.max(0, Math.round((Date.now() - t0) / 100) / 10);
        stream.getTracks().forEach(t => t.stop());
        if (actx) { actx.close().catch(() => {}); actx = null; }
        blob = new Blob(chunks, { type: (rec.mimeType || type || 'audio/mp4').split(';')[0] });
        if (previewURL) URL.revokeObjectURL(previewURL);
        previewURL = URL.createObjectURL(blob);
        peaks = null;
        showPreview();
        use.disabled = false;
        btn.classList.remove('on'); btn.style.setProperty('--lvl', 0);
        const doneText = () => { st.textContent = `Đã ghi ${fmtDur(dur)} (${fmtSize(blob.size)}). Nghe lại, hoặc chạm nút đỏ để ghi lại.`; };
        doneText();
        const mine = blob;
        analyzeAudio(blob).then(info => {
          if (blob !== mine) return; // đã ghi bản khác
          if (info.peaks) peaks = info.peaks;
          if (info.duration) { dur = info.duration; timeEl.textContent = fmtDur(dur); doneText(); }
          const a = $('audio', pv);
          if (a && a.paused && !a.currentTime) showPreview();
        });
      };
      rec.start(1000);
      t0 = Date.now(); tick(); timer = setInterval(tick, 250);
      btn.classList.add('on'); pv.hidden = true; pv.innerHTML = ''; use.disabled = true;
      st.textContent = 'Đang ghi… chạm lần nữa để dừng';
      try { // vòng sáng theo âm lượng
        actx = new (window.AudioContext || window.webkitAudioContext)();
        const an = actx.createAnalyser(); an.fftSize = 256;
        actx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const loop = () => { an.getByteTimeDomainData(buf); let mx = 0; for (const v of buf) mx = Math.max(mx, Math.abs(v - 128)); btn.style.setProperty('--lvl', (mx / 128).toFixed(2)); raf = requestAnimationFrame(loop); };
        loop();
      } catch { /* không bắt buộc */ }
    };
    use.onclick = () => { const res = { blob, duration: dur, peaks }; m.close(true); cleanup(); resolve(res); };
  });
}

// ---------- Trình phát âm thanh ----------
const voiceDur = (v, a) => (isFinite(a.duration) && a.duration > 0 ? a.duration : (+v.dataset.dur || 0));
function paintVoice(v, a) {
  const dur = voiceDur(v, a), cur = a.currentTime || 0;
  const p = dur ? Math.min(1, cur / dur) : 0;
  v.style.setProperty('--p', p.toFixed(4));
  const t = $('.v-time', v);
  if (t) t.textContent = (cur > .05 || !a.paused) ? (dur ? `${fmtDur(cur)} / ${fmtDur(dur)}` : fmtDur(cur)) : fmtDur(dur);
  const w = $('.v-wave', v);
  if (w) w.setAttribute('aria-valuenow', Math.round(p * 100));
}
// Tệp webm ghi từ Chrome không có độ dài: tua tới cuối để trình duyệt tự tính, rồi quay về đầu
function fixDuration(a) {
  if (a._fixing) return;
  a._fixing = true;
  const chk = () => {
    if (!isFinite(a.duration)) return;
    a.removeEventListener('durationchange', chk);
    a._fixing = false;
    try { a.currentTime = 0; } catch { /* */ }
  };
  a.addEventListener('durationchange', chk);
  try { a.currentTime = 1e101; } catch { a._fixing = false; }
}
function onMedia(e) {
  const a = e.target;
  if (!a || a.tagName !== 'AUDIO') return;
  const v = a.closest('.voice');
  if (!v) return;
  if (e.type === 'play') {
    v.classList.add('playing');
    for (const x of $$('audio')) if (x !== a && !x.paused) x.pause();
  } else if (e.type === 'pause') v.classList.remove('playing');
  else if (e.type === 'ended') { v.classList.remove('playing'); try { a.currentTime = 0; } catch { /* */ } }
  else if (e.type === 'loadedmetadata' && a.duration === Infinity && !(+v.dataset.dur)) fixDuration(a);
  paintVoice(v, a);
}
function voiceAct(el, act, e) {
  const v = el.closest('.voice'), a = v && $('audio', v);
  if (!a) return;
  if (!a.getAttribute('src')) {
    toast(v.classList.contains('missing') ? 'Âm thanh đang nằm trên Google Drive — hãy kết nối Drive để nghe' : 'Đang tải âm thanh…');
    return;
  }
  if (act === 'v-toggle') {
    if (a.paused) a.play().catch(err => { console.warn(err); toast('Máy này không phát được đoạn âm thanh này'); });
    else a.pause();
    return;
  }
  const dur = voiceDur(v, a);
  if (!dur) return;
  const r = el.getBoundingClientRect();
  a.currentTime = Math.max(0, Math.min(.999, (e.clientX - r.left) / r.width)) * dur;
  paintVoice(v, a);
}

// ---------- Ảnh ----------
async function compressImage(file, maxDim = 1600, quality = 0.85) {
  if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) && file.type) return file; // GIF… giữ nguyên
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight;
    const s = Math.min(1, maxDim / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise(res => c.toBlob(res, 'image/jpeg', quality));
    return out && (out.size < file.size || s < 1) ? out : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function pickFiles(accept, multiple = false) {
  return new Promise(resolve => {
    $$('input.picker').forEach(x => x.remove());
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = multiple; inp.className = 'picker'; inp.hidden = true;
    inp.onchange = () => { resolve([...inp.files]); inp.remove(); };
    document.body.append(inp);
    inp.click();
  });
}

function lightbox(src, caption = '') {
  const m = modal(`<img src="${esc(src)}" alt="">${caption ? `<p class="lb-cap">${esc(caption)}</p>` : ''}
    <button class="lb-close" data-close aria-label="Đóng">${icon('x')}</button>`, { cls: 'lightbox' });
  m.el.addEventListener('click', () => m.close());
}

// ---------- Tìm kiếm ----------
function openSearch() {
  const m = modal(`<div class="search-box">${icon('search')}<input class="search-in" type="search" placeholder="Tìm trong tất cả nhật ký…" autocomplete="off" enterkeyhint="search">
    <button class="icon-btn subtle" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="search-res"><p class="sr-hint">Gõ ít nhất 2 chữ — không cần gõ dấu cũng tìm được.</p></div>`, { cls: 'search' });
  const inp = $('.search-in', m.el), res = $('.search-res', m.el);
  setTimeout(() => inp.focus(), 60);
  inp.addEventListener('input', debounce(() => {
    const q = fold(inp.value.trim());
    if (q.length < 2) { res.innerHTML = '<p class="sr-hint">Gõ ít nhất 2 chữ — không cần gõ dấu cũng tìm được.</p>'; return; }
    const out = [];
    for (const e of S.entries) {
      if (e.deleted) continue;
      const book = bookById(e.bookId); if (!book) continue;
      const text = [e.title, ...(e.blocks || []).map(b => [b.title, b.text, b.caption].filter(Boolean).join(' '))].filter(Boolean).join(' · ');
      const idx = fold(text).indexOf(q);
      if (idx < 0) continue;
      const a = Math.max(0, idx - 30), z = Math.min(text.length, idx + q.length + 60);
      const snip = (a ? '…' : '') + esc(text.slice(a, idx)) + '<mark>' + esc(text.slice(idx, idx + q.length)) + '</mark>' + esc(text.slice(idx + q.length, z)) + (z < text.length ? '…' : '');
      out.push({ e, book, snip });
    }
    out.sort((x, y) => (y.e.date || '').localeCompare(x.e.date || ''));
    res.innerHTML = out.slice(0, 60).map(({ e, book, snip }) => `<button class="sr" data-b="${esc(book.id)}" data-e="${esc(e.id)}">
      ${medal(book, 'sr-emb')}
      <span class="sr-txt"><span class="sr-book">${esc(book.title)} · ${fmtShort(e.date)}</span>
      <span class="sr-title">${esc(e.title || 'Không tiêu đề')}</span><span class="sr-snip">${snip}</span></span></button>`).join('')
      || '<p class="sr-hint">Không tìm thấy trang nào.</p>';
  }, 150));
  res.addEventListener('click', e => {
    const b = e.target.closest('.sr');
    if (b) { m.close(true); go(bookHash(b.dataset.b, b.dataset.e)); }
  });
}

// ---------- Khóa PIN ----------
async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const getPin = () => { try { return JSON.parse(localStorage.getItem('nk_pin') || 'null'); } catch { return null; } };
let locked = false;

function showLock() {
  const pin = getPin();
  if (!pin || locked) return Promise.resolve();
  locked = true;
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'lock';
    el.innerHTML = `<div class="lock-box">${logoSVG('lock-logo')}<h2>Kệ <em>Nhật Ký</em></h2><p id="lk-msg">Nhập mã PIN để mở</p>
      <div class="dots" id="lk-dots"></div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<span></span><button data-k="0">0</button><button data-k="back" class="kp-back" aria-label="Xóa">${icon('backspace')}</button></div></div>`;
    document.body.append(el);
    document.body.classList.add('is-locked');
    let val = '';
    const paint = () => { $('#lk-dots', el).innerHTML = Array.from({ length: pin.len }, (_, i) => `<i class="${i < val.length ? 'on' : ''}"></i>`).join(''); };
    paint();
    const press = async k => {
      if (k === 'back') val = val.slice(0, -1);
      else if (val.length < pin.len) val += k;
      paint();
      if (val.length === pin.len) {
        if (await sha256(pin.salt + val) === pin.hash) {
          el.classList.add('out');
          setTimeout(() => el.remove(), 300);
          document.body.classList.remove('is-locked');
          document.removeEventListener('keydown', onKey);
          locked = false;
          resolve();
        } else {
          val = '';
          $('#lk-msg', el).textContent = 'Sai mã PIN, thử lại';
          el.querySelector('.dots').classList.add('shake');
          setTimeout(() => { el.querySelector('.dots').classList.remove('shake'); paint(); }, 400);
        }
      }
    };
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    const onKey = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); };
    document.addEventListener('keydown', onKey);
  });
}

function setPinFlow() {
  const m = modal(`${modalHead('Đặt mã PIN')}
    <label class="fld"><span>Mã PIN mới (4–6 chữ số)</span><input id="pin1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="new-password"></label>
    <label class="fld"><span>Nhập lại mã PIN</span><input id="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="new-password"></label>
    <p class="hint">Nếu quên mã PIN, bạn có thể xóa dữ liệu trang web trong trình duyệt rồi đồng bộ lại từ Google Drive.</p>
    <div class="modal-actions"><span class="sp"></span><button class="btn ghost" data-close>Hủy</button><button class="btn primary" id="pin-ok">${icon('lock')} Lưu</button></div>`);
  setTimeout(() => $('#pin1', m.el).focus(), 60);
  $('#pin-ok', m.el).onclick = async () => {
    const a = $('#pin1', m.el).value, b = $('#pin2', m.el).value;
    if (!/^\d{4,6}$/.test(a)) return toast('Mã PIN phải gồm 4–6 chữ số');
    if (a !== b) return toast('Hai lần nhập không khớp');
    const salt = uid();
    localStorage.setItem('nk_pin', JSON.stringify({ salt, len: a.length, hash: await sha256(salt + a) }));
    m.close(true);
    toast('Đã bật khóa bằng mã PIN');
    render();
  };
}

// ---------- Sao lưu ra tệp ----------
const bufToB64 = buf => new Promise(res => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1] || '');
  r.readAsDataURL(new Blob([buf]));
});

async function exportBackup() {
  toast('Đang chuẩn bị tệp sao lưu…', 10000);
  const [books, entries, media] = await Promise.all([db.getAll('books'), db.getAll('entries'), db.getAll('media')]);
  const parts = [`{"app":"ke-nhat-ky","version":1,"exportedAt":${Date.now()},"books":${JSON.stringify(books)},"entries":${JSON.stringify(entries)},"media":[`];
  let first = true, missing = 0;
  for (const m of media) {
    let data = null;
    if (!m.deleted) {
      const rec = await db.get('blobs', m.id);
      data = rec && rec.data;
      // ảnh / âm thanh chỉ có trên Drive (chưa tải về máy này) thì tải về để đưa vào bản sao lưu
      if (!data && m.driveId && drive.hasToken()) { try { data = await fetchBlob(m); } catch { /* bỏ qua */ } }
      if (!data) missing++;
    }
    const item = { ...m, data: data ? await bufToB64(data) : null };
    parts.push((first ? '' : ',') + JSON.stringify(item));
    first = false;
  }
  parts.push(']}');
  const name = `ke-nhat-ky-sao-luu-${todayStr()}.json`;
  const file = new File(parts, name, { type: 'application/json' });
  if (missing) toast(`Lưu ý: ${missing} ảnh/âm thanh chưa có trên máy này nên không nằm trong tệp sao lưu (hãy kết nối Drive trước).`, 6000);
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: name }); toast('Đã tạo tệp sao lưu'); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  if (!missing) toast(`Đã xuất ${name} (${fmtSize(file.size)})`, 4000);
}

async function importBackup() {
  const [file] = await pickFiles('application/json,.json');
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch { return toast('Tệp không đúng định dạng'); }
  if (!data || data.app !== 'ke-nhat-ky') return toast('Đây không phải tệp sao lưu của Kệ Nhật Ký');
  if (!await confirmDialog(`Nhập ${data.books?.length || 0} cuốn sách, ${data.entries?.length || 0} trang từ tệp sao lưu?<br><small>Dữ liệu hiện có được giữ lại; trang nào có ở cả hai nơi thì giữ bản sửa sau cùng.</small>`, 'Nhập')) return;
  await db.putIfNewer('books', data.books || []);
  await db.putIfNewer('entries', data.entries || []);
  for (const m of data.media || []) {
    const { data: b64, ...meta } = m;
    if (b64 && !(await db.get('blobs', meta.id))) {
      const buf = await (await fetch('data:application/octet-stream;base64,' + b64)).arrayBuffer();
      await db.put('blobs', { id: meta.id, data: buf });
    }
    await db.putIfNewer('media', [meta]);
  }
  await loadState();
  changed();
  render();
  toast('Đã nhập dữ liệu từ tệp sao lưu');
}

async function downloadAllMedia() {
  const media = (await db.getAll('media')).filter(m => !m.deleted && m.driveId);
  let n = 0;
  for (const m of media) {
    if (await db.get('blobs', m.id)) continue;
    try { await fetchBlob(m); n++; toast(`Đang tải về… ${n}`); } catch (e) { if (e.name === 'AuthError') { setSync('auth'); return toast('Cần đăng nhập lại Google'); } }
  }
  toast(n ? `Đã tải ${n} tệp về máy` : 'Tất cả ảnh & âm thanh đã có sẵn trên máy');
  fillUsage();
}

// ---------- Xuất PDF ----------
// Mỗi cuốn nhật ký thành một cuốn sách PDF (bìa, mục lục, chữ, thơ, ảnh). Tạo ngay trên máy, không gửi dữ liệu đi đâu.
const PDF_PREF = 'nk_pdf';
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function pdfPrefs() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PDF_PREF) || 'null'); } catch { /* */ }
  p = p || {};
  return { size: p.size === 'a4' ? 'a4' : 'a5', newPage: p.newPage !== false, print: !!p.print, small: !!p.small };
}
function shelfOrder() { // đúng thứ tự trên kệ: theo ngăn, trong ngăn theo ngày tạo
  const t = b => (b.topic || '').trim() || UNCAT;
  return liveBooks().sort((a, b) => (t(a) === UNCAT) - (t(b) === UNCAT) || t(a).localeCompare(t(b), 'vi') || (a.createdAt || 0) - (b.createdAt || 0));
}
function pdfBookModel(b) {
  const c = safeColor(b.color), emb = emblemOf(b);
  return {
    id: b.id, title: b.title, topic: (b.topic || '').trim(), description: b.description || '',
    font: FONTS.some(([v]) => v === b.font) ? b.font : 'hand',
    color: c, tc: textColorFor(c), foil: foilFor(c), accent: accentOn(c, '#fdfaf4'),
    emblem: emb || (b.emoji ? '' : 'book'), emoji: emb ? '' : (b.emoji || ''),
    entries: entriesOf(b.id),
  };
}
async function mediaForPdf(id) {
  const meta = await db.get('media', id);
  if (!meta || meta.deleted) return null;
  const rec = await db.get('blobs', id);
  let data = rec && rec.data;
  if (!data && meta.driveId && drive.hasToken()) { // ảnh chỉ có trên Drive: tải về
    try { data = await fetchBlob(meta); } catch (e) { console.warn('Không tải được ảnh từ Drive', e); }
  }
  return data ? { mime: meta.mime, data } : null;
}
function pdfName(books) {
  const safe = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return books.length === 1 ? `${safe(books[0].title) || 'Nhật ký'}.pdf` : `Kệ Nhật Ký – ${books.length} cuốn (${todayStr()}).pdf`;
}

function openPdfDialog(onlyId = null) {
  const books = shelfOrder(), ios = isIOS(), pref = pdfPrefs();
  const counts = new Map();
  for (const e of S.entries) if (!e.deleted) counts.set(e.bookId, (counts.get(e.bookId) || 0) + 1);
  const anyPages = books.some(b => counts.get(b.id));
  const picked = b => (onlyId ? b.id === onlyId : (counts.get(b.id) || !anyPages));
  const ctl = { aborted: false }; // đóng hộp thoại = hủy
  let url = '', file = null, size = pref.size;
  const sw = (id, on, text) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span>${text}</span></label>`;
  const m = modal(`
    ${modalHead('Xuất PDF')}
    <div class="pdf-setup">
      <p class="pdf-intro muted">Mỗi cuốn nhật ký thành một cuốn sách PDF — có bìa, mục lục, chữ, thơ và ảnh — để đọc trên máy, gửi người thân hay mang đi in.</p>
      <div class="pdf-sec-h"><span>Chọn sách</span>${books.length > 1 ? '<button type="button" class="link" id="pdf-all"></button>' : ''}</div>
      ${books.length ? `<div class="pdf-books">${books.map(b => {
        const n = counts.get(b.id) || 0, topic = (b.topic || '').trim();
        return `<label class="pdf-book"><input type="checkbox" value="${esc(b.id)}" ${picked(b) ? 'checked' : ''}>
          <span class="pdf-check" aria-hidden="true">${icon('check')}</span>${medal(b, 'pdf-emb')}
          <span class="pdf-bt"><b>${esc(b.title)}</b><small>${n ? `${n} trang` : 'Còn trống'}${topic ? ` · ${esc(topic)}` : ''}</small></span></label>`;
      }).join('')}</div>` : '<p class="muted">Chưa có cuốn sách nào trên kệ.</p>'}
      <div class="pdf-sec-h"><span>Khổ giấy</span></div>
      <div class="seg two" role="radiogroup" aria-label="Khổ giấy">${[['a5', 'A5', 'như cuốn sổ'], ['a4', 'A4', 'giấy in thường']].map(([v, l, s]) =>
        `<button type="button" role="radio" aria-checked="${size === v}" class="${size === v ? 'on' : ''}" data-size="${v}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
      ${sw('pdf-np', pref.newPage, 'Mỗi ngày bắt đầu một trang mới')}
      ${sw('pdf-print', pref.print, 'Bản để in ở nhà — nền trắng, bìa không tô màu')}
      ${sw('pdf-small', pref.small, 'Nén ảnh cho tệp nhẹ (dễ gửi qua Zalo, email)')}
    </div>
    <div class="pdf-run" hidden><div class="pdf-msg" role="status" aria-live="polite"></div><div class="pdf-bar"><i></i></div></div>
    <div class="pdf-done" hidden>
      <div class="pdf-file"><span class="sec-ic">${icon('file')}</span><div><b id="pdf-name"></b><small id="pdf-info"></small></div></div>
      <p class="hint" id="pdf-warn" hidden></p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn ghost" id="pdf-back" hidden>${icon('back')} Chỉnh lại</button>
      <span class="sp"></span>
      <button type="button" class="btn ghost" id="pdf-close" data-close>Đóng</button>
      <button type="button" class="btn ghost" id="pdf-open" hidden>Mở xem</button>
      <button type="button" class="btn primary" id="pdf-go">${icon('file')} Tạo PDF</button>
      <button type="button" class="btn primary" id="pdf-save" hidden></button>
    </div>`, {
    cls: 'pdf',
    onClose: () => { ctl.aborted = true; if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); },
  });
  const el = m.el, q = s => $(s, el);
  const show = (sel, on) => { const x = q(sel); if (x) x.hidden = !on; };
  const state = st => {
    show('.pdf-setup', st === 'setup');
    show('.pdf-run', st === 'run' || st === 'error');
    show('.pdf-bar', st === 'run');
    show('.pdf-done', st === 'done');
    show('#pdf-go', st === 'setup');
    show('#pdf-back', st === 'done' || st === 'error');
    show('#pdf-save', st === 'done');
    show('#pdf-open', st === 'done' && !ios);
    q('#pdf-close').textContent = st === 'run' ? 'Hủy' : 'Đóng';
  };

  const boxes = $$('.pdf-books input', el);
  const syncPick = () => {
    const n = boxes.filter(b => b.checked).length;
    if (q('#pdf-all')) q('#pdf-all').textContent = n === boxes.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
    q('#pdf-go').disabled = !n;
  };
  boxes.forEach(b => b.addEventListener('change', syncPick));
  if (q('#pdf-all')) q('#pdf-all').onclick = () => { const on = boxes.some(b => !b.checked); boxes.forEach(b => { b.checked = on; }); syncPick(); };
  syncPick();
  $$('[data-size]', el).forEach(btn => btn.addEventListener('click', () => {
    size = btn.dataset.size;
    $$('[data-size]', el).forEach(x => { const on = x === btn; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  }));

  const download = () => {
    const a = document.createElement('a');
    a.href = url; a.download = file.name;
    document.body.append(a); a.click(); a.remove();
  };
  q('#pdf-save').onclick = async () => {
    if (!file) return;
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: file.name.replace(/\.pdf$/i, '') }); }
      catch (e) { if (e.name !== 'AbortError') toast('Không chia sẻ được: ' + e.message); }
      return;
    }
    download();
  };
  q('#pdf-open').onclick = () => { if (url) window.open(url, '_blank'); };
  q('#pdf-back').onclick = () => state('setup');

  q('#pdf-go').onclick = async () => {
    const ids = boxes.filter(b => b.checked).map(b => b.value);
    if (!ids.length) return;
    const opts = { size, newPage: q('#pdf-np').checked, print: q('#pdf-print').checked, small: q('#pdf-small').checked };
    localStorage.setItem(PDF_PREF, JSON.stringify(opts));
    const msg = q('.pdf-msg'), bar = q('.pdf-bar i');
    const progress = (f, t) => { bar.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; if (t) msg.textContent = t; };
    msg.classList.remove('err');
    progress(0, 'Đang chuẩn bị…');
    state('run');
    try {
      await flushSave();
      const { buildBooksPDF } = await import('./sach-pdf.js');
      const chosen = books.filter(b => ids.includes(b.id));
      const res = await buildBooksPDF(chosen.map(pdfBookModel), { ...opts, today: new Date(), loadMedia: mediaForPdf, progress, signal: ctl });
      if (ctl.aborted) return;
      const name = pdfName(chosen);
      file = new File([res.blob], name, { type: 'application/pdf' });
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      q('#pdf-name').textContent = name;
      q('#pdf-info').textContent = `${res.pages} trang · ${fmtSize(file.size)}`;
      const warn = [];
      if (res.missing) warn.push(`${res.missing} ảnh chưa có trên máy này nên để khung trống — hãy kết nối Google Drive ở Cài đặt rồi tạo lại.`);
      if (res.broken) warn.push(`${res.broken} ảnh không đọc được nên để khung trống.`);
      q('#pdf-warn').textContent = warn.join(' ');
      show('#pdf-warn', warn.length > 0);
      q('#pdf-save').innerHTML = ios ? `${icon('share')} Lưu / Chia sẻ` : `${icon('download')} Tải về`;
      state('done');
      if (!ios) download(); // máy tính: tải về luôn
    } catch (err) {
      if (ctl.aborted || err.name === 'AbortError') return;
      console.error(err);
      msg.textContent = 'Chưa tạo được PDF: ' + (err.message || err);
      msg.classList.add('err');
      state('error');
    }
  };
}

// ================= Sửa trang =================
let editDirty = false, saveTimer = null;
function setSaveHint(t, busy = false) {
  const h = $('#save-hint');
  if (!h) return;
  h.classList.toggle('busy', busy);
  h.lastElementChild.textContent = t;
}
function queueSave() {
  editDirty = true;
  setSaveHint('Đang viết…', true);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 700);
}
async function flushSave() {
  clearTimeout(saveTimer);
  if (!editDirty || !S.editEntry) return;
  editDirty = false;
  await saveEntry(S.editEntry);
  setSaveHint('Đã lưu');
}

async function structural(fn) {
  await flushSave();
  fn(S.editEntry);
  await saveEntry(S.editEntry);
  render();
}

function scrollToLastBlock() {
  const blks = $$('.entry-body .blk');
  const last = blks[blks.length - 1];
  if (last) {
    last.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const f = last.querySelector('textarea, input');
    if (f) setTimeout(() => f.focus({ preventScroll: true }), 300);
  }
}

async function newEntry(book, prompt = '') {
  const en = { id: uid(), bookId: book.id, title: '', date: todayStr(), mood: '', blocks: [{ id: uid(), type: 'text', text: '' }], createdAt: Date.now() };
  await saveEntry(en);
  S.editEntry = en;
  S.prompt = prompt ? { entryId: en.id, text: prompt } : null;
  go(bookHash(book.id, en.id));
  setTimeout(() => (prompt ? $('.blk-text textarea') : $('.in-title'))?.focus(), 80);
}

// ================= Xử lý thao tác =================
async function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (act === 'v-toggle' || act === 'v-seek') return voiceAct(el, act, e); // trình phát dùng được cả trong hộp thoại
  if (!app().contains(el)) return;
  const r = parseRoute();
  const book = r.bookId ? bookById(r.bookId) : null;
  switch (act) {
    case 'go': go(el.dataset.href); break;
    case 'back':
      if (r.view === 'book' && r.entryId && isNarrow()) go(bookHash(r.bookId));
      else go('#/');
      break;
    case 'open-book': {
      el.classList.add('pull');
      S.openAnim = el.dataset.id;
      setTimeout(() => go(bookHash(el.dataset.id)), 260);
      break;
    }
    case 'new-book': openBookEditor(null, el.dataset.topic || ''); break;
    case 'edit-book': if (book) openBookEditor(book); break;
    case 'new-entry': if (book) await newEntry(book); break;
    case 'prompt-write': {
      const b = bookById(el.dataset.id);
      if (b) await newEntry(b, todayPrompt());
      break;
    }
    case 'open-entry':
      if (!el.dataset.entry) break;
      S.turnDir = el.dataset.dir || null;
      go(bookHash(r.bookId, el.dataset.entry));
      break;
    case 'edit-entry': {
      const en = S.entries.find(x => x.id === r.entryId);
      if (!en) break;
      en.blocks = en.blocks || [];
      S.editEntry = en;
      render();
      break;
    }
    case 'done-edit':
      await flushSave();
      S.editEntry = null;
      S.prompt = null;
      render();
      break;
    case 'del-entry': {
      const en = S.editEntry;
      if (!en || !await confirmDialog('Xóa trang nhật ký này?<br><small>Không thể hoàn tác.</small>', 'Xóa trang', true)) break;
      clearTimeout(saveTimer); editDirty = false;
      en.deleted = true; en.blocks = [];
      await saveEntry(en);
      S.editEntry = null;
      go(bookHash(r.bookId));
      toast('Đã xóa trang');
      break;
    }
    case 'mood': {
      const en = S.editEntry; if (!en) break;
      en.mood = en.mood === el.dataset.mood ? '' : el.dataset.mood;
      $$('.mood-opt').forEach(b => { const on = b.dataset.mood === en.mood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      queueSave();
      break;
    }
    case 'add-text': await structural(en => en.blocks.push({ id: uid(), type: 'text', text: '' })); scrollToLastBlock(); break;
    case 'add-poem': await structural(en => en.blocks.push({ id: uid(), type: 'poem', title: '', text: '' })); scrollToLastBlock(); break;
    case 'add-image': {
      const files = await pickFiles('image/*', true);
      if (!files.length || !S.editEntry) break;
      toast(`Đang thêm ${files.length} ảnh…`);
      const blocks = [];
      for (const f of files) {
        const m = await addMedia(await compressImage(f), 'image', f.name);
        blocks.push({ id: uid(), type: 'image', mediaId: m.id, caption: '' });
      }
      await structural(en => en.blocks.push(...blocks));
      scrollToLastBlock();
      toast(`Đã thêm ${files.length} ảnh`);
      break;
    }
    case 'add-rec': {
      const res = await openRecorder();
      if (!res || !res.blob || !S.editEntry) break;
      const m = await addMedia(res.blob, 'audio', 'ghi-am');
      const d = new Date();
      const blk = { id: uid(), type: 'audio', mediaId: m.id, caption: `Ghi âm lúc ${pad(d.getHours())}:${pad(d.getMinutes())}`, duration: res.duration || 0 };
      if (res.peaks) blk.peaks = res.peaks;
      await structural(en => en.blocks.push(blk));
      scrollToLastBlock();
      break;
    }
    case 'add-audio': {
      const files = await pickFiles('audio/*', true);
      if (!files.length || !S.editEntry) break;
      const blocks = [];
      for (const f of files) {
        if (f.size > 40 * 1048576) { toast(`“${f.name}” lớn quá 40 MB, bỏ qua`); continue; }
        const info = await analyzeAudio(f);
        const m = await addMedia(f, 'audio', f.name);
        const blk = { id: uid(), type: 'audio', mediaId: m.id, caption: f.name.replace(/\.[^.]+$/, ''), duration: info.duration || 0 };
        if (info.peaks) blk.peaks = info.peaks;
        blocks.push(blk);
      }
      if (blocks.length) { await structural(en => en.blocks.push(...blocks)); scrollToLastBlock(); }
      break;
    }
    case 'blk-up': case 'blk-down': {
      const i = +el.dataset.i, j = act === 'blk-up' ? i - 1 : i + 1;
      await structural(en => { if (en.blocks[j]) [en.blocks[i], en.blocks[j]] = [en.blocks[j], en.blocks[i]]; });
      break;
    }
    case 'blk-del': {
      const i = +el.dataset.i, b = S.editEntry && S.editEntry.blocks[i];
      if (!b) break;
      const empty = (b.type === 'text' || b.type === 'poem') && !(b.text || '').trim() && !b.title;
      if (!empty && !await confirmDialog(`Xóa khối “${(KIND[b.type] || [, ''])[1]}” này?`, 'Xóa', true)) break;
      await structural(en => en.blocks.splice(i, 1));
      break;
    }
    case 'zoom':
      if (el.src) lightbox(el.src, el.closest('figure')?.querySelector('figcaption')?.textContent || '');
      break;
    case 'search': openSearch(); break;
    case 'sync': runSync({ interactive: true }); break;
    case 'theme':
      localStorage.setItem('nk_theme', el.dataset.val);
      applyTheme();
      render();
      break;
    case 'copy':
      try { await navigator.clipboard.writeText(el.dataset.text); toast('Đã chép'); } catch { toast('Không chép được, hãy chọn và chép tay'); }
      break;
    case 'save-cid': {
      const v = $('#st-cid').value.trim();
      if (v && !/\.apps\.googleusercontent\.com$/.test(v)) { toast('Client ID thường kết thúc bằng .apps.googleusercontent.com'); break; }
      localStorage.setItem('nk_client_id', v);
      toast(v ? 'Đã lưu Client ID' : 'Đã xóa Client ID');
      render();
      break;
    }
    case 'connect': {
      const v = $('#st-cid').value.trim();
      if (v) localStorage.setItem('nk_client_id', v);
      if (!getClientId()) {
        toast('Hãy dán Google OAuth Client ID trước (xem HUONG_DAN.md)');
        const d = $('details.adv'); if (d) d.open = true;
        $('#st-cid').focus();
        break;
      }
      await startSignIn();
      break;
    }
    case 'disconnect':
      if (!await confirmDialog('Ngắt kết nối Google Drive trên máy này?<br><small>Nhật ký trên máy và trên Drive vẫn được giữ nguyên.</small>', 'Ngắt kết nối')) break;
      await drive.signOut();
      localStorage.removeItem('nk_email');
      setSync('off');
      render();
      break;
    case 'download-all': downloadAllMedia(); break;
    case 'export': exportBackup().catch(err => toast('Lỗi xuất tệp: ' + err.message)); break;
    case 'import': importBackup().catch(err => toast('Lỗi nhập tệp: ' + err.message)); break;
    case 'pdf': openPdfDialog(); break;
    case 'pdf-book': if (book) openPdfDialog(book.id); break;
    case 'set-pin': setPinFlow(); break;
    case 'remove-pin':
      if (await confirmDialog('Bỏ khóa mã PIN trên máy này?', 'Bỏ khóa')) { localStorage.removeItem('nk_pin'); render(); toast('Đã bỏ khóa'); }
      break;
  }
}

function onInput(e) {
  const t = e.target;
  if (t.tagName === 'TEXTAREA') autosize(t);
  const bind = t.dataset.bind;
  if (!bind || !S.editEntry || !app().contains(t)) return;
  const en = S.editEntry;
  if (t.dataset.i != null) { const b = en.blocks[+t.dataset.i]; if (b) b[bind] = t.value; }
  else en[bind] = bind === 'date' ? (t.value || todayStr()) : t.value;
  queueSave();
}

function onChange(e) {
  if (e.target.id === 'st-auto') {
    localStorage.setItem('nk_autosync', e.target.checked ? '1' : '0');
    toast(e.target.checked ? 'Đã bật tự động đồng bộ' : 'Đã tắt tự động đồng bộ');
  }
}

// Vuốt trái / phải để lật trang (khi đang đọc)
let touch = null;
function onTouchStart(e) {
  if (S.editEntry || !e.target.closest('.page-right') || e.target.closest('.v-wave') || e.touches.length !== 1) { touch = null; return; }
  touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}
function onTouchEnd(e) {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
  const ok = Math.abs(dx) > 70 && Math.abs(dy) < 50 && Date.now() - touch.t < 600;
  touch = null;
  if (!ok) return;
  const btn = $(`.pg-btn[data-dir="${dx < 0 ? 'next' : 'prev'}"]`);
  if (btn && !btn.disabled) btn.click();
}

function onKey(e) {
  if (e.key === 'Escape') {
    const top = [...$$('.modal-bg')].pop();
    if (top && top._close) { top._close(); return; }
  }
  const ae = document.activeElement;
  if (ae && ae.classList && ae.classList.contains('v-wave') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const v = ae.closest('.voice'), a = $('audio', v), dur = voiceDur(v, a);
    if (dur && a.getAttribute('src')) { a.currentTime = Math.max(0, Math.min(dur - .05, a.currentTime + (e.key === 'ArrowRight' ? 5 : -5))); paintVoice(v, a); }
    e.preventDefault();
    return;
  }
  if (S.editEntry || $('.modal-bg') || /INPUT|TEXTAREA|SELECT/.test(ae?.tagName || '')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const btn = $(`.pg-btn[data-dir="${e.key === 'ArrowRight' ? 'next' : 'prev'}"]`);
    if (btn && !btn.disabled) btn.click();
  }
}

// ================= Dữ liệu mẫu =================
async function seedIfEmpty() {
  if (await db.getMeta('seeded')) return;
  await db.setMeta('seeded', true);
  if ((await db.getAll('books')).length) return;
  // updatedAt = 1 để mọi bản sửa thật (kể cả từ máy khác qua Drive) luôn được ưu tiên hơn bản mẫu này
  await db.put('books', {
    id: 'welcome-book', title: 'Cuốn sổ đầu tiên', topic: 'Của tôi', color: '#7d2a2a', icon: 'flower', emoji: '🌸',
    style: 'classic', font: 'hand', description: 'Nơi bắt đầu những trang viết.', createdAt: 1, updatedAt: 1,
  });
  await db.put('entries', {
    id: 'welcome-entry', bookId: 'welcome-book', title: 'Chào mừng đến với Kệ Nhật Ký', date: todayStr(), mood: '🥰', createdAt: 1, updatedAt: 1,
    blocks: [
      { id: 'w1', type: 'text', text: 'Mỗi cuốn sách trên kệ là một tập nhật ký riêng — cho gia đình, cho những chuyến đi, cho những bài thơ…\n\nBấm “Sửa trang” ở góc trên để viết, thêm ảnh, chép thơ hay ghi âm giọng nói. Mọi thứ tự lưu ngay trên máy; vào Cài đặt (nút có hai thanh trượt ở góc trên màn hình kệ sách) để đồng bộ miễn phí lên Google Drive của bạn.' },
      { id: 'w2', type: 'poem', title: 'Trang đầu', text: 'Mở ra trang giấy tinh khôi\nGửi vào đây những bồi hồi hôm nay\nMai sau lật lại từng ngày\nThấy lòng ấm lại như tay mẹ hiền' },
    ],
  });
}

// ================= Khởi động =================
async function init() {
  applyTheme();
  if (darkMQ) {
    const f = () => { if (themePref() === 'auto') applyTheme(); };
    if (darkMQ.addEventListener) darkMQ.addEventListener('change', f); else if (darkMQ.addListener) darkMQ.addListener(f);
  }
  const redirect = drive.handleRedirect();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* */ }
  await seedIfEmpty();
  await loadState();
  await showLock();

  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKey);
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  for (const t of ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'durationchange', 'seeked']) document.addEventListener(t, onMedia, true);
  window.addEventListener('hashchange', onRoute);

  // Ẩn nội dung khi chuyển ứng dụng; khóa lại nếu rời đi quá 1 phút
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      if (getPin()) document.body.classList.add('privacy');
      await flushSave();
      if (autoSyncOn() && drive.hasToken() && await db.getMeta('dirty')) runSync();
    } else {
      document.body.classList.remove('privacy');
      if (getPin() && Date.now() - hiddenAt > 60000) await showLock();
    }
  });

  const email = localStorage.getItem('nk_email');
  S.sync.status = !getClientId() || !email ? 'off' : drive.hasToken() ? 'idle' : 'auth';
  render();

  if (redirect && redirect.ok) {
    try {
      const a = await drive.about();
      localStorage.setItem('nk_email', a.user.emailAddress || '');
      toast('Đã kết nối Google Drive');
    } catch (e) { console.warn(e); }
    runSync({ interactive: true });
  } else if (redirect && redirect.error) {
    const why = { access_denied: 'bạn đã từ chối cấp quyền', scope_denied: 'chưa tích quyền truy cập Google Drive', state_mismatch: 'phiên đăng nhập không khớp, hãy thử lại' }[redirect.error] || redirect.error;
    toast('Chưa kết nối được Google Drive: ' + why, 6000);
    setSync(email ? 'auth' : 'off');
  } else if (autoSyncOn() && getClientId() && drive.hasToken()) {
    runSync();
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker:', err));
  }
}

init().catch(err => {
  console.error(err);
  app().innerHTML = `<div class="fatal"><h2>Không mở được Kệ Nhật Ký</h2><p>${esc(err.message || err)}</p><p>Nếu đang dùng chế độ duyệt riêng tư, hãy mở ở cửa sổ thường.</p></div>`;
});
