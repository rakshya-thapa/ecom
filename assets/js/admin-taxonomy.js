// ============================================================
//  HAMRO POSHAK — admin: categories, cultures & occasions
// ============================================================

const TAX_META = {
  categories: { singular: "Category", plural: "Categories" },
  cultures: { singular: "Culture", plural: "Cultures" },
  occasions: { singular: "Occasion", plural: "Occasions" }
};

const taxState = {
  active: "categories",
  loaded: false,
  saving: false,
  editing: null,
  slugTouched: false,
  categories: [],
  cultures: [],
  occasions: [],
  counts: { categories: {}, cultures: {}, occasions: {} }
};

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function truncate(text, length) {
  const value = String(text || "").trim();
  if (value.length <= length) return value;
  return value.slice(0, length - 1).trimEnd() + "…";
}

function slugChip(slug) {
  return `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.78rem;background:var(--cream);padding:2px 8px;border-radius:6px;border:1px solid var(--border)">${escapeHtml(slug)}</span>`;
}

const TAX_NOTES = {
  categories: "A category is either a dress (clothing) or a jewelry piece.",
  cultures: "Cultural communities featured in the store.",
  occasions: "Festivals and occasions used to filter the shop."
};

async function initAdminTaxonomy() {
  const auth = await initAdminPage("taxonomy");
  if (!auth) return;

  $$("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (taxState.active === btn.dataset.tab) return;
      taxState.active = btn.dataset.tab;
      taxState.editing = null;
      taxState.slugTouched = false;
      renderTaxonomy();
    });
  });

  $("#tax-form").addEventListener("submit", handleTaxSubmit);

  await loadTaxData();
}

async function loadTaxData() {
  const [catRes, culRes, occRes, prodRes] = await Promise.all([
    supabaseClient.from("categories").select("id, name, slug, type, description, created_at").order("id", { ascending: true }),
    supabaseClient.from("cultures").select("id, name, nepali_name, slug, region, description, created_at").order("id", { ascending: true }),
    supabaseClient.from("occasions").select("id, name, slug, created_at").order("id", { ascending: true }),
    supabaseClient.from("products").select("id, category_id, culture_id, occasion_id")
  ]);

  const failed = catRes.error || culRes.error || occRes.error || prodRes.error;
  if (failed) {
    $("#tax-table").innerHTML = `<div class="empty-state" style="border:none">
        <h3>Could not load catalogue data</h3>
        <p>${escapeHtml(failed.message)}</p>
      </div>`;
    $("#tax-form").innerHTML = `<p class="small muted">The form is unavailable until the data loads.</p>`;
    return;
  }

  taxState.categories = catRes.data || [];
  taxState.cultures = culRes.data || [];
  taxState.occasions = occRes.data || [];

  taxState.counts = { categories: {}, cultures: {}, occasions: {} };
  (prodRes.data || []).forEach((p) => {
    if (p.category_id) taxState.counts.categories[p.category_id] = (taxState.counts.categories[p.category_id] || 0) + 1;
    if (p.culture_id) taxState.counts.cultures[p.culture_id] = (taxState.counts.cultures[p.culture_id] || 0) + 1;
    if (p.occasion_id) taxState.counts.occasions[p.occasion_id] = (taxState.counts.occasions[p.occasion_id] || 0) + 1;
  });

  taxState.loaded = true;
  renderTaxonomy();
}

function countCell(count) {
  return count > 0
    ? `<strong>${count}</strong> <span class="small muted">product${count === 1 ? "" : "s"}</span>`
    : `<span class="muted">0</span>`;
}

function actionsCell(item) {
  return `
    <div class="tbl-actions">
      <button class="btn btn-sm btn-outline" type="button" data-tax-edit="${item.id}">Edit</button>
      <button class="btn btn-sm btn-outline" type="button" data-tax-delete="${item.id}" style="color:var(--red)">Delete</button>
    </div>`;
}

