// ============================================================
//  HAMRO POSHAK — admin: add / edit product + matching jewelry
// ============================================================

let pfCategories = [];
let pfCultures = [];
let pfOccasions = [];
let pfProducts = [];
let pfMatches = [];
let pfEditing = null;      // product object when editing, otherwise null
let pfSelectedMatches = new Set();  // ids of the linked products (jewelry ids or dress ids)

function pfSlugType() {
  const cat = pfCategories.find((c) => String(c.id) === $("#pf-category").value);
  return cat ? cat.type : "dress";
}

function pfRenderMatchList() {
  const type = pfSlugType();
  const listEl = $("#match-list");
  const titleEl = $("#match-title");
  const hintEl = $("#match-hint");

  const candidates = pfProducts.filter((p) => p.category && p.category.type === (type === "dress" ? "jewelry" : "dress"));
  const candidateIds = new Set(candidates.map((p) => Number(p.id)));
  // remove ticks that are not valid for this type
  pfSelectedMatches = new Set([...pfSelectedMatches].filter((id) => candidateIds.has(Number(id))));

  if (type === "dress") {
    titleEl.textContent = "Matching jewelry (Complete the Look)";
    hintEl.textContent = "Tick the jewelry pieces that complete this dress. They will appear in the “Jewelry that completes this look” section of the dress page.";
  } else {
    titleEl.textContent = "Dresses this jewelry pairs with";
    hintEl.textContent = "Tick the dresses this jewelry should be suggested with. They will appear in the “This piece pairs beautifully with” section of this jewelry page.";
  }

  if (candidates.length === 0) {
    listEl.innerHTML = `<p class="small muted" style="grid-column:1/-1">No ${type === "dress" ? "jewelry" : "dress"} products exist yet. Add one first, then come back to link them.</p>`;
    return;
  }

  const sorted = candidates.slice().sort((a, b) =>
    ((a.culture ? a.culture.name : "") + a.name).localeCompare((b.culture ? b.culture.name : "") + b.name));

  listEl.innerHTML = sorted.map((c) => `
    <label class="match-option">
      <input type="checkbox" data-match-id="${c.id}" ${pfSelectedMatches.has(Number(c.id)) ? "checked" : ""}>
      <img src="${imgUrl(c.image_url)}" alt="">
      <span>${escapeHtml(c.name)}<br><small class="muted">${escapeHtml(c.culture ? c.culture.name : "")} · ${formatNPR(c.price)}</span>
    </label>`).join("");

  $$("[data-match-id]", listEl).forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const id = Number(checkbox.dataset.matchId);
      if (checkbox.checked) pfSelectedMatches.add(id);
      else pfSelectedMatches.delete(id);
    });
  });
}

function pfUpdatePreview() {
  const value = $("#pf-image").value.trim();
  $("#pf-image-preview").src = imgUrl(value);
}

