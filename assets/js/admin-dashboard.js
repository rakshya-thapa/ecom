// ============================================================
//  HAMRO POSHAK — admin dashboard
// ============================================================

const STATUS_LIST = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

async function initDashboard() {
  const auth = await initAdminPage("dashboard");
  if (!auth) return;

  $("#dashboard-date").textContent = "Today is " + new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }) + " — here is what is happening at Hamro Poshak.";

  const [ordersRes, productsRes, profilesRes] = await Promise.all([
    supabaseClient.from("orders").select("id, order_code, full_name, total, status, created_at, order_items(quantity, product_name)").order("created_at", { ascending: false }),
    supabaseClient.from("products").select("id, name, image_url, stock, is_active, price, culture:cultures(name)").order("stock", { ascending: true }),
    supabaseClient.from("profiles").select("id, full_name, role, created_at")
  ]);

  if (ordersRes.error || productsRes.error || profilesRes.error) {
    $("#dashboard-root").innerHTML = `<div class="empty-state"><h3>Could not load dashboard</h3><p>${escapeHtml((ordersRes.error || productsRes.error || profilesRes.error).message)}</p></div>`;
    return;
  }

  const orders = ordersRes.data || [];
  const products = productsRes.data || [];
  const profiles = profilesRes.data || [];

  const validOrders = orders.filter((o) => o.status !== "Cancelled");
  const revenue = validOrders.reduce((sum, o) => sum + Number(o.total), 0);
  const pending = orders.filter((o) => o.status === "Pending").length;
  const delivered = orders.filter((o) => o.status === "Delivered").length;
  const customers = profiles.filter((p) => p.role === "customer");
  const lowStock = products.filter((p) => p.is_active && Number(p.stock) <= LOW_STOCK_LIMIT);
  const hiddenCount = products.filter((p) => !p.is_active).length;
  const totalUnits = products.reduce((sum, p) => sum + Number(p.stock), 0);

  const statusCounts = STATUS_LIST.map((s) => ({ status: s, count: orders.filter((o) => o.status === s).length }));
  const maxStatus = Math.max(1, ...statusCounts.map((s) => s.count));

  const recentOrders = orders.slice(0, 6);

  $("#dashboard-root").innerHTML = `
    <div class="stat-grid">
      <div class="stat-card c1">
        <span class="stat-ico">₨</span>
        <div class="stat-label">Total Sales</div>
        <div class="stat-value">${formatNPR(revenue)}</div>
        <div class="stat-sub">From ${validOrders.length} confirmed order${validOrders.length === 1 ? "" : "s"} (COD)</div>
      </div>
      <div class="stat-card c2">
        <span class="stat-ico">🧾</span>
        <div class="stat-label">Total Orders</div>
        <div class="stat-value">${orders.length}</div>
        <div class="stat-sub">${pending} pending · ${delivered} delivered</div>
      </div>
      <div class="stat-card c3">
        <span class="stat-ico">📦</span>
        <div class="stat-label">Products</div>
        <div class="stat-value">${products.length}</div>
        <div class="stat-sub">${lowStock.length} low stock · ${hiddenCount} hidden</div>
      </div>
      <div class="stat-card c4">
        <span class="stat-ico">👥</span>
        <div class="stat-label">Customers</div>
        <div class="stat-value">${customers.length}</div>
        <div class="stat-sub">${totalUnits} total units in stock</div>
      </div>
    </div>

    <div class="admin-grid">
      <div>
        <div class="admin-card">
          <div class="admin-card-head">
            <h2>Recent Orders</h2>
            <a href="orders.html">View all orders →</a>
          </div>
          ${recentOrders.length === 0
            ? `<p class="muted small">No orders have been placed yet.</p>`
            : `<div class="table-wrap">
                 <table class="data">
                   <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
                   <tbody>
                     ${recentOrders.map((o) => `
                       <tr>
                         <td><strong>${escapeHtml(o.order_code)}</strong><div class="small muted">${formatDate(o.created_at)}</div></td>
                         <td>${escapeHtml(o.full_name)}</td>
                         <td><strong>${formatNPR(o.total)}</strong></td>
                         <td>${statusBadge(o.status)}</td>
                       </tr>`).join("")}
                   </tbody>
                 </table>
               </div>`}
        </div>

        <div class="admin-card">
          <div class="admin-card-head">
            <h2>Low Stock Alert</h2>
            <a href="products.html">Manage products →</a>
          </div>
          ${lowStock.length === 0
            ? `<p class="muted small">All active products have healthy stock levels.</p>`
            : `<div class="table-wrap">
                 <table class="data">
                   <thead><tr><th>Product</th><th>Culture</th><th>Price</th><th>Stock</th><th></th></tr></thead>
                   <tbody>
                     ${lowStock.slice(0, 6).map((p) => `
                       <tr>
                         <td>
                           <div class="tbl-product">
                             <img src="${imgUrl(p.image_url)}" alt="">
                             <strong>${escapeHtml(p.name)}</strong>
                           </div>
                         </td>
                         <td>${escapeHtml(p.culture ? p.culture.name : "—")}</td>
                         <td>${formatNPR(p.price)}</td>
                         <td>${Number(p.stock) === 0 ? `<span class="badge badge-red">Out of stock</span>` : `<span class="badge badge-gold">${p.stock} left</span>`}</td>
                         <td><a class="btn btn-sm btn-outline" href="product-form.html?id=${p.id}">Restock</a></td>
                       </tr>`).join("")}
                   </tbody>
                 </table>
               </div>`}
        </div>
      </div>

      <div>
        <div class="admin-card">
          <div class="admin-card-head"><h2>Orders by Status</h2></div>
          ${statusCounts.map((s) => `
            <div class="bar-row">
              <span class="bar-label">${s.status}</span>
              <span class="bar-track"><span class="bar-fill" style="width:${Math.round((s.count / maxStatus) * 100)}%;background:${{
                Pending: "#e3a33b", Processing: "#3f6bb0", Shipped: "#1e6b62", Delivered: "#2e7d4f", Cancelled: "#b3362e"
              }[s.status]}"></span></span>
              <span class="bar-num">${s.count}</span>
            </div>`).join("")}
          <p class="small muted mt-2">Total ${orders.length} order${orders.length === 1 ? "" : "s"} recorded.</p>
        </div>

        <div class="admin-card">
          <div class="admin-card-head"><h2>Quick Actions</h2></div>
          <div style="display:grid;gap:10px">
            <a class="btn btn-primary" href="product-form.html">＋ Add New Product</a>
            <a class="btn btn-outline" href="orders.html">Manage Orders</a>
            <a class="btn btn-outline" href="taxonomy.html">Categories &amp; Cultures</a>
            <a class="btn btn-outline" href="customers.html">View Customers</a>
          </div>
        </div>
      </div>
    </div>`;
}

document.addEventListener("DOMContentLoaded", initDashboard);
