# Móc Len Nhà Bông — website bán hàng tĩnh

Website nhiều trang cho tiệm móc len: hoa móc tay, thú bông, móc khóa và nguyên liệu.
Toàn bộ là HTML, CSS và JavaScript thuần — không backend, không framework, không cần cài dependency.

## Chạy thử

```bash
cd /Users/doicanh/Documents/Web
python3 -m http.server 8000
```

Mở <http://localhost:8000>. Nên chạy qua server tĩnh để giỏ hàng `localStorage` và đường dẫn tương đối hoạt động ổn định.

## Build và kiểm tra

```bash
node build.mjs                     # sinh lại toàn bộ HTML + sitemap + robots
node --test                        # test dữ liệu, build và link nội bộ
node scripts/check-links.mjs       # kiểm tra link/anchor hỏng trong site đã build
```

Kết quả mong đợi: `Built 23 pages`, toàn bộ test PASS, `Checked ... links, 0 broken`.

> Các file HTML ở thư mục gốc, các trang trong `san-pham/`, `sitemap.xml`, `robots.txt` và `404.html`
> là **output sinh tự động**. Không sửa trực tiếp — sửa template trong `src/` hoặc dữ liệu trong
> `assets/js/data.js`, rồi chạy `node build.mjs`.
>
> `assets/css/style.css` và `assets/js/app.js` là file nguồn, được sửa trực tiếp.

## Bản đồ 23 trang

| URL | Nội dung |
|---|---|
| `/` | Trang chủ, 12 sản phẩm, 3 thẻ danh mục |
| `/san-pham/` | Tất cả sản phẩm, tìm kiếm và sắp xếp |
| `/ve-tiem` | Về tiệm: câu chuyện, cách làm việc, cam kết |
| `/lien-he` | Liên hệ: Zalo, điện thoại, email, đặt theo mẫu, FAQ |
| `/goc-moc-len/` | Góc móc len: mục lục 3 bài viết |
| `/goc-moc-len/nguoi-moi-hoc-moc-len` | Người mới học móc len cần chuẩn bị gì |
| `/goc-moc-len/cach-moc-hoa-len-don-gian` | Hướng dẫn móc hoa len đơn giản |
| `/goc-moc-len/cach-chon-len-moc` | Chọn len Milk Cotton hay len nhung |
| `/hoa-moc-len` | Danh mục Hoa móc len (4 sản phẩm) |
| `/thu-bong-moc-khoa` | Danh mục Thú bông & móc khóa (4 sản phẩm) |
| `/nguyen-lieu-moc-len` | Danh mục Nguyên liệu móc len (4 sản phẩm) |
| `/san-pham/chau-hoa-tulip-cuc-moc-len` | Chậu hoa tulip & cúc móc len |
| `/san-pham/bo-3-chau-tulip-mini` | Bộ 3 chậu tulip mini |
| `/san-pham/bo-hoa-huong-duong-moc-len` | Bó hoa hướng dương móc len |
| `/san-pham/chau-hoa-lan-chuong` | Chậu hoa lan chuông |
| `/san-pham/tho-moc-len` | Thỏ móc len (bộ 2 bé) |
| `/san-pham/moc-khoa-gau-panda` | Móc khóa gấu & panda |
| `/san-pham/meo-moc-len-deo-tui` | Mèo móc len đeo túi |
| `/san-pham/vit-moc-len` | Vịt móc len |
| `/san-pham/len-milk-cotton-50g` | Len Milk Cotton 50g |
| `/san-pham/len-nhung-dua` | Len nhung đũa |
| `/san-pham/kim-khau-len` | Kim khâu len (bộ 6) |
| `/san-pham/ghim-danh-dau-mui` | Ghim đánh dấu mũi |

Ngoài ra có `404.html`, `sitemap.xml` và `robots.txt`.

## Cấu trúc thư mục

```
.
├── build.mjs                  # build tĩnh, không dependency
├── src/
│   ├── layout.html            # khung HTML + SEO chung
│   ├── partials/              # header, drawer giỏ hàng, footer
│   ├── pages/                 # home, products, about, contact, blog, article
│   └── content/articles.mjs   # nội dung 3 bài Góc móc len
├── assets/
│   ├── css/style.css          # giao diện
│   ├── js/data.js             # SITE, CATEGORIES, PRODUCTS
│   ├── js/app.js              # giỏ hàng, đặt hàng, tìm kiếm, số lượng
│   └── img/                   # ảnh sản phẩm (tên không dấu)
├── tests/                     # test dữ liệu, build, link
├── scripts/check-links.mjs    # kiểm tra link nội bộ
├── san-pham/                  # HTML trang chi tiết (sinh tự động)
├── sản phẩm/                  # ảnh gốc người dùng cung cấp
└── README.md
```

## Chỉnh sửa nội dung

### 1. Thông tin cửa hàng

Sửa object `SITE` đầu file `assets/js/data.js`:

```js
const SITE = {
  name: "Móc Len Nhà Bông",
  domain: "https://moclennhabong.vn",   // đổi khi có tên miền thật
  phone: "0912 345 678",
  zalo: "0912345678",
  zaloUrl: "https://zalo.me/0912345678",
  email: "hello@moclennhabong.vn",
  address: "TP. Hồ Chí Minh",
  hours: "8:00 – 20:00 hằng ngày",
};
```

