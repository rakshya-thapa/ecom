// ============================================================
//  HAMRO POSHAK — admin: customers
// ============================================================

let adminCustomers = [];
let adminOrdersByUser = {};
const customerFilter = { search: "", tab: "" };

async function initAdminCustomers() {
  const auth = await initAdminPage("customers");
  if (!auth) return;

  $("#c-search").addEventListener("input", (e) => {
    customerFilter.search = e.target.value.trim().toLowerCase();
    renderCustomersTable();
  });
  $("#c-filter").addEventListener("change", (e) => {
    customerFilter.tab = e.target.value;
    renderCustomersTable();
  });

  await loadCustomers();
}

async function loadCustomers() {
  const wrap = $("#customers-table");
  wrap.innerHTML = `<div class="loader"><span class="spinner"></span> Loading customers…</div>`;

  const [profilesRes, ordersRes] = await Promise.all([
    supabaseClient
      .from("profiles")
      .select("id, full_name, phone, role, province, district, city, ward, address, created_at")
      .order("created_at", { ascending: false }),
    supabaseClient
      .from("orders")
      .select("id, order_code, user_id, total, status, created_at")
      .order("created_at", { ascending: false })
  ]);

  if (profilesRes.error || ordersRes.error) {
    wrap.innerHTML = `<div class="empty-state" style="border:none">
        <h3>Could not load customers</h3>
        <p>${escapeHtml((profilesRes.error || ordersRes.error).message)}</p>
      </div>`;
    return;
  }

  // Group orders by user id
  adminOrdersByUser = {};
  (ordersRes.data || []).forEach((order) => {
    if (!adminOrdersByUser[order.user_id]) adminOrdersByUser[order.user_id] = [];
    adminOrdersByUser[order.user_id].push(order);
  });

  adminCustomers = (profilesRes.data || []).map((profile) => {
    const orders = adminOrdersByUser[profile.id] || [];
    const confirmed = orders.filter((o) => o.status !== "Cancelled");
    return {
      ...profile,
      orders,
      orderCount: orders.length,
      confirmedCount: confirmed.length,
      totalSpent: confirmed.reduce((sum, o) => sum + Number(o.total), 0),
      lastOrderAt: orders.length ? orders[0].created_at : null
    };
  });

  renderCustomerStats();
  renderCustomersTable();
}

function customerRole(profile) {
  return profile.role === "admin" ? "admin" : "customer";
}

function renderCustomerStats() {
  const customers = adminCustomers.filter((p) => customerRole(p) === "customer");
  const withOrders = customers.filter((p) => p.confirmedCount > 0);
  const repeat = customers.filter((p) => p.confirmedCount > 1);
  const totalSpent = customers.reduce((sum, p) => sum + p.totalSpent, 0);

  $("#customer-stats").innerHTML = `
    <div class="stat-card c1">
      <span class="stat-ico">👥</span>
      <div class="stat-label">Customers</div>
      <div class="stat-value">${customers.length}</div>
      <div class="stat-sub">${adminCustomers.length - customers.length} admin account${adminCustomers.length - customers.length === 1 ? "" : "s"}</div>
    </div>
    <div class="stat-card c2">
      <span class="stat-ico">🧾</span>
      <div class="stat-label">With Orders</div>
      <div class="stat-value">${withOrders.length}</div>
      <div class="stat-sub">${customers.length - withOrders.length} haven't ordered yet</div>
    </div>
    <div class="stat-card c3">
      <span class="stat-ico">🔁</span>
      <div class="stat-label">Repeat Customers</div>
      <div class="stat-value">${repeat.length}</div>
      <div class="stat-sub">Ordered more than once</div>
    </div>
    <div class="stat-card c4">
      <span class="stat-ico">₨</span>
      <div class="stat-label">Total Spent</div>
      <div class="stat-value">${formatNPR(totalSpent)}</div>
      <div class="stat-sub">Excludes cancelled orders</div>
    </div>`;
}

