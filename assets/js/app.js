/* ======================================================================
   Móc Len Nhà Bông — app.js
   Giỏ hàng + đặt hàng dùng chung cho mọi trang.
   Dữ liệu sản phẩm nằm trong data.js.
   ====================================================================== */

const CART_KEY = "moclen-cart-v1";

const getProduct = (id) => PRODUCTS.find((p) => p.id === id);

const state = {
  query: "",
  sort: "default",
  cart: loadCart(),
  lastFocus: null,
};

/* ---------- Helpers ---------- */

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Trang trong san-pham/ cần "../" để ảnh và link hoạt động.
const sitePrefix = (() => {
  const logo = document.querySelector(".logo");
  const href = logo ? logo.getAttribute("href") || "" : "";
  return href.startsWith("../") ? "../" : "";
})();

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item && getProduct(item.id) && Number.isFinite(item.qty))
      .map((item) => ({ id: item.id, qty: Math.min(99, Math.max(1, Math.round(item.qty))) }));
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  } catch {
    /* localStorage có thể bị chặn — bỏ qua */
  }
}

const cartCount = () => state.cart.reduce((sum, item) => sum + item.qty, 0);
const cartTotal = () =>
  state.cart.reduce((sum, item) => sum + getProduct(item.id).price * item.qty, 0);

/* ---------- Elements ---------- */

const els = {
  grid: $("#productGrid"),
  empty: $("#emptyState"),
  search: $("#searchInput"),
  sort: $("#sortSelect"),
  cartBtn: $("#cartBtn"),
  cartCount: $("#cartCount"),
  drawer: $("#cartDrawer"),
  drawerTitle: $("#cartTitle"),
  overlay: $("#overlay"),
  closeCart: $("#closeCart"),
  cartView: $("#cartView"),
  checkoutView: $("#checkoutForm"),
  successView: $("#orderSuccess"),
  cartList: $("#cartList"),
  cartEmpty: $("#cartEmpty"),
  cartFoot: $("#cartFoot"),
  cartTotal: $("#cartTotal"),
  checkoutTotal: $("#checkoutTotal"),
  checkoutBtn: $("#checkoutBtn"),
  backToCart: $("#backToCart"),
  continueShopping: $("#continueShopping"),
  form: $("#checkoutForm"),
  formError: $("#formError"),
  orderCode: $("#orderCode"),
  orderSummary: $("#orderSummary"),
  sendZalo: $("#sendZalo"),
  copyOrder: $("#copyOrder"),
  finishOrder: $("#finishOrder"),
  productQty: $("#productQty"),
  productAdd: $("#productAdd"),
  toast: $("#toast"),
  menuBtn: $("#menuBtn"),
  nav: $("#mainNav"),
};

let lastOrderText = "";
let productQty = 1;

/* ---------- Render products ---------- */

function renderProducts() {
  if (!els.grid) return;

  const query = state.query.trim().toLowerCase();

  let list = PRODUCTS.filter((product) => {
    const haystack = `${product.name} ${product.desc} ${CATEGORIES[product.category].name}`.toLowerCase();
    return !query || haystack.includes(query);
  });

  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "vi"));

  els.grid.innerHTML = list
    .map((product) => {
      const badge = product.badge
        ? `<span class="badge ${product.badgeTone === "rose" ? "badge--rose" : ""}">${escapeHtml(product.badge)}</span>`
        : "";
      const href = `${sitePrefix}san-pham/${product.slug}.html`;
      return `
        <article class="product-card">
          <a class="product-media" href="${href}" aria-label="Xem chi tiết ${escapeHtml(product.name)}">
            <img src="${sitePrefix}${product.image}" alt="${escapeHtml(product.name)}" loading="lazy" width="800" height="800">
            ${badge}
          </a>
          <div class="product-body">
            <span class="product-cat">${escapeHtml(CATEGORIES[product.category].name)}</span>
            <h3 class="product-name">${escapeHtml(product.name)}</h3>
            <div class="product-foot">
              <span class="product-price">${formatPrice(product.price)}</span>
              <button class="add-btn" type="button" data-add="${product.id}" aria-label="Thêm ${escapeHtml(product.name)} vào giỏ hàng">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
          </div>
        </article>`;
    })
    .join("");

  if (els.empty) els.empty.hidden = list.length > 0;
}