function renderTaxonomy() {
  if (!taxState.loaded) return;
  const tab = taxState.active;

  $$("[data-tab]").forEach((btn) => {
    const key = btn.dataset.tab;
    btn.classList.toggle("active", key === tab);
    btn.setAttribute("aria-selected", key === tab ? "true" : "false");
    btn.textContent = `${TAX_META[key].plural} (${taxState[key].length})`;
  });

  $("#tax-table-title").textContent = TAX_META[tab].plural;
  $("#tax-form-title").textContent = (taxState.editing ? "Edit " : "Add ") + TAX_META[tab].singular;
  $("#tax-form-mode").textContent = taxState.editing ? `Editing #${taxState.editing.id}` : "New";
  $("#tax-table-note").textContent = TAX_NOTES[tab];

  renderTaxTable();
  renderTaxForm();
}

function renderTaxTable() {
  const tab = taxState.active;
  const meta = TAX_META[tab];
  const wrap = $("#tax-table");
  const rows = taxState[tab];
  const counts = taxState.counts[tab];

  if (rows.length === 0) {
    wrap.innerHTML = `<div class="empty-state" style="border:none;padding:30px 10px">
        <h3>No ${meta.plural.toLowerCase()} yet</h3>
        <p>Use the form to add the first one.</p>
      </div>`;
    return;
  }

  let head = "";
  let body = "";

  if (tab === "categories") {
    head = `<tr><th>Category</th><th>Type</th><th>Slug</th><th>Products</th><th>Actions</th></tr>`;
    body = rows.map((c) => `
      <tr>
        <td>
          <strong>${escapeHtml(c.name)}</strong>
          ${c.description ? `<div class="small muted" style="max-width:280px;margin-top:2px">${escapeHtml(truncate(c.description, 95))}</div>` : ""}
        </td>
        <td>${c.type === "jewelry"
          ? `<span class="badge badge-gold">Jewelry</span>`
          : `<span class="badge badge-teal">Dress</span>`}</td>
        <td>${slugChip(c.slug)}</td>
        <td>${countCell(counts[c.id] || 0)}</td>
        <td>${actionsCell(c)}</td>
      </tr>`).join("");
  } else if (tab === "cultures") {
    head = `<tr><th>Culture</th><th>Region</th><th>Slug</th><th>Products</th><th>Actions</th></tr>`;
    body = rows.map((c) => `
      <tr>
        <td>
          <strong>${escapeHtml(c.name)}</strong>
          ${c.nepali_name ? `<div class="np small muted">${escapeHtml(c.nepali_name)}</div>` : ""}
        </td>
        <td>${c.region ? escapeHtml(c.region) : `<span class="muted">—</span>`}</td>
        <td>${slugChip(c.slug)}</td>
        <td>${countCell(counts[c.id] || 0)}</td>
        <td>${actionsCell(c)}</td>
      </tr>`).join("");
  } else {
    head = `<tr><th>Occasion</th><th>Slug</th><th>Products</th><th>Actions</th></tr>`;
    body = rows.map((o) => `
      <tr>
        <td><strong>${escapeHtml(o.name)}</strong></td>
        <td>${slugChip(o.slug)}</td>
        <td>${countCell(counts[o.id] || 0)}</td>
        <td>${actionsCell(o)}</td>
      </tr>`).join("");
  }

  wrap.innerHTML = `
    <table class="data">
      <thead>${head}</thead>
      <tbody>${body}</tbody>
    </table>`;

  $$("[data-tax-edit]", wrap).forEach((btn) => btn.addEventListener("click", () => startTaxEdit(btn.dataset.taxEdit)));
  $$("[data-tax-delete]", wrap).forEach((btn) => btn.addEventListener("click", () => deleteTaxItem(btn.dataset.taxDelete)));
}