function filteredAdminCustomers() {
  let list = adminCustomers.slice();

  if (customerFilter.tab === "customers") list = list.filter((p) => customerRole(p) === "customer");
  if (customerFilter.tab === "admins") list = list.filter((p) => customerRole(p) === "admin");
  if (customerFilter.tab === "with-orders") list = list.filter((p) => customerRole(p) === "customer" && p.confirmedCount > 0);

  if (customerFilter.search) {
    const q = customerFilter.search;
    list = list.filter((p) => {
      const haystack = [p.full_name, p.phone, p.city, p.district, p.province, p.address].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }

  return list;
}

function customerLocation(profile) {
  const parts = [profile.city, profile.district, profile.province].filter((part) => part && String(part).trim() !== "");
  return parts.length ? parts.join(", ") : "—";
}

function renderCustomersTable() {
  const wrap = $("#customers-table");
  const list = filteredAdminCustomers();

  $("#customers-count").textContent = `Customers (${list.length} of ${adminCustomers.length})`;

  if (list.length === 0) {
    wrap.innerHTML = `<div class="empty-state" style="border:none;padding:34px 10px">
        <h3>No users match</h3>
        <p>${adminCustomers.length === 0 ? "Registered users will appear here." : "Try a different search or filter."}</p>
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="data">
      <thead>
        <tr>
          <th>Customer</th>
          <th>Phone</th>
          <th>Location</th>
          <th>Orders</th>
          <th>Total Spent</th>
          <th>Joined</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((p) => {
          const isAdmin = customerRole(p) === "admin";
          return `
          <tr>
            <td>
              <div class="tbl-product">
                <span class="avatar" style="width:40px;height:40px;font-size:0.85rem;background:${isAdmin ? "var(--ink)" : "var(--teal)"}">${escapeHtml(initials(p.full_name || (isAdmin ? "Admin" : "Customer")))}</span>
                <div>
                  <strong>${escapeHtml(p.full_name || "Unnamed user")}</strong>
                  <span>${isAdmin ? "Admin" : "Customer"}${p.lastOrderAt ? " · last order " + formatDate(p.lastOrderAt) : ""}</span>
                </div>
              </div>
            </td>
            <td>${p.phone ? escapeHtml(p.phone) : `<span class="muted">—</span>`}</td>
            <td>${escapeHtml(customerLocation(p))}</td>
            <td>
              ${p.orderCount > 0
                ? `<strong>${p.orderCount}</strong>${p.confirmedCount !== p.orderCount ? `<div class="small muted">${p.orderCount - p.confirmedCount} cancelled</div>` : ""}`
                : `<span class="muted">0</span>`}
            </td>
            <td><strong>${formatNPR(p.totalSpent)}</strong></td>
            <td><span class="small">${formatDate(p.created_at)}</span></td>
            <td>
              <div class="tbl-actions">
                <button class="btn btn-sm btn-outline" type="button" data-view-customer="${escapeHtml(p.id)}">View</button>
              </div>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;

  $$("[data-view-customer]", wrap).forEach((btn) => {
    btn.addEventListener("click", () => {
      const customer = adminCustomers.find((p) => p.id === btn.dataset.viewCustomer);
      if (customer) openCustomerModal(customer);
    });
  });
}

// ---------- customer detail modal ----------
function closeCustomerModal() {
  const existing = $("#customer-modal");
  if (existing) existing.remove();
  document.removeEventListener("keydown", customerModalKeyHandler);
  document.body.style.overflow = "";
}

function customerModalKeyHandler(event) {
  if (event.key === "Escape") closeCustomerModal();
}

function openCustomerModal(customer) {
  closeCustomerModal();
  const isAdmin = customerRole(customer) === "admin";

  const addressParts = [
    customer.address,
    customer.ward ? `Ward ${customer.ward}` : "",
    customer.city,
    customer.district,
    customer.province
  ].filter((part) => part && String(part).trim() !== "");

  const orders = customer.orders || [];

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.id = "customer-modal";
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="customer-modal-title">
      <div class="flex items-center justify-between gap-1" style="margin-bottom:12px">
        <div class="flex items-center gap-1">
          <span class="avatar" style="width:44px;height:44px;background:${isAdmin ? "var(--ink)" : "var(--teal)"}">${escapeHtml(initials(customer.full_name || (isAdmin ? "Admin" : "Customer")))}</span>
          <div>
            <h3 id="customer-modal-title" style="font-family:var(--font-display)">${escapeHtml(customer.full_name || "Unnamed user")}</h3>
            <div class="small muted">${isAdmin ? "Admin" : "Customer"} · joined ${formatDate(customer.created_at)}</div>
          </div>
        </div>
        <button class="btn btn-sm btn-outline" type="button" data-close-modal aria-label="Close">✕</button>
      </div>

      <div class="order-address" style="margin-top:0">
        <b>Phone:</b> ${customer.phone ? escapeHtml(customer.phone) : "Not provided"}<br>
        <b>Saved address:</b> ${addressParts.length ? escapeHtml(addressParts.join(", ")) : "Not provided yet"}
      </div>

      <div class="flex gap-2 wrap mt-2">
        <div style="flex:1;min-width:120px;background:var(--cream);border:1.5px solid var(--border);border-radius:12px;padding:10px 12px">
          <div class="small muted">Orders placed</div>
          <strong style="font-family:var(--font-display);font-size:1.25rem">${customer.orderCount}</strong>
        </div>
        <div style="flex:1;min-width:120px;background:var(--cream);border:1.5px solid var(--border);border-radius:12px;padding:10px 12px">
          <div class="small muted">Total spent</div>
          <strong style="font-family:var(--font-display);font-size:1.25rem">${formatNPR(customer.totalSpent)}</strong>
        </div>
      </div>

      <h4 style="font-family:var(--font-display);font-size:1rem;margin:18px 0 4px">Order History</h4>
      ${orders.length === 0
        ? `<p class="small muted">This user has not placed any orders yet.</p>`
        : orders.map((o) => `
          <div class="order-item-row">
            <div class="oi-info">
              <strong>${escapeHtml(o.order_code)}</strong>
              <div class="small muted">${formatDateTime(o.created_at)}</div>
            </div>
            <span>${formatNPR(o.total)}</span>
            ${statusBadge(o.status)}
          </div>`).join("")}

      <div class="form-actions">
        <button class="btn btn-outline" type="button" data-close-modal>Close</button>
      </div>
    </div>`;

  document.body.appendChild(backdrop);
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", customerModalKeyHandler);

  $$("[data-close-modal]", backdrop).forEach((btn) => btn.addEventListener("click", closeCustomerModal));
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeCustomerModal();
  });
}

document.addEventListener("DOMContentLoaded", initAdminCustomers);
