// ============================================================
//  HAMRO POSHAK — shop page (browse, search, filter, sort)
// ============================================================

let allProducts = [];
let allCultures = [];
let allCategories = [];
let allOccasions = [];

const state = {
  type: "",
  culture: "",
  category: "",
  occasion: "",
  search: "",
  price: "",
  sort: "featured"
};

function readStateFromUrl() {
  const params = new URLSearchParams(location.search);
  state.type = ["dress", "jewelry"].includes(params.get("type")) ? params.get("type") : "";
  state.culture = params.get("culture") || "";
  state.category = params.get("category") || "";
  state.occasion = params.get("occasion") || "";
  state.search = params.get("search") || "";
  state.price = params.get("price") || "";
  const sort = params.get("sort");
  state.sort = ["featured", "newest", "price-asc", "price-desc", "name"].includes(sort) ? sort : "featured";
}

function writeStateToUrl() {
  const params = new URLSearchParams();
  Object.keys(state).forEach((key) => {
    const value = state[key];
    if (!value) return;
    if (key === "sort" && value === "featured") return;
    params.set(key, value);
  });
  const query = params.toString();
  history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
}

function syncControls() {
  $("#f-search").value = state.search;
  $("#f-culture").value = state.culture;
  $("#f-occasion").value = state.occasion;
  $("#f-price").value = state.price;
  $("#f-sort").value = state.sort;
  $$("#type-tabs .type-tab").forEach((btn) => btn.classList.toggle("active", btn.dataset.type === state.type));
  fillCategoryOptions();
  $("#f-category").value = state.category;

  // Page heading changes with the type
  const title = $("#shop-title");
  if (state.type === "dress") title.textContent = "Traditional Dresses";
  else if (state.type === "jewelry") title.textContent = "Matching Jewelry";
  else title.textContent = "Shop Traditional Wear";
}

function fillCategoryOptions() {
  const select = $("#f-category");
  const categories = allCategories.filter((c) => !state.type || c.type === state.type);
  select.innerHTML = `<option value="">All categories</option>` +
    categories.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join("");
}

function applyFilters() {
  let list = allProducts.slice();

  if (state.type) list = list.filter((p) => p.category && p.category.type === state.type);
  if (state.culture) list = list.filter((p) => p.culture && p.culture.slug === state.culture);
  if (state.category) list = list.filter((p) => p.category && p.category.slug === state.category);
  if (state.occasion) list = list.filter((p) => p.occasion && p.occasion.slug === state.occasion);
  if (state.price) {
    const [min, max] = state.price.split("-");
    list = list.filter((p) => {
      const price = Number(p.price);
      if (max === "" || max === undefined) return price >= Number(min);
      return price >= Number(min) && price <= Number(max);
    });
  }
  if (state.search) {
    const q = state.search.trim().toLowerCase();
    list = list.filter((p) => {
      const haystack = [
        p.name, p.description, p.cultural_background,
        p.culture ? p.culture.name + " " + (p.culture.nepali_name || "") : "",
        p.category ? p.category.name : "",
        p.occasion ? p.occasion.name : ""
      ].join(" ").toLowerCase();
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });
  }

  if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (state.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.sort === "newest") list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  else list.sort((a, b) => (Number(b.is_featured) - Number(a.is_featured)) || (a.id - b.id));

  renderProducts(list);
  renderActiveFilters();
  writeStateToUrl();
}

function renderProducts(list) {
  const grid = $("#shop-grid");
  const count = $("#result-count");

  if (list.length === 0) {
    count.innerHTML = `Showing <strong>0</strong> products`;
    grid.innerHTML = `
      <div class="empty-state">
        <div class="big">🔍</div>
        <h3>No products match your filters</h3>
        <p>Try removing a filter or searching for something else — like “gunyo cholo”, “tilak” or “tharu”.</p>
        <button class="btn btn-primary" type="button" id="empty-clear">Clear all filters</button>
      </div>`;
    const btn = $("#empty-clear");
    if (btn) btn.addEventListener("click", clearAllFilters);
    return;
  }

  count.innerHTML = `Showing <strong>${list.length}</strong> of ${allProducts.length} products`;
  grid.innerHTML = list.map(productCardHTML).join("");
  bindQuickAdd(grid, list);
}

