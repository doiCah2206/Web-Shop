# Web bán hàng nhiều trang (SEO) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển web một trang hiện tại thành 16 trang HTML tĩnh có URL riêng, breadcrumb, liên kết nội bộ, JSON-LD và sitemap, giữ nguyên giao diện và luồng giỏ hàng/đặt hàng.

**Architecture:** Dữ liệu sản phẩm và cấu hình shop nằm trong một file JS dùng chung (`assets/js/data.js`). Một build script Node thuần đọc template trong `src/`, render HTML tĩnh ra thư mục gốc, sinh `sitemap.xml` và `robots.txt`. Trình duyệt chỉ tải `data.js` + `app.js` cho giỏ hàng và tìm kiếm; nội dung sản phẩm luôn có sẵn trong HTML.

**Tech Stack:** HTML, CSS, JavaScript thuần; Node.js 22 (build + test bằng `node:test`); không thêm dependency.

**Spec:** `docs/superpowers/specs/2026-11-09-multi-page-shop-design.md`

## Global Constraints

- Node.js 22; không cài thêm package, chỉ dùng `node:fs`, `node:path`, `node:os`, `node:url`, `node:test`.
- Toàn bộ nội dung tiếng Việt, file UTF-8; slug URL không dấu, chỉ `[a-z0-9-]`.
- Giữ nguyên 12 ảnh trong `assets/img/`, bảng màu, font và bố cục hiện tại.
- Giữ nguyên `id` sản phẩm cũ và key localStorage `moclen-cart-v1`.
- Link nội bộ dùng đường dẫn tương đối; chỉ canonical/OG/sitemap dùng URL tuyệt đối từ `SITE.domain`.
- Không render nội dung sản phẩm bằng JavaScript.
- Đúng 16 trang nội dung + `404.html`; domain placeholder `https://moclennhabong.vn`.
- Repo hiện chưa có git; Task 1 khởi tạo để mỗi task có commit riêng.

## Review Focus

1. **Sai prefix ở trang sản phẩm** (`/san-pham/` cần `../assets/...`): CSS/JS/ảnh sẽ vỡ trên toàn bộ 12 trang sản phẩm. Test: Task 5 assert mọi `src`/`href` tài nguyên trong trang sản phẩm bắt đầu bằng `../assets/` và không có `="assets/`.
2. **JSON-LD vỡ do ký tự đặc biệt** (tên có `&` như "Chậu hoa tulip & cúc"): JSON.parse lỗi hoặc HTML hỏng. Test: Task 5 parse mọi khối `application/ld+json` và assert tên giữ nguyên `&`.
3. **URL canonical/sitemap sai** (double slash, dùng `index.html` cho trang chủ): Google index sai URL. Test: Task 8 assert trang chủ là `https://moclennhabong.vn/`, sản phẩm đúng path, không có `//` sau domain.
4. **Anchor nội bộ chết** (`index.html#san-pham` khi id bị đổi tên): menu/CTA không nhảy đúng. Test: Task 7 fixture có `index.html#ok` và `#missing`, checker phải bắt được `#missing`.
5. **Giỏ hàng mất khi chuyển trang** (ID đổi hoặc app.js không load trên trang con): khách thêm từ trang sản phẩm rồi sang trang khác sẽ thấy giỏ trống. Test: Task 6 kiểm tra thủ công bằng browser: thêm từ trang sản phẩm → mở trang danh mục → badge vẫn đúng, checkout hiện đúng sản phẩm.

---

### Task 1: Khởi tạo git baseline

**Files:**
- Create: `.gitignore`

- [ ] **Step 1: Khởi tạo repo và commit trạng thái hiện tại**

```bash
git init
printf ".DS_Store\n" > .gitignore
git add -A
git commit -m "chore: baseline single-page shop"
```

- [ ] **Step 2: Xác nhận**

Run: `git log --oneline`
Expected: đúng 1 commit, `git status` sạch.

---

### Task 2: Tách dữ liệu sang `assets/js/data.js`

**Files:**
- Create: `assets/js/data.js`
- Create: `tests/data.test.mjs`
- Modify: `assets/js/app.js` (bỏ `SHOP`, `PRODUCTS`, `CATEGORY_LABELS`; dùng global)
- Modify: `index.html` (nạp `data.js` trước `app.js`)