function renderTaxForm() {
  const tab = taxState.active;
  const item = taxState.editing;
  const meta = TAX_META[tab];
  const val = (key) => (item && item[key] !== null && item[key] !== undefined ? item[key] : "");

  let fields = "";

  if (tab === "categories") {
    fields = `
      <div class="field">
        <label for="tf-name">Category Name <span class="req">*</span></label>
        <input id="tf-name" type="text" maxlength="60" placeholder="e.g. Waistcoat" value="${escapeHtml(val("name"))}" autocomplete="off">
      </div>
      <div class="field">
        <label for="tf-slug">Slug <span class="req">*</span></label>
        <input id="tf-slug" type="text" maxlength="60" placeholder="e.g. waistcoat" value="${escapeHtml(val("slug"))}" autocomplete="off">
        <div class="hint">Short link-friendly name — lowercase letters, numbers and hyphens. Filled in automatically from the name.</div>
      </div>
      <div class="field">
        <label for="tf-type">Type <span class="req">*</span></label>
        <select id="tf-type">
          <option value="dress" ${val("type") !== "jewelry" ? "selected" : ""}>Dress — a clothing item</option>
          <option value="jewelry" ${val("type") === "jewelry" ? "selected" : ""}>Jewelry — a matching ornament</option>
        </select>
        <div class="hint">Dresses appear as the main outfit in the store; jewelry can be assigned as a matching "Complete Look".</div>
      </div>
      <div class="field">
        <label for="tf-description">Description</label>
        <textarea id="tf-description" maxlength="400" placeholder="A short note about this category…">${escapeHtml(val("description"))}</textarea>
      </div>`;
  } else if (tab === "cultures") {
    fields = `
      <div class="field">
        <label for="tf-name">Culture Name <span class="req">*</span></label>
        <input id="tf-name" type="text" maxlength="60" placeholder="e.g. Thakali" value="${escapeHtml(val("name"))}" autocomplete="off">
      </div>
      <div class="field">
        <label for="tf-nepali_name">Nepali Name</label>
        <input id="tf-nepali_name" class="np" type="text" maxlength="60" placeholder="e.g. थकाली" value="${escapeHtml(val("nepali_name"))}" autocomplete="off">
        <div class="hint">Optional Devanagari name shown as a cultural accent.</div>
      </div>
      <div class="field">
        <label for="tf-slug">Slug <span class="req">*</span></label>
        <input id="tf-slug" type="text" maxlength="60" placeholder="e.g. thakali" value="${escapeHtml(val("slug"))}" autocomplete="off">
        <div class="hint">Short link-friendly name — lowercase letters, numbers and hyphens. Filled in automatically from the name.</div>
      </div>
      <div class="field">
        <label for="tf-region">Region</label>
        <input id="tf-region" type="text" maxlength="80" placeholder="e.g. Thak Khola, Mustang" value="${escapeHtml(val("region"))}" autocomplete="off">
      </div>
      <div class="field">
        <label for="tf-description">Description</label>
        <textarea id="tf-description" maxlength="400" placeholder="A short note about this community's dress and jewelry…">${escapeHtml(val("description"))}</textarea>
      </div>`;
  } else {
    fields = `
      <div class="field">
        <label for="tf-name">Occasion Name <span class="req">*</span></label>
        <input id="tf-name" type="text" maxlength="60" placeholder="e.g. Chhath" value="${escapeHtml(val("name"))}" autocomplete="off">
      </div>
      <div class="field">
        <label for="tf-slug">Slug <span class="req">*</span></label>
        <input id="tf-slug" type="text" maxlength="60" placeholder="e.g. chhath" value="${escapeHtml(val("slug"))}" autocomplete="off">
        <div class="hint">Short link-friendly name — lowercase letters, numbers and hyphens. Filled in automatically from the name.</div>
      </div>
      <div class="field">
        <div class="hint" style="background:var(--cream);border:1px dashed var(--border);border-radius:10px;padding:10px 12px">
          Deleting an occasion does not delete products. Products using it simply stay in the shop with no occasion set.
        </div>
      </div>`;
  }

  $("#tax-form").innerHTML = `
    ${fields}
    <div class="form-actions">
      <button class="btn btn-primary" type="submit" id="tax-submit">${item ? "Update " + meta.singular : "＋ Add " + meta.singular}</button>
      ${item ? `<button class="btn btn-outline" type="button" id="tax-cancel">Cancel edit</button>` : ""}
    </div>`;

  const nameInput = $("#tf-name");
  const slugInput = $("#tf-slug");

  nameInput.addEventListener("input", () => {
    if (!taxState.slugTouched) slugInput.value = slugify(nameInput.value);
  });
  slugInput.addEventListener("input", () => {
    taxState.slugTouched = true;
  });

  const cancelBtn = $("#tax-cancel");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      taxState.editing = null;
      taxState.slugTouched = false;
      renderTaxonomy();
    });
  }
}

