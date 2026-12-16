# 📚 Kệ Nhật Ký — Hướng dẫn cài đặt và sử dụng

Ứng dụng nhật ký dạng **kệ sách**: mỗi ngăn kệ là một chủ đề, mỗi cuốn sách là một tập nhật ký.
Mỗi trang có thể chứa **chữ viết, bài thơ, ảnh, ghi âm và tệp âm thanh**.

- Chạy trên **iPhone / iPad** (cài lên màn hình chính như ứng dụng thật) và trên **mọi trình duyệt máy tính**.
- Dùng được **khi không có mạng**: dữ liệu luôn được lưu ngay trên máy.
- **Đồng bộ miễn phí qua Google Drive** của chính bạn: viết trên iPhone, đọc trên máy tính và ngược lại.
- **Chi phí: 0 đồng.** Không có máy chủ riêng, không quảng cáo, không thuê bao.

> **Vì sao không phải ứng dụng trên App Store?** Muốn đưa ứng dụng lên App Store, Apple thu phí tài khoản nhà phát triển
> 99 USD mỗi năm. Kệ Nhật Ký là một *ứng dụng web cài được* (PWA): mở bằng Safari rồi “Thêm vào MH chính”,
> nó có biểu tượng riêng, chạy toàn màn hình, không thanh địa chỉ, và hoàn toàn miễn phí.

---

## Bước 1 — Đưa ứng dụng lên mạng (GitHub Pages, miễn phí)

1. Tạo tài khoản tại <https://github.com> (miễn phí).
2. Bấm **New repository** → đặt tên `ke-nhat-ky` → chọn **Public** → **Create repository**.
   *(Chỉ mã nguồn ứng dụng là công khai. Nhật ký của bạn **không** nằm ở đây — chúng nằm trên máy bạn và trong Google Drive của bạn.)*
3. Trong trang repository vừa tạo, bấm **uploading an existing file**, rồi **kéo thả toàn bộ nội dung bên trong**
   thư mục `ke-nhat-ky` (gồm `index.html`, `config.js`, `sw.js`, `manifest.webmanifest`, `HUONG_DAN.md` và các thư mục
   `css`, `js`, `icons`, `fonts`) → bấm **Commit changes**.
   *Lưu ý: kéo các tệp bên trong, để `index.html` nằm ngay ở gốc repository.*
4. Vào **Settings → Pages** → mục *Build and deployment*: **Source = Deploy from a branch**, **Branch = main**, thư mục **/(root)** → **Save**.
5. Đợi 1–2 phút, trang Pages hiện địa chỉ dạng:
   `https://TEN-GITHUB-CUA-BAN.github.io/ke-nhat-ky/` — đây là địa chỉ ứng dụng của bạn.

*(Cách khác cũng miễn phí: Cloudflare Pages hoặc Netlify — chỉ cần thư mục này, không cần cài gì thêm.)*

Đến đây ứng dụng đã dùng được (lưu trên máy). Bước 2 để bật đồng bộ Google Drive.

---

## Bước 2 — Tạo Google Client ID để kết nối Drive (miễn phí, làm một lần, khoảng 10 phút)

Google yêu cầu mỗi ứng dụng muốn truy cập Drive phải có một “mã khách” (Client ID). Tạo mã này **không mất phí**
và Google Drive API cũng không tính phí.

1. Mở <https://console.cloud.google.com> → đăng nhập tài khoản Google của bạn.
   *Nếu hiện “Google Cloud access blocked”: từ 29/6/2026 Google Cloud bắt buộc **Xác minh 2 bước**. Vào
   <https://myaccount.google.com/security> → **Xác minh 2 bước** → **Bật**, đợi vài phút rồi mở lại Google Cloud.*
2. Ở thanh trên cùng bấm chọn dự án → **New Project** → tên `Ke Nhat Ky` → **Create**. Chọn dự án vừa tạo.
3. Vào **APIs & Services → Library** → tìm **Google Drive API** → **Enable**.
4. Vào **Google Auth Platform** (tên cũ: *OAuth consent screen*) → **Get started**:
   - *App name*: `Kệ Nhật Ký` · *User support email*: email của bạn
   - *Audience*: **External**
   - *Contact information*: email của bạn → đồng ý điều khoản → **Create**.
