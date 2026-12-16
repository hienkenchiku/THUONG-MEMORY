// sw.js — cho phép mở Kệ Nhật Ký khi không có mạng.
// Khi sửa mã nguồn và đưa lên lại, tăng số phiên bản dưới đây để máy người dùng nhận bản mới.
const VERSION = 'ke-nhat-ky-v4';
const FONTS = 'fonts-v2';
const PDF_FONTS = 'pdf-fonts-v1'; // phông nhúng vào PDF (thư mục fonts/): tải lần đầu xuất PDF rồi giữ lại
const ASSETS = [
  './',
  './index.html',
  './config.js',
  './css/style.css',
  './js/app.js',
  './js/icons.js',
  './js/db.js',
  './js/drive.js',
  './js/sync.js',
  './js/pdf.js',
  './js/sach-pdf.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONTS && k !== PDF_FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Phông chữ Google: lấy từ bộ nhớ đệm trước
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin !== self.location.origin) return; // Google Drive / đăng nhập: không can thiệp

  // Phông để tạo PDF: không đổi, lấy từ bộ nhớ đệm trước (xuất PDF được cả khi không có mạng)
  if (/\/fonts\/[^/]+\.ttf$/.test(url.pathname)) {
    e.respondWith(caches.open(PDF_FONTS).then(async c => {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // Tệp của ứng dụng: lấy mạng trước (để luôn có bản mới), mất mạng thì dùng bản đã lưu
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const res = await fetch(req, { cache: 'no-cache' }); // luôn hỏi máy chủ xem có bản mới không
      if (res.ok) cache.put(req.mode === 'navigate' ? './' : req, res.clone());
      return res;
    } catch {
      const hit = (await cache.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true }))
        || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
      return hit || Response.error();
    }
  })());
});
