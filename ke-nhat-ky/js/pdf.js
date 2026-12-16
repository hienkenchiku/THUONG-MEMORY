// pdf.js — tạo tệp PDF ngay trong trình duyệt, không cần thư viện hay máy chủ.
//  · Phông TrueType được nhúng và cắt gọn: chỉ giữ những chữ có dùng → tệp nhẹ, chữ trong PDF vẫn chọn / tìm / chép được.
//  · Ảnh JPEG đưa thẳng vào PDF (không nén lại); ảnh có nền trong suốt (emoji, biểu tượng) kèm lớp alpha.
//  · Liên kết trong tệp (mục lục bấm được) và mục lục ở thanh bên của trình đọc PDF.
// Toạ độ khi vẽ: gốc ở góc trên-trái trang, trục y hướng xuống, đơn vị point (1/72 inch).

const te = new TextEncoder();
const num = n => { const r = Math.round(n * 100) / 100; return r === 0 ? '0' : String(r); };
const num4 = n => { const r = Math.round(n * 10000) / 10000; return r === 0 ? '0' : String(r); };
const hex4 = n => n.toString(16).padStart(4, '0');
const utf16hex = s => { let h = ''; for (let i = 0; i < s.length; i++) h += hex4(s.charCodeAt(i)); return h; };
const pdfText = s => `<FEFF${utf16hex(String(s ?? ''))}>`;
const R = id => `${id} 0 R`;

function rgb(c) {
  let h = String(c || '#000').replace('#', '');
  if (h.length === 3) h = [...h].map(x => x + x).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return `${num4((n >> 16) / 255)} ${num4(((n >> 8) & 255) / 255)} ${num4((n & 255) / 255)}`;
}