5. Mục **Data Access** → **Add or remove scopes** → tích dòng
   `.../auth/drive.file` (*See, edit, create, and delete only the specific Google Drive files you use with this app*)
   → **Update** → **Save**.
   *Đây là quyền hẹp nhất: ứng dụng chỉ thấy được các tệp do chính nó tạo, không đọc được tệp nào khác trong Drive của bạn.*
6. Mục **Audience**:
   - Cách đơn giản: bấm **Publish app** (chuyển sang *In production*). Vì chỉ dùng quyền `drive.file` (loại không nhạy cảm),
     Google thường không bắt thẩm định ứng dụng.
     Nút này chỉ bấm được khi mục **Branding** đã có đủ (điền xong bấm **Save**):
     *Application home page* = địa chỉ ứng dụng (ví dụ `https://TEN-GITHUB-CUA-BAN.github.io/ke-nhat-ky/`),
     *Application privacy policy link* = địa chỉ đó thêm `rieng-tu.html` (trang chính sách quyền riêng tư có sẵn trong thư mục),
     *Authorized domains* = `TEN-GITHUB-CUA-BAN.github.io`.
   - Hoặc để chế độ *Testing* và thêm email của bạn (và người thân dùng chung) vào **Test users**.
     Ở chế độ này Google có thể bắt cấp quyền lại sau mỗi 7 ngày.
7. Mục **Clients** → **Create client** → *Application type* = **Web application** → *Name* = `Ke Nhat Ky web`:
   - **Authorized JavaScript origins** → *Add URI*: `https://TEN-GITHUB-CUA-BAN.github.io`
   - **Authorized redirect URIs** → *Add URI*: `https://TEN-GITHUB-CUA-BAN.github.io/ke-nhat-ky/`
     *(có dấu `/` ở cuối; địa chỉ chính xác cũng hiện trong ứng dụng ở Cài đặt → Thiết lập Google Client ID, có nút “Chép”)*
   - **Create** → chép **Client ID** (dạng `1234567890-abc...xyz.apps.googleusercontent.com`). Không cần *Client secret*.
8. Dán Client ID vào ứng dụng, chọn một trong hai cách:
   - **Nên dùng:** mở tệp `config.js` trên GitHub (bấm biểu tượng bút chì để sửa), dán vào giữa hai dấu nháy
     `googleClientId: 'DÁN-VÀO-ĐÂY'` → *Commit changes*. Mọi máy đều dùng được ngay.
   - Hoặc: mở ứng dụng → **Cài đặt** (nút hai thanh trượt ở góc trên bên phải màn hình kệ sách) → mở *Thiết lập Google Client ID* → dán vào ô *Google OAuth Client ID* → **Lưu Client ID** (chỉ áp dụng cho máy đó).

> Client ID **không phải mật khẩu**, để công khai trong `config.js` không sao: Google chỉ cho đăng nhập quay về đúng
> địa chỉ bạn đã khai báo ở mục 7.

---

## Bước 3 — Cài lên iPhone / iPad

1. Mở **Safari**, vào địa chỉ `https://TEN-GITHUB-CUA-BAN.github.io/ke-nhat-ky/`.
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên ↑) → **Thêm vào MH chính** → **Thêm**.
3. Mở **Kệ Nhật Ký** từ biểu tượng trên màn hình chính.
4. Vào **Cài đặt** (nút hai thanh trượt ở góc trên bên phải) → **Kết nối Google Drive** → đăng nhập Google → **Cho phép**.

> Bản cài trên màn hình chính có bộ nhớ riêng, tách khỏi tab Safari. Hãy kết nối Drive **ngay trong bản đã cài**.

Trên máy tính (Chrome / Edge): mở địa chỉ trên, bấm biểu tượng **Cài đặt ứng dụng** ở thanh địa chỉ (nếu muốn), rồi kết nối Drive tương tự.

---

## Cách dùng

