// sach-pdf.js — dàn các cuốn nhật ký thành một tệp PDF như cuốn sách thật:
// bìa, trang lót, mục lục (bấm được), rồi từng trang nhật ký với chữ, thơ, ảnh polaroid và âm thanh.
// Chữ nằm trong bộ phông được nhúng thật (chọn, tìm, chép được); emoji và chữ ngoài bộ phông (chữ Hán, chữ Nhật…)
// được trình duyệt vẽ thành ảnh nhỏ nên vẫn hiện đúng.
import { PDFDoc, TTFont } from './pdf.js';
import { emblemPaths } from './icons.js';

// ---------- Phông chữ (tệp gốc của Google Fonts, giấy phép SIL OFL — xem thư mục fonts/) ----------
const FONT_FILES = {
  hand: 'PatrickHand-Regular', serif: 'Lora-Regular', serifIt: 'Lora-Italic',
  sans: 'BeVietnamPro-Regular', sansB: 'BeVietnamPro-SemiBold',
  disp: 'PlayfairDisplay-SemiBold', dispIt: 'PlayfairDisplay-SemiBoldItalic',
};
const CSS_FONT = { // để trình duyệt vẽ những chữ phông nhúng không có
  hand: ['', "'Patrick Hand', 'Segoe Print', cursive"], serif: ['', 'Lora, Georgia, serif'], serifIt: ['italic ', 'Lora, Georgia, serif'],
  sans: ['', "'Be Vietnam Pro', system-ui, sans-serif"], sansB: ['600 ', "'Be Vietnam Pro', system-ui, sans-serif"],
  disp: ['600 ', "'Playfair Display', Georgia, serif"], dispIt: ['italic 600 ', "'Playfair Display', Georgia, serif"],
};
const EMOJI_FONT = "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'";
const fontCache = new Map();

async function loadFonts() {
  const F = {};
  await Promise.all(Object.entries(FONT_FILES).map(async ([key, name]) => {
    let buf = fontCache.get(name);
    if (!buf) {
      let r = null;
      try { r = await fetch(new URL(`../fonts/${name}.ttf`, import.meta.url)); } catch { /* mất mạng */ }
      if (!r || !r.ok) throw new Error('cần kết nối mạng một lần để tải phông chữ (khoảng 1 MB). Hãy kết nối rồi thử lại.');
      buf = await r.arrayBuffer();
      fontCache.set(name, buf);
    }
    F[key] = new TTFont(buf, name);
  }));
  return F;
}

// ---------- Khổ giấy, màu ----------
const SIZES = {
  a5: { W: 419.53, H: 595.28, mt: 50, mb: 54, ml: 44, mr: 44, k: 1 },
  a4: { W: 595.28, H: 841.89, mt: 70, mb: 72, ml: 68, mr: 68, k: 1.15 },
};
const INK = '#2e2720', SOFT = '#6c5f50', FAINT = '#968876', CAP_INK = '#4a4036';
const TAPES = [['#e2c87d', -3, .72], ['#96bec8', 4, .7], ['#d7a0a0', -5, .68]]; // băng dính dán ảnh: màu, góc, độ trong

const hexRGB = h => {
  h = String(h || '').replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---------- Ngày tháng và các tiện ích giống app.js ----------
const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const parseD = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, (m || 1) - 1, d || 1) : new Date(); };
const fmtShort = d => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
const monthLabel = s => { const d = parseD(s); return `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`; };
const pad2 = n => String(n).padStart(2, '0');
const fmtDur = sec => { const s = Math.round(+sec || 0); return s > 0 ? `${Math.floor(s / 60)}:${pad2(s % 60)}` : ''; };
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rot = id => ((hash(id) % 5) - 2) * 0.9; // ảnh hơi nghiêng như dán tay — cùng góc với trong ứng dụng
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
const pause = () => new Promise(r => setTimeout(r, 0));
const upper = s => String(s).toLocaleUpperCase('vi');
const clean = s => String(s || '').normalize('NFC').replace(/\r\n?/g, '\n');

function firstText(e) {
  for (const b of e.blocks || []) if ((b.type === 'text' || b.type === 'poem') && (b.text || '').trim()) return b.text.trim().split('\n')[0].slice(0, 60);
  return '';
}
const entryTitle = e => clean(e.title).trim() || clean(firstText(e)) || 'Không tiêu đề';
const hasContent = e => clean(e.title).trim() || e.mood
  || (e.blocks || []).some(b => b.type === 'image' || b.type === 'audio' || (b.text || '').trim() || (b.title || '').trim());

// ---------- Tách chữ ----------
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null;
const graphemes = s => SEG ? Array.from(SEG.segment(s), x => x.segment) : Array.from(s);
const re = (src, fallback) => { try { return new RegExp(src, 'u'); } catch { return fallback; } };
const EMOJI_RE = re('\\p{Extended_Pictographic}|\\p{Regional_Indicator}|\\u20E3|\\uFE0F', /[←-⯿\uD83C-\uDBFF️⃣]/);
const LETTER_RE = re('^[\\p{L}\\p{N}]$', /^[A-Za-z0-9À-ɏḀ-ỿ]$/);
const SKIP_RE = /^[​-‍⁠﻿︀-️\r\n]$/;

// Kiểu chữ: f = phông, size (pt), lh = cao một dòng (pt), cs = giãn chữ (pt)
const sty = (X, f, size, color, lh = 1.3, cs = 0) => { const s = size * X.k; return { f, size: s, color, lh: s * lh, cs: cs * s }; };

// Chữ không có trong phông nhúng (emoji, chữ Hán…): đo bằng canvas, vẽ thành ảnh khi cần
function glyphImage(X, g, st) {
  const emoji = EMOJI_RE.test(g);
  const key = emoji ? `e|${g}|${st.size}` : `t|${g}|${st.f}|${st.size}|${st.color}`;
  let t = X.timg.get(key);
  if (t) return t;
  const [style, family] = CSS_FONT[st.f] || CSS_FONT.sans;
  const S = 4, px = Math.max(8, Math.round(st.size * S));
  const font = emoji ? `${px}px ${EMOJI_FONT}, ${family}` : `${style}${px}px ${family}`;
  const ctx = canvas2d(X);
  ctx.font = font;
  const raw = ctx.measureText(g).width / S;
  t = { g, font, px, S, raw, adv: raw + st.cs, color: st.color, img: undefined };
  X.timg.set(key, t);
  return t;
}
function canvas2d(X) {
  if (!X.canvas) X.canvas = document.createElement('canvas');
  return X.canvas.getContext('2d', { willReadFrequently: true });
}
function drawGlyphImage(X, p, t, x, y) {
  if (t.img === undefined) {
    const { px, S } = t, pad = Math.ceil(px * .2), asc = Math.ceil(px * 1.15), desc = Math.ceil(px * .42);
    const W = Math.max(1, Math.ceil(t.raw * S) + 2 * pad), H = asc + desc;
    X.canvas.width = W; X.canvas.height = H;
    const ctx = canvas2d(X);
    ctx.clearRect(0, 0, W, H);
    ctx.font = t.font; ctx.fillStyle = t.color; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t.g, pad, asc);
    const px4 = ctx.getImageData(0, 0, W, H).data;
    let any = false;
    for (let i = 3; i < px4.length; i += 4) if (px4[i]) { any = true; break; }
    t.img = any ? X.doc.rgba(px4, W, H) : null;
    t.box = { dx: pad / S, dy: asc / S, w: W / S, h: H / S };
  }
  if (t.img) p.image(t.img, x - t.box.dx, y - t.box.dy, t.box.w, t.box.h);
}

