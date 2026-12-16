// drive.js — đăng nhập Google và gọi Google Drive API (v3) thẳng từ trình duyệt.
// Không cần máy chủ riêng → không tốn phí. Quyền xin là "drive.file":
// ứng dụng CHỈ thấy các tệp do chính nó tạo, không đọc được tệp khác trong Drive của bạn.

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
export const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const TOKEN_KEY = 'nk_token';
const SIMPLE_LIMIT = 4.5 * 1024 * 1024; // tệp lớn hơn thì tải lên kiểu "resumable"

export class AuthError extends Error {
  constructor(msg = 'Cần đăng nhập Google') { super(msg); this.name = 'AuthError'; }
}

// Địa chỉ quay về sau khi đăng nhập — phải khai báo đúng trong Google Cloud Console.
export function redirectUri() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

// ---------- Đăng nhập (OAuth 2.0, chuyển trang — chạy được cả khi ứng dụng cài trên màn hình chính iPhone) ----------
export function signIn(clientId, loginHint) {
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem('nk_oauth_state', state);
  localStorage.setItem('nk_return_hash', location.hash && !location.hash.includes('access_token') ? location.hash : '#/');
  const p = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: 'token',
    scope: SCOPE,
    include_granted_scopes: 'true',
    state,
  });
  if (loginHint) p.set('login_hint', loginHint);
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p.toString());
}

// Gọi khi ứng dụng khởi động: nếu vừa quay về từ trang đăng nhập Google thì lấy mã truy cập.
export function handleRedirect() {
  const h = location.hash || '';
  if (!/(^|[#&])(access_token|error)=/.test(h)) return null;
  const p = new URLSearchParams(h.replace(/^#/, ''));
  const expected = localStorage.getItem('nk_oauth_state');
  const back = localStorage.getItem('nk_return_hash') || '#/';
  localStorage.removeItem('nk_oauth_state');
  localStorage.removeItem('nk_return_hash');
  history.replaceState(null, '', location.pathname + location.search + back);
  if (p.get('error')) return { error: p.get('error') };
  if (!expected || p.get('state') !== expected) return { error: 'state_mismatch' };
  const granted = p.get('scope') || '';
  if (granted && !granted.includes('drive.file')) return { error: 'scope_denied' };
  const expiresIn = Number(p.get('expires_in')) || 3600;
  localStorage.setItem(TOKEN_KEY, JSON.stringify({ t: p.get('access_token'), exp: Date.now() + expiresIn * 1000 - 60000 }));
  return { ok: true };
}

export function token() {
  try {
    const o = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
    if (o && o.t && o.exp > Date.now()) return o.t;
  } catch { /* bỏ qua */ }
  return null;
}
export const hasToken = () => !!token();

export function tokenMinutesLeft() {
  try {
    const o = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
    return o ? Math.max(0, Math.round((o.exp - Date.now()) / 60000)) : 0;
  } catch { return 0; }
}

export async function signOut({ revoke = true } = {}) {
  const t = token();
  localStorage.removeItem(TOKEN_KEY);
  if (t && revoke) {
    try {
      await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'token=' + encodeURIComponent(t),
      });
    } catch { /* không sao */ }
  }
}

// ---------- Gọi API ----------
async function call(url, opts = {}) {
  const t = token();
  if (!t) throw new AuthError();
  let r;
  try {
    r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + t } });
  } catch {
    throw new Error('Không kết nối được mạng');
  }
  if (r.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    throw new AuthError('Phiên đăng nhập Google đã hết hạn');
  }
  if (!r.ok) {
    let msg = 'HTTP ' + r.status;
    try { const j = await r.json(); msg = (j.error && j.error.message) || msg; } catch { /* */ }
    const err = new Error('Google Drive: ' + msg);
    err.status = r.status;
    throw err;
  }
  return r;
}

export async function about() {
  const r = await call(`${API}/about?fields=user(displayName,emailAddress)`);
  return r.json();
}

export async function list(q, fields = 'files(id,name,modifiedTime)', orderBy = 'createdTime') {
  const p = new URLSearchParams({ q, fields, spaces: 'drive', pageSize: '100', orderBy });
  const r = await call(`${API}/files?${p.toString()}`);
  return (await r.json()).files || [];
}

// Tìm tệp/thư mục của ứng dụng theo "vai trò" (ghi trong appProperties).
export async function findByRole(role, parentId) {
  let q = `appProperties has { key='nhatkyRole' and value='${role}' } and trashed=false`;
  if (parentId) q += ` and '${parentId}' in parents`;
  const files = await list(q);
  return files[0] || null;
}

export async function ensureFolder(name, role, parentId) {
  const found = await findByRole(role, parentId);
  if (found) return found.id;
  const meta = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    appProperties: { nhatkyRole: role },
  };
  if (parentId) meta.parents = [parentId];
  const r = await call(`${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(meta),
  });
  return (await r.json()).id;
}

function multipartBody(meta, blob) {
  const boundary = 'nhatky' + Math.random().toString(36).slice(2);
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${boundary}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`,
    blob,
    `\r\n--${boundary}--`,
  ]);
  return { body, contentType: `multipart/related; boundary=${boundary}` };
}

async function resumable(method, url, meta, blob) {
  const type = blob.type || 'application/octet-stream';
  const r = await call(url, {
    method,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': type,
      'X-Upload-Content-Length': String(blob.size),
    },
    body: JSON.stringify(meta || {}),
  });
  const loc = r.headers.get('Location');
  if (!loc) throw new Error('Google Drive không trả về địa chỉ tải lên');
  const r2 = await call(loc, { method: 'PUT', headers: { 'Content-Type': type }, body: blob });
  return r2.json();
}

// Tạo tệp mới (meta gồm name, parents, appProperties…)
export async function upload(blob, meta) {
  if (blob.size > SIMPLE_LIMIT) {
    return resumable('POST', `${UPLOAD}/files?uploadType=resumable&fields=id`, meta, blob);
  }
  const { body, contentType } = multipartBody(meta, blob);
  const r = await call(`${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  });
  return r.json();
}

// Ghi đè nội dung một tệp đã có
export async function updateContent(id, blob) {
  if (blob.size > SIMPLE_LIMIT) {
    return resumable('PATCH', `${UPLOAD}/files/${id}?uploadType=resumable&fields=id`, {}, blob);
  }
  const r = await call(`${UPLOAD}/files/${id}?uploadType=media&fields=id`, {
    method: 'PATCH',
    headers: { 'Content-Type': blob.type || 'application/octet-stream' },
    body: blob,
  });
  return r.json();
}

export function download(id) {
  return call(`${API}/files/${id}?alt=media`);
}

// Đưa vào Thùng rác của Drive (khôi phục được trong 30 ngày)
export async function trash(id) {
  try {
    await call(`${API}/files/${id}?fields=id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ trashed: true }),
    });
  } catch (e) {
    if (e.status === 404) return; // đã bị xóa từ trước
    throw e;
  }
}
