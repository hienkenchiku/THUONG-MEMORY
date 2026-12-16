// db.js — lưu dữ liệu ngay trên máy (IndexedDB), dùng được cả khi không có mạng.
// Kho dữ liệu:
//   books   : các cuốn sách (tập nhật ký)
//   entries : các trang nhật ký (mỗi trang thuộc một cuốn)
//   media   : thông tin ảnh / âm thanh (không chứa dữ liệu nặng)
//   blobs   : dữ liệu nhị phân của ảnh / âm thanh (ArrayBuffer)
//   meta    : cài đặt nhỏ (lần đồng bộ cuối…)

const DB_NAME = 'ke-nhat-ky';
const VERSION = 1;
let dbPromise = null;

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        const mk = (name, index) => {
          if (d.objectStoreNames.contains(name)) return;
          const s = d.createObjectStore(name, { keyPath: name === 'meta' ? 'key' : 'id' });
          if (index) s.createIndex(index, index);
        };
        mk('books');
        mk('entries', 'bookId');
        mk('media');
        mk('blobs');
        mk('meta');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Dữ liệu đang bị một cửa sổ khác giữ, hãy đóng các cửa sổ cũ.'));
    });
  }
  return dbPromise;
}

const txDone = tx => new Promise((res, rej) => {
  tx.oncomplete = () => res();
  tx.onerror = () => rej(tx.error);
  tx.onabort = () => rej(tx.error || new Error('Giao dịch bị hủy'));
});
const reqP = r => new Promise((res, rej) => {
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});

export async function getAll(store) {
  const d = await open();
  return reqP(d.transaction(store).objectStore(store).getAll());
}

export async function get(store, key) {
  const d = await open();
  return reqP(d.transaction(store).objectStore(store).get(key));
}

export async function put(store, value) {
  const d = await open();
  const tx = d.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  return txDone(tx);
}

export async function putMany(store, values) {
  if (!values.length) return;
  const d = await open();
  const tx = d.transaction(store, 'readwrite');
  const s = tx.objectStore(store);
  for (const v of values) s.put(v);
  return txDone(tx);
}

export async function del(store, key) {
  const d = await open();
  const tx = d.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  return txDone(tx);
}

// Ghi các bản ghi chỉ khi chúng mới hơn bản đang có (so updatedAt) — trả về các bản đã ghi.
export async function putIfNewer(store, values) {
  if (!values.length) return [];
  const d = await open();
  const tx = d.transaction(store, 'readwrite');
  const s = tx.objectStore(store);
  const written = [];
  for (const v of values) {
    const r = s.get(v.id);
    r.onsuccess = () => {
      const cur = r.result;
      if (!cur || (v.updatedAt || 0) > (cur.updatedAt || 0)) {
        s.put(v);
        written.push(v);
      }
    };
  }
  await txDone(tx);
  return written;
}

export async function getMeta(key, def = null) {
  const r = await get('meta', key);
  return r ? r.value : def;
}

export function setMeta(key, value) {
  return put('meta', { key, value });
}
