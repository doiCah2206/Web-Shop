import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { SITE, CATEGORIES, PRODUCTS, formatPrice } = require("./assets/js/data.js");
import { ARTICLES } from "./src/content/articles.mjs";
const ROOT = path.dirname(fileURLToPath(import.meta.url));

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function escapeJson(value) {
  return JSON.stringify(value, null, 2).replace(/<\//g, "<\\/");
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function productCard(product, prefix) {
  const badge = product.badge
    ? `<span class="badge ${product.badgeTone === "rose" ? "badge--rose" : ""}">${escapeHtml(product.badge)}</span>`
    : "";
  const href = `${prefix}san-pham/${product.slug}`;
  const name = escapeHtml(product.name);
  return `          <article class="product-card">
            <a class="product-media" href="${href}" aria-label="Xem chi tiết ${name}">
              <img src="${prefix}${product.image}" alt="${name}" loading="lazy" width="800" height="800">
              ${badge}
            </a>
            <div class="product-body">
              <span class="product-cat">${escapeHtml(CATEGORIES[product.category].shortName || CATEGORIES[product.category].name)}</span>
              <h3 class="product-name">${name}</h3>
              <div class="product-foot">
                <span class="product-price">${formatPrice(product.price)}</span>
                <button class="add-btn" type="button" data-add="${product.id}" data-action="add" data-id="${product.id}" aria-label="Thêm ${name} vào giỏ hàng">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                  </svg>
                </button>
              </div>
            </div>
          </article>`;
}

function categoryCard(category) {
  const count = PRODUCTS.filter((product) => product.category === category.key).length;
  return `          <article class="category-card">
            <a href="${category.slug}">
              <img src="${category.image}" alt="${escapeHtml(category.name)}" loading="lazy" width="800" height="800">
              <div class="category-card-body">
                <h3>${escapeHtml(category.name)}</h3>
                <p>${escapeHtml(category.intro)}</p>
                <span>Xem ${count} sản phẩm →</span>
              </div>
            </a>
          </article>`;
}

function postCard(article, prefix) {
  return `          <article class="post-card">
            <a href="${prefix}goc-moc-len/${article.slug}">
              <img class="post-thumb" src="${prefix}${article.cover}" alt="${escapeHtml(article.coverAlt)}" loading="lazy" width="800" height="500">
              <div class="post-card-body">
                <span class="post-tag">${escapeHtml(article.tag)}</span>
                <h3>${escapeHtml(article.title)}</h3>
                <p>${escapeHtml(article.excerpt)}</p>
                <span class="post-more">${escapeHtml(article.readingTime)} →</span>
              </div>
            </a>
          </article>`;
}

function renderPage(template, tokens) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : match,
  );
}

function readSource(relative) {
  return fs.readFileSync(path.join(ROOT, relative), "utf8");
}

function renderDocument({
  body,
  title,
  description,
  canonical,
  ogImage,
  ogUrl = canonical,
  ogType = "website",
  extraHead = "",
  prefix = "",
}) {
  const layout = readSource("src/layout.html");
  const header = readSource("src/partials/header.html");
  const drawer = readSource("src/partials/drawer.html");
  const footer = readSource("src/partials/footer.html");

  const document = layout
    .replace("{{HEADER}}", header)
    .replace("{{DRAWER}}", drawer)
    .replace("{{FOOTER}}", footer);

  return renderPage(document, {
    PREFIX: prefix,
    TITLE: escapeHtml(title),
    DESCRIPTION: escapeHtml(description),
    CANONICAL_TAG: canonical
      ? `<link rel="canonical" href="${escapeHtml(canonical)}">`
      : "",
    OG_IMAGE: escapeHtml(ogImage),
    OG_URL: escapeHtml(ogUrl),
    OG_TYPE: ogType,
    EXTRA_HEAD: extraHead,
    BODY: body,
  });
}

function categoryOthers(currentKey) {
  return Object.values(CATEGORIES)
    .filter((category) => category.key !== currentKey)
    .map(
      (category) =>
        `          <a class="category-other-link" href="${category.slug}"><span>${escapeHtml(category.shortName || category.name)}</span><em>→</em></a>`,
    )
    .join("\n");
}

