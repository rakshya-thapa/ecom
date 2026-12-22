// ============================================================
//  HAMRO POSHAK — customer account (profile + order history)
// ============================================================

const ACCOUNT_PROVINCES = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];
const ORDER_STEPS = ["Pending", "Processing", "Shipped", "Delivered"];

let userOrders = [];

function trackHTML(status) {
  if (status === "Cancelled") {
    return `<div class="form-error">This order was cancelled. The items have been returned to stock.</div>`;
  }
  const current = ORDER_STEPS.indexOf(status);
  return `<div class="track-steps">
    ${ORDER_STEPS.map((step, i) => `
      <div class="track-step ${i < current ? "done" : ""} ${i === current ? "current" : ""}">
        ${step}
      </div>`).join("")}
  </div>`;
}

function orderCardHTML(order) {
  const items = (order.order_items || []).slice().sort((a, b) => a.id - b.id);
  const canCancel = order.status === "Pending";

  return `
    <div class="order-card" data-order="${order.id}">
      <div class="order-card-head">
        <div>
          <div class="oc-code">${escapeHtml(order.order_code)}</div>
          <div class="oc-date">Placed on ${formatDateTime(order.created_at)}</div>
        </div>
        <div class="oc-right">
          <div style="text-align:right">
            <div style="font-weight:700">${formatNPR(order.total)}</div>
            <div class="small muted">${items.reduce((s, i) => s + i.quantity, 0)} item(s)</div>
          </div>
          ${statusBadge(order.status)}
          <button class="btn btn-sm btn-outline" type="button" data-toggle-order="${order.id}">View details ▾</button>
        </div>
      </div>

      <div class="order-card-body hidden" data-body="${order.id}">
        ${trackHTML(order.status)}
        <div class="receipt-actions mb-2">
          <button class="btn btn-sm btn-outline" type="button" data-receipt-download="${order.id}">Download receipt</button>
          <button class="btn btn-sm btn-outline" type="button" data-receipt-print="${order.id}">Print / Save as PDF</button>
        </div>

        ${items.map((item) => `
          <div class="order-item-row">
            <img src="${imgUrl(item.product ? item.product.image_url : "")}" alt="${escapeHtml(item.product_name)}">
            <div class="oi-info">
              <strong>${item.product_id ? `<a href="product.html?id=${item.product_id}">${escapeHtml(item.product_name)}</a>` : escapeHtml(item.product_name)}</strong>
              <span class="small muted">Qty ${item.quantity} × ${formatNPR(item.price)}</span>
              ${item.measurements ? `<div class="oi-measure">✂ ${escapeHtml(item.measurements)}</div>` : ""}
            </div>
            <div style="font-weight:700;white-space:nowrap">${formatNPR(item.line_total)}</div>
          </div>`).join("")}

        <div class="summary-row mt-1"><span>Subtotal</span><span>${formatNPR(order.subtotal)}</span></div>
        <div class="summary-row"><span>Delivery</span><span>${Number(order.delivery_fee) === 0 ? "FREE" : formatNPR(order.delivery_fee)}</span></div>
        <div class="summary-row total"><span>Total (${escapeHtml(order.payment_method || "Cash on Delivery")})</span><span>${formatNPR(order.total)}</span></div>

        <div class="order-address">
          <b>Delivering to:</b> ${escapeHtml(order.full_name)} · ${escapeHtml(order.phone)}<br>
          ${escapeHtml(order.address)}, ${escapeHtml(order.city)}${order.ward ? "-" + escapeHtml(order.ward) : ""}, ${escapeHtml(order.district)}, ${escapeHtml(order.province)}
          ${order.notes ? `<br><b>Note:</b> ${escapeHtml(order.notes)}` : ""}
        </div>

        ${canCancel ? `
          <div class="mt-2">
            <button class="btn btn-sm btn-danger" type="button" data-cancel-order="${order.id}">Cancel this order</button>
            <span class="small muted" style="margin-left:8px">You can cancel while the order is still Pending.</span>
          </div>` : ""}
      </div>
    </div>`;
}