**Interfaces:**
- Produces (browser global + CommonJS):
  - `SITE = { name, domain, phone, zalo, zaloUrl, email, address, hours }`
  - `CATEGORIES = { [key]: { key, slug, name, title, description, intro, image } }` với key `hoa | thu-bong | nguyen-lieu`
  - `PRODUCTS: Array<{ id, slug, name, price, category, image, badge, badgeTone, desc, details: string[] }>`
  - `formatPrice(value: number): string` → `"185.000₫"`
- Consumes: không.

- [ ] **Step 1: Viết test thất bại**

`tests/data.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const { PRODUCTS, CATEGORIES, SITE, formatPrice } = require("../assets/js/data.js");

test("12 sản phẩm, id và slug duy nhất, ảnh tồn tại", () => {
  assert.equal(PRODUCTS.length, 12);
  assert.equal(new Set(PRODUCTS.map((p) => p.id)).size, 12);
  assert.equal(new Set(PRODUCTS.map((p) => p.slug)).size, 12);
  for (const p of PRODUCTS) {
    assert.ok(CATEGORIES[p.category], `category hợp lệ: ${p.id}`);
    assert.ok(fs.existsSync(path.join(root, p.image)), `ảnh tồn tại: ${p.image}`);
    assert.ok(Number.isInteger(p.price) && p.price > 0);
    assert.match(p.slug, /^[a-z0-9-]+$/);
  }
});

test("id cũ được giữ để không mất giỏ hàng", () => {
  assert.equal(PRODUCTS[0].id, "tulip-set");
  assert.ok(PRODUCTS.some((p) => p.id === "yarn-milk-cotton"));
});

test("formatPrice và domain", () => {
  assert.equal(formatPrice(185000), "185.000₫");
  assert.equal(SITE.domain, "https://moclennhabong.vn");
});
```

- [ ] **Step 2: Chạy test để thấy fail**

Run: `node --test tests/data.test.mjs`
Expected: FAIL — không tìm thấy `assets/js/data.js`.

- [ ] **Step 3: Tạo `assets/js/data.js`**

Chuyển nguyên object `SHOP` và mảng `PRODUCTS` từ `assets/js/app.js`. Thêm vào mỗi sản phẩm trường `slug` theo bảng:

| id | slug |
|---|---|
| tulip-set | chau-hoa-tulip-cuc-moc-len |
| tulip-mini | bo-3-chau-tulip-mini |
| sunflower | bo-hoa-huong-duong-moc-len |
| lily | chau-hoa-lan-chuong |
| bunny | tho-moc-len |
| keychain | moc-khoa-gau-panda |
| cat | meo-moc-len-deo-tui |
| duck | vit-moc-len |
| yarn-milk-cotton | len-milk-cotton-50g |
| yarn-velvet | len-nhung-dua |
| needles | kim-khau-len |
| markers | ghim-danh-dau-mui |

`SITE` đổi tên từ `SHOP`, thêm `name`, `domain`, `address`, `hours` (dùng địa chỉ/giờ hiện có trong `index.html`). `CATEGORIES` tạo 3 mục; `title`/`description` viết 1–2 câu tiếng Việt dựa trên mô tả sản phẩm hiện có; `image` dùng ảnh đại diện: `hoa` → `assets/img/sunflower.jpg`, `thu-bong` → `assets/img/bunny.jpg`, `nguyen-lieu` → `assets/img/yarn-milk-cotton.jpg`.

Cuối file:

```js
const formatPrice = (value) => value.toLocaleString("vi-VN") + "₫";

if (typeof module !== "undefined" && module.exports) {
  module.exports = { SITE, CATEGORIES, PRODUCTS, formatPrice };
}
```

- [ ] **Step 4: Chạy test để thấy pass**

Run: `node --test tests/data.test.mjs`
Expected: PASS 3/3.

- [ ] **Step 5: Cập nhật `index.html` và `app.js`**

`index.html`: thêm `<script src="assets/js/data.js"></script>` trước `app.js`.
`app.js`: xoá khai báo `SHOP`, `PRODUCTS`, `CATEGORY_LABELS`; thay `CATEGORY_LABELS[...]` bằng `CATEGORIES[...].name`; thay `SHOP` bằng `SITE`; dùng `formatPrice` từ `data.js`.

- [ ] **Step 6: Kiểm tra hồi quy trang hiện tại**

Run: `node --check assets/js/app.js && node --check assets/js/data.js`
Expected: không lỗi cú pháp.
Mở `index.html`: đủ 12 thẻ, thêm giỏ được, tải lại trang giỏ vẫn còn.