// Chuỗi → các "từ" và khoảng trắng (để xuống dòng). Mỗi chữ: phông chính → phông dự phòng → ảnh.
function tokenize(X, text, st) {
  const F = X.F[st.f], FB = X.F.sans, out = [];
  const spW = F.adv(F.gid(32)) * st.size / F.upm + st.cs;
  let word = null;
  for (const g of graphemes(text)) {
    if (g === ' ' || g === '\t' || g === '　') {
      const n = g === ' ' ? 1 : g === '\t' ? 4 : 2, last = out[out.length - 1];
      if (last && last.glue) { last.n += n; last.w += n * spW; } else out.push({ glue: true, n, w: n * spW });
      word = null;
      continue;
    }
    if (SKIP_RE.test(g)) continue;
    const cp = g.codePointAt(0), single = g.length === (cp > 0xFFFF ? 2 : 1);
    const font = single ? (F.has(cp) ? F : FB.has(cp) ? FB : null) : null;
    if (font) {
      const w = font.adv(font.gid(cp)) * st.size / font.upm + st.cs;
      if (!word) out.push(word = { w: 0, gs: [] });
      word.gs.push({ g, font, w });
      word.w += w;
    } else { // emoji / chữ ngoài phông: đứng riêng, được phép xuống dòng trước và sau nó
      const t = glyphImage(X, g, st);
      out.push({ w: t.adv, gs: [{ g, img: t, w: t.adv }] });
      word = null;
    }
  }
  return out;
}

// Xếp chữ thành dòng (dồn trái). widthAt(i) = bề ngang cho dòng thứ i.
function wrap(toks, widthAt) {
  const lines = [];
  let items = [], w = 0, glue = null;
  const push = () => { lines.push({ items, w }); items = []; w = 0; };
  for (const t of toks) {
    if (t.glue) { // khoảng trắng đầu đoạn được giữ (thụt đầu dòng), đầu các dòng sau thì bỏ
      if (items.length || !lines.length) glue = glue ? { glue: true, n: glue.n + t.n, w: glue.w + t.w } : t;
      continue;
    }
    let max = widthAt(lines.length);
    if (items.length && w + (glue ? glue.w : 0) + t.w > max + .01) { push(); glue = null; max = widthAt(lines.length); }
    if (glue) { items.push(glue); w += glue.w; glue = null; }
    if (w + t.w <= max + .01) { items.push(t); w += t.w; continue; }
    for (const g of t.gs) { // từ dài hơn cả dòng (đường link…): cắt theo từng chữ
      if (items.length && w + g.w > max + .01) { push(); max = widthAt(lines.length); }
      const last = items[items.length - 1];
      if (last && last.split) { last.gs.push(g); last.w += g.w; } else items.push({ w: g.w, gs: [g], split: true });
      w += g.w;
    }
  }
  if (items.length || !lines.length) push();
  return lines;
}

function drawLine(X, p, line, x, y, st) {
  const F = X.F[st.f];
  let run = null, colored = false;
  const flush = () => {
    if (!run) return;
    if (!colored) { p.fillColor(st.color); colored = true; }
    p.text(run.font, st.size, run.x, y, run.font.encode(run.s), st.cs);
    run = null;
  };
  for (const it of line.items) {
    if (it.glue) {
      if (run && run.font === F) run.s += ' '.repeat(it.n); else flush();
      x += it.w;
      continue;
    }
    for (const g of it.gs) {
      if (g.font) {
        if (!run || run.font !== g.font) { flush(); run = { font: g.font, s: '', x }; }
        run.s += g.g;
      } else { flush(); drawGlyphImage(X, p, g.img, x, y); }
      x += g.w;
    }
  }
  flush();
}

const textW = (X, s, st) => tokenize(X, s, st).reduce((a, t) => a + t.w, 0);
// Vẽ một dòng chữ (không xuống dòng); trả về bề ngang
function drawText(X, p, s, x, y, st, align = 'left') {
  const items = tokenize(X, clean(s), st), w = items.reduce((a, t) => a + t.w, 0);
  const vis = w - (w ? st.cs : 0);
  drawLine(X, p, { items, w }, align === 'center' ? x - vis / 2 : align === 'right' ? x - vis : x, y, st);
  return w;
}
const drawLineC = (X, p, ln, cx, y, st) => drawLine(X, p, ln, cx - (ln.w - (ln.w ? st.cs : 0)) / 2, y, st);
function wrapText(X, s, st, width) {
  const out = [];
  for (const para of clean(s).split('\n')) out.push(...wrap(tokenize(X, para, st), () => width));
  return out;
}
// Từ mỗi dòng phải có bao nhiêu dòng đứng cùng trang: không để dòng đầu đoạn nằm một mình cuối trang,
// hay dòng cuối đoạn nằm một mình đầu trang sau (đoạn 2–3 dòng thì giữ trọn). Dòng trống ngăn các đoạn (khổ thơ).
function keepCounts(lines) {
  const out = lines.map(() => 1);
  for (let s = 0; s < lines.length;) {
    if (!lines[s].items.length) { s++; continue; }
    let e = s;
    while (e < lines.length && lines[e].items.length) e++;
    const n = e - s;
    out[s] = n <= 3 ? n : 2;
    if (n >= 4) out[e - 2] = 2;
    s = e;
  }
  return out;
}
// Chia dòng cho đều (như text-wrap: balance) — dùng cho tên sách
function balanced(X, s, st, maxW) {
  const toks = tokenize(X, clean(s).trim().replace(/\s*\n\s*/g, ' '), st);
  const n = wrap(toks, () => maxW).length;
  if (n < 2) return wrap(toks, () => maxW);
  let lo = maxW * .4, hi = maxW;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (wrap(toks, () => mid).length > n) lo = mid; else hi = mid; }
  return wrap(toks, () => hi);
}
// Xuống dòng nhưng tối đa max dòng; còn thừa thì dòng cuối kết bằng "…" (chú thích ảnh rất dài)
function capLines(X, s, st, w, max) {
  const lines = wrapText(X, s, st, w);
  if (lines.length <= max) return lines;
  const txt = ln => ln.items.map(it => (it.glue ? ' '.repeat(it.n) : it.gs.map(g => g.g).join(''))).join('');
  const rest = lines.slice(max - 1).map(txt).join(' ');
  return [...lines.slice(0, max - 1), ...wrap(tokenize(X, ellipsize(X, rest, st, w), st), () => w)];
}
function ellipsize(X, s, st, maxW) {
  s = clean(s).replace(/\s+/g, ' ').trim();
  if (textW(X, s, st) <= maxW) return s;
  const gs = graphemes(s);
  let lo = 0, hi = gs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (textW(X, gs.slice(0, mid).join('').trimEnd() + '…', st) <= maxW) lo = mid; else hi = mid - 1;
  }
  return gs.slice(0, lo).join('').trimEnd() + '…';
}
// Khoảng từ đỉnh dòng tới chân chữ (như cách trình duyệt căn chữ giữa dòng)
const baseOff = (X, st) => { const F = X.F[st.f], a = F.ascent / F.upm, d = -F.descent / F.upm; return (st.lh - (a + d) * st.size) / 2 + a * st.size; };