function pdfDate(d) {
  const p = n => String(n).padStart(2, '0');
  const tz = -d.getTimezoneOffset();
  return `D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
    + `${tz >= 0 ? '+' : '-'}${p(Math.floor(Math.abs(tz) / 60))}'${p(Math.abs(tz) % 60)}'`;
}

// Nén zlib (FlateDecode) bằng CompressionStream có sẵn trong trình duyệt; máy cũ không có thì để nguyên.
async function deflate(u8) {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch { return null; }
}

// ================= Phông TrueType =================
export class TTFont {
  constructor(buf, psName) {
    this.psName = psName;
    this.u8 = new Uint8Array(buf);
    const dv = this.dv = new DataView(buf);
    this.tables = {};
    for (let i = 0, n = dv.getUint16(4); i < n; i++) {
      const p = 12 + 16 * i;
      this.tables[String.fromCharCode(...this.u8.subarray(p, p + 4))] = { off: dv.getUint32(p + 8), len: dv.getUint32(p + 12) };
    }
    const T = t => { if (!this.tables[t]) throw new Error(`Phông ${psName} thiếu bảng ${t}`); return this.tables[t].off; };
    const head = T('head'), hhea = T('hhea');
    T('glyf'); T('loca');
    this.upm = dv.getUint16(head + 18);
    this.bbox = [36, 38, 40, 42].map(o => dv.getInt16(head + o));
    this.locFmt = dv.getInt16(head + 50);
    this.ascent = dv.getInt16(hhea + 4);
    this.descent = dv.getInt16(hhea + 6);
    this.numHM = dv.getUint16(hhea + 34);
    this.numGlyphs = dv.getUint16(T('maxp') + 4);
    this.hmtx = T('hmtx');
    const os2 = this.tables['OS/2'];
    this.capHeight = os2 && os2.len >= 90 && dv.getUint16(os2.off) >= 2 ? dv.getInt16(os2.off + 88) : Math.round(this.ascent * .7);
    const post = this.tables.post;
    this.italicAngle = post ? dv.getInt32(post.off + 4) / 65536 : 0;
    this.cmap = this.readCmap(T('cmap'));
    this.used = new Map(); // mã glyph → chữ (để trình đọc PDF chép ra đúng chữ)
  }

  readCmap(off) {
    const dv = this.dv, map = new Map();
    let best = null, score = 0;
    for (let i = 0, n = dv.getUint16(off + 2); i < n; i++) {
      const p = off + 4 + 8 * i, pid = dv.getUint16(p), eid = dv.getUint16(p + 2), sub = off + dv.getUint32(p + 4), fmt = dv.getUint16(sub);
      const s = fmt === 12 && (pid === 0 || (pid === 3 && eid === 10)) ? 3 : fmt === 4 && (pid === 0 || (pid === 3 && eid <= 1)) ? 2 : 0;
      if (s > score) { score = s; best = { sub, fmt }; }
    }
    if (!best) return map;
    const s = best.sub;
    if (best.fmt === 4) {
      const seg2 = dv.getUint16(s + 6), ends = s + 14, starts = ends + seg2 + 2, deltas = starts + seg2, ranges = deltas + seg2;
      for (let i = 0; i < seg2; i += 2) {
        const end = dv.getUint16(ends + i), start = dv.getUint16(starts + i), delta = dv.getUint16(deltas + i), ro = dv.getUint16(ranges + i);
        for (let c = start; c <= end && c !== 0xFFFF; c++) {
          let g = ro ? dv.getUint16(ranges + i + ro + 2 * (c - start)) : c;
          if (ro && !g) continue;
          g = (g + delta) & 0xFFFF;
          if (g) map.set(c, g);
        }
      }
    } else {
      for (let i = 0, n = dv.getUint32(s + 12); i < n; i++) {
        const p = s + 16 + 12 * i, a = dv.getUint32(p), b = dv.getUint32(p + 4), g0 = dv.getUint32(p + 8);
        for (let c = a; c <= b; c++) map.set(c, g0 + c - a);
      }
    }
    return map;
  }

  has(cp) { return (this.cmap.get(cp) || 0) > 0; }
  gid(cp) { return this.cmap.get(cp) || 0; }
  adv(g) { return this.dv.getUint16(this.hmtx + 4 * Math.min(g, this.numHM - 1)); }

  // Chuỗi mã glyph (hex, 2 byte mỗi chữ) để vẽ; ghi nhận chữ đã dùng để cắt gọn phông khi lưu.
  encode(text) {
    let hex = '';
    for (const ch of text) {
      const g = this.gid(ch.codePointAt(0));
      if (!this.used.has(g)) this.used.set(g, ch);
      hex += hex4(g);
    }
    return hex;
  }

  // Phông cắt gọn: giữ nguyên số thứ tự glyph, glyph không dùng thì để trống (kể cả các glyph ghép như chữ có dấu).
  subset() {
    const dv = this.dv, u8 = this.u8, tb = this.tables, n = this.numGlyphs;
    const glyf = tb.glyf.off, loca = tb.loca.off;
    const at = i => this.locFmt ? dv.getUint32(loca + 4 * i) : dv.getUint16(loca + 2 * i) * 2;
    const keep = new Set([0, ...this.used.keys()]);
    const stack = [...keep];
    while (stack.length) {
      const g = stack.pop(), a = at(g), b = at(g + 1);
      if (b - a < 12 || dv.getInt16(glyf + a) >= 0) continue; // glyph rỗng hoặc glyph thường
      let p = glyf + a + 10, flags;
      do { // glyph ghép: giữ cả các glyph thành phần
        flags = dv.getUint16(p);
        const c = dv.getUint16(p + 2);
        if (c < n && !keep.has(c)) { keep.add(c); stack.push(c); }
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      } while (flags & 0x20 && p < glyf + b);
    }
    let size = 0;
    for (const g of keep) if (g < n) size += (at(g + 1) - at(g) + 3) & ~3;
    const nglyf = new Uint8Array(size), nloca = new DataView(new ArrayBuffer(4 * (n + 1)));
    let pos = 0;
    for (let g = 0; g < n; g++) {
      nloca.setUint32(4 * g, pos);
      if (!keep.has(g)) continue;
      const a = at(g), b = at(g + 1);
      if (b > a) { nglyf.set(u8.subarray(glyf + a, glyf + b), pos); pos += (b - a + 3) & ~3; }
    }
    nloca.setUint32(4 * n, pos);
    const out = { glyf: nglyf.subarray(0, pos), loca: new Uint8Array(nloca.buffer) };
    for (const t of ['cmap', 'cvt ', 'fpgm', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'prep']) {
      if (tb[t]) out[t] = u8.slice(tb[t].off, tb[t].off + tb[t].len);
    }
    const head = u8.slice(tb.head.off, tb.head.off + tb.head.len);
    new DataView(head.buffer).setUint32(8, 0);   // checkSumAdjustment: tính lại bên dưới
    new DataView(head.buffer).setInt16(50, 1);   // loca dạng 32 bit
    out.head = head;
    if (tb.post && tb.post.len >= 32) { // post bản 3: bỏ tên glyph cho nhẹ
      const p = u8.slice(tb.post.off, tb.post.off + 32);
      new DataView(p.buffer).setUint32(0, 0x00030000);
      out.post = p;
    }
    return sfnt(out);
  }
}

function sfnt(tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  let off = 12 + 16 * n;
  const recs = tags.map(t => { const r = { t, off, len: tables[t].length }; off += (r.len + 3) & ~3; return r; });
  const out = new Uint8Array(off), dv = new DataView(out.buffer);
  let e = 0;
  while ((2 << e) <= n) e++;
  dv.setUint32(0, 0x00010000);
  dv.setUint16(4, n); dv.setUint16(6, 16 << e); dv.setUint16(8, e); dv.setUint16(10, n * 16 - (16 << e));
  const sum = (o, len) => { let s = 0; for (let p = o, end = o + ((len + 3) & ~3); p < end; p += 4) s = (s + dv.getUint32(p)) >>> 0; return s; };
  recs.forEach((r, i) => {
    const p = 12 + 16 * i;
    for (let k = 0; k < 4; k++) out[p + k] = r.t.charCodeAt(k);
    out.set(tables[r.t], r.off);
    dv.setUint32(p + 4, sum(r.off, r.len));
    dv.setUint32(p + 8, r.off);
    dv.setUint32(p + 12, r.len);
  });
  const head = recs.find(r => r.t === 'head');
  dv.setUint32(head.off + 8, (0xB1B0AFBA - sum(0, out.length)) >>> 0);
  return out;
}

function toUnicodeCMap(used) {
  const rows = [...used].sort((a, b) => a[0] - b[0]).map(([g, ch]) => `<${hex4(g)}> <${utf16hex(ch)}>`);
  let body = '';
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    body += `${part.length} beginbfchar\n${part.join('\n')}\nendbfchar\n`;
  }
  return '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
    + '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n'
    + '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n' + body
    + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
}

// ================= Trang =================
class Page {
  constructor(doc, w, h) { this.doc = doc; this.w = w; this.h = h; this.ops = []; this.links = []; }
  op(s) { this.ops.push(s); return this; }
  save() { return this.op('q'); }
  restore() { return this.op('Q'); }
  fillColor(c) { return this.op(rgb(c) + ' rg'); }
  strokeColor(c) { return this.op(rgb(c) + ' RG'); }
  lineWidth(w) { return this.op(num(w) + ' w'); }
  roundCaps() { return this.op('1 J 1 j'); }
  alpha(a) { return a >= 1 ? this : this.op(`/${this.doc.gstate(a)} gs`); }
  moveTo(x, y) { return this.op(`${num(x)} ${num(this.h - y)} m`); }
  lineTo(x, y) { return this.op(`${num(x)} ${num(this.h - y)} l`); }
  curveTo(x1, y1, x2, y2, x, y) {
    const H = this.h;
    return this.op(`${num(x1)} ${num(H - y1)} ${num(x2)} ${num(H - y2)} ${num(x)} ${num(H - y)} c`);
  }
  close() { return this.op('h'); }
  rect(x, y, w, h) { return this.op(`${num(x)} ${num(this.h - y - h)} ${num(w)} ${num(h)} re`); }
  roundRect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    const k = r * .4477;
    return this.moveTo(x + r, y).lineTo(x + w - r, y).curveTo(x + w - k, y, x + w, y + k, x + w, y + r)
      .lineTo(x + w, y + h - r).curveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h)
      .lineTo(x + r, y + h).curveTo(x + k, y + h, x, y + h - k, x, y + h - r)
      .lineTo(x, y + r).curveTo(x, y + k, x + k, y, x + r, y).close();
  }
  circle(cx, cy, r) {
    const k = r * .5523;
    return this.moveTo(cx + r, cy).curveTo(cx + r, cy + k, cx + k, cy + r, cx, cy + r)
      .curveTo(cx - k, cy + r, cx - r, cy + k, cx - r, cy).curveTo(cx - r, cy - k, cx - k, cy - r, cx, cy - r)
      .curveTo(cx + k, cy - r, cx + r, cy - k, cx + r, cy).close();
  }
  fill() { return this.op('f'); }
  stroke() { return this.op('S'); }
  clip() { return this.op('W n'); }
  // Xoay theo chiều kim đồng hồ quanh (cx, cy), như transform: rotate() của CSS
  rotate(cx, cy, deg) {
    if (!deg) return this;
    const a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = cx, Y = this.h - cy;
    return this.op(`${num4(c)} ${num4(s)} ${num4(-s)} ${num4(c)} ${num(X - c * X + s * Y)} ${num(Y - s * X - c * Y)} cm`);
  }
  image(img, x, y, w, h) {
    return this.op(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(this.h - y - h)} cm /${img.name} Do Q`);
  }
  // y = đường chân chữ; cs = khoảng cách thêm giữa các chữ
  text(font, size, x, y, hex, cs = 0) {
    const t = `BT /${this.doc.fontRes(font)} ${num(size)} Tf 1 0 0 1 ${num(x)} ${num(this.h - y)} Tm <${hex}> Tj ET`;
    return this.op(cs ? `q ${num(cs)} Tc ${t} Q` : t);
  }
  link(x, y, w, h, dest) {
    this.links.push({ rect: [x, this.h - y - h, x + w, this.h - y], dest });
    return this;
  }
}

