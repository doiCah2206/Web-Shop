import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { buildSite } from "../build.mjs";

const require = createRequire(import.meta.url);
const { PRODUCTS: PRODUCTS_TEST } = require("../assets/js/data.js");

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "moclen-build-"));
const result = buildSite({ outDir, quiet: true });
const read = (p) => fs.readFileSync(path.join(outDir, p), "utf8");

test("sinh trang chủ với 12 link sản phẩm", () => {
  assert.ok(fs.existsSync(path.join(outDir, "index.html")));
  const html = read("index.html");
  const links = [...html.matchAll(/href="san-pham\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(links).size, 12);
});

test("title và canonical riêng", () => {
  const html = read("index.html");
  assert.match(html, /<title>Móc Len Nhà Bông/);
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/"/);
});

test("layout có header, giỏ hàng và footer", () => {
  const html = read("index.html");
  assert.match(html, /id="cartDrawer"/);
  assert.match(html, /class="site-footer"/);
  assert.match(html, /lang="vi"/);
});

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
    assert.match(html, /href="\/"/);
  }
});

test("footer mọi trang có 3 link danh mục", () => {
  const html = read("index.html");
  for (const slug of ["hoa-moc-len", "thu-bong-moc-khoa", "nguyen-lieu-moc-len"]) {
    assert.match(html, new RegExp(`href="/${slug}"`));
  }
});

test("12 trang sản phẩm dùng prefix ../ và JSON-LD parse được", () => {
  const product = PRODUCTS_TEST.find((p) => p.id === "tulip-set");
  const file = `san-pham/${product.slug}.html`;
  const html = read(file);
  assert.match(html, /href="\.\.\/assets\/css\/style\.css"/);
  assert.doesNotMatch(html, /href="assets\//);
  assert.doesNotMatch(html, /src="assets\//);
  assert.match(html, /href="\/"/);
  assert.match(html, /class="breadcrumb"/);
  assert.match(html, /Chậu hoa tulip &amp; cúc/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 2);
  const parsed = blocks.map((m) => JSON.parse(m[1]));
  assert.ok(parsed.some((x) => x["@type"] === "Product" && x.name.includes("&")));
  assert.ok(parsed.some((x) => x["@type"] === "Product" && x.offers.price === 185000 && x.offers.priceCurrency === "VND"));
  assert.ok(parsed.some((x) => x["@type"] === "BreadcrumbList"));
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/san-pham\/chau-hoa-tulip-cuc-moc-len"/);
  assert.match(html, /href="\.\.\/san-pham\/[a-z0-9-]+"/);
});

test("sitemap đúng 23 URL tuyệt đối, không double slash", () => {
  const xml = read("sitemap.xml");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 23);
  assert.ok(locs.includes("https://lennhabong.pages.dev/"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/san-pham/"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/ve-tiem"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/lien-he"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/goc-moc-len/"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/goc-moc-len/cach-chon-len-moc"));
  assert.ok(locs.includes("https://lennhabong.pages.dev/san-pham/chau-hoa-tulip-cuc-moc-len"));
  for (const loc of locs) assert.doesNotMatch(loc, /[^:]\/\//);
});

test("trang về tiệm có H1, canonical và link về trang chủ", () => {
  const html = read("ve-tiem.html");
  assert.match(html, /<h1>Một tiệm len nhỏ/);
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/ve-tiem"/);
  assert.match(html, /href="\/"/);
  assert.match(html, /class="breadcrumb"/);
  assert.match(html, /href="\/san-pham\/"/);
  assert.doesNotMatch(html, /href="\/#ve-tiem"/);
});

test("trang liên hệ có H1, canonical, Zalo và email", () => {
  const html = read("lien-he.html");
  assert.match(html, /<h1>Nhắn tiệm một câu/);
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/lien-he"/);
  assert.match(html, /class="breadcrumb"/);
  assert.match(html, /href="https:\/\/zalo\.me\/0912345678"/);
  assert.match(html, /href="mailto:hello@moclennhabong\.vn"/);
  assert.match(html, /id="contactPhone"/);
  assert.doesNotMatch(html, /href="\/#lien-he"/);
  // nav trỏ thẳng tới trang liên hệ, không còn kéo xuống trang chủ
  assert.match(read("index.html"), /<a href="\/lien-he">Liên hệ<\/a>/);
});

test("góc móc len có 3 bài, canonical riêng và không link .html", () => {
  const html = read("goc-moc-len/index.html");
  assert.match(html, /<h1>Học móc len/);
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/goc-moc-len\/"/);
  const hrefs = [...html.matchAll(/href="\.\.\/goc-moc-len\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(
    [...new Set(hrefs)].sort(),
    ["cach-chon-len-moc", "cach-moc-hoa-len-don-gian", "nguoi-moi-hoc-moc-len"],
  );
  assert.match(html, /"@type": "CollectionPage"/);
  assert.equal((html.match(/class="post-thumb"/g) || []).length, 3);
});

test("mỗi bài blog có BlogPosting JSON-LD, canonical và breadcrumb", () => {
  for (const slug of ["nguoi-moi-hoc-moc-len", "cach-moc-hoa-len-don-gian", "cach-chon-len-moc"]) {
    const html = read(`goc-moc-len/${slug}.html`);
    assert.match(html, new RegExp(`rel="canonical" href="https:\\/\\/lennhabong\\.pages\\.dev\\/goc-moc-len\\/${slug}"`));
    assert.match(html, /class="breadcrumb"/);
    assert.match(html, /href="\.\.\/assets\/css\/style\.css"/);
    assert.match(html, /class="container post-cover"/);
    assert.match(html, /class="post-figure"/);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocks.length >= 2);
    const parsed = blocks.map((m) => JSON.parse(m[1]));
    const post = parsed.find((x) => x["@type"] === "BlogPosting");
    assert.ok(post, `${slug} thiếu BlogPosting`);
    assert.equal(post["@type"], "BlogPosting");
    assert.ok(parsed.some((x) => x["@type"] === "BreadcrumbList"));
  }
  assert.match(read("index.html"), /<a href="\/goc-moc-len\/">Góc móc len<\/a>/);
});

test("trang tất cả sản phẩm có 12 thẻ và H1 riêng", () => {
  const html = read("san-pham/index.html");
  assert.match(html, /<h1>Tất cả sản phẩm<\/h1>/);
  const links = [...html.matchAll(/href="\.\.\/san-pham\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(links).size, 12);
  assert.match(html, /rel="canonical" href="https:\/\/lennhabong\.pages\.dev\/san-pham\/"/);
});

test("robots, 404 và schema trang chủ", () => {
  assert.match(read("robots.txt"), /Sitemap: https:\/\/lennhabong\.pages\.dev\/sitemap\.xml/);
  const notFound = read("404.html");
  assert.match(notFound, /noindex/);
  assert.match(notFound, /href="\/"/);
  const home = read("index.html");
  assert.match(home, /"@type": "Organization"/);
  assert.match(home, /"@type": "WebSite"/);
});

test("URL nội bộ dùng dạng sạch, không còn .html", () => {
  for (const page of ["index.html", "hoa-moc-len.html", "san-pham/index.html", "san-pham/chau-hoa-tulip-cuc-moc-len.html", "goc-moc-len/index.html", "goc-moc-len/cach-chon-len-moc.html", "404.html"]) {
    assert.doesNotMatch(read(page), /href="[^"]*\.html"/, `${page} còn link .html`);
  }
  assert.doesNotMatch(read("sitemap.xml"), /<loc>[^<]*\.html<\/loc>/);
});