- [ ] **Step 7: Commit**

```bash
git add assets/js/data.js assets/js/app.js index.html tests/data.test.mjs
git commit -m "refactor: extract product and site data into shared module"
```

---

### Task 3: Build engine + layout + trang chủ

**Files:**
- Create: `build.mjs`
- Create: `src/layout.html`
- Create: `src/partials/header.html`, `src/partials/footer.html`, `src/partials/drawer.html`
- Create: `src/pages/home.html`
- Create: `tests/build.test.mjs`
- Modify: `index.html` (được sinh lại; bản cũ chuyển nội dung vào template)

**Interfaces:**
- Produces:
  - `export function buildSite({ outDir = process.cwd(), quiet = false } = {}) -> { pages: string[], urls: string[] }`
  - `pages`: đường dẫn tương đối như `"index.html"`, `"san-pham/chau-hoa-tulip-cuc-moc-len.html"`.
  - `urls`: URL tuyệt đối cho sitemap.
  - CLI `node build.mjs` ghi vào thư mục dự án và in `Built N pages`.
- Token trong `src/layout.html`: `{{TITLE}}`, `{{DESCRIPTION}}`, `{{CANONICAL}}`, `{{OG_IMAGE}}`, `{{OG_TYPE}}`, `{{EXTRA_HEAD}}`, `{{PREFIX}}`, `{{HEADER}}`, `{{DRAWER}}`, `{{FOOTER}}`, `{{BODY}}`.
- Quy ước `PREFIX`: `""` cho trang gốc, `"../"` cho trang trong `san-pham/`.

- [ ] **Step 1: Viết test thất bại**

`tests/build.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSite } from "../build.mjs";

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "moclen-build-"));
const result = buildSite({ outDir, quiet: true });
const read = (p) => fs.readFileSync(path.join(outDir, p), "utf8");

test("sinh trang chủ với 12 link sản phẩm", () => {
  assert.ok(fs.existsSync(path.join(outDir, "index.html")));
  const html = read("index.html");
  const links = [...html.matchAll(/href="san-pham\/([a-z0-9-]+)\.html"/g)].map((m) => m[1]);
  assert.equal(new Set(links).size, 12);
});

test("title và canonical riêng", () => {
  const html = read("index.html");
  assert.match(html, /<title>Móc Len Nhà Bông/);
  assert.match(html, /rel="canonical" href="https:\/\/moclennhabong\.vn\/"/);
});

test("layout có header, giỏ hàng và footer", () => {
  const html = read("index.html");
  assert.match(html, /id="cartDrawer"/);
  assert.match(html, /class="site-footer"/);
  assert.match(html, /lang="vi"/);
});
```

- [ ] **Step 2: Chạy test để thấy fail**

Run: `node --test tests/build.test.mjs`
Expected: FAIL — không tìm thấy `build.mjs`.

- [ ] **Step 3: Tạo template**

- `src/layout.html`: khung `<html lang="vi">` với head đầy đủ token, `<body>` chứa `{{HEADER}}`, `<main>{{BODY}}</main>`, `{{DRAWER}}`, `{{FOOTER}}`, script `{{PREFIX}}assets/js/data.js` rồi `{{PREFIX}}assets/js/app.js`.
- `src/partials/header.html`: copy header hiện tại, đổi mọi `href`/`src` sang `{{PREFIX}}...`; nav giữ Sản phẩm / Về tiệm / Liên hệ.
- `src/partials/drawer.html`: copy nguyên overlay + `#cartDrawer` 3 view (giỏ / checkout / success) từ `index.html` hiện tại; đổi link trong success thành `{{PREFIX}}index.html`.
- `src/partials/footer.html`: footer hiện tại, thêm cột "Danh mục" với 3 link `{{PREFIX}}hoa-moc-len.html`, `{{PREFIX}}thu-bong-moc-khoa.html`, `{{PREFIX}}nguyen-lieu-moc-len.html`, và cột liên hệ dùng `data-site-phone` / `data-site-zalo` / `data-site-email` (app.js điền sau).
- `src/pages/home.html`: copy hero, perks, section sản phẩm (bỏ grid JS), about, contact từ `index.html`; thay grid bằng `{{PRODUCT_GRID}}` và chip bằng link danh mục; thêm placeholder `{{CATEGORY_CARDS}}` (Task 4 điền).

- [ ] **Step 4: Viết `build.mjs`**