// ================= Tài liệu =================
export class PDFDoc {
  constructor() { this.pages = []; this.fonts = []; this.images = []; this.gs = new Map(); }
  page(w, h) { const p = new Page(this, w, h); this.pages.push(p); return p; }
  fontRes(f) { if (!f._res) { this.fonts.push(f); f._res = 'F' + this.fonts.length; } return f._res; }
  gstate(a) {
    const k = Math.max(0, Math.min(100, Math.round(a * 100)));
    if (!this.gs.has(k)) this.gs.set(k, 'GA' + k);
    return this.gs.get(k);
  }
  jpeg(bytes, w, h, gray = false) {
    const im = { name: 'I' + (this.images.length + 1), w, h, jpeg: bytes, gray };
    this.images.push(im);
    return im;
  }
  // Ảnh từ điểm ảnh RGBA của canvas (giữ độ trong suốt)
  rgba(px, w, h) {
    const n = w * h, rgbData = new Uint8Array(n * 3), a = new Uint8Array(n);
    let opaque = true;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      rgbData[i * 3] = px[j]; rgbData[i * 3 + 1] = px[j + 1]; rgbData[i * 3 + 2] = px[j + 2];
      a[i] = px[j + 3];
      if (px[j + 3] !== 255) opaque = false;
    }
    const im = { name: 'I' + (this.images.length + 1), w, h, rgb: rgbData, alpha: opaque ? null : a };
    this.images.push(im);
    return im;
  }

  // meta: { title, author, creator, lang }; outline: [{ title, page, y, open, children }]
  async save(meta = {}, outline = [], progress = () => {}) {
    const objs = [null];
    const add = (dict, data = null, zip = false) => { objs.push({ dict, data, zip }); return objs.length - 1; };
    const reserve = () => { objs.push(null); return objs.length - 1; };
    const catalogId = reserve(), pagesId = reserve();

    const fontRes = this.fonts.map(f => `/${f._res} ${R(embedFont(f, add))}`);
    const xobj = this.images.map(im => {
      let id;
      const base = `/Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /BitsPerComponent 8`;
      if (im.jpeg) id = add(`${base} /ColorSpace /${im.gray ? 'DeviceGray' : 'DeviceRGB'} /Filter /DCTDecode`, im.jpeg);
      else {
        const sm = im.alpha ? add(`${base} /ColorSpace /DeviceGray`, im.alpha, true) : 0;
        id = add(`${base} /ColorSpace /DeviceRGB${sm ? ' /SMask ' + R(sm) : ''}`, im.rgb, true);
      }
      return `/${im.name} ${R(id)}`;
    });
    const gs = [...this.gs].map(([k, name]) => `/${name} << /Type /ExtGState /ca ${num(k / 100)} /CA ${num(k / 100)} >>`);
    const resId = add(`/ProcSet [/PDF /Text /ImageB /ImageC] /Font << ${fontRes.join(' ')} >> /XObject << ${xobj.join(' ')} >> /ExtGState << ${gs.join(' ')} >>`);

    const pageIds = this.pages.map(p => (p._id = reserve()));
    const dest = d => `[${R(d.page._id)} /XYZ 0 ${num(d.page.h - (d.y || 0))} null]`;
    this.pages.forEach((p, i) => {
      const content = add('', te.encode(p.ops.join('\n')), true);
      const annots = p.links.map(l => add(`/Type /Annot /Subtype /Link /Rect [${l.rect.map(num).join(' ')}] /Border [0 0 0] /Dest ${dest(l.dest)}`));
      objs[pageIds[i]] = { dict: `/Type /Page /Parent ${R(pagesId)} /MediaBox [0 0 ${num(p.w)} ${num(p.h)}] /Resources ${R(resId)} /Contents ${R(content)}`
        + (annots.length ? ` /Annots [${annots.map(R).join(' ')}]` : '') };
    });
    objs[pagesId] = { dict: `/Type /Pages /Kids [${pageIds.map(R).join(' ')}] /Count ${pageIds.length}` };

    let outlineId = 0;
    if (outline.length) {
      outlineId = reserve();
      const walk = (list, parent) => {
        const ids = list.map(() => reserve());
        let visible = list.length;
        list.forEach((it, i) => {
          let kids = '';
          if (it.children && it.children.length) {
            const sub = walk(it.children, ids[i]);
            kids = ` /First ${R(sub.first)} /Last ${R(sub.last)} /Count ${it.open ? sub.count : -sub.count}`;
            if (it.open) visible += sub.count;
          }
          objs[ids[i]] = { dict: `/Title ${pdfText(it.title)} /Parent ${R(parent)}${i ? ' /Prev ' + R(ids[i - 1]) : ''}`
            + `${i < ids.length - 1 ? ' /Next ' + R(ids[i + 1]) : ''}${kids} /Dest ${dest(it)}` };
        });
        return { first: ids[0], last: ids[ids.length - 1], count: visible };
      };
      const top = walk(outline, outlineId);
      objs[outlineId] = { dict: `/Type /Outlines /First ${R(top.first)} /Last ${R(top.last)} /Count ${top.count}` };
    }
    const infoId = add(`/Title ${pdfText(meta.title)}${meta.author ? ' /Author ' + pdfText(meta.author) : ''} /Creator ${pdfText(meta.creator)} /Producer ${pdfText(meta.creator)} /CreationDate (${pdfDate(new Date())})`);
    objs[catalogId] = { dict: `/Type /Catalog /Pages ${R(pagesId)} /Lang (${meta.lang || 'vi'}) /ViewerPreferences << /DisplayDocTitle true >>`
      + (outlineId ? ` /Outlines ${R(outlineId)}` : '') };

    // Ghi tệp: phần đầu, các đối tượng, bảng vị trí (xref)
    const chunks = [te.encode('%PDF-1.7\n'), new Uint8Array([37, 226, 227, 207, 211, 10])];
    let pos = chunks[0].length + 6;
    const offs = [];
    for (let id = 1; id < objs.length; id++) {
      const o = objs[id];
      if (!o) throw new Error('PDF: thiếu đối tượng ' + id);
      offs[id] = pos;
      let data = o.data, filter = '';
      if (data) {
        if (o.zip) { const z = await deflate(data); if (z) { data = z; filter = ' /Filter /FlateDecode'; } }
        const head = te.encode(`${id} 0 obj\n<< ${o.dict}${filter} /Length ${data.length} >>\nstream\n`);
        const tail = te.encode('\nendstream\nendobj\n');
        chunks.push(head, data, tail);
        pos += head.length + data.length + tail.length;
      } else {
        const s = te.encode(`${id} 0 obj\n<< ${o.dict} >>\nendobj\n`);
        chunks.push(s);
        pos += s.length;
      }
      if (id % 40 === 0) progress(id / objs.length);
    }
    const fid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    chunks.push(te.encode(`xref\n0 ${objs.length}\n0000000000 65535 f \n`
      + offs.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
      + `trailer\n<< /Size ${objs.length} /Root ${R(catalogId)} /Info ${R(infoId)} /ID [<${fid}> <${fid}>] >>\nstartxref\n${pos}\n%%EOF\n`));
    progress(1);
    return new Blob(chunks, { type: 'application/pdf' });
  }
}