function renderActiveFilters() {
  const wrap = $("#active-filters");
  const pills = [];

  if (state.type) pills.push({ key: "type", label: state.type === "dress" ? "Dresses" : "Jewelry" });
  if (state.culture) {
    const c = allCultures.find((x) => x.slug === state.culture);
    pills.push({ key: "culture", label: c ? c.name : state.culture });
  }
  if (state.category) {
    const c = allCategories.find((x) => x.slug === state.category);
    pills.push({ key: "category", label: c ? c.name : state.category });
  }
  if (state.occasion) {
    const o = allOccasions.find((x) => x.slug === state.occasion);
    pills.push({ key: "occasion", label: o ? o.name : state.occasion });
  }
  if (state.search) pills.push({ key: "search", label: `“${state.search}”` });
  if (state.price) {
    const [min, max] = state.price.split("-");
    pills.push({ key: "price", label: max ? `Rs. ${min} – ${max}` : `Rs. ${min} & above` });
  }

  wrap.innerHTML = pills.map((p) => `
    <span class="filter-pill">${escapeHtml(p.label)}
      <button type="button" data-remove="${p.key}" title="Remove filter">×</button>
    </span>`).join("");

  $$("[data-remove]", wrap).forEach((btn) => {
    btn.addEventListener("click", () => {
      state[btn.dataset.remove] = "";
      if (btn.dataset.remove === "type") state.category = "";
      syncControls();
      applyFilters();
    });
  });
}

function clearAllFilters() {
  state.type = ""; state.culture = ""; state.category = ""; state.occasion = "";
  state.search = ""; state.price = "";
  state.sort = "featured";
  syncControls();
  applyFilters();
}

async function initShop() {
  readStateFromUrl();

  // Load products + filter lists together
  const [productsRes, culturesRes, categoriesRes, occasionsRes] = await Promise.all([
    supabaseClient.from("products").select(PRODUCT_SELECT).eq("is_active", true).order("id", { ascending: true }),
    supabaseClient.from("cultures").select("*").order("id", { ascending: true }),
    supabaseClient.from("categories").select("*").order("id", { ascending: true }),
    supabaseClient.from("occasions").select("*").order("id", { ascending: true })
  ]);

  if (productsRes.error) {
    $("#shop-grid").innerHTML = `<div class="empty-state"><h3>Could not load products</h3><p>${escapeHtml(productsRes.error.message)}</p></div>`;
    return;
  }

  allProducts = productsRes.data || [];
  allCultures = culturesRes.data || [];
  allCategories = categoriesRes.data || [];
  allOccasions = occasionsRes.data || [];

  // Fill dropdowns
  $("#f-culture").innerHTML = `<option value="">All cultures</option>` +
    allCultures.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join("");
  $("#f-occasion").innerHTML = `<option value="">All occasions</option>` +
    allOccasions.map((o) => `<option value="${escapeHtml(o.slug)}">${escapeHtml(o.name)}</option>`).join("");

  syncControls();

  // Events
  $("#f-search").addEventListener("input", (event) => {
    state.search = event.target.value;
    applyFilters();
  });
  $("#f-culture").addEventListener("change", (event) => { state.culture = event.target.value; applyFilters(); });
  $("#f-category").addEventListener("change", (event) => { state.category = event.target.value; applyFilters(); });
  $("#f-occasion").addEventListener("change", (event) => { state.occasion = event.target.value; applyFilters(); });
  $("#f-price").addEventListener("change", (event) => { state.price = event.target.value; applyFilters(); });
  $("#f-sort").addEventListener("change", (event) => { state.sort = event.target.value; applyFilters(); });

  $$("#type-tabs .type-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.type = btn.dataset.type;
      state.category = "";
      syncControls();
      applyFilters();
    });
  });

  $("#clear-filters").addEventListener("click", clearAllFilters);
  $("#filter-toggle").addEventListener("click", () => $("#filter-card").classList.toggle("open"));

  applyFilters();
}

document.addEventListener("DOMContentLoaded", initShop);
