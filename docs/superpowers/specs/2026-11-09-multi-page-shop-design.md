# Thiết kế: Web bán hàng móc len nhiều trang (SEO)

Ngày: 2026-11-09
Trạng thái: chờ duyệt

## 1. Mục tiêu và lý do

Hiện tại web là một trang duy nhất: mọi sản phẩm nằm trong modal JavaScript, chỉ có một URL,
không có liên kết nội bộ thật và công cụ tìm kiếm không thể index từng sản phẩm.

Mục tiêu của lần thay đổi này:

- Mỗi sản phẩm có **URL riêng**, chia sẻ được lên Facebook/Zalo, Google index được.
- Có **trang danh mục** và **breadcrumb**, tạo liên kết nội bộ rõ ràng.
- Thêm **JSON-LD, sitemap.xml, robots.txt** để SEO cơ bản đúng chuẩn.
- Giữ nguyên giao diện, giỏ hàng và luồng đặt hàng hiện có.
- Không dùng framework, không cần backend; build bằng Node thuần, không thêm thư viện.

## 2. Phạm vi

### Làm

- 16 trang HTML tĩnh: 1 trang chủ, 3 trang danh mục, 12 trang sản phẩm.
- Trang 404 (dùng được trên GitHub Pages/Netlify).
- Liên kết nội bộ: logo, menu, breadcrumb, chip danh mục, thẻ sản phẩm, sản phẩm liên quan, footer.
- SEO: title/meta description riêng, canonical, Open Graph/Twitter, JSON-LD Product + BreadcrumbList.
- `sitemap.xml`, `robots.txt`.
- Script build sinh toàn bộ HTML từ dữ liệu + template.
- Script kiểm tra liên kết nội bộ (báo file/asset/anchor thiếu).
- Giỏ hàng, đặt hàng, tìm kiếm, sắp xếp, quick-add vẫn hoạt động trên các trang.

### Không làm

- Không có backend, thanh toán online, quản trị sản phẩm, tài khoản khách.
- Không có blog, đa ngôn ngữ, đánh giá sản phẩm.
- Không đổi nhận diện thương hiệu, bố cục tổng thể hay nội dung sản phẩm (giữ nguyên ảnh, mô tả).
- Không dùng React/Vue/Next.js hay dịch vụ CMS.

### Anti-goals (làm xong vẫn tính là thất bại nếu)

- Nội dung sản phẩm chỉ render bằng JavaScript (Google không thấy).
- Phải chạy server Node mới xem được web.
- Link nội bộ chết, breadcrumb sai thứ bậc, hoặc sitemap trỏ tới URL không tồn tại.
- Làm mất tính năng giỏ hàng/đặt hàng đang chạy.

## 3. Quyết định đã chốt

- **Cách 2 do bạn chọn:** tách trang thật, không chỉ thêm hash vào một trang.
- **Dùng Node build script, không framework.** HTML cuối cùng là file tĩnh, deploy ở đâu cũng được.
- **Giữ nguyên giao diện hiện tại**; chỉ thay modal bằng trang chi tiết.
- **ID sản phẩm giữ nguyên** (`tulip-set`, `bunny`…) để giỏ hàng đã lưu trong localStorage của khách không bị mất.
- **Slug URL mới, không dấu**, tách khỏi ID.

## 4. Bản đồ URL

| Trang | URL |
|---|---|
| Trang chủ | `/index.html` |
| Tất cả sản phẩm | `/index.html#san-pham` |
| Danh mục Hoa móc len | `/hoa-moc-len.html` |
| Danh mục Thú bông & móc khóa | `/thu-bong-moc-khoa.html` |
| Danh mục Nguyên liệu | `/nguyen-lieu-moc-len.html` |
| Chi tiết sản phẩm | `/san-pham/<slug>.html` |
| Sitemap | `/sitemap.xml` |
| Robots | `/robots.txt` |
| 404 | `/404.html` |

Slug 12 sản phẩm:

`chau-hoa-tulip-cuc-moc-len`, `bo-3-chau-tulip-mini`, `bo-hoa-huong-duong-moc-len`,
`chau-hoa-lan-chuong`, `tho-moc-len`, `moc-khoa-gau-panda`, `meo-moc-len-deo-tui`,
`vit-moc-len`, `len-milk-cotton-50g`, `len-nhung-dua`, `kim-khau-len`, `ghim-danh-dau-mui`.

Quy ước: URL tương đối để chạy được cả khi mở file trực tiếp, khi deploy domain gốc hoặc thư mục con.
Canonical/OG dùng domain tuyệt đối lấy từ file cấu hình.

## 5. Cấu trúc file

```
index.html                      # sinh tự động
hoa-moc-len.html                # sinh tự động
thu-bong-moc-khoa.html          # sinh tự động
nguyen-lieu-moc-len.html        # sinh tự động
san-pham/*.html                 # 12 trang sinh tự động
sitemap.xml, robots.txt, 404.html
assets/css/style.css
assets/js/data.js               # nguồn dữ liệu sản phẩm + danh mục + cấu hình shop
assets/js/app.js                # giỏ hàng, tìm kiếm, đặt hàng (dùng chung)
assets/img/*
src/layout.html                 # khung trang + placeholder
src/partials/                   # header, footer, giỏ hàng
src/pages/                      # home, category, product, 404
build.mjs                       # sinh HTML + sitemap + robots
scripts/check-links.mjs         # kiểm tra link nội bộ
README.md
```

`assets/js/data.js` vừa chạy được trên trình duyệt (script thường), vừa `require()` được trong Node.
Không cần copy dữ liệu, không có nguy cơ lệch giữa build và trình duyệt.

