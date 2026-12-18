// ============================================================
//  HAMRO POSHAK — admin: orders
// ============================================================

const ORDER_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const STATUS_FILTER_COLORS = {
  Pending: "#e3a33b",
  Processing: "#3f6bb0",
  Shipped: "#1e6b62",
  Delivered: "#2e7d4f",
  Cancelled: "#b3362e"
};

let adminOrders = [];
const ordersFilter = { search: "", status: "" };

async function initAdminOrders() {
  const auth = await initAdminPage("orders");
  if (!auth) return;

  $("#o-search").addEventListener("input", (e) => {
    ordersFilter.search = e.target.value.trim().toLowerCase();
    renderOrdersTable();
  });
  $("#o-status").addEventListener("change", (e) => {
    ordersFilter.status = e.target.value;
    renderOrdersTable();
  });

  await loadAdminOrders();
}

async function loadAdminOrders() {
  const wrap = $("#orders-table");
  wrap.innerHTML = `<div class="loader"><span class="spinner"></span> Loading orders…</div>`;

  const { data, error } = await supabaseClient
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) {
    wrap.innerHTML = `<div class="empty-state" style="border:none">
        <h3>Could not load orders</h3>
        <p>${escapeHtml(error.message)}</p>
      </div>`;
    return;
  }

  adminOrders = (data || []).map((order) => ({
    ...order,
    order_items: (order.order_items || []).slice().sort((a, b) => Number(a.id) - Number(b.id))
  }));

  renderStatusFilter();
  renderOrdersTable();
}

function renderStatusFilter() {
  const select = $("#o-status");
  const current = ordersFilter.status;
  const options = [`<option value="">All statuses (${adminOrders.length})</option>`];
  ORDER_STATUSES.forEach((status) => {
    const count = adminOrders.filter((o) => o.status === status).length;
    options.push(`<option value="${status}">${status} (${count})</option>`);
  });
  select.innerHTML = options.join("");
  select.value = current;
}

