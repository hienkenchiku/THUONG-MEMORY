// sync.js — đồng bộ dữ liệu trên máy với Google Drive.
//
// Trên Drive, ứng dụng tạo:
//   📁 Kệ Nhật Ký/
//      ├─ ke-nhat-ky-du-lieu.json   (tất cả sách + trang nhật ký, dạng chữ)
//      └─ 📁 Ảnh và âm thanh/       (mỗi ảnh / đoạn ghi âm là một tệp)
//
// Cách gộp: so từng cuốn sách / từng trang theo thời điểm sửa (updatedAt) — bản sửa sau cùng được giữ.
// Xóa = đánh dấu "deleted" để máy khác cũng biết mà xóa theo.

import * as db from './db.js';
import * as drive from './drive.js';

const DATA_NAME = 'ke-nhat-ky-du-lieu.json';
const MEDIA_GRACE = 2 * 24 * 3600 * 1000; // ảnh không còn dùng quá 2 ngày mới dọn

function mergeRecords(local, remote) {
  const localMap = new Map(local.map(r => [r.id, r]));
  const merged = new Map();
  const toLocal = [];
  for (const r of remote || []) {
    if (!r || !r.id) continue;
    merged.set(r.id, r);
    const l = localMap.get(r.id);
    if (!l || (r.updatedAt || 0) > (l.updatedAt || 0)) toLocal.push(r);
  }
  for (const l of local) {
    const r = merged.get(l.id);
    if (!r || (l.updatedAt || 0) >= (r.updatedAt || 0)) merged.set(l.id, l);
  }
  return { merged: [...merged.values()], toLocal };
}

function referencedMedia(entries, books) {
  const s = new Set();
  for (const e of entries) {
    if (e.deleted) continue;
    for (const b of e.blocks || []) if (b.mediaId) s.add(b.mediaId);
  }
  for (const b of books) if (!b.deleted && b.coverMediaId) s.add(b.coverMediaId);
  return s;
}

const EXT = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp', 'image/heic': '.heic',
  'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/aac': '.aac', 'audio/mpeg': '.mp3',
  'audio/webm': '.webm', 'audio/ogg': '.ogg', 'audio/wav': '.wav', 'audio/x-wav': '.wav',
};
const extOf = mime => EXT[(mime || '').split(';')[0]] || '';

export async function syncNow(progress = () => {}) {
  progress('Đang kết nối Google Drive…');
  const rootId = await drive.ensureFolder('Kệ Nhật Ký', 'root');
  const mediaFolderId = await drive.ensureFolder('Ảnh và âm thanh', 'media', rootId);

  progress('Đang đọc dữ liệu trên Drive…');
  const dataFile = await drive.findByRole('data', rootId);
  let remote = { books: [], entries: [], media: [] };
  if (dataFile) {
    const r = await drive.download(dataFile.id);
    const text = await r.text();
    if (text.trim()) {
      try { remote = JSON.parse(text); } catch { throw new Error('Tệp dữ liệu trên Drive bị hỏng — hãy dùng tệp sao lưu'); }
    }
  }

  const [lb, le, lm] = await Promise.all([db.getAll('books'), db.getAll('entries'), db.getAll('media')]);
  const B = mergeRecords(lb, remote.books);
  const E = mergeRecords(le, remote.entries);
  const M = mergeRecords(lm, remote.media);

  await db.putIfNewer('books', B.toLocal);
  await db.putIfNewer('entries', E.toLocal);
  const wroteMedia = await db.putIfNewer('media', M.toLocal);
  for (const m of wroteMedia) if (m.deleted) await db.del('blobs', m.id);

  // Dọn ảnh / âm thanh không còn trang nào dùng (đưa vào Thùng rác Drive, khôi phục được 30 ngày)
  const refs = referencedMedia(E.merged, B.merged);
  const now = Date.now();
  for (const m of M.merged) {
    if (m.deleted || refs.has(m.id) || now - (m.createdAt || 0) < MEDIA_GRACE) continue;
    if (m.driveId) await drive.trash(m.driveId);
    m.deleted = true;
    m.updatedAt = now;
    await db.put('media', m);
    await db.del('blobs', m.id);
  }

  // Tải lên ảnh / âm thanh mới
  const pending = M.merged.filter(m => !m.deleted && !m.driveId);
  let i = 0;
  for (const m of pending) {
    i++;
    const rec = await db.get('blobs', m.id);
    if (!rec || !rec.data) continue;
    progress(`Đang tải lên ${m.kind === 'audio' ? 'âm thanh' : 'ảnh'} ${i}/${pending.length}…`);
    const f = await drive.upload(new Blob([rec.data], { type: m.mime || 'application/octet-stream' }), {
      name: m.id + extOf(m.mime),
      parents: [mediaFolderId],
      appProperties: { nhatkyRole: 'item', nhatkyId: m.id },
    });
    m.driveId = f.id;
    m.updatedAt = Date.now();
    await db.put('media', m);
  }

  progress('Đang lưu lên Drive…');
  const doc = {
    app: 'ke-nhat-ky',
    version: 1,
    savedAt: Date.now(),
    books: B.merged,
    entries: E.merged,
    media: M.merged.filter(m => m.driveId || m.deleted),
  };
  const blob = new Blob([JSON.stringify(doc)], { type: 'application/json' });
  if (dataFile) await drive.updateContent(dataFile.id, blob);
  else await drive.upload(blob, { name: DATA_NAME, parents: [rootId], mimeType: 'application/json', appProperties: { nhatkyRole: 'data' } });

  await db.setMeta('lastSync', Date.now());
  return { changed: B.toLocal.length + E.toLocal.length };
}

// Tải một ảnh / âm thanh từ Drive về máy (khi mở trang cần xem)
export async function fetchBlob(meta) {
  const r = await drive.download(meta.driveId);
  const data = await r.arrayBuffer();
  await db.put('blobs', { id: meta.id, data });
  return data;
}
