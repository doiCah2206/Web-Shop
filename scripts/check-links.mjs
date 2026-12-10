import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_PREFIXES = ["http://", "https://", "mailto:", "tel:", "data:", "javascript:"];
const SKIP_DIRS = new Set(["src", "node_modules", "docs", ".git", ".superpowers"]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectHtmlFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectHtmlFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(full);
    }
  }
  return files;
}

function isFile(target) {
  try {
    return fs.statSync(target).isFile();
  } catch {
    return false;
  }
}

// Hỗ trợ URL sạch của Cloudflare Pages: /hoa-moc-len -> hoa-moc-len.html
function resolveTarget(root, file, rawPath) {
  const clean = decodeURIComponent(rawPath.split("?")[0]);
  const base = clean.startsWith("/")
    ? path.join(root, clean)
    : path.resolve(path.dirname(file), clean);
  return [base, `${base}.html`, path.join(base, "index.html")].find(isFile) || null;
}

export function checkLinks(rootDir) {
  const root = path.resolve(rootDir);
  const files = collectHtmlFiles(root);
  const broken = [];
  let checked = 0;

  for (const file of files) {
    const html = fs.readFileSync(file, "utf8");
    const relativeFile = path.relative(root, file);

    for (const match of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
      const href = match[1].trim();
      if (!href) continue;
      if (SKIP_PREFIXES.some((prefix) => href.startsWith(prefix))) continue;

      checked += 1;
      const hashIndex = href.indexOf("#");
      const rawPath = hashIndex === -1 ? href : href.slice(0, hashIndex);
      const hash = hashIndex === -1 ? "" : href.slice(hashIndex + 1);

      let target;
      if (!rawPath) {
        target = file;
      } else {
        target = resolveTarget(root, file, rawPath);
      }

      if (!target) {
        broken.push({ file: relativeFile, href, reason: "missing file" });
        continue;
      }

      if (hash) {
        const targetHtml = fs.readFileSync(target, "utf8");
        const anchorPattern = new RegExp(`id=["']${escapeRegExp(hash)}["']`);
        if (!anchorPattern.test(targetHtml)) {
          broken.push({ file: relativeFile, href, reason: "missing anchor" });
        }
      }
    }
  }

  return { checked, broken };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  const { checked, broken } = checkLinks(root);

  for (const item of broken) {
    console.error(`${item.file}: ${item.href} (${item.reason})`);
  }
  console.log(`Checked ${checked} links, ${broken.length} broken`);
  process.exit(broken.length > 0 ? 1 : 0);
}
