// ============================================================
//  HAMRO POSHAK — common.js
//  Shared by every page:
//   - header / footer
//   - cart (saved in the browser with localStorage)
//   - login state
//   - small helpers (money format, toast, escaping)
// ============================================================

// On root pages BASE = "", inside /admin/ BASE = "../"
const BASE = location.pathname.replace(/\\/g, "/").includes("/admin/") ? "../" : "";

// Fields we always read for a product (plus its culture, category, occasion)
const PRODUCT_SELECT = "id, name, description, cultural_background, price, stock, image_url, is_featured, is_active, created_at, culture:cultures(id, name, nepali_name, slug), category:categories(id, name, slug, type), occasion:occasions(id, name, slug)";

const DELIVERY_FEE = 150;
const FREE_DELIVERY_ABOVE = 5000;
const LOW_STOCK_LIMIT = 5;
const MAX_ORDER_QUANTITY = 20;

// ---------- tiny helpers ----------
function $(selector, root = document) { return root.querySelector(selector); }
function $$(selector, root = document) { return Array.from(root.querySelectorAll(selector)); }

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function imgUrl(path) {
  if (!path) return BASE + "assets/img/site/placeholder.svg";
  if (/^(https?:|data:)/.test(path)) return path;
  return BASE + path.replace(/^\.?\//, "");
}

function formatNPR(amount) {
  const number = Number(amount) || 0;
  return "Rs. " + number.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatDate(dateText) {
  if (!dateText) return "";
  const d = new Date(dateText);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(dateText) {
  if (!dateText) return "";
  const d = new Date(dateText);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + ", " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function receiptDocumentHTML(order) {
  const items = order.order_items || order.items || [];
  const isDemoPayment = ["Khalti (Demo)", "eSewa (Demo)"].includes(order.payment_method);
  const address = [
    order.address,
    order.city && `${order.city}${order.ward ? "-" + order.ward : ""}`,
    order.district,
    order.province
  ].filter(Boolean).join(", ");

  return `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Receipt ${escapeHtml(order.order_code || "")} — Hamro Poshak</title>
      <style>
        * { box-sizing: border-box; }
        body { max-width: 760px; margin: 32px auto; padding: 24px; color: #2b1b15; font: 14px/1.5 Arial, sans-serif; }
        header { display: flex; justify-content: space-between; gap: 20px; border-bottom: 2px solid #2b1b15; padding-bottom: 16px; }
        h1 { margin: 0 0 4px; font-size: 24px; }
        p { margin: 4px 0; }
        .muted { color: #76665a; }
        .details { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 22px 0; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 10px 8px; border-bottom: 1px solid #e4d8c8; text-align: left; }
        th:last-child, td:last-child { text-align: right; }
        .totals { width: min(100%, 340px); margin: 18px 0 0 auto; }
        .totals p { display: flex; justify-content: space-between; gap: 18px; }
        .grand-total { border-top: 2px solid #2b1b15; padding-top: 10px; font-size: 17px; font-weight: 700; }
        footer { margin-top: 30px; border-top: 1px solid #e4d8c8; padding-top: 14px; }
        @media print { body { margin: 0 auto; padding: 8mm; } }
        @media (max-width: 560px) { body { margin: 0; padding: 16px; } header, .details { display: block; } .details > div + div { margin-top: 14px; } }
      </style>
    </head>
    <body>
      <header>
        <div><h1>Hamro Poshak</h1><p class="muted">Order receipt</p></div>
        <div><strong>${escapeHtml(order.order_code || "Order")}</strong><p>${escapeHtml(formatDateTime(order.created_at || new Date().toISOString()))}</p></div>
      </header>
      <section class="details">
        <div><strong>Customer</strong><p>${escapeHtml(order.full_name || "")}</p><p>${escapeHtml(order.phone || "")}</p><p>${escapeHtml(order.email || "")}</p></div>
        <div><strong>Delivery address</strong><p>${escapeHtml(address || order.address || "")}</p><p><strong>Payment method:</strong> ${escapeHtml(order.payment_method || "Cash on Delivery")}</p></div>
      </section>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Line total</th></tr></thead>
        <tbody>${items.map((item) => {
          const quantity = Number(item.quantity) || 0;
          const price = Number(item.price) || 0;
          const lineTotal = item.line_total === undefined ? price * quantity : Number(item.line_total);
          return `<tr><td>${escapeHtml(item.product_name || item.name || "Product")}${item.measurements ? `<br><span class="muted">${escapeHtml(item.measurements)}</span>` : ""}</td><td>${quantity}</td><td>${formatNPR(price)}</td><td>${formatNPR(lineTotal)}</td></tr>`;
        }).join("")}</tbody>
      </table>
      <section class="totals">
        <p><span>Subtotal</span><strong>${formatNPR(order.subtotal)}</strong></p>
        <p><span>Delivery</span><strong>${Number(order.delivery_fee) === 0 ? "FREE" : formatNPR(order.delivery_fee)}</strong></p>
        <p class="grand-total"><span>Total</span><span>${formatNPR(order.total)}</span></p>
      </section>
      <footer><p>Thank you for shopping with Hamro Poshak.</p><p class="muted">${isDemoPayment ? "Demo payment method selected. No payment was processed." : "This receipt confirms your order. Pay the amount in cash when it is delivered."}</p></footer>
    </body>
    </html>`;
}

function downloadOrderReceipt(order) {
  const blob = new Blob([receiptDocumentHTML(order)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const filename = String(order.order_code || "order-receipt").replace(/[^a-z0-9_-]/gi, "-");
  link.href = url;
  link.download = `${filename}-receipt.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printOrderReceipt(order) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showToast("Allow pop-ups to print or save your receipt as PDF.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(receiptDocumentHTML(order));
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 250);
}

function initials(name) {
  const parts = String(name || "User").trim().split(/\s+/);
  return ((parts[0] || "U")[0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}

function getParam(name) {
  return new URLSearchParams(location.search).get(name);
}

function statusBadge(status) {
  const map = {
    "Pending": "badge-gold",
    "Processing": "badge-blue",
    "Shipped": "badge-teal",
    "Delivered": "badge-green",
    "Cancelled": "badge-red"
  };
  return `<span class="badge ${map[status] || "badge-plain"}">${escapeHtml(status || "Pending")}</span>`;
}

function stockBadge(stock) {
  const n = Number(stock) || 0;
  if (n <= 0) return `<span class="stock-pill out">Out of stock</span>`;
  if (n <= LOW_STOCK_LIMIT) return `<span class="stock-pill low">Only ${n} left</span>`;
  return `<span class="stock-pill ok">${n} remaining</span>`;
}

// ---------- toast messages ----------
function showToast(message, type = "success") {
  let root = $("#toast-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "toast-root";
    document.body.appendChild(root);
  }
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  const icon = type === "success" ? "✓" : type === "error" ? "!" : "i";
  toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
  root.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = "opacity .3s ease";
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 320);
  }, 3200);
}

// ============================================================
//  CART (localStorage)
// ============================================================
const CART_KEY = "hamro_poshak_cart";

function getCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(cart) ? cart : [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function cartItemCount() {
  return getCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function cartSubtotal() {
  return getCart().reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
}

function updateCartBadge() {
  const count = cartItemCount();
  $$(".cart-count").forEach((el) => {
    el.textContent = count;
    el.classList.toggle("hidden", count === 0);
  });
}

// Add a product to the cart. Measurements are optional (only for dresses).
function addToCart(product, quantity = 1, measurements = "") {
  const cart = getCart();
  const qty = Math.max(1, Number(quantity) || 1);
  const stock = Number(product.stock) || 0;
  if (stock <= 0) {
    showToast("Sorry, this item is out of stock.", "error");
    return;
  }
  const maxQuantity = Math.min(stock, MAX_ORDER_QUANTITY);
  const existing = cart.find((item) => Number(item.product_id) === Number(product.id));

  if (existing) {
    const newQty = Math.min(existing.quantity + qty, maxQuantity);
    if (newQty === existing.quantity) {
      showToast("You already have all available stock of this item in your cart.", "info");
      return;
    }
    existing.quantity = newQty;
    if (measurements) existing.measurements = measurements;
    existing.stock = stock;
    existing.is_available = true;
    // Refresh saved product details in case they changed.
    existing.price = product.price;
    existing.name = product.name;
    existing.image_url = product.image_url;
  } else {
    cart.push({
      product_id: product.id,
      name: product.name,
      price: Number(product.price),
      image_url: product.image_url,
      type: product.category ? product.category.type : "",
      culture: product.culture ? product.culture.name : "",
      stock,
      is_available: true,
      quantity: Math.min(qty, maxQuantity),
      measurements: measurements || ""
    });
  }
  saveCart(cart);
  showToast(`"${product.name}" added to your cart.`);
}

function removeFromCart(productId) {
  saveCart(getCart().filter((item) => Number(item.product_id) !== Number(productId)));
}

// ============================================================
//  LOGIN STATE
// ============================================================
let currentUser = null;
let currentProfile = null;
let authReadyPromise = null;

async function fetchProfile(user) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (data) return data;

  // Safety net: if the profile row is missing, create it now.
  const meta = user.user_metadata || {};
  const fallback = {
    id: user.id,
    full_name: meta.full_name || (user.email ? user.email.split("@")[0] : "Customer"),
    phone: meta.phone || "",
    role: "customer"
  };
  await supabaseClient.from("profiles").insert(fallback);
  return fallback;
}

async function refreshAuthState() {
  const { data } = await supabaseClient.auth.getSession();
  const session = data.session;
  if (session && session.user) {
    currentUser = session.user;
    currentProfile = await fetchProfile(session.user);
  } else {
    currentUser = null;
    currentProfile = null;
  }
  renderAuthArea();
  return { user: currentUser, profile: currentProfile };
}

// Wait until the login state is known (used on protected pages)
function waitForAuth() {
  if (!authReadyPromise) authReadyPromise = refreshAuthState();
  return authReadyPromise;
}

async function requireLogin() {
  const auth = await waitForAuth();
  if (!auth.user) {
    const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    location.href = BASE + "login.html?next=" + next;
    return null;
  }
  return auth;
}

async function requireAdmin() {
  const auth = await waitForAuth();
  if (!auth.user) {
    location.href = BASE + "login.html";
    return null;
  }
  if (auth.profile.role !== "admin") {
    location.href = BASE + "index.html";
    return null;
  }
  return auth;
}

async function logout() {
  await supabaseClient.auth.signOut();
  currentUser = null;
  currentProfile = null;
  location.href = BASE + "index.html";
}

supabaseClient.auth.onAuthStateChange(() => {
  // small delay: supabase docs advise not to run other queries directly inside this callback
  setTimeout(() => { refreshAuthState(); }, 0);
});

// ============================================================
//  HEADER + FOOTER
// ============================================================
const LOGO_SVG = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 1.5l3 6.2 6.8.9-5 4.7 1.3 6.7L12 16.7 5.9 20l1.3-6.7-5-4.7 6.8-.9L12 1.5z" fill="#fff4e2"/>
  <circle cx="12" cy="11.4" r="2.6" fill="#a02622"/>
</svg>`;

const CART_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 7h12l1.2 12.2a1 1 0 0 1-1 1.1H5.8a1 1 0 0 1-1-1.1L6 7z"/>
  <path d="M9 7V5.5a3 3 0 0 1 6 0V7"/>
</svg>`;

function renderHeaderFooter() {
  const headerRoot = $("#site-header");
  const footerRoot = $("#site-footer");
  const page = location.pathname.split("/").pop() || "index.html";

  if (headerRoot) {
    headerRoot.innerHTML = `
      <div class="topbar">
        <div class="container">
          <span>✦ Free delivery inside Nepal on orders of Rs. 5,000 &amp; above</span>
          <span class="tb-right">Cash on Delivery everywhere in Nepal &nbsp;•&nbsp; <span class="np">हाम्रो पोशाक</span></span>
        </div>
      </div>
      <header class="site-header">
        <div class="container">
          <a class="logo" href="${BASE}index.html" aria-label="Hamro Poshak home">
            <span class="logo-mark">${LOGO_SVG}</span>
            <span class="logo-text">
              <strong>Hamro Poshak</strong>
              <span class="np">हाम्रो पोशाक<span class="logo-sub"> · Nepali Heritage Store</span></span>
            </span>
          </a>
          <nav class="nav-links" id="nav-links">
            <a href="${BASE}index.html" class="${page === "index.html" ? "active" : ""}">Home</a>
            <a href="${BASE}index.html#cultures">Cultures</a>
            <a href="${BASE}account.html">My Orders</a>
          </nav>
          <div class="nav-right">
            <a class="cart-link" href="${BASE}cart.html" aria-label="Shopping cart" title="Shopping cart">
              ${CART_SVG}
              <span class="cart-count hidden">0</span>
            </a>
            <div class="auth-area" id="auth-area">
              <a class="btn btn-sm btn-ghost" href="${BASE}login.html">Log in</a>
              <a class="btn btn-sm btn-primary" href="${BASE}register.html">Sign up</a>
            </div>
            <button class="menu-toggle" id="menu-toggle" aria-label="Open menu">☰</button>
          </div>
        </div>
      </header>
      <nav class="category-bar" aria-label="Product categories">
        <div class="container">
          <a class="category-main-link ${page === "shop.html" ? "active" : ""}" href="${BASE}shop.html" ${page === "shop.html" ? 'aria-current="page"' : ""}>Category</a>
        </div>
      </nav>`;

    const toggle = $("#menu-toggle");
    if (toggle) toggle.addEventListener("click", () => $("#nav-links").classList.toggle("open"));
  }

  if (footerRoot) {
    footerRoot.innerHTML = `
      <footer class="site-footer">
        <div class="dhaka-strip"></div>
        <div class="container">
          <div class="footer-grid">
            <div class="footer-about">
              <div class="footer-logo">
                <span class="logo-mark">${LOGO_SVG}</span>
                <strong>Hamro Poshak</strong>
              </div>
              <p>A simple online marketplace for authentic Nepali traditional dresses and matching jewelry — organised by culture, festival and occasion, so every outfit tells its story.</p>
            </div>
            <div>
              <h4>Shop</h4>
              <ul>
                <li><a href="${BASE}shop.html?type=dress">Traditional Dresses</a></li>
                <li><a href="${BASE}shop.html?type=jewelry">Matching Jewelry</a></li>
                <li><a href="${BASE}shop.html?sort=featured">Featured Picks</a></li>
                <li><a href="${BASE}index.html#occasions">Shop by Occasion</a></li>
              </ul>
            </div>
            <div>
              <h4>My Account</h4>
              <ul>
                <li><a href="${BASE}account.html">My Orders</a></li>
                <li><a href="${BASE}cart.html">Shopping Cart</a></li>
                <li><a href="${BASE}login.html">Log in</a></li>
                <li><a href="${BASE}register.html">Create Account</a></li>
              </ul>
            </div>
            <div>
              <h4>Help &amp; Info</h4>
              <ul>
                <li>Cash on Delivery inside Nepal</li>
                <li>Delivery charge: Rs. 150</li>
                <li>Free delivery above Rs. 5,000</li>
                <li>Custom tailoring available</li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} Hamro Poshak. All rights reserved.</span>
            <span class="np">नेपाली पोशाक, नेपाली पहिचान</span>
          </div>
        </div>
      </footer>`;
  }
}

function renderAuthArea() {
  const area = $("#auth-area");
  if (!area) return;

  const loggedIn = !!(currentUser && currentProfile);
  const header = document.querySelector(".site-header");
  if (header) header.classList.toggle("logged-in", loggedIn);

  if (loggedIn) {
    const firstName = (currentProfile.full_name || "User").trim().split(/\s+/)[0];
    area.innerHTML = `
      <a class="user-chip" href="${BASE}account.html" title="My account">
        <span class="avatar">${escapeHtml(initials(currentProfile.full_name || currentUser.email))}</span>
        <span class="chip-name">Hi, ${escapeHtml(firstName)}</span>
      </a>
      ${currentProfile.role === "admin" ? `<a class="btn btn-sm btn-gold" href="${BASE}admin/index.html">Admin</a>` : ""}
      <button class="btn btn-sm btn-outline" id="logout-btn" type="button">Log out</button>`;
    $("#logout-btn").addEventListener("click", logout);
  } else {
    area.innerHTML = `
      <a class="btn btn-sm btn-ghost" href="${BASE}login.html">Log in</a>
      <a class="btn btn-sm btn-primary" href="${BASE}register.html">Sign up</a>`;
  }
}

// ---------- product card HTML (used on home, shop and complete look) ----------
function productCardHTML(product) {
  const culture = product.culture || {};
  const category = product.category || {};
  const inStock = Number(product.stock) > 0;
  const tags = [];
  if (product.is_featured) tags.push(`<span class="badge badge-gold">Featured</span>`);
  if (!inStock) tags.push(`<span class="badge badge-dark">Sold out</span>`);

  return `
    <article class="product-card">
      <a class="product-thumb" href="${BASE}product.html?id=${product.id}" aria-label="${escapeHtml(product.name)}">
        <img src="${imgUrl(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy">
        <div class="thumb-tags">${tags.join("")}</div>
      </a>
      <div class="product-body">
        <div class="product-meta">${escapeHtml(culture.name || "")} · ${escapeHtml(category.name || "")}</div>
        <h3 class="product-name"><a href="${BASE}product.html?id=${product.id}">${escapeHtml(product.name)}</a></h3>
        <div class="stock-note ${inStock ? (Number(product.stock) <= LOW_STOCK_LIMIT ? "low" : "ok") : "out"}">${inStock ? `${Number(product.stock)} in stock · Up to ${Math.min(Number(product.stock), MAX_ORDER_QUANTITY)} per order` : "Out of stock"}</div>
        <div class="product-foot">
          <div class="price"><small>PRICE</small>${formatNPR(product.price)}</div>
          <button class="quick-add" type="button" data-add="${product.id}" title="${inStock ? "Add to cart" : "Out of stock"}" ${inStock ? "" : "disabled"}>+</button>
        </div>
      </div>
    </article>`;
}

// Attach "+" buttons inside a container. The full product objects are passed in `products`.
function bindQuickAdd(container, products) {
  $$("[data-add]", container).forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      const product = products.find((p) => Number(p.id) === Number(btn.dataset.add));
      if (!product) return;
      if (Number(product.stock) <= 0) { showToast("Sorry, this item is out of stock.", "error"); return; }
      addToCart(product, 1, "");
    });
  });
}

// ---------- start ----------
renderHeaderFooter();
updateCartBadge();
waitForAuth();
