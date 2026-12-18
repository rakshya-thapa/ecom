// ============================================================
//  HAMRO POSHAK — product detail page + Complete the Look
// ============================================================

let product = null;
let relatedProducts = [];
let relatedHeading = "Complete the Look";

function readMeasurements() {
  const parts = [];
  const fields = [
    ["m-chest", "Chest"],
    ["m-waist", "Waist"],
    ["m-length", "Length"],
    ["m-sleeve", "Sleeve"]
  ];
  fields.forEach(([id, label]) => {
    const el = $("#" + id);
    if (el && el.value.trim() !== "") {
      parts.push(`${label}: ${el.value.trim()} in`);
    }
  });
  const notes = $("#m-notes");
  if (notes && notes.value.trim() !== "") {
    parts.push(`Note: ${notes.value.trim()}`);
  }
  return parts.join(" | ");
}

function productDetailHTML(p) {
  const culture = p.culture || {};
  const category = p.category || {};
  const occasion = p.occasion || {};
  const isDress = category.type === "dress";
  const stock = Number(p.stock) || 0;
  const maxQty = Math.max(1, Math.min(stock, 10));

  return `
    <div class="product-detail">
      <div class="detail-img">
        <img src="${imgUrl(p.image_url)}" alt="${escapeHtml(p.name)}">
      </div>

      <div class="detail-info">
        <div class="badges">
          <span class="badge badge-culture">${escapeHtml(culture.name || "Nepali")} ${culture.nepali_name ? `· <span class="np">${escapeHtml(culture.nepali_name)}</span>` : ""}</span>
          <span class="badge badge-teal">${escapeHtml(category.name || "")}</span>
          ${occasion.name ? `<span class="badge badge-plain">For ${escapeHtml(occasion.name)}</span>` : ""}
          ${p.is_featured ? `<span class="badge badge-gold">Featured</span>` : ""}
        </div>

        <h1>${escapeHtml(p.name)}</h1>

        <div class="detail-price">
          <span class="price">${formatNPR(p.price)}</span>
          <span class="tax">Inclusive of all taxes · Cash on Delivery</span>
        </div>

        <div class="mb-2">${stockBadge(stock)}</div>

        <p class="detail-desc">${escapeHtml(p.description)}</p>

        <div class="story-box">
          <h3>✦ The story behind it ${culture.nepali_name ? `<span class="np">${escapeHtml(culture.nepali_name)}</span>` : ""}</h3>
          <p>${escapeHtml(p.cultural_background)}</p>
          ${culture.description ? `<p class="small mt-1" style="color:var(--muted)">About the ${escapeHtml(culture.name)} community: ${escapeHtml(culture.description)}</p>` : ""}
        </div>

        <div class="detail-facts">
          <div class="fact"><span>Culture</span><strong>${escapeHtml(culture.name || "—")}</strong></div>
          <div class="fact"><span>Category</span><strong>${escapeHtml(category.name || "—")}</strong></div>
          <div class="fact"><span>Best for</span><strong>${escapeHtml(occasion.name || "Any occasion")}</strong></div>
        </div>

        ${isDress ? `
        <div class="tailor-box">
          <h4>✂ Optional custom tailoring <span class="badge badge-plain">Not required</span></h4>
          <p class="hint">Want this dress stitched to your size? Enter your measurements in inches — our tailor will see these notes with your order. Leave blank for standard size.</p>
          <div class="measure-grid">
            <div class="field"><label for="m-chest">Chest (in)</label><input type="number" id="m-chest" min="20" max="60" step="0.5" placeholder="e.g. 36"></div>
            <div class="field"><label for="m-waist">Waist (in)</label><input type="number" id="m-waist" min="20" max="60" step="0.5" placeholder="e.g. 30"></div>
            <div class="field"><label for="m-length">Length (in)</label><input type="number" id="m-length" min="20" max="70" step="0.5" placeholder="e.g. 42"></div>
            <div class="field"><label for="m-sleeve">Sleeve (in)</label><input type="number" id="m-sleeve" min="0" max="30" step="0.5" placeholder="optional"></div>
            <div class="field" style="grid-column: span 2"><label for="m-notes">Tailoring note</label><input type="text" id="m-notes" maxlength="160" placeholder="e.g. Keep sleeves loose, elbow length blouse"></div>
          </div>
        </div>` : ""}

        <div class="qty-row">
          <label for="detail-qty" style="font-weight:600;font-size:.9rem">Quantity</label>
          <div class="qty-stepper">
            <button type="button" id="qty-minus" aria-label="Decrease quantity">−</button>
            <input type="number" id="detail-qty" value="1" min="1" max="${maxQty}" ${stock <= 0 ? "disabled" : ""}>
            <button type="button" id="qty-plus" aria-label="Increase quantity">+</button>
          </div>
          ${stock > 0 && stock <= LOW_STOCK_LIMIT ? `<span class="small" style="color:#9a620e;font-weight:600">Only ${stock} piece${stock > 1 ? "s" : ""} left in stock</span>` : ""}
        </div>

        <div class="detail-actions">
          <button class="btn btn-primary btn-lg" id="add-to-cart" type="button" ${stock <= 0 ? "disabled" : ""}>
            ${stock <= 0 ? "Out of Stock" : "Add to Cart"}
          </button>
          <a class="btn btn-outline btn-lg" href="cart.html">Go to Cart</a>
        </div>

        <p class="detail-note">
          <span>🚚</span> Delivery charge Rs. 150 — FREE on orders of Rs. 5,000 or more. Pay cash when it arrives.
        </p>
      </div>
    </div>`;
}