| Việc | Cách làm |
|---|---|
| Kệ sách | Mỗi **chủ đề** là một ngăn kệ. Số ở chân gáy là số trang; cuốn vừa viết gần nhất có **dải ruy băng** rủ xuống mép kệ. Phía trên là lời chào, số ngày viết liền và **gợi ý viết hôm nay** — chạm vào gợi ý để viết ngay vào cuốn vừa dùng. |
| Thêm cuốn sách | Nút **＋ Cuốn mới** ở góc dưới, hoặc nút **＋** ở đầu mỗi ngăn kệ. Đặt tên, **chủ đề**, lời đề tựa, màu bìa, biểu tượng in nhũ trên gáy (hoặc gõ một emoji bất kỳ), kiểu gáy, kiểu chữ. Ô bên trái cho xem trước gáy sách. |
| Mở sách | Chạm vào gáy sách — bìa sẽ lật mở. Trang trái: bìa trong + **mục lục** theo tháng. Trang phải: trang nhật ký. Trên điện thoại hiện từng trang một. |
| Viết trang mới | Nút **Viết trang mới** (hình cây bút). Chọn ngày, tiêu đề, tâm trạng, rồi thêm các khối: |
| · Đoạn văn | Chữ viết trên giấy có dòng kẻ. |
| · Bài thơ | Căn giữa, chữ nghiêng, có tên bài. |
| · Ảnh | Chụp hoặc chọn nhiều ảnh một lần; ảnh tự thu nhỏ (cạnh dài 1600 px) cho nhẹ. Chạm ảnh để xem to. |
| · Ghi âm | Ghi giọng nói bằng micro, nghe lại rồi thêm vào trang. |
| · Âm thanh | Chọn tệp nhạc / âm thanh có sẵn trong máy (tối đa 40 MB mỗi tệp). Âm thanh hiện thành trình phát có dạng sóng: chạm nút tròn để nghe, chạm vào dạng sóng để tua. |
| Sắp xếp khối | Nút mũi tên lên / xuống và nút thùng rác ở góc trên mỗi khối khi đang sửa. |
| Lưu | **Tự động** khi gõ (góc trên hiện “Đã lưu”). Bấm **Xong** để về chế độ đọc. |
| Lật trang | Nút *Trang trước / Trang sau*, **vuốt trái / phải** trên điện thoại, phím ← → trên máy tính. |
| Tìm kiếm | Nút **kính lúp** ở góc trên — tìm trong mọi cuốn sách, gõ không dấu vẫn được. |
| Đồng bộ | Nút **đám mây** ở góc trên. Chấm nhỏ trên nút: xanh lá = đã đồng bộ · cam = cần đăng nhập lại (chạm để đăng nhập) · đỏ = lỗi (chạm để thử lại) · xám = chưa kết nối. |
| Giao diện sáng / tối | Cài đặt → **Giao diện**: *Tự động* (theo chế độ sáng / tối của điện thoại), *Sáng* hoặc *Tối*. Chế độ tối dùng trang giấy sẫm, chữ sáng, có ngọn nến thắp trên kệ. |
| Khóa | Cài đặt → **Đặt mã PIN** (4–6 số). Rời ứng dụng quá 1 phút sẽ phải nhập lại. |
| Sao lưu bằng tệp | Cài đặt → **Xuất tệp sao lưu** (gồm cả ảnh, âm thanh) / **Nhập từ tệp sao lưu**. |
| Xuất PDF | Trong cuốn sách: nút **Xuất PDF** dưới tên sách. Muốn gộp nhiều cuốn vào một tệp: Cài đặt → **Xuất PDF…** rồi tích các cuốn cần xuất. Mỗi cuốn thành một cuốn sách PDF: bìa màu, trang đề tựa, **mục lục bấm được**, rồi từng trang nhật ký với chữ, thơ, ảnh polaroid. Chọn khổ **A5** (như cuốn sổ) hoặc **A4**; có thể chọn *bản để in ở nhà* (nền trắng, đỡ tốn mực) và *nén ảnh* cho tệp nhẹ để gửi qua Zalo, email. Âm thanh không phát được trong PDF nên chỉ hiện tên và độ dài. Trên iPhone: tạo xong bấm **Lưu / Chia sẻ** → *Lưu vào Tệp*, *In*, gửi Zalo…; trên máy tính tệp tự tải về. Tệp được tạo ngay trên máy, không gửi đi đâu; lần đầu cần mạng để tải phông chữ (khoảng 1 MB), sau đó xuất được cả khi không có mạng. |

---

## Dữ liệu nằm ở đâu?

- **Trên máy**: trong bộ nhớ của trình duyệt (IndexedDB). Viết lúc không có mạng vẫn được, lần sau có mạng sẽ tự đồng bộ.
- **Trên Google Drive**: thư mục **Kệ Nhật Ký**, gồm:
  - `ke-nhat-ky-du-lieu.json` — tất cả sách và trang (dạng chữ),
  - thư mục **Ảnh và âm thanh** — mỗi ảnh / đoạn ghi âm là một tệp.

  Có thể đổi tên thư mục, nhưng **đừng xóa hay sửa các tệp bên trong**.