Cấu trúc tối thiểu:

```js
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { SITE, CATEGORIES, PRODUCTS, formatPrice } = require("./assets/js/data.js");
const ROOT = path.dirname(fileURLToPath(import.meta.url));

function escapeHtml(value) { /* thay & < > " ' */ }
function escapeJson(value) { /* JSON.stringify an toàn cho </script> */ }
function productCard(product, prefix) { /* trả về <article> với <a> tới trang chi tiết + nút data-add */ }
function renderPage(template, tokens) { /* thay {{KEY}} một lượt */ }

export function buildSite({ outDir = ROOT, quiet = false } = {}) {
  // đọc layout + partials + home
  // ghi index.html
  // trả về { pages, urls }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { pages } = buildSite();
  console.log(`Built ${pages.length} pages`);
}
```

Quy tắc bắt buộc:

- `escapeHtml` cho mọi chuỗi sản phẩm chèn vào HTML.
- `escapeJson` thay `</` bằng `<\/` trước khi đưa vào JSON-LD.
- Canonical trang chủ là `${SITE.domain}/`; OG image `${SITE.domain}/assets/img/sunflower.jpg`.
- Mỗi thẻ sản phẩm: ảnh `{{PREFIX}}assets/img/...`, link `{{PREFIX}}san-pham/<slug>.html`, nút "+" có `data-add="<id>"`.
- Không đọc/ghi gì ngoài `src/`, `assets/`, file output.

- [ ] **Step 5: Chạy test để thấy pass**

Run: `node --test tests/build.test.mjs`
Expected: PASS 3/3.
Run: `node build.mjs`
Expected: `Built 1 pages` (các task sau tăng lên).

- [ ] **Step 6: Kiểm tra trực quan**

Chạy server tĩnh và mở trang chủ; so sánh với ảnh chụp trước đó: hero, perks, grid 12 sản phẩm, footer mới hiển thị đúng.

- [ ] **Step 7: Commit**

```bash
git add build.mjs src tests/build.test.mjs index.html
git commit -m "feat: add static site build with shared layout and home page"
```

---

### Task 4: Trang danh mục + liên kết danh mục trên trang chủ/footer

**Files:**
- Create: `src/pages/category.html`
- Modify: `build.mjs`, `src/pages/home.html`, `src/partials/footer.html`
- Modify: `tests/build.test.mjs`

**Interfaces:**
- Consumes: `buildSite`, `CATEGORIES`, `productCard` từ Task 3.
- Produces: 3 file `hoa-moc-len.html`, `thu-bong-moc-khoa.html`, `nguyen-lieu-moc-len.html`; `{{CATEGORY_CARDS}}` trên trang chủ.

- [ ] **Step 1: Thêm test thất bại**

Thêm vào `tests/build.test.mjs`:

```js
test("3 trang danh mục, mỗi trang chỉ có sản phẩm của mình", () => {
  const expected = {
    "hoa-moc-len.html": 4,
    "thu-bong-moc-khoa.html": 4,
    "nguyen-lieu-moc-len.html": 4,
  };
  for (const [file, count] of Object.entries(expected)) {
    const html = read(file);
    const links = [...html.matchAll(/href="\.\.\/san-pham\//g)];
    assert.equal(links.length, 0, `${file} không dùng ../ ở cấp gốc`);
    assert.equal((html.match(/href="san-pham\//g) || []).length, count);
    assert.match(html, /class="breadcrumb"/);
    assert.match(html, /href="index.html"/);
  }
});

test("footer mọi trang có 3 link danh mục", () => {
  const html = read("index.html");
  for (const slug of ["hoa-moc-len", "thu-bong-moc-khoa", "nguyen-lieu-moc-len"]) {
    assert.match(html, new RegExp(`href="${slug}\\.html"`));
  }
});
```

- [ ] **Step 2: Chạy để thấy fail**

Run: `node --test tests/build.test.mjs`
Expected: FAIL — thiếu file danh mục.

- [ ] **Step 3: Tạo `src/pages/category.html` và mở rộng build**

Trang danh mục gồm: breadcrumb `Trang chủ / {{CATEGORY_NAME}}`, `<h1>`, mô tả, ảnh đại diện, `{{PRODUCT_GRID}}`, khối "Danh mục khác" (2 link), không có tìm kiếm/sắp xếp. Build lặp qua `CATEGORIES`, prefix `""`, canonical `${SITE.domain}/<slug>.html`.