function filteredAdminOrders() {
  let list = adminOrders.slice();

  if (ordersFilter.status) list = list.filter((o) => o.status === ordersFilter.status);

  if (ordersFilter.search) {
    const q = ordersFilter.search;
    list = list.filter((o) => {
      const haystack = [o.order_code, o.full_name, o.phone, o.city, o.district, o.order_items.map((i) => i.product_name).join(" ")]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  return list;
}

function orderItemCount(order) {
  return order.order_items.reduce((sum, item) => sum + Number(item.quantity), 0);
}

function orderStatusSelectHTML(order) {
  // Cancelled orders are shown as a badge only — once cancelled, stock is already restored.
  if (order.status === "Cancelled") {
    return `<span class="badge badge-red">Cancelled</span>
      <div class="small muted" style="margin-top:4px">Stock restored</div>`;
  }
  return `
    <select class="status-select" data-status-order="${order.id}" aria-label="Status for ${escapeHtml(order.order_code)}"
      style="border-left:4px solid ${STATUS_FILTER_COLORS[order.status] || "#b9a48b"}">
      ${ORDER_STATUSES.map((s) => `<option value="${s}" ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}
    </select>`;
}

function renderOrdersTable() {
  const wrap = $("#orders-table");
  const list = filteredAdminOrders();

  $("#orders-count").textContent = `Orders (${list.length} of ${adminOrders.length})`;

  if (list.length === 0) {
    wrap.innerHTML = adminOrders.length === 0
      ? `<div class="empty-state" style="border:none;padding:34px 10px">
          <div class="big">🧾</div>
          <h3>No orders yet</h3>
          <p>When a customer places a Cash on Delivery order, it will appear here.</p>
        </div>`
      : `<div class="empty-state" style="border:none;padding:34px 10px">
          <h3>No orders match</h3>
          <p>Try a different status or search term.</p>
        </div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="data">
      <thead>
        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th>Items</th>
          <th>Total</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((o) => {
          const names = o.order_items.map((i) => i.product_name);
          const itemsLabel = names.length === 0
            ? "No items"
            : escapeHtml(names.slice(0, 2).join(", ")) + (names.length > 2 ? ` +${names.length - 2} more` : "");
          const hasMeasure = o.order_items.some((i) => i.measurements);
          return `
          <tr>
            <td>
              <strong>${escapeHtml(o.order_code)}</strong>
              <div class="small muted">${formatDateTime(o.created_at)}</div>
            </td>
            <td>
              <strong>${escapeHtml(o.full_name)}</strong>
              <div class="small muted">${escapeHtml(o.phone)}${o.city ? " · " + escapeHtml(o.city) : ""}</div>
            </td>
            <td>
              <div>${itemsLabel}</div>
              <div class="small muted">${orderItemCount(o)} piece${orderItemCount(o) === 1 ? "" : "s"}${hasMeasure ? ` · <span style="color:var(--teal);font-weight:600">✂ tailoring</span>` : ""}</div>
            </td>
            <td>
              <strong>${formatNPR(o.total)}</strong>
              <div class="small muted">COD${Number(o.delivery_fee) === 0 ? " · free delivery" : ""}</div>
            </td>
            <td>${orderStatusSelectHTML(o)}</td>
            <td>
              <div class="tbl-actions">
                <button class="btn btn-sm btn-outline" type="button" data-view-order="${o.id}">View</button>
              </div>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;

  bindOrdersTableEvents(wrap);
}

function bindOrdersTableEvents(wrap) {
  // status change
  $$("[data-status-order]", wrap).forEach((select) => {
    select.addEventListener("change", async () => {
      const order = adminOrders.find((o) => Number(o.id) === Number(select.dataset.statusOrder));
      if (!order) return;
      const newStatus = select.value;
      if (newStatus === order.status) return;

      if (newStatus === "Cancelled") {
        const ok = confirm(
          `Cancel order ${order.order_code}?\n\n` +
          `The ${orderItemCount(order)} item(s) in this order will be returned to stock. ` +
          `This cannot be undone from here.`
        );
        if (!ok) { select.value = order.status; return; }
      }

      select.disabled = true;
      const { error } = await supabaseClient
        .from("orders")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", order.id);

      if (error) {
        showToast("Could not update status: " + dbErrorMessage(error), "error");
        select.value = order.status;
        select.disabled = false;
        return;
      }

      order.status = newStatus;
      order.updated_at = new Date().toISOString();

      if (newStatus === "Cancelled") {
        showToast(`Order ${order.order_code} cancelled. Items were returned to stock.`);
      } else {
        showToast(`Order ${order.order_code} is now ${newStatus}.`);
      }

      renderStatusFilter();
      renderOrdersTable();
    });
  });

  // view details
  $$("[data-view-order]", wrap).forEach((btn) => {
    btn.addEventListener("click", () => {
      const order = adminOrders.find((o) => Number(o.id) === Number(btn.dataset.viewOrder));
      if (order) openOrderModal(order);
    });
  });
}

// ---------- order detail modal ----------
function closeOrderModal() {
  const existing = $("#order-modal");
  if (existing) existing.remove();
  document.removeEventListener("keydown", orderModalKeyHandler);
  document.body.style.overflow = "";
}

function orderModalKeyHandler(event) {
  if (event.key === "Escape") closeOrderModal();
}

function openOrderModal(order) {
  closeOrderModal();

  const addressParts = [
    order.address,
    order.ward ? `Ward ${order.ward}` : "",
    order.city,
    order.district,
    order.province
  ].filter((part) => part && String(part).trim() !== "");

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.id = "order-modal";
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
      <div class="flex items-center justify-between gap-1" style="margin-bottom:10px">
        <div>
          <h3 id="order-modal-title" style="font-family:var(--font-display)">${escapeHtml(order.order_code)}</h3>
          <div class="small muted">Placed ${formatDateTime(order.created_at)}${order.updated_at && order.updated_at !== order.created_at ? " · updated " + formatDateTime(order.updated_at) : ""}</div>
        </div>
        <button class="btn btn-sm btn-outline" type="button" data-close-modal aria-label="Close">✕</button>
      </div>

      <div class="flex items-center gap-1 wrap" style="margin-bottom:14px">
        ${statusBadge(order.status)}
        <span class="badge badge-dark">Cash on Delivery</span>
        <span class="small muted">${orderItemCount(order)} piece${orderItemCount(order) === 1 ? "" : "s"}</span>
      </div>

      <h4 style="font-family:var(--font-display);font-size:1rem;margin-bottom:6px">Items</h4>
      ${order.order_items.length === 0
        ? `<p class="small muted">This order has no saved items.</p>`
        : order.order_items.map((item) => `
          <div class="order-item-row" style="align-items:flex-start">
            <div class="oi-info">
              <strong>${escapeHtml(item.product_name)}</strong>
              <div class="small muted">Qty ${item.quantity} × ${formatNPR(item.price)}</div>
              ${item.measurements
                ? `<div style="margin-top:4px"><span class="oi-measure" style="white-space:pre-wrap">✂ Tailoring: ${escapeHtml(item.measurements)}</span></div>`
                : ""}
            </div>
            <strong style="white-space:nowrap">${formatNPR(item.line_total)}</strong>
          </div>`).join("")}

      <div style="margin-top:12px;padding-top:10px;border-top:1.5px solid var(--border)">
        <div class="flex justify-between small" style="padding:3px 0"><span class="muted">Subtotal</span><span>${formatNPR(order.subtotal)}</span></div>
        <div class="flex justify-between small" style="padding:3px 0"><span class="muted">Delivery ${Number(order.delivery_fee) === 0 ? "(free above Rs. 5,000)" : ""}</span><span>${Number(order.delivery_fee) === 0 ? "Free" : formatNPR(order.delivery_fee)}</span></div>
        <div class="flex justify-between" style="padding:6px 0 0;font-weight:700;font-size:1.05rem"><span>Total to collect</span><span>${formatNPR(order.total)}</span></div>
      </div>

      <h4 style="font-family:var(--font-display);font-size:1rem;margin:18px 0 6px">Delivery Details</h4>
      <div class="order-address" style="margin-top:0">
        <b>${escapeHtml(order.full_name)}</b> &nbsp;·&nbsp; ${escapeHtml(order.phone)}<br>
        ${escapeHtml(addressParts.join(", "))}
      </div>

      ${order.notes && order.notes.trim()
        ? `<div class="mt-2"><h4 style="font-family:var(--font-display);font-size:1rem;margin-bottom:6px">Customer Note</h4>
             <div class="order-address" style="margin-top:0;white-space:pre-wrap">${escapeHtml(order.notes)}</div></div>`
        : ""}

      <div class="form-actions">
        <button class="btn btn-outline" type="button" data-close-modal>Close</button>
      </div>
    </div>`;

  document.body.appendChild(backdrop);
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", orderModalKeyHandler);

  $$("[data-close-modal]", backdrop).forEach((btn) => btn.addEventListener("click", closeOrderModal));
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeOrderModal();
  });
}

document.addEventListener("DOMContentLoaded", initAdminOrders);