export function buildSite({ outDir = ROOT, quiet = false } = {}) {
  const home = readSource("src/pages/home.html");
  const productsTemplate = readSource("src/pages/products.html");
  const aboutTemplate = readSource("src/pages/about.html");
  const contactTemplate = readSource("src/pages/contact.html");
  const blogTemplate = readSource("src/pages/blog.html");
  const articleTemplate = readSource("src/pages/article.html");
  const categoryTemplate = readSource("src/pages/category.html");
  const productTemplate = readSource("src/pages/product.html");
  const notFoundTemplate = readSource("src/pages/404.html");

  const pages = [];
  const urls = [];
  const output = [];

  const homeBody = renderPage(home, {
    PREFIX: "",
    PRODUCT_GRID: PRODUCTS.map((product) => productCard(product, "")).join("\n"),
    CATEGORY_CARDS: Object.values(CATEGORIES).map(categoryCard).join("\n"),
    POST_CARDS: ARTICLES.map((article) => postCard(article, "")).join("\n"),
  });
  const siteSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE.name,
        url: `${SITE.domain}/`,
        logo: `${SITE.domain}/assets/img/sunflower.jpg`,
      },
      {
        "@type": "WebSite",
        name: SITE.name,
        url: `${SITE.domain}/`,
        inLanguage: "vi",
      },
    ],
  };
  const homeHtml = renderDocument({
    body: homeBody,
    title: "Móc Len Nhà Bông — Hoa len, thú bông móc tay, giao toàn quốc",
    description:
      "Tiệm móc len thủ công: hoa len, thú bông, móc khóa và nguyên liệu móc len. Móc tay 100%, nhận đặt theo yêu cầu, giao hàng toàn quốc.",
    canonical: `${SITE.domain}/`,
    ogImage: `${SITE.domain}/assets/img/sunflower.jpg`,
    extraHead: `<script type="application/ld+json">${escapeJson(siteSchema)}</script>`,
  });
  pages.push("index.html");
  urls.push(`${SITE.domain}/`);
  output.push({ page: "index.html", html: homeHtml });

  const productsBody = renderPage(productsTemplate, {
    PREFIX: "../",
    PRODUCT_GRID: PRODUCTS.map((product) => productCard(product, "../")).join("\n"),
  });
  const productsHtml = renderDocument({
    body: productsBody,
    title: `Tất cả sản phẩm — ${SITE.name}`,
    description:
      "Tất cả hoa len, thú bông, móc khóa và nguyên liệu móc len tại Móc Len Nhà Bông. Móc tay, giao hàng toàn quốc.",
    canonical: `${SITE.domain}/san-pham/`,
    ogImage: `${SITE.domain}/assets/img/sunflower.jpg`,
    prefix: "../",
  });
  pages.push("san-pham/index.html");
  urls.push(`${SITE.domain}/san-pham/`);
  output.push({ page: "san-pham/index.html", html: productsHtml });

  const aboutBody = renderPage(aboutTemplate, { PREFIX: "" });
  const aboutHtml = renderDocument({
    body: aboutBody,
    title: `Về tiệm — ${SITE.name}`,
    description:
      "Chuyện của tiệm móc len Nhà Bông: làm tay từng mũi, nhận mẫu theo yêu cầu, gói quà và giao hàng toàn quốc từ năm 2023.",
    canonical: `${SITE.domain}/ve-tiem`,
    ogImage: `${SITE.domain}/assets/img/bunny.jpg`,
  });
  pages.push("ve-tiem.html");
  urls.push(`${SITE.domain}/ve-tiem`);
  output.push({ page: "ve-tiem.html", html: aboutHtml });

  const contactBody = renderPage(contactTemplate, { PREFIX: "" });
  const contactHtml = renderDocument({
    body: contactBody,
    title: `Liên hệ & đặt hàng — ${SITE.name}`,
    description:
      "Liên hệ Móc Len Nhà Bông qua Zalo, điện thoại hoặc email. Nhận làm hoa len, thú bông theo mẫu riêng, giao hàng toàn quốc, phản hồi trong 2 giờ.",
    canonical: `${SITE.domain}/lien-he`,
    ogImage: `${SITE.domain}/assets/img/yarn-milk-cotton.jpg`,
  });
  pages.push("lien-he.html");
  urls.push(`${SITE.domain}/lien-he`);
  output.push({ page: "lien-he.html", html: contactHtml });

  const blogBody = renderPage(blogTemplate, {
    PREFIX: "../",
    POST_CARDS: ARTICLES.map((article) => postCard(article, "../")).join("\n"),
  });
  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Góc móc len",
    description:
      "Bài viết hướng dẫn cho người mới: dụng cụ cần chuẩn bị, cách làm hoa len và cách chọn len Milk Cotton hay len nhung.",
    url: `${SITE.domain}/goc-moc-len/`,
    inLanguage: "vi",
    hasPart: ARTICLES.map((article) => ({
      "@type": "BlogPosting",
      headline: article.title,
      url: `${SITE.domain}/goc-moc-len/${article.slug}`,
    })),
  };
  const blogHtml = renderDocument({
    body: blogBody,
    title: `Góc móc len — Học móc len cho người mới | ${SITE.name}`,
    description:
      "Kinh nghiệm bắt đầu với len: dụng cụ cần chuẩn bị, cách làm hoa len đơn giản và cách chọn len Milk Cotton hay len nhung.",
    canonical: `${SITE.domain}/goc-moc-len/`,
    ogImage: `${SITE.domain}/assets/img/yarn-milk-cotton.jpg`,
    extraHead: `<script type="application/ld+json">${escapeJson(blogSchema)}</script>`,
    prefix: "../",
  });
  pages.push("goc-moc-len/index.html");
  urls.push(`${SITE.domain}/goc-moc-len/`);
  output.push({ page: "goc-moc-len/index.html", html: blogHtml });

  for (const article of ARTICLES) {
    const canonical = `${SITE.domain}/goc-moc-len/${article.slug}`;
    const published = new Date(`${article.published}T00:00:00Z`);
    const publishedLabel = `Tháng ${published.getUTCMonth() + 1}, ${published.getUTCFullYear()}`;
    const body = renderPage(articleTemplate, {
      PREFIX: "../",
      ARTICLE_TITLE: escapeHtml(article.title),
      ARTICLE_TAG: escapeHtml(article.tag),
      ARTICLE_META: `${escapeHtml(article.readingTime)} · Cập nhật ${publishedLabel}`,
      ARTICLE_COVER: article.cover,
      ARTICLE_COVER_ALT: escapeHtml(article.coverAlt),
      ARTICLE_BODY: article.body,
    });
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article.title,
      description: article.description,
      image: `${SITE.domain}/${article.image}`,
      datePublished: article.published,
      dateModified: article.published,
      inLanguage: "vi",
      author: { "@type": "Organization", name: SITE.name, url: `${SITE.domain}/` },
      publisher: {
        "@type": "Organization",
        name: SITE.name,
        logo: { "@type": "ImageObject", url: `${SITE.domain}/assets/img/sunflower.jpg` },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    };
    const articleBreadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${SITE.domain}/` },
        { "@type": "ListItem", position: 2, name: "Góc móc len", item: `${SITE.domain}/goc-moc-len/` },
        { "@type": "ListItem", position: 3, name: article.title, item: canonical },
      ],
    };
    const extraHead = [
      `<script type="application/ld+json">${escapeJson(articleSchema)}</script>`,
      `<script type="application/ld+json">${escapeJson(articleBreadcrumb)}</script>`,
    ].join("\n  ");
    const html = renderDocument({
      body,
      title: `${article.seoTitle} | ${SITE.name}`,
      description: article.description,
      canonical,
      ogImage: `${SITE.domain}/${article.image}`,
      ogType: "article",
      extraHead,
      prefix: "../",
    });
    pages.push(`goc-moc-len/${article.slug}.html`);
    urls.push(canonical);
    output.push({ page: `goc-moc-len/${article.slug}.html`, html });
  }

  for (const category of Object.values(CATEGORIES)) {
    const items = PRODUCTS.filter((product) => product.category === category.key);
    const body = renderPage(categoryTemplate, {
      PREFIX: "",
      CATEGORY_NAME: escapeHtml(category.name),
      CATEGORY_SHORT_NAME: escapeHtml(category.shortName || category.name),
      CATEGORY_INTRO: escapeHtml(category.intro),
      CATEGORY_DESCRIPTION: escapeHtml(category.description),
      CATEGORY_IMAGE: category.image,
      CATEGORY_PRODUCT_COUNT: String(items.length),
      PRODUCT_GRID: items.map((product) => productCard(product, "")).join("\n"),
      OTHER_CATEGORIES: categoryOthers(category.key),
    });
    const html = renderDocument({
      body,
      title: `${category.title} | ${SITE.name}`,
      description: category.description,
      canonical: `${SITE.domain}/${category.slug}`,
      ogImage: `${SITE.domain}/${category.image}`,
    });
    const file = `${category.slug}.html`;
    pages.push(file);
    urls.push(`${SITE.domain}/${category.slug}`);
    output.push({ page: file, html });
  }

  for (const product of PRODUCTS) {
    const category = CATEGORIES[product.category];
    const canonical = `${SITE.domain}/san-pham/${product.slug}`;
    const related = PRODUCTS.filter(
      (item) => item.category === product.category && item.id !== product.id,
    ).slice(0, 4);
    const badge = product.badge
      ? `<span class="badge ${product.badgeTone === "rose" ? "badge--rose" : ""}">${escapeHtml(product.badge)}</span>`
      : "";

    const body = renderPage(productTemplate, {
      PREFIX: "../",
      CATEGORY_NAME: escapeHtml(category.name),
      CATEGORY_SHORT_NAME: escapeHtml(category.shortName || category.name),
      CATEGORY_SLUG: category.slug,
      PRODUCT_NAME: escapeHtml(product.name),
      PRODUCT_IMAGE: product.image,
      PRODUCT_PRICE: formatPrice(product.price),
      PRODUCT_DESC: escapeHtml(product.desc),
      PRODUCT_ID: product.id,
      PRODUCT_BADGE: badge,
      PRODUCT_DETAILS: product.details
        .map((detail) => `              <li>${escapeHtml(detail)}</li>`)
        .join("\n"),
      RELATED_GRID: related.map((item) => productCard(item, "../")).join("\n"),
    });

    const productSchema = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: `${SITE.domain}/${product.image}`,
      description: product.desc,
      sku: product.id,
      brand: { "@type": "Brand", name: SITE.name },
      offers: {
        "@type": "Offer",
        price: product.price,
        priceCurrency: "VND",
        availability: "https://schema.org/InStock",
        url: canonical,
      },
    };
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${SITE.domain}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: category.name,
          item: `${SITE.domain}/${category.slug}`,
        },
        { "@type": "ListItem", position: 3, name: product.name, item: canonical },
      ],
    };
    const extraHead = [
      `<script type="application/ld+json">${escapeJson(productSchema)}</script>`,
      `<script type="application/ld+json">${escapeJson(breadcrumbSchema)}</script>`,
    ].join("\n  ");

    const html = renderDocument({
      body,
      title: `${product.name} — ${SITE.name}`,
      description: product.desc,
      canonical,
      ogImage: `${SITE.domain}/${product.image}`,
      ogType: "product",
      extraHead,
      prefix: "../",
    });

    const file = `san-pham/${product.slug}.html`;
    pages.push(file);
    urls.push(canonical);
    output.push({ page: file, html });
  }

  const notFoundBody = renderPage(notFoundTemplate, { PREFIX: "/" });
  const notFoundHtml = renderDocument({
    body: notFoundBody,
    title: `Không tìm thấy trang — ${SITE.name}`,
    description: "Trang bạn tìm không tồn tại. Ghé trang chủ hoặc chọn một danh mục sản phẩm của Móc Len Nhà Bông.",
    canonical: "",
    ogUrl: `${SITE.domain}/404`,
    ogImage: `${SITE.domain}/assets/img/sunflower.jpg`,
    extraHead: '<meta name="robots" content="noindex">',
    prefix: "/",
  });
  output.push({ page: "404.html", html: notFoundHtml });

  for (const { page, html } of output) {
    const target = path.join(outDir, page);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, html);
  }

  const lastmod = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url)}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  const robots = `User-agent: *
Allow: /

Sitemap: ${SITE.domain}/sitemap.xml
`;
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);
  fs.writeFileSync(path.join(outDir, "robots.txt"), robots);

  if (!quiet) {
    // CLI tự in tổng kết; buildSite giữ im lặng khi được gọi từ test.
  }

  return { pages, urls };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { pages } = buildSite();
  console.log(`Built ${pages.length} pages`);
}