Trên trang chủ, render `{{CATEGORY_CARDS}}`: 3 thẻ lớn gồm ảnh, tên, mô tả ngắn, link tới trang danh mục.

- [ ] **Step 4: Chạy test**

Run: `node --test tests/build.test.mjs`
Expected: PASS 5/5.
Run: `node build.mjs`
Expected: `Built 4 pages`.

- [ ] **Step 5: Commit**

```bash
git add src build.mjs tests/build.test.mjs
git commit -m "feat: add category pages and category navigation"
```

---

### Task 5: Trang chi tiết sản phẩm + JSON-LD + sản phẩm liên quan

**Files:**
- Create: `src/pages/product.html`
- Modify: `build.mjs`
- Modify: `tests/build.test.mjs`

**Interfaces:**
- Consumes: `PRODUCTS`, `CATEGORIES`, `SITE`, `formatPrice`, `productCard`, `escapeHtml`, `escapeJson`.
- Produces: 12 file `san-pham/<slug>.html`, prefix `"../"`, canonical `${SITE.domain}/san-pham/<slug>.html`.

- [ ] **Step 1: Thêm test thất bại**

```js
test("12 trang sản phẩm dùng prefix ../ và JSON-LD parse được", () => {
  const product = PRODUCTS_TEST.find((p) => p.id === "tulip-set");
  const file = `san-pham/${product.slug}.html`;
  const html = read(file);
  assert.match(html, /href="\.\.\/assets\/css\/style\.css"/);
  assert.doesNotMatch(html, /href="assets\//);
  assert.doesNotMatch(html, /src="assets\//);
  assert.match(html, /href="\.\.\/index\.html"/);
  assert.match(html, /class="breadcrumb"/);
  assert.match(html, /Chậu hoa tulip &amp; cúc/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 2);
  const parsed = blocks.map((m) => JSON.parse(m[1]));
  assert.ok(parsed.some((x) => x["@type"] === "Product" && x.name.includes("&")));
  assert.ok(parsed.some((x) => x["@type"] === "Product" && x.offers.price === 185000 && x.offers.priceCurrency === "VND"));
  assert.ok(parsed.some((x) => x["@type"] === "BreadcrumbList"));
  assert.match(html, /rel="canonical" href="https:\/\/moclennhabong\.vn\/san-pham\/chau-hoa-tulip-cuc-moc-len\.html"/);
  assert.match(html, /href="\.\.\/san-pham\/[a-z0-9-]+\.html"/);
});
```

Thêm vào đầu file test:

```js
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { PRODUCTS: PRODUCTS_TEST } = require("../assets/js/data.js");
```

- [ ] **Step 2: Chạy để thấy fail**

Run: `node --test tests/build.test.mjs`
Expected: FAIL — thiếu `san-pham/...`.

- [ ] **Step 3: Tạo template + build**

`src/pages/product.html`: breadcrumb 3 cấp, ảnh lớn, badge, `<h1>`, giá, mô tả, danh sách `details`, stepper `#productQty` với nút `data-qty="-1"/"1"`, nút `#productAdd data-id="<id>"`, khối sản phẩm liên quan. Prefix `"../"`.

JSON-LD Product: `name`, `image` (tuyệt đối), `description`, `sku` = id, `brand` = SITE.name, `offers` = `{ "@type": "Offer", price, priceCurrency: "VND", availability: "https://schema.org/InStock", url }`. BreadcrumbList: Trang chủ → danh mục → sản phẩm, mỗi `item` là URL tuyệt đối.

Sản phẩm liên quan: cùng `category`, loại chính nó, lấy tối đa 4, render bằng `productCard(p, "../")`.

- [ ] **Step 4: Chạy test**

Run: `node --test tests/build.test.mjs`
Expected: PASS.
Run: `node build.mjs`
Expected: `Built 16 pages`.

- [ ] **Step 5: Commit**

```bash
git add src/pages/product.html build.mjs tests/build.test.mjs san-pham
git commit -m "feat: add product detail pages with structured data"
```

---

### Task 6: app.js cho nhiều trang (quick-add, số lượng, bỏ modal)

**Files:**
- Modify: `assets/js/app.js`
- Modify: `assets/js/data.js` (chỉ nếu cần helper dùng chung)