## 6. Nội dung từng loại trang

### Trang chủ
Giữ hero, cam kết, giới thiệu, liên hệ như hiện tại. Phần sản phẩm:
- Chip danh mục trở thành **link** tới 3 trang danh mục; "Tất cả" trỏ `#san-pham`.
- Thẻ sản phẩm là link tới trang chi tiết; nút "+" vẫn quick-add.
- Tìm kiếm/sắp xếp vẫn lọc phía client trên 12 sản phẩm.
- Thêm khối "Danh mục" với 3 thẻ link lớn (ảnh đại diện + mô tả ngắn).

### Trang danh mục
- Breadcrumb: Trang chủ / Tên danh mục.
- H1, mô tả danh mục, ảnh đại diện.
- Grid sản phẩm (link tới từng sản phẩm, có quick-add).
- Khối "Danh mục khác" link sang 2 danh mục còn lại.

### Trang sản phẩm
- Breadcrumb: Trang chủ / Danh mục / Tên sản phẩm.
- Ảnh lớn, tên, giá, mô tả, thông số.
- Chọn số lượng + thêm vào giỏ.
- Khối "Sản phẩm cùng danh mục" (tối đa 4) để tăng liên kết nội bộ.
- JSON-LD Product + BreadcrumbList.

### 404
Thông báo ngắn + link về trang chủ và 3 danh mục.

## 7. SEO

- Mỗi trang có `<title>`, meta description, canonical, OG/Twitter riêng.
- `og:image` trỏ ảnh sản phẩm/ảnh danh mục (URL tuyệt đối).
- JSON-LD:
  - Product: name, image, description, sku, brand, offers (VND, InStock, url).
  - BreadcrumbList ở trang danh mục và sản phẩm.
  - Organization + WebSite ở trang chủ.
- `sitemap.xml` gồm 16 URL, `lastmod` = ngày build.
- `robots.txt` cho phép tất cả, trỏ sitemap.
- Mỗi trang chỉ có một H1; ảnh có alt mô tả.
- Footer xuất hiện trên mọi trang với link 3 danh mục + liên hệ.

Domain mặc định trong cấu hình: `https://moclennhabong.vn` (placeholder, đổi một chỗ là toàn bộ canonical/sitemap đổi theo).

## 8. Build và kiểm tra

`node build.mjs`:
1. Đọc `assets/js/data.js`, validate: ID/slug duy nhất, file ảnh tồn tại, danh mục hợp lệ.
2. Render layout + partial + từng trang, thay placeholder `{{PREFIX}}` (`""` hoặc `"../"`).
3. Ghi 16 trang + `404.html`, sinh `sitemap.xml`, `robots.txt`.
4. In báo cáo: số trang, số URL sitemap.

`node scripts/check-links.mjs`:
- Quét mọi `href`/`src` nội bộ trong file HTML sinh ra.
- Báo lỗi nếu file/asset/anchor không tồn tại; exit code khác 0 khi có lỗi.

Không thêm dependency; chỉ dùng `fs`, `path`, `url` của Node.

## 9. Ảnh hưởng tới tính năng hiện có

- Modal chi tiết sản phẩm bị bỏ; bấm thẻ sản phẩm chuyển sang trang chi tiết.
- Quick-add vẫn hoạt động, dùng chung `assets/js/app.js` và dữ liệu trong `data.js`.
- Giỏ hàng vẫn lưu `moclen-cart-v1`, khôi phục theo ID sản phẩm.
- Checkout giữ nguyên; "Tiếp tục xem sản phẩm" trỏ về trang chủ.
- Tìm kiếm/sắp xếp chỉ chạy trên trang chủ (nơi có đủ 12 sản phẩm).

## 10. Tiêu chí nghiệm thu

- [ ] `node build.mjs` chạy thành công, sinh đủ 16 trang + 404 + sitemap + robots.
- [ ] `node scripts/check-links.mjs` báo 0 link hỏng.
- [ ] Mỗi trang có title/meta/canonical riêng, không trùng nhau.
- [ ] JSON-LD của từng trang parse được bằng `JSON.parse`.
- [ ] Sitemap có đúng 16 URL và tất cả file tương ứng tồn tại.
- [ ] Từ trang chủ đi tới được mọi sản phẩm chỉ bằng click link (breadcrumb, chip, thẻ sản phẩm).
- [ ] Thêm giỏ từ trang chủ, trang danh mục và trang sản phẩm đều hoạt động; tải lại trang vẫn còn giỏ.
- [ ] Đặt hàng từ trang sản phẩm hiện đúng tóm tắt và mã đơn.
- [ ] Mobile 390px không tràn ngang; menu, breadcrumb, grid hiển thị đúng.
- [ ] Không lỗi console trên trang chủ, một trang danh mục và một trang sản phẩm.
- [ ] Toàn bộ ảnh cũ vẫn hiển thị, không có ảnh vỡ.

## 11. Việc còn để ngỏ (không chặn build)

- **Tên miền thật** dùng cho canonical/sitemap: mặc định placeholder, đổi trong `assets/js/data.js`.
- **Nơi deploy** (GitHub Pages/Netlify/hosting riêng): dùng đường dẫn tương đối nên không ảnh hưởng cấu trúc; nếu deploy thư mục con vẫn chạy.
- Có muốn thêm trang "Tất cả sản phẩm" riêng ngoài `index.html#san-pham` hay không: mặc định không, vì trang chủ đã liệt kê đủ và tránh trùng nội dung.
