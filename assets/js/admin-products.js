// ============================================================
//  HAMRO POSHAK — admin: product list
// ============================================================

let adminProducts = [];
let adminMatches = [];
let adminCultures = [];
const productFilters = { search: "", culture: "", status: "" };

async function initAdminProducts() {
  const auth = await initAdminPage("products");
  if (!auth) return;

  const [productsRes, matchesRes, culturesRes] = await Promise.all([
    supabaseClient.from("products").select(PRODUCT_SELECT).order("id", { ascending: false }),
    supabaseClient.from("product_matches").select("dress_id, jewelry_id"),
    supabaseClient.from("cultures").select("id, name, slug").order("id", { ascending: true })
  ]);

  if (productsRes.error) {
    $("#products-table").innerHTML = `<div class="empty-state"><h3>Could not load products</h3><p>${escapeHtml(productsRes.error.message)}</p></div>`;
    return;
  }

  adminProducts = productsRes.data || [];
  adminMatches = matchesRes.data || [];
  adminCultures = culturesRes.data || [];

  $("#p-culture").innerHTML = `<option value="">All cultures</option>` +
    adminCultures.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");

  $("#p-search").addEventListener("input", (e) => { productFilters.search = e.target.value.trim().toLowerCase(); renderProductsTable(); });
  $("#p-culture").addEventListener("change", (e) => { productFilters.culture = e.target.value; renderProductsTable(); });
  $("#p-status").addEventListener("change", (e) => { productFilters.status = e.target.value; renderProductsTable(); });

  renderProductsTable();
}

function matchCountFor(product) {
  const type = product.category ? product.category.type : "";
  if (type === "dress") return adminMatches.filter((m) => Number(m.dress_id) === Number(product.id)).length;
  return adminMatches.filter((m) => Number(m.jewelry_id) === Number(product.id)).length;
}

function renderProductsTable() {
  const wrap = $("#products-table");
  let list = adminProducts.slice();

  if (productFilters.search) {
    const q = productFilters.search;
    list = list.filter((p) => (p.name + " " + (p.culture ? p.culture.name : "") + " " + (p.category ? p.category.name : "")).toLowerCase().includes(q));
  }
  if (productFilters.culture) list = list.filter((p) => p.culture && String(p.culture.id) === productFilters.culture);
  if (productFilters.status === "active") list = list.filter((p) => p.is_active);
  if (productFilters.status === "hidden") list = list.filter((p) => !p.is_active);

  $("#products-count").textContent = `Products (${list.length} of ${adminProducts.length})`;

  if (list.length === 0) {
    wrap.innerHTML = `<div class="empty-state" style="border:none;padding:34px 10px">
        <h3>No products match</h3><p>Try a different search or add a new product.</p>
        <a class="btn btn-primary" href="product-form.html">＋ Add New Product</a>
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="data">
      <thead>
        <tr><th>Product</th><th>Culture</th><th>Category</th><th>Price</th><th>Stock</th><th>Visibility</th><th>Matches</th><th>Actions</th></tr>
      </thead>
      <tbody>
        ${list.map((p) => {
          const stock = Number(p.stock);
          const type = p.category ? p.category.type : "";
          const matchCount = matchCountFor(p);
          return `
          <tr>
            <td>
              <div class="tbl-product">
                <img src="${imgUrl(p.image_url)}" alt="">
                <div>
                  <strong>${escapeHtml(p.name)}</strong>
                  <span>${p.is_featured ? "★ Featured · " : ""}${escapeHtml(p.occasion ? p.occasion.name : "No occasion")}</span>
                </div>
              </div>
            </td>
            <td>${escapeHtml(p.culture ? p.culture.name : "—")}</td>
            <td>${escapeHtml(p.category ? p.category.name : "—")}<div class="small muted">${type === "jewelry" ? "Jewelry" : "Dress"}</div></td>
            <td><strong>${formatNPR(p.price)}</strong></td>
            <td>
              ${stock === 0
                ? `<span class="badge badge-red">Out of stock</span>`
                : stock <= LOW_STOCK_LIMIT
                  ? `<span class="badge badge-gold">${stock} left</span>`
                  : `<strong>${stock}</strong>`}
            </td>
            <td>${p.is_active ? `<span class="badge badge-green">Visible</span>` : `<span class="badge badge-plain">Hidden</span>`}</td>
            <td>${matchCount > 0 ? `<span class="badge badge-teal">${matchCount} linked</span>` : `<span class="small muted">—</span>`}</td>
            <td>
              <div class="tbl-actions">
                <a class="btn btn-sm btn-outline" href="product-form.html?id=${p.id}">Edit</a>
                <button class="btn btn-sm btn-outline" type="button" data-toggle-active="${p.id}">${p.is_active ? "Hide" : "Show"}</button>
                <button class="btn btn-sm btn-outline" type="button" data-delete-product="${p.id}" style="color:var(--red)">Delete</button>
              </div>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;

  // hide / show
  $$("[data-toggle-active]", wrap).forEach((btn) => btn.addEventListener("click", async () => {
    const product = adminProducts.find((p) => Number(p.id) === Number(btn.dataset.toggleActive));
    if (!product) return;
    btn.disabled = true;
    const { error } = await supabaseClient
      .from("products")
      .update({ is_active: !product.is_active, updated_at: new Date().toISOString() })
      .eq("id", product.id);
    if (error) {
      showToast("Could not update: " + error.message, "error");
      btn.disabled = false;
      return;
    }
    product.is_active = !product.is_active;
    showToast(`"${product.name}" is now ${product.is_active ? "visible in the store" : "hidden from the store"}.`);
    renderProductsTable();
  }));

  // delete
  $$("[data-delete-product]", wrap).forEach((btn) => btn.addEventListener("click", async () => {
    const product = adminProducts.find((p) => Number(p.id) === Number(btn.dataset.deleteProduct));
    if (!product) return;
    if (!confirm(`Delete "${product.name}" permanently?\n\nIts matching links will also be removed. Orders that already contain it will keep their saved item details.`)) return;
    btn.disabled = true;
    const { error } = await supabaseClient.from("products").delete().eq("id", product.id);
    if (error) {
      showToast("Could not delete: " + dbErrorMessage(error), "error");
      btn.disabled = false;
      return;
    }
    adminProducts = adminProducts.filter((p) => Number(p.id) !== Number(product.id));
    adminMatches = adminMatches.filter((m) => Number(m.dress_id) !== Number(product.id) && Number(m.jewelry_id) !== Number(product.id));
    showToast(`"${product.name}" was deleted.`);
    renderProductsTable();
  }));
}

document.addEventListener("DOMContentLoaded", initAdminProducts);