**Interfaces:**
- Consumes markup: `[data-add="<id>"]`, `#productQty`, `[data-qty]`, `#productAdd[data-id]`, `#productGrid`, `#searchInput`, `#sortSelect`, `#emptyState`, các phần tử giỏ hàng hiện có.
- Produces: hành vi dùng chung trên mọi trang; không còn tham chiếu `#productModal`.

- [ ] **Step 1: Xoá code modal và viết lại điểm gắn sự kiện**

- Xoá toàn bộ `openProduct`, `closeModal`, `state.activeProduct`, `state.modalQty`, listener `#productModal`, `#modalAdd`, `[data-qty]` trong modal.
- Thêm delegate trên `document`:

```js
document.addEventListener("click", (event) => {
  const add = event.target.closest("[data-add]");
  if (add) {
    addToCart(add.dataset.add, 1);
    openDrawer("cart");
  }
});
```

- Trang sản phẩm: khởi tạo số lượng từ `#productQty` (mặc định 1), cập nhật khi bấm `[data-qty]` (clamp 1–99); `#productAdd` gọi `addToCart(button.dataset.id, qty)`.
- `renderProducts()` chỉ chạy khi `els.grid` tồn tại; listener search/sort bọc `if (!els.search || !els.sort) return`.
- "Tiếp tục xem sản phẩm" trong drawer trỏ tới `index.html` (dùng link có sẵn, không hard-code domain).

- [ ] **Step 2: Kiểm tra cú pháp**

Run: `node --check assets/js/app.js`
Expected: không lỗi.

- [ ] **Step 3: Kiểm tra thủ công bằng browser**

Chạy `python3 -m http.server 8765`, mở:
1. Trang chủ → thêm 1 sản phẩm → badge = 1 → sang trang danh mục → badge vẫn 1.
2. Trang sản phẩm → tăng số lượng lên 3 → thêm → giỏ có đúng 3.
3. Từ trang sản phẩm mở checkout → gửi đơn → mã đơn + tóm tắt đúng; giỏ về 0.
4. Tìm kiếm/sắp xếp trên trang chủ vẫn lọc đúng; không có lỗi console.

- [ ] **Step 4: Commit**

```bash
git add assets/js/app.js
git commit -m "feat: support quick add and quantity controls across pages"
```

---

### Task 7: Script kiểm tra liên kết nội bộ

**Files:**
- Create: `scripts/check-links.mjs`
- Create: `tests/links.test.mjs`
- Modify: `build.mjs` (chỉ nếu cần xuất danh sách trang)

**Interfaces:**
- Produces: `export function checkLinks(rootDir) -> { checked, broken: Array<{ file, href, reason }> }`
- CLI: `node scripts/check-links.mjs [rootDir]`; in `Checked N links, M broken`; exit 1 nếu `M > 0`.
- Bỏ qua: `http://`, `https://`, `mailto:`, `tel:`, `data:`, `javascript:`.
- Kiểm tra cả anchor: `file.html#id` → file tồn tại và chứa `id="id"`; `#id` → id trong chính file.
- Quét `href` và `src` trong mọi file `.html` (gồm `404.html`), trừ thư mục `src/`, `node_modules`, `docs`.

- [ ] **Step 1: Viết test thất bại**

`tests/links.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkLinks } from "../scripts/check-links.mjs";

test("bắt link file và anchor chết, bỏ qua link ngoài", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "moclen-links-"));
  fs.writeFileSync(path.join(dir, "index.html"), `
    <a href="ok.html">ok</a>
    <a href="missing.html">missing</a>
    <a href="#nope">bad anchor</a>
    <a href="index.html#ok">good anchor</a>
    <a href="https://example.com">external</a>
    <div id="ok"></div>`);
  fs.writeFileSync(path.join(dir, "ok.html"), "<p>ok</p>");
  const { broken } = checkLinks(dir);
  assert.equal(broken.length, 2);
  assert.ok(broken.some((b) => b.href === "missing.html"));
  assert.ok(broken.some((b) => b.href === "#nope"));
});

test("site đã build không có link hỏng", async () => {
  const { buildSite } = await import("../build.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "moclen-links-ok-"));
  buildSite({ outDir: dir, quiet: true });
  const { broken } = checkLinks(dir);
  assert.deepEqual(broken, []);
});
```

- [ ] **Step 2: Chạy để thấy fail**

Run: `node --test tests/links.test.mjs`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `scripts/check-links.mjs`**