function startTaxEdit(id) {
  const item = taxState[taxState.active].find((x) => Number(x.id) === Number(id));
  if (!item) return;
  taxState.editing = item;
  taxState.slugTouched = true;
  renderTaxonomy();
  const card = $("#tax-form-card");
  if (card && window.matchMedia("(max-width: 1024px)").matches) {
    card.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function handleTaxSubmit(event) {
  event.preventDefault();
  if (taxState.saving) return;

  const tab = taxState.active;
  const meta = TAX_META[tab];
  const editing = taxState.editing;
  const nameInput = $("#tf-name");
  const slugInput = $("#tf-slug");

  const name = nameInput.value.trim().replace(/\s+/g, " ");
  const slug = slugify(slugInput.value);

  if (!name) {
    showToast(`Please enter a ${meta.singular.toLowerCase()} name.`, "error");
    nameInput.focus();
    return;
  }
  if (!slug) {
    showToast("Please enter a slug using letters, numbers or hyphens.", "error");
    slugInput.focus();
    return;
  }
  slugInput.value = slug;

  const payload = { name, slug };

  if (tab === "categories") {
    payload.type = $("#tf-type").value === "jewelry" ? "jewelry" : "dress";
    payload.description = $("#tf-description").value.trim() || null;
  } else if (tab === "cultures") {
    payload.nepali_name = $("#tf-nepali_name").value.trim() || null;
    payload.region = $("#tf-region").value.trim() || null;
    payload.description = $("#tf-description").value.trim() || null;
  }

  const submitBtn = $("#tax-submit");
  submitBtn.disabled = true;
  taxState.saving = true;

  try {
    let result;
    if (editing) {
      result = await supabaseClient
        .from(tab)
        .update(payload)
        .eq("id", editing.id)
        .select()
        .single();
    } else {
      result = await supabaseClient
        .from(tab)
        .insert(payload)
        .select()
        .single();
    }

    if (result.error) {
      showToast(dbErrorMessage(result.error), "error");
      return;
    }

    const saved = result.data;

    if (editing) {
      taxState[tab] = taxState[tab].map((x) => (Number(x.id) === Number(saved.id) ? saved : x));
      showToast(`"${saved.name}" was updated.`);
    } else {
      taxState[tab] = taxState[tab].concat(saved);
      if (!taxState.counts[tab][saved.id]) taxState.counts[tab][saved.id] = 0;
      showToast(`"${saved.name}" was added.`);
    }

    taxState[tab].sort((a, b) => Number(a.id) - Number(b.id));
    taxState.editing = null;
    taxState.slugTouched = false;
    renderTaxonomy();
  } finally {
    taxState.saving = false;
    const stillThere = $("#tax-submit");
    if (stillThere) stillThere.disabled = false;
  }
}

async function deleteTaxItem(id) {
  const tab = taxState.active;
  const meta = TAX_META[tab];
  const item = taxState[tab].find((x) => Number(x.id) === Number(id));
  if (!item) return;

  const count = Number(taxState.counts[tab][id] || 0);
  const label = meta.singular.toLowerCase();
  let message = `Delete the ${label} "${item.name}"?`;

  if (count > 0 && tab === "occasions") {
    message += `\n\n${count} product${count === 1 ? "" : "s"} use this occasion. ${count === 1 ? "It" : "They"} will stay in the shop with no occasion set.`;
  } else if (count > 0) {
    message += `\n\n${count} product${count === 1 ? "still belongs" : "s still belong"} to this ${label}, so it can only be deleted after ${count === 1 ? "that product is" : "those products are"} moved to another ${label}.`;
  }

  if (!confirm(message)) return;

  const { error } = await supabaseClient.from(tab).delete().eq("id", item.id);

  if (error) {
    showToast(dbErrorMessage(error), "error");
    return;
  }

  taxState[tab] = taxState[tab].filter((x) => Number(x.id) !== Number(item.id));
  delete taxState.counts[tab][item.id];

  if (taxState.editing && Number(taxState.editing.id) === Number(item.id)) {
    taxState.editing = null;
    taxState.slugTouched = false;
  }

  if (tab === "occasions" && count > 0) {
    showToast(`"${item.name}" deleted. ${count} product${count === 1 ? "" : "s"} now have no occasion.`);
  } else {
    showToast(`"${item.name}" was deleted.`);
  }

  renderTaxonomy();
}

document.addEventListener("DOMContentLoaded", initAdminTaxonomy);
