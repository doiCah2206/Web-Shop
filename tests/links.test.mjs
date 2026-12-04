import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkLinks } from "../scripts/check-links.mjs";

test("bắt link file và anchor chết, bỏ qua link ngoài", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "moclen-links-"));
  fs.writeFileSync(
    path.join(dir, "index.html"),
    `
    <a href="ok.html">ok</a>
    <a href="missing.html">missing</a>
    <a href="#nope">bad anchor</a>
    <a href="index.html#ok">good anchor</a>
    <a href="https://example.com">external</a>
    <div id="ok"></div>`,
  );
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
  fs.cpSync(path.resolve(import.meta.dirname, "..", "assets"), path.join(dir, "assets"), {
    recursive: true,
  });
  const { broken } = checkLinks(dir);
  assert.deepEqual(broken, []);
});