/* ---------- Cart ---------- */

function addToCart(id, qty = 1) {
  const product = getProduct(id);
  if (!product) return;

  const line = state.cart.find((item) => item.id === id);
  if (line) {
    line.qty = Math.min(99, line.qty + qty);
  } else {
    state.cart.push({ id, qty: Math.min(99, Math.max(1, qty)) });
  }

  saveCart();
  updateCartUI();
  bumpBadge();
  showToast(`Đã thêm “${product.name}” vào giỏ`);
}

function changeQty(id, delta) {
  const line = state.cart.find((item) => item.id === id);
  if (!line) return;

  line.qty += delta;
  if (line.qty <= 0) {
    state.cart = state.cart.filter((item) => item.id !== id);
  }
  if (line.qty > 99) line.qty = 99;

  saveCart();
  updateCartUI();
}

function removeFromCart(id) {
  state.cart = state.cart.filter((item) => item.id !== id);
  saveCart();
  updateCartUI();
  showToast("Đã xoá khỏi giỏ hàng");
}

function renderCart() {
  els.cartList.innerHTML = state.cart
    .map((item) => {
      const product = getProduct(item.id);
      return `
        <li class="cart-item">
          <img src="${sitePrefix}${product.image}" alt="${escapeHtml(product.name)}" width="74" height="74" loading="lazy">
          <div class="cart-item-info">
            <span class="cart-item-name">${escapeHtml(product.name)}</span>
            <span class="cart-item-price">${formatPrice(product.price)}</span>
            <div class="cart-item-row">
              <div class="qty" role="group" aria-label="Số lượng ${escapeHtml(product.name)}">
                <button type="button" data-cart-action="dec" data-id="${product.id}" aria-label="Giảm số lượng">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cart-action="inc" data-id="${product.id}" aria-label="Tăng số lượng">+</button>
              </div>
              <button class="remove-btn" type="button" data-cart-action="remove" data-id="${product.id}">Xoá</button>
            </div>
          </div>
        </li>`;
    })
    .join("");
}

function updateCartUI() {
  const count = cartCount();
  const total = cartTotal();

  els.cartCount.textContent = count;
  els.cartCount.hidden = count === 0;
  els.cartTotal.textContent = formatPrice(total);
  els.checkoutTotal.textContent = formatPrice(total);

  els.cartEmpty.hidden = state.cart.length > 0;
  els.cartFoot.hidden = state.cart.length === 0;

  renderCart();
}

function bumpBadge() {
  els.cartCount.classList.remove("is-bump");
  void els.cartCount.offsetWidth;
  els.cartCount.classList.add("is-bump");
}

/* ---------- Drawer ---------- */

function setDrawerView(view) {
  els.cartView.hidden = view !== "cart";
  els.checkoutView.hidden = view !== "checkout";
  els.successView.hidden = view !== "success";

  els.drawerTitle.textContent =
    view === "checkout" ? "Thông tin đặt hàng" : view === "success" ? "Đặt hàng thành công" : "Giỏ hàng";
}

function lockScroll() {
  document.body.classList.add("no-scroll");
}

function unlockScroll() {
  if (!els.drawer.classList.contains("is-open")) document.body.classList.remove("no-scroll");
}

function openDrawer(view = "cart") {
  clearTimeout(drawerCloseTimer);
  state.lastFocus = document.activeElement;
  setDrawerView(view);
  els.overlay.hidden = false;
  els.drawer.setAttribute("aria-hidden", "false");
  void els.overlay.offsetWidth;
  els.overlay.classList.add("is-open");
  els.drawer.classList.add("is-open");
  lockScroll();
  setTimeout(() => els.closeCart.focus(), 120);
}