// ---------- Hoa văn (vẽ nét thật, giống icons.js) ----------
function ornament(p, cx, cy, w, color) {
  const s = w / 200, ox = cx - 100 * s, oy = cy - 12 * s, P = (x, y) => [ox + x * s, oy + y * s];
  p.save().strokeColor(color).lineWidth(Math.max(.35, s)).roundCaps();
  p.moveTo(...P(20, 12)).lineTo(...P(80, 12)).moveTo(...P(120, 12)).lineTo(...P(180, 12));
  p.moveTo(...P(80, 12)).curveTo(...P(85, 12), ...P(88, 7), ...P(93, 7));
  p.moveTo(...P(80, 12)).curveTo(...P(85, 12), ...P(88, 17), ...P(93, 17));
  p.moveTo(...P(120, 12)).curveTo(...P(115, 12), ...P(112, 7), ...P(107, 7));
  p.moveTo(...P(120, 12)).curveTo(...P(115, 12), ...P(112, 17), ...P(107, 17)).stroke();
  p.fillColor(color).moveTo(...P(100, 6.5)).lineTo(...P(104, 12)).lineTo(...P(100, 17.5)).lineTo(...P(96, 12)).close().fill();
  p.circle(...P(13, 12), 1.6 * s).fill().circle(...P(187, 12), 1.6 * s).fill();
  p.restore();
}
function sprig(p, cx, cy, w, color) {
  const s = w / 60, ox = cx - 30 * s, oy = cy - 6 * s, P = (x, y) => [ox + x * s, oy + y * s];
  p.save().strokeColor(color).lineWidth(Math.max(.35, s)).roundCaps();
  p.moveTo(...P(6, 6)).lineTo(...P(22, 6)).moveTo(...P(38, 6)).lineTo(...P(54, 6)).stroke();
  p.fillColor(color).moveTo(...P(30, 1.5)).curveTo(...P(30.4, 4.1), ...P(31.9, 5.6), ...P(34.5, 6))
    .curveTo(...P(31.9, 6.4), ...P(30.4, 7.9), ...P(30, 10.5)).curveTo(...P(29.6, 7.9), ...P(28.1, 6.4), ...P(25.5, 6))
    .curveTo(...P(28.1, 5.6), ...P(29.6, 4.1), ...P(30, 1.5)).close().fill();
  p.restore();
}