Thông tin này được điền vào phần Liên hệ, footer và nút gửi Zalo. Sau khi sửa, chạy `node build.mjs`.

### 2. Sản phẩm, giá và slug

Sửa mảng `PRODUCTS` trong `assets/js/data.js`. Mỗi sản phẩm có dạng:

```js
{
  id: "tulip-set",                       // giữ nguyên id cũ để không mất giỏ hàng
  slug: "chau-hoa-tulip-cuc-moc-len",    // dùng cho URL san-pham/<slug>.html
  name: "Chậu hoa tulip & cúc móc len",
  price: 185000,                         // số, đơn vị VNĐ
  category: "hoa",                       // "hoa" | "thu-bong" | "nguyen-lieu"
  image: "assets/img/tulip-set.jpg",
  badge: "Bán chạy",                     // để "" nếu không cần
  badgeTone: "rose",                     // "rose" hoặc "" (xanh sage)
  desc: "Mô tả ngắn…",
  details: ["Chất liệu: len milk cotton", "Kích thước: …"],
}
```

- `id` phải duy nhất và **giữ nguyên** khi đổi tên/giá, vì giỏ hàng lưu theo `id`.
- `slug` phải duy nhất, viết thường, không dấu, chỉ gồm `a-z`, `0-9`, dấu `-`.
- Giá hiện tại là **giá mẫu**; hãy thay bằng giá thật.
- Thêm sản phẩm mới: thêm object vào `PRODUCTS`, thêm ảnh vào `assets/img/`, rồi chạy `node build.mjs`.
- Đổi `slug` sẽ tạo URL mới; nếu site đã lên mạng, nên giữ slug cũ hoặc thêm chuyển hướng.

### 3. Nội dung trang

- Trang chủ: `src/pages/home.html` (hero, cam kết, giới thiệu, liên hệ).
- Trang danh mục: `src/pages/category.html`.
- Trang chi tiết: `src/pages/product.html`.
- Góc móc len: `src/pages/blog.html` (mục lục) và `src/pages/article.html` (khung bài viết);
  nội dung 3 bài nằm trong `src/content/articles.mjs`.
- Header/footer/drawer: `src/partials/`.
- SEO mặc định: `src/layout.html`.
- Màu sắc, font, khoảng cách: biến CSS đầu `assets/css/style.css`.

Sửa xong luôn chạy lại `node build.mjs`.

### 4. Ảnh sản phẩm

Ảnh nằm trong `assets/img/`, tên không dấu. Ảnh gốc vẫn ở `sản phẩm/`.

| File trong `assets/img` | Ảnh gốc |
|---|---|
| `tulip-set.jpg` | `moc-hoa-tulip-bang-len-1241526.jpg` |
| `tulip-mini.jpg` | `moc-hoa-tulip-bang-len-1241527.jpg` |
| `sunflower.jpg` | `moc-hoa-huong-duong-len-1241499.jpg` |
| `lily.jpg` | `sg-11134201-7rbm3-lnlyo8lwb4y07b.jpg` |
| `bunny.jpg` | `13.jpg` |
| `keychain.jpg` | `S2efef8a3416a400e9f69519a8b3e6e9d9.jpg_720x720q80.jpg` |
| `cat.jpg` | `ab3c9d893252f6e833f85707497d8fd3.jpg_720x720q80.jpg` |
| `duck.jpg` | `cach-moc-con-vit-bang-len-1241510.jpg` |
| `yarn-milk-cotton.jpg` | `len milk cotton 50g.jpg` |
| `yarn-velvet.jpg` | `len nhung đũa.jpg` |
| `needles.jpg` | `kim khâu len.jpg` |
| `markers.jpg` | `ghim đánh dấu.jpg` |

## Đổi tên miền

1. Sửa `SITE.domain` trong `assets/js/data.js`.
2. Chạy `node build.mjs`.
3. Kiểm tra lại canonical/OG trong HTML, `sitemap.xml` và `robots.txt`.

Domain mặc định hiện tại là placeholder `https://moclennhabong.vn`.

## Deploy

### GitHub Pages

```bash
git add .
git commit -m "update shop"
git push
```

Bật Pages cho nhánh `main` (hoặc nhánh deploy), thư mục gốc `/`. Nếu deploy dưới đường dẫn con
(`username.github.io/repo/`), cần đổi `SITE.domain` và kiểm tra lại toàn bộ link tương đối.

### Netlify

Kéo thả thư mục dự án vào Netlify, hoặc nối repo và đặt:

- Build command: `node build.mjs`
- Publish directory: `.`

## Điều cần biết trước khi đưa lên mạng

Đây là site **front-end tĩnh**. Khi khách bấm **Gửi đơn đặt hàng**, đơn **không tự động gửi đi đâu**:
trang hiện tóm tắt và cho phép sao chép nội dung để khách gửi qua Zalo/điện thoại.

Nếu muốn đơn tự động về email/Google Sheet, có thể nối form với Formspree, Google Forms hoặc Zalo OA
bằng cách sửa `handleCheckoutSubmit` trong `assets/js/app.js`.

Trước khi công khai, nên:

- Thay số điện thoại/Zalo/email mẫu bằng thông tin thật.
- Thay giá mẫu bằng giá thật.
- Cập nhật địa chỉ và giờ mở cửa.
- Kiểm tra lại mô tả/kích thước sản phẩm cho khớp thực tế.
- Chạy lại build, test và link check.