async function initProductForm() {
  const auth = await initAdminPage("add");
  if (!auth) return;

  const editId = getParam("id");

  const [catRes, culRes, occRes, prodRes, matchRes] = await Promise.all([
    supabaseClient.from("categories").select("*").order("id", { ascending: true }),
    supabaseClient.from("cultures").select("*").order("id", { ascending: true }),
    supabaseClient.from("occasions").select("*").order("id", { ascending: true }),
    supabaseClient.from("products").select(PRODUCT_SELECT).order("name", { ascending: true }),
    editId ? supabaseClient.from("product_matches").select("*") : Promise.resolve({ data: [] })
  ]);

  pfCategories = catRes.data || [];
  pfCultures = culRes.data || [];
  pfOccasions = occRes.data || [];
  pfProducts = prodRes.data || [];
  pfMatches = matchRes.data || [];

  // fill selects
  $("#pf-category").innerHTML = `<option value="">Select category</option>` +
    `<optgroup label="Dresses">${pfCategories.filter((c) => c.type === "dress").map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("")}</optgroup>` +
    `<optgroup label="Jewelry">${pfCategories.filter((c) => c.type === "jewelry").map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("")}</optgroup>`;

  $("#pf-culture").innerHTML = `<option value="">Select culture</option>` +
    pfCultures.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}${c.nepali_name ? " — " + c.nepali_name : ""}</option>`).join("");

  $("#pf-occasion").innerHTML = `<option value="">No specific occasion</option>` +
    pfOccasions.map((o) => `<option value="${o.id}">${escapeHtml(o.name)}</option>`).join("");

  if (editId) {
    const product = pfProducts.find((p) => Number(p.id) === Number(editId));
    if (!product) {
      $("#form-message").textContent = "Product not found. It may have been deleted.";
      $("#form-message").classList.remove("hidden");
      $("#product-form").classList.add("hidden");
      return;
    }
    pfEditing = product;
    document.title = "Edit: " + product.name + " — Admin — Hamro Poshak";
    $("#form-title").textContent = "Edit Product";
    $("#form-sub").textContent = "Update the details for “" + product.name + "”. Changes appear in the store immediately.";

    $("#pf-name").value = product.name;
    $("#pf-category").value = product.category ? product.category.id : "";
    $("#pf-culture").value = product.culture ? product.culture.id : "";
    $("#pf-occasion").value = product.occasion ? product.occasion.id : "";
    $("#pf-price").value = product.price;
    $("#pf-stock").value = product.stock;
    $("#pf-image").value = product.image_url || "";
    $("#pf-desc").value = product.description || "";
    $("#pf-bg").value = product.cultural_background || "";
    $("#pf-featured").checked = !!product.is_featured;
    $("#pf-active").checked = !!product.is_active;

    const type = product.category ? product.category.type : "dress";
    pfMatches.forEach((m) => {
      if (type === "dress" && Number(m.dress_id) === Number(product.id)) pfSelectedMatches.add(Number(m.jewelry_id));
      if (type === "jewelry" && Number(m.jewelry_id) === Number(product.id)) pfSelectedMatches.add(Number(m.dress_id));
    });
  }

  pfUpdatePreview();
  pfRenderMatchList();

  $("#pf-image").addEventListener("input", pfUpdatePreview);
  $("#pf-image-preview").addEventListener("error", () => { $("#pf-image-preview").src = "../assets/img/site/placeholder.svg"; });
  $("#pf-category").addEventListener("change", pfRenderMatchList);
  $("#product-form").addEventListener("submit", saveProduct);
}

async function saveProduct(event) {
  event.preventDefault();
  const msg = $("#form-message");
  const btn = $("#save-product-btn");
  msg.classList.add("hidden");

  const name = $("#pf-name").value.trim();
  const categoryId = $("#pf-category").value;
  const cultureId = $("#pf-culture").value;
  const occasionId = $("#pf-occasion").value;
  const price = Number($("#pf-price").value);
  const stock = Number($("#pf-stock").value);
  const imageUrl = $("#pf-image").value.trim() || "assets/img/site/placeholder.svg";
  const description = $("#pf-desc").value.trim();
  const background = $("#pf-bg").value.trim();

  const problems = [];
  if (name.length < 2) problems.push("product name");
  if (!categoryId) problems.push("category");
  if (!cultureId) problems.push("culture");
  if ($("#pf-price").value === "" || isNaN(price) || price < 0) problems.push("a valid price");
  if ($("#pf-stock").value === "" || isNaN(stock) || stock < 0) problems.push("a valid stock number");

  if (problems.length > 0) {
    msg.textContent = "Please enter " + problems.join(", ") + ".";
    msg.classList.remove("hidden");
    msg.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const payload = {
    name,
    category_id: Number(categoryId),
    culture_id: Number(cultureId),
    occasion_id: occasionId ? Number(occasionId) : null,
    price,
    stock: Math.floor(stock),
    image_url: imageUrl,
    description,
    cultural_background: background,
    is_featured: $("#pf-featured").checked,
    is_active: $("#pf-active").checked,
    updated_at: new Date().toISOString()
  };

  btn.disabled = true;
  btn.textContent = "Saving…";

  let productId;
  if (pfEditing) {
    const { error } = await supabaseClient.from("products").update(payload).eq("id", pfEditing.id);
    if (error) return failSave(error);
    productId = pfEditing.id;
  } else {
    const { data, error } = await supabaseClient.from("products").insert(payload).select("id").single();
    if (error) return failSave(error);
    productId = data.id;
  }

  // ---------- save matching links ----------
  const type = pfSlugType();
  const selected = [...pfSelectedMatches];

  if (type === "dress") {
    const del = await supabaseClient.from("product_matches").delete().eq("dress_id", productId);
    if (del.error) return failSave(del.error, "Product saved, but matching jewelry could not be updated: ");
    if (selected.length > 0) {
      const ins = await supabaseClient.from("product_matches").insert(selected.map((jid) => ({ dress_id: productId, jewelry_id: jid })));
      if (ins.error) return failSave(ins.error, "Product saved, but matching jewelry could not be updated: ");
    }
  } else {
    const del = await supabaseClient.from("product_matches").delete().eq("jewelry_id", productId);
    if (del.error) return failSave(del.error, "Product saved, but matching dresses could not be updated: ");
    if (selected.length > 0) {
      const ins = await supabaseClient.from("product_matches").insert(selected.map((did) => ({ dress_id: did, jewelry_id: productId })));
      if (ins.error) return failSave(ins.error, "Product saved, but matching dresses could not be updated: ");
    }
  }

  showToast(pfEditing ? "Product updated successfully." : "Product added successfully.");
  setTimeout(() => { location.href = "products.html"; }, 500);

  async function failSave(error, prefix = "") {
    msg.textContent = prefix + dbErrorMessage(error);
    msg.classList.remove("hidden");
    msg.scrollIntoView({ behavior: "smooth", block: "center" });
    btn.disabled = false;
    btn.textContent = "Save Product";
  }
}

document.addEventListener("DOMContentLoaded", initProductForm);