function bindProductEvents(p) {
  const qtyInput = $("#detail-qty");
  const maxQty = Math.max(1, Math.min(Number(p.stock) || 1, 10));

  const setQty = (value) => {
    const n = Math.min(maxQty, Math.max(1, Number(value) || 1));
    qtyInput.value = n;
  };
  $("#qty-minus").addEventListener("click", () => setQty(Number(qtyInput.value) - 1));
  $("#qty-plus").addEventListener("click", () => setQty(Number(qtyInput.value) + 1));
  qtyInput.addEventListener("change", () => setQty(qtyInput.value));

  $("#add-to-cart").addEventListener("click", () => {
    const qty = Math.min(maxQty, Math.max(1, Number(qtyInput.value) || 1));
    const measurements = p.category && p.category.type === "dress" ? readMeasurements() : "";
    addToCart(p, qty, measurements);
  });
}

function renderRelated() {
  const root = $("#complete-look-root");
  if (!relatedProducts || relatedProducts.length === 0) {
    root.innerHTML = "";
    return;
  }
  const isDress = product.category && product.category.type === "dress";

  root.innerHTML = `
    <div class="complete-look">
      <div class="section-head">
        <div>
          <span class="eyebrow">Complete the Look</span>
          <h2>${escapeHtml(relatedHeading)}</h2>
          <p>${isDress
            ? "Our team matched this dress with jewelry from the same culture and colour family. Add both for a complete traditional look."
            : "This jewelry is hand-matched to the dresses below. Open a dress to see its full story, or add the jewelry straight to your cart."}</p>
        </div>
      </div>
      <div class="look-grid">
        ${relatedProducts.map((rp) => `
          <div class="look-card">
            <a href="product.html?id=${rp.id}"><img src="${imgUrl(rp.image_url)}" alt="${escapeHtml(rp.name)}" loading="lazy"></a>
            <div class="look-info">
              <span class="badge badge-culture" style="margin-bottom:4px">${escapeHtml(rp.culture ? rp.culture.name : "")}</span>
              <h4><a href="product.html?id=${rp.id}">${escapeHtml(rp.name)}</a></h4>
              <div class="price">${formatNPR(rp.price)}</div>
            </div>
            <button class="quick-add" type="button" data-add="${rp.id}" title="Add to cart" ${Number(rp.stock) > 0 ? "" : "disabled"}>+</button>
          </div>`).join("")}
      </div>
    </div>`;

  bindQuickAdd(root, relatedProducts);
}

async function initProduct() {
  const id = getParam("id");
  if (!id) {
    showNotFound("No product was selected.");
    return;
  }

  const { data, error } = await supabaseClient
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error || !data || !data.is_active) {
    showNotFound("This product may have been removed or is not available right now.");
    return;
  }

  product = data;
  document.title = product.name + " — Hamro Poshak";
  const crumb = $("#crumb-name");
  if (crumb) crumb.textContent = product.name;

  const root = $("#product-root");
  root.innerHTML = productDetailHTML(product);
  bindProductEvents(product);

  // Breadcrumb links
  const culture = product.culture || {};
  const category = product.category || {};
  const crumbEl = $("#breadcrumb");
  if (crumbEl) {
    crumbEl.innerHTML = `<a href="index.html">Home</a><span>/</span>
      <a href="shop.html?type=${encodeURIComponent(category.type || "")}">${category.type === "jewelry" ? "Jewelry" : "Dresses"}</a><span>/</span>
      ${culture.slug ? `<a href="shop.html?culture=${encodeURIComponent(culture.slug)}">${escapeHtml(culture.name)}</a><span>/</span>` : ""}
      <span>${escapeHtml(product.name)}</span>`;
  }

  loadRelated(product);
}

async function loadRelated(p) {
  const isDress = p.category && p.category.type === "dress";
  let ids = [];

  if (isDress) {
    const { data: matches } = await supabaseClient
      .from("product_matches")
      .select("jewelry_id")
      .eq("dress_id", p.id);
    ids = (matches || []).map((m) => m.jewelry_id);
    relatedHeading = "Jewelry that completes this look";
  } else {
    const { data: matches } = await supabaseClient
      .from("product_matches")
      .select("dress_id")
      .eq("jewelry_id", p.id);
    ids = (matches || []).map((m) => m.dress_id);
    relatedHeading = "This piece pairs beautifully with";
  }

  if (ids.length === 0) {
    relatedProducts = [];
    renderRelated();
    return;
  }

  const { data: items } = await supabaseClient
    .from("products")
    .select(PRODUCT_SELECT)
    .in("id", ids)
    .eq("is_active", true);

  relatedProducts = items || [];
  renderRelated();
}

function showNotFound(message) {
  $("#product-root").innerHTML = `
    <div class="empty-state" style="margin-top:10px">
      <div class="big">🧵</div>
      <h3>Product not found</h3>
      <p>${escapeHtml(message)}</p>
      <a class="btn btn-primary" href="shop.html">Back to Shop</a>
    </div>`;
  const crumb = $("#crumb-name");
  if (crumb) crumb.textContent = "Not found";
}

document.addEventListener("DOMContentLoaded", initProduct);