Duyệt đệ quy bằng `fs.readdirSync(..., { withFileTypes: true })`; regex `/(?:href|src)="([^"]*)"/g`; resolve bằng `path.resolve`. Với anchor tách tại `#` đầu tiên; đọc file đích và tìm `id="..."` (escape regex ký tự đặc biệt). Trả về danh sách lỗi kèm `reason` (`"missing file"`, `"missing anchor"`).

- [ ] **Step 4: Chạy test**

Run: `node --test tests/links.test.mjs`
Expected: PASS 2/2.

- [ ] **Step 5: Chạy trên site thật và sửa mọi link hỏng**

Run: `node build.mjs && node scripts/check-links.mjs`
Expected: `Checked ... links, 0 broken`, exit 0. Nếu có lỗi, sửa template/build tương ứng, không thêm ngoại lệ.

- [ ] **Step 6: Commit**

```bash
git add scripts/check-links.mjs tests/links.test.mjs build.mjs
git commit -m "test: add internal link checker and fix links"
```

---

### Task 8: Sitemap, robots, 404 và SEO toàn site

**Files:**
- Modify: `build.mjs`
- Create: `src/pages/404.html`
- Modify: `tests/build.test.mjs`

**Interfaces:**
- Produces:
  - `sitemap.xml` với đúng 16 `<loc>`: trang chủ `${SITE.domain}/`, 3 danh mục, 12 sản phẩm; `lastmod` = `new Date().toISOString().slice(0, 10)`.
  - `robots.txt`: `User-agent: *`, `Allow: /`, `Sitemap: ${SITE.domain}/sitemap.xml`.
  - `404.html`: `noindex`, link về chủ và 3 danh mục.
  - JSON-LD `Organization` + `WebSite` trên trang chủ.

- [ ] **Step 1: Thêm test thất bại**

```js
test("sitemap đúng 16 URL tuyệt đối, không double slash", () => {
  const xml = read("sitemap.xml");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 16);
  assert.ok(locs.includes("https://moclennhabong.vn/"));
  assert.ok(locs.includes("https://moclennhabong.vn/san-pham/chau-hoa-tulip-cuc-moc-len.html"));
  for (const loc of locs) assert.doesNotMatch(loc, /[^:]\/\//);
});

test("robots, 404 và schema trang chủ", () => {
  assert.match(read("robots.txt"), /Sitemap: https:\/\/moclennhabong\.vn\/sitemap\.xml/);
  const notFound = read("404.html");
  assert.match(notFound, /noindex/);
  assert.match(notFound, /href="index.html"/);
  const home = read("index.html");
  assert.match(home, /"@type": "Organization"/);
  assert.match(home, /"@type": "WebSite"/);
});
```

- [ ] **Step 2: Chạy để thấy fail**

Run: `node --test tests/build.test.mjs`
Expected: FAIL — thiếu sitemap/robots/404/schema.

- [ ] **Step 3: Hiện thực trong `build.mjs`**

Tạo hàm `renderSitemap(urls, lastmod)` và `renderRobots()`; ghi file bằng `fs.writeFileSync`. Trang chủ thêm `{{EXTRA_HEAD}}` chứa một script JSON-LD `@graph` gồm Organization (name, url, logo) và WebSite (name, url). 404 dùng layout nhưng `{{EXTRA_HEAD}}` chứa `<meta name="robots" content="noindex">`, không canonical.

- [ ] **Step 4: Chạy test**

Run: `node --test tests/build.test.mjs`
Expected: PASS toàn bộ.
Run: `node build.mjs && node scripts/check-links.mjs`
Expected: 17 file HTML (16 + 404), 0 link hỏng.

- [ ] **Step 5: Commit**

```bash
git add build.mjs src/pages/404.html tests/build.test.mjs sitemap.xml robots.txt 404.html
git commit -m "feat: add sitemap, robots and 404 with site-level schema"
```

---

### Task 9: CSS cho breadcrumb, danh mục, trang sản phẩm, footer

**Files:**
- Modify: `assets/css/style.css`

**Interfaces:**
- Consumes class names từ template: `.breadcrumb`, `.category-hero`, `.category-grid`, `.category-card`, `.category-others`, `.product-page`, `.product-page-media`, `.product-page-info`, `.product-detail-list`, `.product-page-buy`, `.related-products`, `.not-found`, `.footer-grid`, `.footer-col`.
- Produces: không có API; chỉ giao diện.

- [ ] **Step 1: Thêm style mới, bỏ style modal**