- **Gộp giữa các máy**: mỗi trang giữ **bản sửa sau cùng**. Tránh sửa *cùng một trang* trên hai máy khi chưa đồng bộ.
- Trang hay sách bị xóa sẽ bị xóa ở mọi máy sau khi đồng bộ. Ảnh / âm thanh không còn trang nào dùng được chuyển vào
  **Thùng rác của Drive** sau 2 ngày (Drive giữ 30 ngày, khôi phục được).
- Ảnh trên máy mới được tải từ Drive **khi mở trang cần xem** (đỡ tốn bộ nhớ iPhone). Muốn xem khi không có mạng:
  Cài đặt → **Tải mọi ảnh & âm thanh về máy**.

---

## Những giới hạn nên biết

- **Đăng nhập Google hết hạn sau khoảng 1 giờ** (vì không có máy chủ riêng để giữ phiên). Khi nút đám mây có chấm cam,
  chạm vào là đăng nhập lại (thường chỉ một chạm). Trong lúc đó vẫn viết bình thường, dữ liệu nằm trên máy.
- **iPhone**: nên dùng bản đã “Thêm vào MH chính”. Nếu chỉ mở trong tab Safari, iOS có thể xóa dữ liệu của trang web ít
  dùng sau 7 ngày — có Google Drive thì không mất, chỉ cần kết nối lại.
- **Ghi âm trên máy tính** (Chrome) có thể ra định dạng `.webm`; iPhone đời cũ (iOS dưới 17) có thể không phát được.
  Ghi âm trên iPhone (`.m4a`) thì phát được ở mọi nơi.
- **Dung lượng**: Google Drive miễn phí 15 GB (dùng chung với Gmail, Google Photos). Một ảnh nhật ký thường 200–400 KB,
  một phút ghi âm khoảng 0,5–1 MB.
- **Mã PIN** chỉ là lớp khóa màn hình trên máy đó, không phải mã hóa. Bảo mật thật của nhật ký là tài khoản Google của bạn.

---

## Cập nhật ứng dụng về sau

Khi sửa mã nguồn: mở `sw.js`, tăng số phiên bản ở dòng `const VERSION = 'ke-nhat-ky-v4'` (ví dụ thành `v5`),
rồi tải các tệp đã sửa lên GitHub. Lần mở tiếp theo, các máy sẽ nhận bản mới.

## Thử trên máy tính (không cần đưa lên mạng)

Trong thư mục `ke-nhat-ky`, chạy:

```
python -m http.server 8765
```

rồi mở <http://localhost:8765>. Muốn thử đồng bộ Drive ở đây thì thêm `http://localhost:8765` vào *Authorized JavaScript
origins* và `http://localhost:8765/` vào *Authorized redirect URIs* (Bước 2, mục 7).

## Các tệp trong thư mục

| Tệp | Vai trò |
|---|---|
| `index.html` | Trang chính |
| `rieng-tu.html` | Chính sách quyền riêng tư (Google cần đường dẫn này để cho Publish app) |
| `config.js` | Nơi dán Google Client ID |
| `css/style.css` | Giao diện kệ sách, trang giấy |
| `js/app.js` | Toàn bộ giao diện và thao tác |
| `js/icons.js` | Biểu tượng nét, biểu tượng in trên gáy sách, đồ trang trí trên kệ |
| `js/db.js` | Lưu dữ liệu trên máy (IndexedDB) |
| `js/drive.js` | Đăng nhập Google, gọi Google Drive API |
| `js/sync.js` | Gộp và đồng bộ dữ liệu với Drive |
| `js/sach-pdf.js` | Dàn trang cuốn nhật ký thành sách PDF (bìa, mục lục, chữ, thơ, ảnh) |
| `js/pdf.js` | Tạo tệp PDF ngay trong trình duyệt (nhúng phông chữ, ảnh, liên kết), không cần thư viện hay máy chủ |
| `fonts/` | Phông chữ nhúng vào PDF (Be Vietnam Pro, Lora, Patrick Hand, Playfair Display — giấy phép SIL OFL, xem các tệp `OFL-*.txt`) |
| `sw.js` | Cho phép mở ứng dụng khi không có mạng |
| `manifest.webmanifest`, `icons/` | Tên, biểu tượng khi cài lên màn hình chính |