// Biểu tượng in nhũ của cuốn sách (vẽ từ SVG) hoặc emoji người dùng chọn
async function svgImage(X, inner, color, px) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${color}"`
    + ` stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" color="${color}">${inner}</svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, px, px);
  return X.doc.rgba(ctx.getImageData(0, 0, px, px).data, px, px);
}
async function prepMarks(X, book) {
  book.marks = new Map();
  if (!book.emblem) return;
  for (const c of new Set([book.foil, X.opts.print ? book.accent : book.foil])) {
    try { book.marks.set(c, await svgImage(X, emblemPaths(book.emblem), c, 240)); } catch (e) { console.warn('Không vẽ được biểu tượng sách', e); }
  }
}
function drawMark(X, p, book, color, cx, cy, size) {
  const im = book.marks && book.marks.get(color);
  if (im) { p.image(im, cx - size / 2, cy - size / 2, size, size); return; }
  const mark = book.emoji || '📔';
  const st = { f: 'sans', size: size * .9, color, cs: 0, lh: size };
  const t = glyphImage(X, mark, st);
  drawGlyphImage(X, p, t, cx - t.raw / 2, cy + st.size * .36);
}
function medal(X, p, book, cx, cy, r) {
  p.fillColor(book.color).circle(cx, cy, r).fill();
  p.strokeColor(book.foil).lineWidth(Math.max(.5, r * .03)).circle(cx, cy, r * .86).stroke();
  drawMark(X, p, book, book.foil, cx, cy, r * .96);
}

// ---------- Trang ----------
function newPage(X, { header = null, number = true } = {}) {
  const { W, H } = X.G, k = X.k, p = X.doc.page(W, H);
  if (X.paper !== '#ffffff') p.fillColor(X.paper).rect(0, 0, W, H).fill();
  if (number) {
    const st = sty(X, 'disp', 8, FAINT), y = H - X.G.mb + 30 * k, cx = W / 2;
    const w = drawText(X, p, String(X.doc.pages.length), cx, y, st, 'center');
    const g = w / 2 + 8 * k, ly = y - 2.8 * k;
    p.strokeColor(X.line2).lineWidth(.5).moveTo(cx - g - 14 * k, ly).lineTo(cx - g, ly).moveTo(cx + g, ly).lineTo(cx + g + 14 * k, ly).stroke();
  }
  if (header) {
    const st = sty(X, 'sansB', 5.8, FAINT, 1, .2), y = X.G.mt - 24 * k;
    const rw = header.right ? drawText(X, p, upper(header.right), X.x0 + X.cw, y, st, 'right') : 0;
    drawText(X, p, ellipsize(X, upper(header.left), st, X.cw - rw - 24 * k), X.x0, y, st);
  }
  return p;
}

class Flow { // dòng chảy nội dung qua các trang
  constructor(X, book) { this.X = X; this.book = book; this.p = null; this.y = 0; this.month = ''; this.pend = null; }
  get bottom() { return this.X.G.H - this.X.G.mb; }
  get atTop() { return this.y <= this.X.G.mt + .01; }
  fits(h) { return !!this.p && this.y + h <= this.bottom + .01; }
  page() { this.p = newPage(this.X, { header: { left: this.book.title, right: this.month } }); this.y = this.X.G.mt; return this.p; }
  // Xin h điểm cho phần sắp vẽ. Đầu trang nhật ký đang chờ (pend) được vẽ cùng lúc, cùng trang với phần đó.
  need(h) {
    const pd = this.pend;
    if (!pd) { if (!this.fits(h) && !(this.p && this.atTop)) this.page(); return; } // đang ở đầu trang mới thì sang trang cũng vô ích
    this.pend = null;
    if (!this.p || (!this.atTop && !this.fits(pd.sep + pd.h + h))) this.page();
    pd.draw();
    if (!this.fits(h)) this.page(); // phần quá cao, trang mới cũng không đủ chỗ cho cả hai
  }
  flush() { if (this.pend) this.need(0); }
}

// ---------- Bìa ----------
function drawCover(X, book, entries) {
  const { W, H } = X.G, k = X.k, print = X.opts.print;
  const p = X.doc.page(W, H);
  const line = print ? book.accent : book.foil, ink = print ? INK : book.foil;
  if (print) { if (X.paper !== '#ffffff') p.fillColor(X.paper).rect(0, 0, W, H).fill(); }
  else {
    p.fillColor(book.color).rect(0, 0, W, H).fill();
    p.fillColor(mix(book.color, '#000000', .2)).rect(0, 0, 15 * k, H).fill(); // gáy sách
    p.strokeColor(mix(book.color, '#ffffff', .16)).lineWidth(.7).moveTo(15 * k, 0).lineTo(15 * k, H).stroke();
    p.strokeColor(mix(book.color, '#000000', .28)).lineWidth(.9).moveTo(18.5 * k, 0).lineTo(18.5 * k, H).stroke();
  }
  const L = (print ? 24 : 34) * k, T = 24 * k, Rm = 24 * k;
  p.strokeColor(line).lineWidth(1.2).rect(L, T, W - L - Rm, H - 2 * T).stroke();
  p.lineWidth(.45).rect(L + 5 * k, T + 5 * k, W - L - Rm - 10 * k, H - 2 * T - 10 * k).stroke();
  const cx = (L + W - Rm) / 2, r = 34 * k;
  let y = H * .3;
  p.strokeColor(line).lineWidth(.9).circle(cx, y, r).stroke();
  p.lineWidth(.45).circle(cx, y, r - 4 * k).stroke();
  drawMark(X, p, book, line, cx, y, r * 1.02);
  y += r + 34 * k;
  let ts = sty(X, 'disp', 30, ink, 1.16), lines = balanced(X, book.title, ts, (W - L - Rm) * .76);
  if (lines.length > 3) { ts = sty(X, 'disp', 22, ink, 1.16); lines = balanced(X, book.title, ts, (W - L - Rm) * .8); }
  for (const ln of lines) { drawLineC(X, p, ln, cx, y + baseOff(X, ts), ts); y += ts.lh; }
  y += 14 * k;
  ornament(p, cx, y, 110 * k, line);
  y += 24 * k;
  if (book.topic) drawText(X, p, upper(book.topic), cx, y, sty(X, 'sansB', 7.5, print ? book.accent : mix(book.color, book.foil, .85), 1, .26), 'center');
  if (entries.length) {
    const a = monthLabel(entries[0].date), b = monthLabel(entries[entries.length - 1].date);
    drawText(X, p, a === b ? a : `${a} – ${b}`, cx, H - T - 32 * k, sty(X, 'serifIt', 10, ink), 'center');
  }
  return p;
}

// ---------- Trang lót ----------
function drawTitlePage(X, book, entries) {
  const p = newPage(X, { number: false });
  const { W, H } = X.G, k = X.k, cx = W / 2, cw = X.cw;
  const orn = mix(X.paper, book.accent, .6);
  const titleS = sty(X, 'disp', 25, INK, 1.14), topicS = sty(X, 'sansB', 7, book.accent, 1, .2);
  const descS = sty(X, 'serifIt', 11, book.description ? SOFT : FAINT, 1.7), statS = sty(X, 'sans', 7.5, FAINT, 1.4);
  const tl = balanced(X, book.title, titleS, cw * .9);
  const dl = wrapText(X, book.description || 'Mỗi ngày một trang, thành một cuốn sách của riêng bạn.', descS, cw * .82);
  const first = entries[0], last = entries[entries.length - 1];
  const stats = first ? `${entries.length} trang · ${fmtShort(parseD(first.date))} – ${fmtShort(parseD(last.date))}` : 'Cuốn sách còn trống';
  const r = 30 * k;
  const h = 30 * k + 2 * r + 16 * k + tl.length * titleS.lh + (book.topic ? 18 * k : 0) + 14 * k + dl.length * descS.lh + 12 * k + statS.lh + 32 * k;
  let y = Math.max(X.G.mt, (H - h) / 2 - 10 * k);
  ornament(p, cx, y + 7 * k, 120 * k, orn);
  y += 30 * k;
  medal(X, p, book, cx, y + r, r);
  y += 2 * r + 16 * k;
  for (const ln of tl) { drawLineC(X, p, ln, cx, y + baseOff(X, titleS), titleS); y += titleS.lh; }
  if (book.topic) { drawText(X, p, upper(book.topic), cx, y + 13 * k, topicS, 'center'); y += 18 * k; }
  y += 14 * k;
  for (const ln of dl) { drawLineC(X, p, ln, cx, y + baseOff(X, descS), descS); y += descS.lh; }
  y += 12 * k;
  drawText(X, p, stats, cx, y + baseOff(X, statS), statS, 'center');
  y += statS.lh + 18 * k;
  ornament(p, cx, y + 7 * k, 120 * k, orn);
  drawText(X, p, `Xuất từ Kệ Nhật Ký ngày ${fmtShort(X.opts.today || new Date())}`, cx, H - 34 * k, sty(X, 'sans', 6.5, FAINT), 'center');
  return p;
}

// ---------- Mục lục ----------
function tocPagesOf(X, entries) {
  const k = X.k, rows = [];
  let month = '';
  for (const e of entries) {
    const m = monthLabel(e.date);
    if (m !== month) { month = m; rows.push({ month: m, h: 30 * k }); }
    rows.push({ e, h: 31 * k });
  }
  const avail = X.G.H - X.G.mt - X.G.mb - 34 * k, pages = [];
  let cur = [], used = 0;
  rows.forEach((r, i) => {
    const need = r.month && rows[i + 1] ? r.h + rows[i + 1].h : r.h; // không để tên tháng nằm trơ cuối trang
    if (cur.length && used + need > avail) { pages.push(cur); cur = []; used = 0; }
    cur.push(r);
    used += r.h;
  });
  if (cur.length) pages.push(cur);
  return pages;
}
function entryMeta(e, d) {
  const cnt = t => (e.blocks || []).filter(b => b.type === t).length;
  const ni = cnt('image'), na = cnt('audio'), np = cnt('poem'), parts = [WD[d.getDay()]];
  if (ni) parts.push(`${ni} ảnh`);
  if (na) parts.push(na > 1 ? `${na} đoạn âm thanh` : 'âm thanh');
  if (np) parts.push(np > 1 ? `${np} bài thơ` : 'thơ');
  return parts.join(' · ');
}
function drawToc(X, book, layout, pages, pos) {
  const k = X.k, x0 = X.x0, cw = X.cw;
  const headS = sty(X, 'sansB', 7, FAINT, 1, .22), monthS = sty(X, 'dispIt', 11.5, book.accent), dayS = sty(X, 'disp', 15, INK);
  const titleS = sty(X, 'serif', 10, INK), metaS = sty(X, 'sans', 6.6, FAINT), numS = sty(X, 'serifIt', 9.5, SOFT), moodS = sty(X, 'sans', 10.5, INK);
  layout.forEach((rows, pi) => {
    const p = pages[pi];
    let y = X.G.mt;
    const label = pi ? 'Mục lục (tiếp)' : 'Mục lục';
    const hw = drawText(X, p, upper(label), x0 + cw / 2, y + 10 * k, headS, 'center') - headS.cs;
    const ly = y + 7.4 * k;
    p.strokeColor(X.line2).lineWidth(.5).moveTo(x0, ly).lineTo(x0 + cw / 2 - hw / 2 - 10 * k, ly)
      .moveTo(x0 + cw / 2 + hw / 2 + 10 * k, ly).lineTo(x0 + cw, ly).stroke();
    y += 34 * k;
    rows.forEach((r, ri) => {
      if (r.month) { drawText(X, p, r.month, x0 + 2 * k, y + 21 * k, monthS); y += r.h; return; }
      const e = r.e, d = parseD(e.date), at = pos.get(e.id);
      drawText(X, p, String(d.getDate()), x0 + 12 * k, y + 20 * k, dayS, 'center');
      const nw = at ? drawText(X, p, String(at.n), x0 + cw, y + 16 * k, numS, 'right') : 0;
      let right = x0 + cw - nw - 10 * k;
      if (e.mood) {
        const t = glyphImage(X, e.mood, moodS);
        drawGlyphImage(X, p, t, right - t.raw, y + 18.5 * k);
        right -= t.raw + 8 * k;
      }
      const tx = x0 + 30 * k;
      drawText(X, p, ellipsize(X, entryTitle(e), titleS, right - tx), tx, y + 13.5 * k, titleS);
      drawText(X, p, ellipsize(X, entryMeta(e, d), metaS, right - tx), tx, y + 24.5 * k, metaS);
      if (ri < rows.length - 1 && !rows[ri + 1].month) p.strokeColor(X.line).lineWidth(.45).moveTo(tx, y + r.h).lineTo(x0 + cw, y + r.h).stroke();
      if (at) p.link(x0, y, cw, r.h, at);
      y += r.h;
    });
  });
}

// ---------- Trang nhật ký ----------
function bodyStyle(X, book) {
  if (book.font === 'serif') return sty(X, 'serif', 10.6, INK, 1.7);
  if (book.font === 'sans') return sty(X, 'sans', 10, INK, 1.72);
  return sty(X, 'hand', 13.2, INK, 1.52);
}

// Đầu trang nhật ký: ngày, thứ, tháng năm, tâm trạng, tiêu đề. Chưa vẽ ngay mà chờ khối nội dung đầu tiên xin chỗ
// (Flow.need) rồi vẽ cùng trang với nó — ngày tháng không bao giờ nằm trơ cuối trang còn nội dung sang trang sau.
// sep: các ngày viết nối tiếp nhau (không sang trang mới) thì ngăn bằng một hoa văn.
function entryHeader(X, fl, book, e, sep) {
  const k = X.k, x0 = X.x0, cw = X.cw, d = parseD(e.date);
  const dayS = sty(X, 'disp', 31, book.accent, 1), wdS = sty(X, 'sansB', 6.8, SOFT, 1, .18), myS = sty(X, 'serifIt', 9.8, SOFT, 1);
  const titleS = sty(X, 'disp', 17.5, INK, 1.22), moodS = sty(X, 'sans', 15, INK, 1);
  const title = clean(e.title).trim();
  const tl = title ? wrapText(X, title, titleS, cw) : [];
  const at = { page: null, y: 0, n: 0 }; // chỗ của trang này, cho mục lục và dấu trang
  const draw = () => {
    if (sep && !fl.atTop) { ornament(fl.p, x0 + cw / 2, fl.y + 16 * k, 80 * k, mix(X.paper, book.accent, .45)); fl.y += 32 * k; }
    const p = fl.p;
    let y = fl.y;
    Object.assign(at, { page: p, y: Math.max(0, y - 18 * k), n: X.doc.pages.length });
    const dw = drawText(X, p, String(d.getDate()), x0, y + 27 * k, dayS);
    const rx = x0 + dw + 10 * k;
    drawText(X, p, upper(WD[d.getDay()]), rx, y + 13 * k, wdS);
    drawText(X, p, `tháng ${d.getMonth() + 1}, ${d.getFullYear()}`, rx, y + 26 * k, myS);
    if (e.mood) {
      const r = 15 * k, cx = x0 + cw - r, cy = y + 16 * k;
      p.fillColor(X.hover).circle(cx, cy, r).fill();
      p.strokeColor(X.line).lineWidth(.5).circle(cx, cy, r).stroke();
      const t = glyphImage(X, e.mood, moodS);
      drawGlyphImage(X, p, t, cx - t.raw / 2, cy + moodS.size * .36);
    }
    y += 34 * k;
    if (tl.length) {
      y += 8 * k;
      for (const ln of tl) { drawLine(X, p, ln, x0, y + baseOff(X, titleS), titleS); y += titleS.lh; }
    }
    y += 12 * k;
    p.strokeColor(X.line).lineWidth(.6).moveTo(x0, y).lineTo(x0 + cw, y).stroke();
    fl.y = y + 16 * k;
  };
  fl.pend = { h: 34 * k + (tl.length ? 8 * k + tl.length * titleS.lh : 0) + 28 * k, sep: sep ? 32 * k : 0, draw };
  return at;
}

function textBlock(X, fl, book, b, S, dropCap) {
  const text = clean(b.text).replace(/\s+$/, '');
  if (!text.trim()) return false;
  const paras = text.split('\n'), base = baseOff(X, S), F = X.F[S.f];
  let dc = null;
  if (dropCap) { // chữ cái lớn đầu bài, như trong ứng dụng (kiểu chữ cổ điển / hiện đại)
    const gs = graphemes(paras[0]), ch = gs[0];
    if (ch && gs.length > 1 && LETTER_RE.test(ch) && X.F.disp.has(ch.codePointAt(0))) {
      const ds = { f: 'disp', size: S.size * 3.3, color: book.accent, cs: 0, lh: S.size * 3.3 };
      const dBase = base - F.capHeight / F.upm * S.size + X.F.disp.capHeight / X.F.disp.upm * ds.size;
      dc = { ch, ds, dBase, lines: Math.max(2, Math.ceil((dBase + 2) / S.lh)), indent: textW(X, ch, ds) + S.size * .3 };
      paras[0] = gs.slice(1).join('');
    }
  }
  const L = []; // mọi dòng của khối, kèm số dòng phải đứng cùng trang
  for (const para of paras) {
    const start = L.length;
    const lines = wrap(tokenize(X, para, S), i => X.cw - (dc && start + i < dc.lines ? dc.indent : 0));
    const keeps = keepCounts(lines);
    lines.forEach((ln, j) => L.push({ ln, keep: keeps[j] }));
  }
  L.forEach(({ ln, keep }, li) => {
    const lead = dc && li === 0;
    // dòng trống không đứng đầu trang, cũng không đẩy sang trang mới chỉ để nằm cuối trang
    if (!ln.items.length && !lead && !fl.pend && (fl.atTop || !fl.fits(S.lh))) return;
    let need = keep;
    if (lead) for (let j = 0; j < Math.min(dc.lines, L.length); j++) need = Math.max(need, dc.lines, j + L[j].keep); // cả vùng chữ hoa lớn cùng trang
    fl.need(need * S.lh);
    const p = fl.p;
    if (book.font === 'hand') { // giấy có dòng kẻ
      p.strokeColor(X.rule).lineWidth(.5).moveTo(X.x0, fl.y + S.lh - .5).lineTo(X.x0 + X.cw, fl.y + S.lh - .5).stroke();
    }
    if (lead) drawText(X, p, dc.ch, X.x0, fl.y + dc.dBase, dc.ds);
    drawLine(X, p, ln, X.x0 + (dc && li < dc.lines ? dc.indent : 0), fl.y + base, S);
    fl.y += S.lh;
  });
  if (dc && L.length < dc.lines) fl.y += (dc.lines - L.length) * S.lh;
  return true;
}

function poemBlock(X, fl, book, b) {
  const title = clean(b.title).trim(), text = clean(b.text).replace(/^\n+/, '').replace(/\s+$/, '');
  if (!title && !text.trim()) return false;
  const k = X.k, cx = X.x0 + X.cw / 2, w = X.cw * .9, color = mix(X.paper, book.accent, .65);
  const tS = sty(X, 'dispIt', 13.5, INK, 1.3), pS = sty(X, 'serifIt', 10.8, INK, 1.85);
  const tl = title ? wrapText(X, title, tS, w) : [], lines = text ? wrapText(X, text, pS, w) : [];
  const keeps = keepCounts(lines), n = lines.length, endH = 14 * k;
  const grp = j => keeps[j] * pS.lh + (j + keeps[j] >= n ? endH : 0); // cụm chạm câu cuối kéo theo hoa văn khép bài thơ
  fl.need(16 * k + tl.length * tS.lh + (tl.length ? 3 * k : 0) + (n ? grp(0) : endH));
  sprig(fl.p, cx, fl.y + 6 * k, 48 * k, color);
  fl.y += 16 * k;
  for (const ln of tl) { drawLineC(X, fl.p, ln, cx, fl.y + baseOff(X, tS), tS); fl.y += tS.lh; }
  if (tl.length) fl.y += 3 * k;
  lines.forEach((ln, j) => {
    if (!ln.items.length) { if (!fl.atTop && fl.fits(pS.lh)) fl.y += pS.lh; return; } // dòng trống giữa hai khổ
    fl.need(grp(j));
    drawLineC(X, fl.p, ln, cx, fl.y + baseOff(X, pS), pS);
    fl.y += pS.lh;
  });
  fl.need(endH);
  sprig(fl.p, cx, fl.y + 7 * k, 48 * k, color);
  fl.y += 14 * k;
  return true;
}

// Ảnh polaroid: khung trắng, bóng đổ nhẹ, băng dính, hơi nghiêng
function drawPolaroid(X, p, o) {
  const { x, y, fw, fh, pad, iw, ih, m, cap, capS, tape, crop } = o, k = X.k;
  const cx = x + fw / 2, cy = y + fh / 2;
  p.save().rotate(cx, cy, o.rot);
  p.save().fillColor('#3c2814');
  for (const [a, d, s] of [[.045, 3.4, 1.8], [.055, 1.9, .9], [.07, .8, .2]]) p.save().alpha(a).rect(x - s, y + d - s / 2, fw + 2 * s, fh + s).fill().restore();
  p.restore();
  p.fillColor('#ffffff').rect(x, y, fw, fh).fill();
  p.strokeColor('#e6dccb').lineWidth(.35).rect(x, y, fw, fh).stroke();
  const ix = x + pad, iy = y + pad;
  if (m) {
    if (crop) { // mảng ảnh: cắt vuông ở giữa như trong ứng dụng
      const s = Math.max(iw / m.w, ih / m.h), dw = m.w * s, dh = m.h * s;
      p.save().rect(ix, iy, iw, ih).clip();
      p.image(m.img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      p.restore();
    } else p.image(m.img, ix, iy, iw, ih);
  } else {
    p.fillColor('#efe7d7').rect(ix, iy, iw, ih).fill();
    const ms = sty(X, 'sans', 7.2, '#7a6c5a', 1.5);
    const ls = wrapText(X, 'Ảnh chưa có trên máy này — hãy kết nối Google Drive rồi xuất lại', ms, iw - 16 * k);
    let ty = iy + (ih - ls.length * ms.lh) / 2;
    for (const ln of ls) { drawLineC(X, p, ln, ix + iw / 2, ty + baseOff(X, ms), ms); ty += ms.lh; }
  }
  let ty = iy + ih + 5 * k;
  for (const ln of cap) { drawLineC(X, p, ln, cx, ty + baseOff(X, capS), capS); ty += capS.lh; }
  const [tc, tr, ta] = TAPES[tape % TAPES.length], tw = Math.min(46 * k, fw * .42), th = 12 * k;
  p.save().rotate(cx, y, tr).alpha(ta).fillColor(tc).rect(cx - tw / 2, y - th / 2, tw, th).fill().restore();
  p.restore();
}

function singleImage(X, fl, b) {
  const k = X.k, m = X.media.get(b.mediaId), pad = 7.5 * k;
  const capS = sty(X, 'hand', 11.5, CAP_INK, 1.25);
  const maxW = Math.min(X.cw * .86, 300 * k), maxH = (X.G.H - X.G.mt - X.G.mb) * .52;
  let iw = maxW - 2 * pad, ih = iw * .62;
  if (m) { // không phóng ảnh nhỏ quá cỡ (tránh vỡ hạt)
    iw = Math.min(iw, Math.max(130 * k, m.w * .5));
    ih = iw * m.h / m.w;
    if (ih > maxH) { ih = maxH; iw = ih * m.w / m.h; }
  }
  const fw = iw + 2 * pad, caption = clean(b.caption).trim();
  const cap = caption ? capLines(X, caption, capS, fw - 2 * pad, 5) : [];
  const fh = pad + ih + (cap.length ? 5 * k + cap.length * capS.lh + 7 * k : pad * 1.4);
  fl.need(fh + 24 * k);
  const y = fl.y + 12 * k;
  drawPolaroid(X, fl.p, { x: X.x0 + (X.cw - fw) / 2, y, fw, fh, pad, iw, ih, m, cap, capS, rot: rot(b.id), tape: 0, crop: false });
  fl.y = y + fh + 12 * k;
}

function gallery(X, fl, run) {
  const k = X.k, gap = 14 * k, colW = (X.cw * .96 - gap) / 2, pad = 6 * k, side = colW - 2 * pad;
  const capS = sty(X, 'hand', 10.5, CAP_INK, 1.22), left = X.x0 + (X.cw - 2 * colW - gap) / 2;
  const cells = run.map((b, i) => {
    const caption = clean(b.caption).trim();
    const cap = caption ? capLines(X, caption, capS, colW - 2 * pad, 4) : [];
    return { b, i, cap, fh: pad + side + (cap.length ? 5 * k + cap.length * capS.lh + 6 * k : pad * 1.3) };
  });
  for (let i = 0; i < cells.length; i += 2) {
    const row = cells.slice(i, i + 2), rh = Math.max(...row.map(c => c.fh));
    fl.need(rh + 24 * k);
    const y = fl.y + 12 * k;
    row.forEach((c, j) => {
      const x = row.length === 1 ? X.x0 + (X.cw - colW) / 2 : left + j * (colW + gap);
      drawPolaroid(X, fl.p, { x, y, fw: colW, fh: c.fh, pad, iw: side, ih: side, m: X.media.get(c.b.mediaId), cap: c.cap, capS, rot: rot(c.b.id), tape: c.i, crop: true });
    });
    fl.y = y + rh + 12 * k;
  }
}

// Âm thanh: không phát được trong PDF — vẽ lại trình phát (dạng sóng, độ dài) kèm lời nhắc
function audioBlock(X, fl, book, b) {
  const k = X.k, w = Math.min(X.cw, 290 * k), h = 52 * k, x = X.x0 + (X.cw - w) / 2;
  fl.need(h + 16 * k);
  const p = fl.p, y = fl.y + 8 * k;
  p.fillColor(X.card).roundRect(x, y, w, h, 14 * k).fill();
  p.strokeColor(X.line).lineWidth(.5).roundRect(x, y, w, h, 14 * k).stroke();
  const r = 13.5 * k, cx = x + 11 * k + r, cy = y + h / 2;
  p.fillColor(book.color).circle(cx, cy, r).fill();
  p.fillColor(book.tc).moveTo(cx - 3.8 * k, cy - 6 * k).lineTo(cx + 6.2 * k, cy).lineTo(cx - 3.8 * k, cy + 6 * k).close().fill();
  const x1 = cx + r + 11 * k, x2 = x + w - 14 * k;
  const durS = sty(X, 'sans', 7.5, SOFT), capS = sty(X, 'hand', 11.5, INK), noteS = sty(X, 'serifIt', 7, FAINT);
  const dw = drawText(X, p, fmtDur(b.duration), x2, y + 16.5 * k, durS, 'right');
  drawText(X, p, ellipsize(X, clean(b.caption).trim() || 'Đoạn ghi âm', capS, x2 - x1 - dw - 10 * k), x1, y + 17 * k, capS);
  const peaks = Array.isArray(b.peaks) && b.peaks.length >= 8 ? b.peaks : fakePeaks(b.mediaId || b.id || 'x');
  const n = peaks.length, g = 1.3 * k, bw = (x2 - x1 - (n - 1) * g) / n, wc = y + 29 * k, wh = 12 * k;
  p.fillColor(X.line2);
  peaks.forEach((v, i) => { const hh = Math.max(.14, Math.min(1, +v || 0)) * wh; p.rect(x1 + i * (bw + g), wc - hh / 2, bw, hh); });
  p.fill();
  drawText(X, p, 'Âm thanh — mở Kệ Nhật Ký để nghe', x1, y + h - 8.5 * k, noteS);
  fl.y = y + h + 8 * k;
}

function entryBody(X, fl, book, e, S) {
  const blocks = e.blocks || [];
  let first = true;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], y0 = fl.y;
    if (!first) fl.y += 9 * X.k;
    let drew = true;
    if (b.type === 'image') {
      const run = [b];
      while (blocks[i + 1] && blocks[i + 1].type === 'image') run.push(blocks[++i]);
      if (run.length > 1) gallery(X, fl, run); else singleImage(X, fl, b);
    } else if (b.type === 'text') drew = textBlock(X, fl, book, b, S, first && book.font !== 'hand');
    else if (b.type === 'poem') drew = poemBlock(X, fl, book, b);
    else if (b.type === 'audio') audioBlock(X, fl, book, b);
    else drew = false;
    if (drew) first = false; else fl.y = y0;
  }
}

async function layoutBook(X, book, outline, tick) {
  const entries = book.entries; // đã bỏ các trang trống
  const cover = drawCover(X, book, entries);
  const titlePage = drawTitlePage(X, book, entries);
  const tocLayout = entries.length ? tocPagesOf(X, entries) : [];
  const tocPages = tocLayout.map(() => newPage(X)); // giữ chỗ, vẽ sau khi biết số trang
  const S = bodyStyle(X, book), fl = new Flow(X, book), pos = new Map(), months = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i], m = monthLabel(e.date);
    fl.month = m;
    if (!fl.p || X.opts.newPage) fl.page();
    const at = entryHeader(X, fl, book, e, !X.opts.newPage);
    entryBody(X, fl, book, e, S);
    fl.flush(); // trang chỉ có tiêu đề
    pos.set(e.id, at);
    if (!months.length || months[months.length - 1].title !== m) months.push({ title: m, page: at.page, y: at.y, children: [] });
    months[months.length - 1].children.push({ title: `${parseD(e.date).getDate()} · ${entryTitle(e)}`, page: at.page, y: at.y });
    tick();
    if (i % 6 === 5) await pause();
  }
  drawToc(X, book, tocLayout, tocPages, pos);
  outline.push({
    title: book.title, page: cover, y: 0, open: true, children: [
      { title: 'Trang đầu', page: titlePage, y: 0 },
      ...(tocPages.length ? [{ title: 'Mục lục', page: tocPages[0], y: 0 }] : []),
      ...months,
    ],
  });
}

// ---------- Ảnh ----------
// Đọc kích thước JPEG; ok = đưa thẳng vào PDF được (8 bit, xám / màu RGB, không cần xoay theo EXIF)
function jpegInfo(u8) {
  if (u8.length < 4 || u8[0] !== 0xFF || u8[1] !== 0xD8) return null;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 2, orient = 1, info = null;
  while (p + 4 <= u8.length) {
    if (u8[p] !== 0xFF) return null;
    const m = u8[p + 1];
    if (m === 0xFF) { p++; continue; }
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD8)) { p += 2; continue; }
    if (m === 0xD9 || m === 0xDA) break;
    const len = dv.getUint16(p + 2);
    if (m === 0xE1 && len > 16 && dv.getUint32(p + 4) === 0x45786966) orient = exifOrientation(dv, p + 10, Math.min(u8.length, p + 2 + len));
    if ([0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF].includes(m) && p + 10 <= u8.length) {
      info = { sof: m, bits: u8[p + 4], h: dv.getUint16(p + 5), w: dv.getUint16(p + 7), comps: u8[p + 9] };
    }
    p += 2 + len;
  }
  if (!info) return null;
  info.ok = (info.sof <= 0xC2) && info.bits === 8 && (info.comps === 1 || info.comps === 3) && info.w > 0 && info.h > 0 && orient === 1;
  return info;
}
function exifOrientation(dv, s, end) {
  try {
    const le = dv.getUint16(s) === 0x4949, g16 = o => dv.getUint16(o, le), g32 = o => dv.getUint32(o, le);
    if (g16(s + 2) !== 42) return 1;
    const ifd = s + g32(s + 4);
    for (let i = 0, n = g16(ifd); i < n; i++) {
      const e = ifd + 2 + 12 * i;
      if (e + 12 > end) break;
      if (g16(e) === 0x0112) return g16(e + 8) || 1;
    }
  } catch { /* EXIF hỏng: coi như không xoay */ }
  return 1;
}
// Giải mã bằng trình duyệt (tự xoay đúng chiều theo EXIF), thu nhỏ nếu cần, rồi nén JPEG
async function reencode(blob, maxPx, q) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const out = await new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Không nén được ảnh'))), 'image/jpeg', q));
    c.width = c.height = 0;
    return { bytes: new Uint8Array(await out.arrayBuffer()), w, h };
  } finally { URL.revokeObjectURL(url); }
}
async function prepImage(X, id) {
  let m = null;
  try { m = await X.opts.loadMedia(id); } catch (e) { console.warn(e); }
  if (!m || !m.data) { X.missing++; return null; }
  const u8 = new Uint8Array(m.data instanceof Blob ? await m.data.arrayBuffer() : m.data), small = !!X.opts.small, maxPx = small ? 1200 : 2400;
  const j = jpegInfo(u8);
  const direct = j && j.ok && Math.max(j.w, j.h) <= maxPx;
  if (direct && !small) return { img: X.doc.jpeg(u8, j.w, j.h, j.comps === 1), w: j.w, h: j.h };
  try {
    const r = await reencode(new Blob([u8], { type: m.mime || 'image/jpeg' }), maxPx, small ? .78 : .9);
    if (direct && r.bytes.length >= u8.length) return { img: X.doc.jpeg(u8, j.w, j.h, j.comps === 1), w: j.w, h: j.h };
    return { img: X.doc.jpeg(r.bytes, r.w, r.h), w: r.w, h: r.h };
  } catch (e) {
    console.warn('Không đọc được ảnh', id, e);
    X.broken++;
    return null;
  }
}

// ================= Tạo tệp PDF =================
// books: [{ id, title, topic, description, font, color, tc, foil, accent, emblem, emoji, entries }]
// opts: { size: 'a5' | 'a4', newPage, print, small, today, loadMedia(id) → { mime, data } | null, progress(phần, lời), signal }
export async function buildBooksPDF(books, opts) {
  const progress = opts.progress || (() => {});
  const check = () => { if (opts.signal && opts.signal.aborted) throw new DOMException('Đã hủy', 'AbortError'); };
  progress(0, 'Đang tải phông chữ…');
  const doc = new PDFDoc(), F = await loadFonts();
  check();
  const paper = opts.print ? '#ffffff' : '#fdfaf4', G = SIZES[opts.size] || SIZES.a5;
  const X = {
    doc, F, G, opts, paper, k: G.k, x0: G.ml, cw: G.W - G.ml - G.mr,
    line: mix(paper, '#5a4228', .13), line2: mix(paper, '#5a4228', .24), rule: mix(paper, '#5c80b0', .2),
    hover: mix(paper, '#785832', .07), card: mix(paper, '#ffffff', .62),
    timg: new Map(), media: new Map(), missing: 0, broken: 0, canvas: null,
  };
  books = books.map(b => ({
    ...b, title: clean(b.title).trim() || 'Nhật ký không tên', topic: clean(b.topic).trim(), description: clean(b.description).trim(),
    entries: (b.entries || []).filter(hasContent),
  }));

  const ids = [...new Set(books.flatMap(b => b.entries.flatMap(e =>
    (e.blocks || []).filter(x => x.type === 'image' && x.mediaId).map(x => x.mediaId))))];
  for (let i = 0; i < ids.length; i++) {
    progress(.03 + .55 * i / ids.length, `Đang chuẩn bị ảnh ${i + 1}/${ids.length}…`);
    X.media.set(ids[i], await prepImage(X, ids[i]));
    check();
  }
  for (const b of books) await prepMarks(X, b);

  const total = books.reduce((n, b) => n + b.entries.length, 0) || 1;
  let done = 0;
  const tick = () => { done++; progress(.6 + .25 * Math.min(1, done / total), 'Đang dàn trang…'); check(); };
  progress(.6, 'Đang dàn trang…');
  const outline = [];
  for (const b of books) { await layoutBook(X, b, outline, tick); await pause(); }
  check();
  const title = books.length === 1 ? books[0].title : `Kệ Nhật Ký — ${books.length} cuốn`;
  const blob = await doc.save({ title, creator: 'Kệ Nhật Ký', lang: 'vi' }, outline, f => progress(.86 + .14 * f, 'Đang ghi tệp PDF…'));
  return { blob, pages: doc.pages.length, missing: X.missing, broken: X.broken };
}