function embedFont(f, add) {
  const k = 1000 / f.upm, S = v => Math.round(v * k);
  const data = f.subset();
  const file = add(`/Length1 ${data.length}`, data, true);
  const tag = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => String.fromCharCode(65 + (b % 26))).join('');
  const base = `${tag}+${f.psName}`;
  const desc = add(`/Type /FontDescriptor /FontName /${base} /Flags ${4 | (f.italicAngle ? 64 : 0)} /FontBBox [${f.bbox.map(S).join(' ')}]`
    + ` /ItalicAngle ${num(f.italicAngle)} /Ascent ${S(f.ascent)} /Descent ${S(f.descent)} /CapHeight ${S(f.capHeight)} /StemV 80 /FontFile2 ${R(file)}`);
  const gids = [...f.used.keys()].sort((a, b) => a - b);
  let w = '';
  for (let i = 0; i < gids.length;) {
    let j = i;
    while (j + 1 < gids.length && gids[j + 1] === gids[j] + 1) j++;
    w += `${gids[i]} [${gids.slice(i, j + 1).map(g => S(f.adv(g))).join(' ')}] `;
    i = j + 1;
  }
  const cid = add(`/Type /Font /Subtype /CIDFontType2 /BaseFont /${base} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >>`
    + ` /FontDescriptor ${R(desc)} /DW 1000 /W [${w}] /CIDToGIDMap /Identity`);
  const tu = add('', te.encode(toUnicodeCMap(f.used)), true);
  return add(`/Type /Font /Subtype /Type0 /BaseFont /${base} /Encoding /Identity-H /DescendantFonts [${R(cid)}] /ToUnicode ${R(tu)}`);
}