function closeDrawer() {
  els.overlay.classList.remove("is-open");
  els.drawer.classList.remove("is-open");
  els.drawer.setAttribute("aria-hidden", "true");
  clearTimeout(drawerCloseTimer);
  drawerCloseTimer = setTimeout(() => {
    els.overlay.hidden = true;
    unlockScroll();
  }, 300);
  if (state.lastFocus && typeof state.lastFocus.focus === "function") {
    state.lastFocus.focus();
  }
}

/* ---------- Checkout ---------- */

function buildOrderSummary(customer) {
  const code = "ML" + String(Date.now()).slice(-6);
  const paymentLabel =
    customer.payment === "transfer" ? "Chuyển khoản sau khi tiệm xác nhận" : "Thanh toán khi nhận hàng (COD)";

  const lines = state.cart.map((item, index) => {
    const product = getProduct(item.id);
    return `${index + 1}. ${product.name} × ${item.qty} — ${formatPrice(product.price * item.qty)}`;
  });

  const summary = [
    "ĐƠN HÀNG — MÓC LEN NHÀ BÔNG",
    `Mã đơn: ${code}`,
    `Khách: ${customer.name}`,
    `SĐT: ${customer.phone}`,
    customer.address ? `Địa chỉ: ${customer.address}` : null,
    customer.note ? `Ghi chú: ${customer.note}` : null,
    `Thanh toán: ${paymentLabel}`,
    "",
    ...lines,
    "",
    `Tạm tính: ${formatPrice(cartTotal())}`,
    "(Phí giao hàng tiệm sẽ xác nhận khi chốt đơn.)",
  ]
    .filter(Boolean)
    .join("\n");

  return { code, summary };
}

function handleCheckoutSubmit(event) {
  event.preventDefault();

  const name = $("#customerName").value.trim();
  const phone = $("#customerPhone").value.trim();
  const address = $("#customerAddress").value.trim();
  const note = $("#customerNote").value.trim();
  const payment = $('input[name="payment"]:checked').value;

  const digits = phone.replace(/[^\d+]/g, "");
  const phoneOk = /^(\+?84|0)\d{8,10}$/.test(digits);

  $("#customerName").classList.toggle("is-invalid", name.length < 2);
  $("#customerPhone").classList.toggle("is-invalid", !phoneOk);

  if (name.length < 2 || !phoneOk) {
    els.formError.textContent =
      name.length < 2 ? "Bạn nhập họ tên giúp tiệm nhé." : "Số điện thoại chưa hợp lệ, bạn kiểm tra lại nhé.";
    els.formError.hidden = false;
    (name.length < 2 ? $("#customerName") : $("#customerPhone")).focus();
    return;
  }

  els.formError.hidden = true;

  const { code, summary } = buildOrderSummary({ name, phone, address, note, payment });
  lastOrderText = summary;

  els.orderCode.textContent = code;
  els.orderSummary.textContent = summary;
  els.sendZalo.href = SITE.zaloUrl;

  state.cart = [];
  saveCart();
  updateCartUI();
  setDrawerView("success");
}

/* ---------- Clipboard ---------- */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ---------- Toast ---------- */

let toastTimer = null;
let drawerCloseTimer = null;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2400);
}

/* ---------- Events ---------- */

// Quick-add dùng chung cho mọi thẻ sản phẩm trên mọi trang.
document.addEventListener("click", (event) => {
  const add = event.target.closest("[data-add]");
  if (!add) return;
  addToCart(add.dataset.add, 1);
  openDrawer("cart");
});

if (els.search) {
  els.search.addEventListener("input", (event) => {
    state.query = event.target.value;
    renderProducts();
  });
}

if (els.sort) {
  els.sort.addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderProducts();
  });
}

els.cartBtn.addEventListener("click", () => openDrawer("cart"));
els.closeCart.addEventListener("click", closeDrawer);
els.overlay.addEventListener("click", closeDrawer);

els.cartList.addEventListener("click", (event) => {
  const target = event.target.closest("[data-cart-action]");
  if (!target) return;

  const { cartAction, id } = target.dataset;
  if (cartAction === "inc") changeQty(id, 1);
  if (cartAction === "dec") changeQty(id, -1);
  if (cartAction === "remove") removeFromCart(id);
});

