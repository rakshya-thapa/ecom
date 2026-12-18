// ============================================================
//  HAMRO POSHAK — home page
// ============================================================

// One nice illustration for each culture card
const CULTURE_IMAGES = {
  newar: "assets/img/products/newari-gunyo-cholo.svg",
  gurung: "assets/img/products/gurung-velvet-cholo.svg",
  magar: "assets/img/products/magar-cholo-patuki.svg",
  tharu: "assets/img/products/tharu-mahilwa.svg",
  sherpa: "assets/img/products/sherpa-bakhu.svg",
  nepali: "assets/img/products/gunyo-cholo.svg"
};

async function loadHome() {
  // Hero search -> shop page
  $("#hero-search").addEventListener("submit", (event) => {
    event.preventDefault();
    const q = $("#hero-search-input").value.trim();
    location.href = "shop.html" + (q ? "?search=" + encodeURIComponent(q) : "");
  });

  loadCultures();
  loadOccasions();
  loadFeatured();
}

async function loadCultures() {
  const grid = $("#culture-grid");
  const { data: cultures, error } = await supabaseClient
    .from("cultures")
    .select("*")
    .order("id", { ascending: true });

  if (error || !cultures) {
    grid.innerHTML = `<div class="empty-state"><h3>Could not load cultures</h3><p>${escapeHtml(error ? error.message : "")}</p></div>`;
    return;
  }

  grid.innerHTML = cultures.map((culture) => `
    <a class="culture-card" href="shop.html?culture=${encodeURIComponent(culture.slug)}">
      <img src="${CULTURE_IMAGES[culture.slug] || "assets/img/site/placeholder.svg"}" alt="${escapeHtml(culture.name)} traditional dress" loading="lazy">
      <div class="culture-info">
        <div>
          <span class="np">${escapeHtml(culture.nepali_name || "")}</span>
          <h3>${escapeHtml(culture.name)}</h3>
          <p>${escapeHtml(culture.region || "")}</p>
        </div>
        <span class="arrow">→</span>
      </div>
    </a>`).join("");
}

async function loadOccasions() {
  const row = $("#occasion-row");
  const { data: occasions, error } = await supabaseClient
    .from("occasions")
    .select("*")
    .order("id", { ascending: true });

  if (error || !occasions) return;
  row.innerHTML = occasions.map((o) => `
    <a class="occasion-chip" href="shop.html?occasion=${encodeURIComponent(o.slug)}">
      <span class="dot"></span>${escapeHtml(o.name)}
    </a>`).join("");
}

async function loadFeatured() {
  const grid = $("#featured-grid");
  const { data: products, error } = await supabaseClient
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: true })
    .limit(8);

  if (error) {
    grid.innerHTML = `<div class="empty-state"><h3>Could not load products</h3><p>${escapeHtml(error.message)}</p></div>`;
    return;
  }
  if (!products || products.length === 0) {
    grid.innerHTML = `<div class="empty-state"><h3>No products yet</h3><p>Please check back soon.</p></div>`;
    return;
  }

  grid.innerHTML = products.map(productCardHTML).join("");
  bindQuickAdd(grid, products);
}

document.addEventListener("DOMContentLoaded", loadHome);
