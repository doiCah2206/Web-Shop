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
  assert.equal(SITE.domain, "https://lennhabong.pages.dev");
});