els.checkoutBtn.addEventListener("click", () => {
  if (!state.cart.length) return;
  setDrawerView("checkout");
  setTimeout(() => $("#customerName").focus(), 60);
});

els.backToCart.addEventListener("click", () => setDrawerView("cart"));

if (els.continueShopping) {
  els.continueShopping.addEventListener("click", () => {
    closeDrawer();
    const target = $("#san-pham");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    } else {
      const logo = $(".logo");
      location.href = `${logo ? logo.getAttribute("href") : "index.html"}#san-pham`;
    }
  });
}

els.form.addEventListener("submit", handleCheckoutSubmit);

["customerName", "customerPhone"].forEach((id) => {
  $("#" + id).addEventListener("input", (event) => {
    event.target.classList.remove("is-invalid");
    els.formError.hidden = true;
  });
});

els.copyOrder.addEventListener("click", async () => {
  if (!lastOrderText) return;
  const ok = await copyText(lastOrderText);
  showToast(ok ? "Đã sao chép nội dung đơn hàng" : "Không sao chép được, bạn chọn và copy giúp tiệm nhé");
});

els.sendZalo.addEventListener("click", async () => {
  if (!lastOrderText) return;
  const ok = await copyText(lastOrderText);
  if (ok) showToast("Đã sao chép đơn — dán vào Zalo giúp tiệm nhé!");
});

if (els.finishOrder) {
  els.finishOrder.addEventListener("click", () => {
    els.form.reset();
    els.formError.hidden = true;
    setDrawerView("cart");
    closeDrawer();
  });
}

// Trang chi tiết sản phẩm: stepper + thêm đúng số lượng.
if (els.productQty) {
  $$(".product-page-buy [data-qty]").forEach((button) => {
    button.addEventListener("click", () => {
      productQty = Math.min(99, Math.max(1, productQty + Number(button.dataset.qty)));
      els.productQty.textContent = productQty;
    });
  });

  if (els.productAdd) {
    els.productAdd.addEventListener("click", () => {
      addToCart(els.productAdd.dataset.id, productQty);
      openDrawer("cart");
    });
  }
}

// Mobile menu
els.menuBtn.addEventListener("click", () => {
  const isOpen = els.nav.classList.toggle("is-open");
  els.menuBtn.setAttribute("aria-expanded", String(isOpen));
  els.menuBtn.setAttribute("aria-label", isOpen ? "Đóng menu" : "Mở menu");
});

$$("#mainNav a").forEach((link) => {
  link.addEventListener("click", () => {
    els.nav.classList.remove("is-open");
    els.menuBtn.setAttribute("aria-expanded", "false");
    els.menuBtn.setAttribute("aria-label", "Mở menu");
  });
});

// Phím tắt
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (els.drawer.classList.contains("is-open")) closeDrawer();
});

// Khôi phục trạng thái giỏ hàng khi mở lại trang
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const contactPhone = $("#contactPhone");
if (contactPhone) {
  contactPhone.href = `tel:${SITE.zalo}`;
  $("#contactPhoneText").textContent = SITE.phone;
  $("#contactZalo").href = SITE.zaloUrl;
  $("#contactZaloText").textContent = `zalo.me/${SITE.zalo}`;
  $("#contactEmail").href = `mailto:${SITE.email}`;
  $("#contactEmailText").textContent = SITE.email;
}

$$("[data-site-phone]").forEach((el) => {
  el.textContent = SITE.phone;
  el.href = `tel:${SITE.zalo}`;
});
$$("[data-site-zalo]").forEach((el) => {
  el.textContent = `Zalo: ${SITE.zalo}`;
  el.href = SITE.zaloUrl;
});
$$("[data-site-email]").forEach((el) => {
  el.textContent = SITE.email;
  el.href = `mailto:${SITE.email}`;
});

els.cartCount.hidden = cartCount() === 0;
renderProducts();
updateCartUI();
