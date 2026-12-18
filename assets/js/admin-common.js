// ============================================================
//  HAMRO POSHAK — admin shell (sidebar + guard)
// ============================================================

const ADMIN_ICONS = {
  dashboard: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
  products: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>`,
  add: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`,
  orders: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l1 18H5L6 3z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>`,
  customers: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4.5 1.8 4.5 4.5"/></svg>`,
  taxonomy: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>`,
  store: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>`,
  logout: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>`
};

function renderAdminShell(activePage) {
  const side = $("#admin-side");
  if (!side) return;
  const link = (key, href, label) =>
    `<a href="${href}" class="${activePage === key ? "active" : ""}"><span class="ico">${ADMIN_ICONS[key] || ""}</span>${label}</a>`;

  side.innerHTML = `
    <div class="admin-brand">
      <span class="logo-mark" style="width:36px;height:36px;border-radius:10px">${LOGO_SVG}</span>
      <div>
        <strong>Hamro Poshak</strong>
        <span>Admin Panel</span>
      </div>
    </div>
    <div class="side-label">Overview</div>
    ${link("dashboard", "index.html", "Dashboard")}
    <div class="side-label">Catalogue</div>
    ${link("products", "products.html", "Products")}
    ${link("add", "product-form.html", "Add Product")}
    ${link("taxonomy", "taxonomy.html", "Categories &amp; Cultures")}
    <div class="side-label">Sales</div>
    ${link("orders", "orders.html", "Orders")}
    ${link("customers", "customers.html", "Customers")}
    <div class="side-bottom">
      ${link("store", "../index.html", "View Storefront")}
      <a href="#" id="admin-logout"><span class="ico">${ADMIN_ICONS.logout}</span>Log out</a>
    </div>`;

  const logoutLink = $("#admin-logout");
  if (logoutLink) logoutLink.addEventListener("click", (event) => { event.preventDefault(); logout(); });
}

// Call at the start of every admin page script.
// Returns { user, profile } or null (and redirects if not an admin).
async function initAdminPage(activePage) {
  const auth = await requireAdmin();
  if (!auth) return null;
  renderAdminShell(activePage);
  const chip = $("#admin-user");
  if (chip) {
    chip.innerHTML = `<span class="avatar" style="background:var(--crimson)">${escapeHtml(initials(auth.profile.full_name || "Admin"))}</span>
      <span>${escapeHtml(auth.profile.full_name || "Admin")}</span>`;
  }
  return auth;
}

// Friendly message for common database errors
function dbErrorMessage(error) {
  if (!error) return "Something went wrong.";
  const msg = error.message || "";
  if (error.code === "23503") return "This item is still used by some products or orders. Remove those links first.";
  if (error.code === "23505") return "That name or slug already exists. Please use a different one.";
  if (error.code === "23514") return "Please check the values you entered (for example price and stock cannot be negative).";
  if (msg.toLowerCase().includes("row-level security")) return "You do not have permission for this action. Please log in as an admin.";
  return msg || "Something went wrong.";
}