- Xoá toàn bộ block `.modal`, `.modal-*` (không còn dùng).
- Breadcrumb: chữ nhỏ, dấu `/` bằng `::after`, link hover rose.
- Trang sản phẩm: grid 2 cột (ảnh trái, info phải) ở desktop, 1 cột dưới 860px; ảnh `aspect-ratio: 1/1`, border-radius 28px.
- Danh mục: hero 2 cột (text + ảnh), grid thẻ danh mục 3 cột → 1 cột mobile.
- Footer: 3 cột (brand, danh mục, liên hệ) → 1 cột mobile.
- 404: căn giữa, nút về chủ.
- Giữ nguyên biến màu, font, các class cũ.

- [ ] **Step 2: Kiểm tra không tràn ngang và hiển thị đúng**

Chạy server ở terminal riêng (hoặc `python3 -m http.server 8765 &`), rồi chụp màn hình:

```bash
python3 -m http.server 8765 &
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,2200 --screenshot=/tmp/shop-home.png "http://127.0.0.1:8765/index.html"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=500,2400 --screenshot=/tmp/shop-mobile.png "http://127.0.0.1:8765/index.html"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1600 --screenshot=/tmp/shop-product.png "http://127.0.0.1:8765/san-pham/chau-hoa-tulip-cuc-moc-len.html"
kill %1
```

Mở 3 ảnh: không cắt chữ, không thanh cuộn ngang, ảnh sản phẩm vuông, breadcrumb đúng.

- [ ] **Step 3: Commit**

```bash
git add assets/css/style.css
git commit -m "style: add multi-page layouts and remove modal styles"
```

---

### Task 10: README + nghiệm thu toàn bộ

**Files:**
- Modify: `README.md`
- Modify: `assets/js/data.js` (chỉ đổi domain nếu người dùng cung cấp)

- [ ] **Step 1: Cập nhật README**

Thêm: cách build (`node build.mjs`), cách chạy test (`node --test tests/`), bản đồ 16 URL, quy trình sửa sản phẩm (sửa `assets/js/data.js` rồi build), cảnh báo không sửa trực tiếp file HTML sinh ra, cách đổi domain, cách deploy (GitHub Pages/Netlify).

- [ ] **Step 2: Chạy toàn bộ kiểm tra tự động**

```bash
node build.mjs
node --test tests/
node scripts/check-links.mjs
```

Expected:
- `Built 16 pages`
- test PASS toàn bộ (data, build, links)
- `0 broken`, exit 0

- [ ] **Step 3: Nghiệm thu thủ công theo checklist**

Mở bằng `python3 -m http.server 8765`:

- [ ] Trang chủ hiển thị 12 sản phẩm; click 1 sản phẩm → trang chi tiết đúng.
- [ ] Từ trang chi tiết, breadcrumb về danh mục → đúng danh mục; về trang chủ → đúng.
- [ ] Footer 3 link danh mục hoạt động trên trang chủ, danh mục và sản phẩm.
- [ ] Thêm giỏ từ trang chủ, danh mục, sản phẩm; badge cập nhật; chuyển trang vẫn giữ.
- [ ] Tăng số lượng ở trang sản phẩm rồi thêm → giỏ đúng số lượng.
- [ ] Đặt hàng từ trang sản phẩm → hiện mã đơn + tóm tắt; giỏ về 0.
- [ ] Tìm kiếm/sắp xếp trên trang chủ hoạt động.
- [ ] 390–500px không tràn ngang; menu hamburger và drawer hoạt động.
- [ ] Console không lỗi trên 3 loại trang.
- [ ] `sitemap.xml` mở được, có 16 URL; `robots.txt` trỏ đúng.

- [ ] **Step 4: Commit**

```bash
git add README.md assets/js/data.js
git commit -m "docs: document multi-page build and update shop config"
```

---

## Ghi chú cho người thực thi

- File HTML ở thư mục gốc và `san-pham/` là **output sinh tự động**. Không sửa trực tiếp; sửa `src/` hoặc `assets/js/data.js` rồi chạy `node build.mjs`.
- `assets/css/style.css` và `assets/js/app.js` là file nguồn, sửa trực tiếp.
- Nếu phải đổi slug sản phẩm, cập nhật `assets/js/data.js`; ID giữ nguyên để không mất giỏ hàng.
- Khi thêm sản phẩm mới: thêm object vào `PRODUCTS`, thêm ảnh vào `assets/img/`, chạy build + test + link check.