function profilePanelHTML(profile) {
  return `
    <div class="panel">
      <div class="panel-title">Profile &amp; delivery address</div>
      <div id="profile-message" class="hidden"></div>
      <form id="profile-form" novalidate>
        <div class="field-row">
          <div class="field">
            <label for="pf-name">Full name</label>
            <input type="text" id="pf-name" value="${escapeHtml(profile.full_name || "")}" required>
          </div>
          <div class="field">
            <label for="pf-phone">Mobile number</label>
            <input type="tel" id="pf-phone" maxlength="10" value="${escapeHtml(profile.phone || "")}" placeholder="98XXXXXXXX" required>
          </div>
        </div>

        <div class="field">
          <label>Email address</label>
          <input type="email" value="${escapeHtml(currentUser.email || "")}" disabled>
          <div class="hint">Your login email cannot be changed here.</div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="pf-province">Province</label>
            <select id="pf-province">
              <option value="">Select province</option>
              ${ACCOUNT_PROVINCES.map((p) => `<option value="${p}" ${profile.province === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="pf-district">District</label>
            <input type="text" id="pf-district" value="${escapeHtml(profile.district || "")}" placeholder="e.g. Kaski">
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="pf-city">Municipality / City</label>
            <input type="text" id="pf-city" value="${escapeHtml(profile.city || "")}" placeholder="e.g. Pokhara">
          </div>
          <div class="field">
            <label for="pf-ward">Ward no.</label>
            <input type="text" id="pf-ward" maxlength="4" value="${escapeHtml(profile.ward || "")}" placeholder="e.g. 8">
          </div>
        </div>

        <div class="field">
          <label for="pf-address">Street / tole / landmark</label>
          <textarea id="pf-address" placeholder="e.g. Lakeside Road, near Barahi Chowk">${escapeHtml(profile.address || "")}</textarea>
        </div>

        <div class="flex gap-1 wrap">
          <button class="btn btn-primary" type="submit" id="profile-save-btn">Save Changes</button>
          <button class="btn btn-outline" type="button" id="account-logout">Log out</button>
        </div>
      </form>
    </div>`;
}

function renderAccount(tab) {
  const root = $("#account-root");
  const profile = currentProfile || {};
  const ordersTab = tab !== "profile";

  root.innerHTML = `
    <div class="account-head">
      <div class="who">
        <span class="avatar">${escapeHtml(initials(profile.full_name || currentUser.email))}</span>
        <div>
          <h2>Namaste, ${escapeHtml((profile.full_name || "Friend").trim().split(/\s+/)[0])}!</h2>
          <div class="small muted">${escapeHtml(currentUser.email || "")} ${profile.role === "admin" ? "· Admin" : ""}</div>
        </div>
      </div>
      <div class="flex gap-1 wrap">
        ${profile.role === "admin" ? `<a class="btn btn-sm btn-gold" href="admin/index.html">Open Admin Dashboard</a>` : ""}
        <a class="btn btn-sm btn-outline" href="shop.html">Continue Shopping</a>
      </div>
    </div>

    <div class="account-tabs">
      <button class="account-tab ${ordersTab ? "active" : ""}" type="button" data-tab="orders">My Orders (${userOrders.length})</button>
      <button class="account-tab ${!ordersTab ? "active" : ""}" type="button" data-tab="profile">Profile &amp; Address</button>
    </div>

    <div id="tab-orders" class="${ordersTab ? "" : "hidden"}">
      ${userOrders.length === 0
        ? `<div class="empty-state">
             <div class="big">📦</div>
             <h3>No orders yet</h3>
             <p>When you place an order, it will show up here so you can track it and download its receipt.</p>
             <a class="btn btn-primary" href="shop.html">Start Shopping</a>
           </div>`
        : userOrders.map(orderCardHTML).join("")}
    </div>

    <div id="tab-profile" class="${!ordersTab ? "" : "hidden"}">
      ${profilePanelHTML(profile)}
    </div>`;

  // tabs
  $$(".account-tab", root).forEach((btn) => {
    btn.addEventListener("click", () => {
      renderAccount(btn.dataset.tab);
      history.replaceState(null, "", "account.html" + (btn.dataset.tab === "profile" ? "?tab=profile" : ""));
    });
  });

  bindOrderEvents();
  bindProfileForm();
}

function bindOrderEvents() {
  const root = $("#account-root");
  $$("[data-toggle-order]", root).forEach((btn) => {
    btn.addEventListener("click", () => {
      const body = $(`[data-body="${btn.dataset.toggleOrder}"]`, root);
      const isHidden = body.classList.toggle("hidden");
      btn.textContent = isHidden ? "View details ▾" : "Hide details ▴";
    });
  });

  $$("[data-receipt-download]", root).forEach((btn) => {
    btn.addEventListener("click", () => {
      const order = userOrders.find((item) => Number(item.id) === Number(btn.dataset.receiptDownload));
      if (order) downloadOrderReceipt(order);
    });
  });
  $$("[data-receipt-print]", root).forEach((btn) => {
    btn.addEventListener("click", () => {
      const order = userOrders.find((item) => Number(item.id) === Number(btn.dataset.receiptPrint));
      if (order) printOrderReceipt(order);
    });
  });

  $$("[data-cancel-order]", root).forEach((btn) => {
    btn.addEventListener("click", async () => {
      const orderId = Number(btn.dataset.cancelOrder);
      if (!confirm("Are you sure you want to cancel this order? This cannot be undone.")) return;
      btn.disabled = true;
      btn.textContent = "Cancelling…";
      const { error } = await supabaseClient.rpc("cancel_order", { p_order_id: orderId });
      if (error) {
        showToast("Could not cancel the order: " + error.message, "error");
        btn.disabled = false;
        btn.textContent = "Cancel this order";
        return;
      }
      showToast("Your order has been cancelled.");
      await loadOrders();
      renderAccount("orders");
    });
  });
}

function bindProfileForm() {
  const form = $("#profile-form");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const box = $("#profile-message");
    const saveBtn = $("#profile-save-btn");

    const fullName = $("#pf-name").value.trim();
    const phone = $("#pf-phone").value.trim();
    const province = $("#pf-province").value;
    const district = $("#pf-district").value.trim();
    const city = $("#pf-city").value.trim();
    const ward = $("#pf-ward").value.trim();
    const address = $("#pf-address").value.trim();

    if (fullName.length < 2) { box.className = "form-error"; box.textContent = "Please enter your full name."; box.classList.remove("hidden"); return; }
    if (!/^9[6-8]\d{8}$/.test(phone)) { box.className = "form-error"; box.textContent = "Please enter a valid 10-digit Nepali mobile number."; box.classList.remove("hidden"); return; }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";

    const { error } = await supabaseClient
      .from("profiles")
      .update({ full_name: fullName, phone, province, district, city, ward, address })
      .eq("id", currentUser.id);

    saveBtn.disabled = false;
    saveBtn.textContent = "Save Changes";

    if (error) {
      box.className = "form-error";
      box.textContent = "Could not save: " + error.message;
      box.classList.remove("hidden");
      return;
    }

    currentProfile = { ...currentProfile, full_name: fullName, phone, province, district, city, ward, address };
    renderAuthArea();
    box.className = "form-success";
    box.innerHTML = "Your details have been saved successfully.";
    box.classList.remove("hidden");
    showToast("Profile updated.");
  });

  const logoutBtn = $("#account-logout");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);
}

async function loadOrders() {
  const { data, error } = await supabaseClient
    .from("orders")
    .select("*, order_items(*, product:products(image_url))")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    showToast("Could not load orders: " + error.message, "error");
    userOrders = [];
    return;
  }
  userOrders = data || [];
}

async function initAccount() {
  const auth = await requireLogin();
  if (!auth) return;

  const root = $("#account-root");
  root.innerHTML = `<div class="loader"><span class="spinner"></span> Loading your account…</div>`;
  await loadOrders();
  renderAccount(getParam("tab") === "profile" ? "profile" : "orders");
}

document.addEventListener("DOMContentLoaded", initAccount);
