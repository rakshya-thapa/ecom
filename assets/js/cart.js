// ============================================================
//  HAMRO POSHAK — shopping cart page
// ============================================================

function cartItemHTML(item) {
  const isDress = item.type === "dress";
  const stock = Number(item.stock) || 0;
  const maxQuantity = Math.min(stock, MAX_ORDER_QUANTITY);
  const isAvailable = item.is_available !== false && stock > 0;
  return `
    <div class="cart-item" data-id="${item.product_id}">
      <a href="product.html?id=${item.product_id}">
        <img src="${imgUrl(item.image_url)}" alt="${escapeHtml(item.name)}">
      </a>
      <div>
        <h4><a href="product.html?id=${item.product_id}">${escapeHtml(item.name)}</a></h4>
        <div class="ci-meta">${escapeHtml(item.culture || "")} · ${isDress ? "Dress" : "Jewelry"} · ${formatNPR(item.price)} each</div>

        <div class="flex items-center gap-1 wrap">
          <div class="qty-stepper">
            <button type="button" data-dec="${item.product_id}" aria-label="Decrease quantity" ${!isAvailable || item.quantity <= 1 ? "disabled" : ""}>−</button>
            <input type="number" value="${item.quantity}" min="1" max="${Math.max(1, maxQuantity)}" data-qty="${item.product_id}" aria-label="Quantity" ${!isAvailable ? "disabled" : ""}>
            <button type="button" data-inc="${item.product_id}" aria-label="Increase quantity" ${!isAvailable || item.quantity >= maxQuantity ? "disabled" : ""}>+</button>
          </div>
          <span class="small stock-limit-note">${isAvailable ? `${stock} in stock · Max ${maxQuantity} per order` : "Currently unavailable"}</span>
          ${isDress ? `<button class="btn btn-sm btn-outline" type="button" data-edit-m="${item.product_id}">✂ ${item.measurements ? "Edit measurements" : "Add measurements"}</button>` : ""}
          <button class="remove-btn" type="button" data-remove="${item.product_id}">Remove</button>
        </div>

        ${item.measurements ? `<div class="measure-note"><strong>Tailoring note:</strong> ${escapeHtml(item.measurements)}</div>` : ""}

        ${isDress ? `
        <div class="m-editor hidden" data-editor="${item.product_id}" style="margin-top:8px">
          <textarea class="input" rows="2" maxlength="300" placeholder="e.g. Chest: 36 in, Waist: 30 in, Length: 42 in | Note: loose sleeves" data-m-input="${item.product_id}">${escapeHtml(item.measurements || "")}</textarea>
          <div class="flex gap-1 mt-1">
            <button class="btn btn-sm btn-teal" type="button" data-m-save="${item.product_id}">Save note</button>
            <button class="btn btn-sm btn-ghost" type="button" data-m-cancel="${item.product_id}">Cancel</button>
          </div>
        </div>` : ""}
      </div>
      <div class="line-total">${formatNPR(item.price * item.quantity)}</div>
    </div>`;
}

function renderCart() {
  const root = $("#cart-root");
  const cart = getCart();

  if (cart.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="big">🛍️</div>
        <h3>Your cart is empty</h3>
        <p>Discover traditional dresses and matching jewelry from across Nepal.</p>
        <a class="btn btn-primary btn-lg" href="shop.html">Start Shopping</a>
      </div>`;
    return;
  }

  const subtotal = cartSubtotal();
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;
  const remaining = Math.max(0, FREE_DELIVERY_ABOVE - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_ABOVE) * 100);
  const count = cartItemCount();
  const canCheckout = cart.every((item) => item.is_available !== false &&
    Number(item.stock) > 0 &&
    Number(item.quantity) <= Math.min(Number(item.stock), MAX_ORDER_QUANTITY));

  root.innerHTML = `
    <div class="two-col">
      <div class="panel">
        <div class="panel-title">Items in your cart (${count})</div>
        ${cart.map(cartItemHTML).join("")}
        <div class="mt-2">
          <a class="btn btn-outline" href="shop.html">← Continue shopping</a>
        </div>
      </div>

      <aside class="panel" style="position:sticky;top:96px">
        <div class="panel-title">Order Summary</div>
        <div class="summary-row"><span>Subtotal (${count} item${count > 1 ? "s" : ""})</span><span>${formatNPR(subtotal)}</span></div>
        <div class="summary-row"><span>Delivery charge</span><span>${delivery === 0 ? "FREE" : formatNPR(delivery)}</span></div>
        ${remaining > 0
          ? `<div class="free-ship-hint">Add <strong>${formatNPR(remaining)}</strong> more to get FREE delivery.
               <div class="ship-progress"><span style="width:${progress}%"></span></div></div>`
          : `<div class="free-ship-hint">🎉 Great! You get <strong>free delivery</strong> on this order.</div>`}
        <div class="summary-row total"><span>Total</span><span>${formatNPR(total)}</span></div>
        ${canCheckout
          ? `<a class="btn btn-primary btn-lg btn-block mt-2" href="checkout.html">Proceed to Checkout →</a>`
          : `<button class="btn btn-primary btn-lg btn-block mt-2" type="button" disabled>Checkout unavailable</button>
             <p class="form-error mt-1">Update or remove unavailable items before checkout.</p>`}
        <p class="small muted mt-2" style="text-align:center">Choose Cash on Delivery or a simulated Khalti / eSewa method at checkout.</p>
      </aside>
    </div>`;

  bindCartEvents();
}

function bindCartEvents() {
  const root = $("#cart-root");
  const cart = getCart();

  const changeQty = (productId, newQty) => {
    const item = cart.find((i) => Number(i.product_id) === Number(productId));
    if (!item) return;
    const max = item.is_available === false ? 0 : Math.min(Number(item.stock) || 0, MAX_ORDER_QUANTITY);
    if (max <= 0) {
      showToast("This item is currently out of stock.", "error");
      return;
    }
    if (newQty > max) {
      showToast(`Only ${max} piece(s) of this item are available.`, "error");
      newQty = max;
    }
    if (newQty < 1) newQty = 1;
    item.quantity = newQty;
    saveCart(cart);
    renderCart();
  };

  $$("[data-dec]", root).forEach((btn) => btn.addEventListener("click", () => {
    const item = cart.find((i) => Number(i.product_id) === Number(btn.dataset.dec));
    changeQty(btn.dataset.dec, Number(item.quantity) - 1);
  }));
  $$("[data-inc]", root).forEach((btn) => btn.addEventListener("click", () => {
    const item = cart.find((i) => Number(i.product_id) === Number(btn.dataset.inc));
    changeQty(btn.dataset.inc, Number(item.quantity) + 1);
  }));
  $$("[data-qty]", root).forEach((input) => input.addEventListener("change", () => {
    changeQty(input.dataset.qty, Number(input.value) || 1);
  }));
  $$("[data-remove]", root).forEach((btn) => btn.addEventListener("click", () => {
    const item = cart.find((i) => Number(i.product_id) === Number(btn.dataset.remove));
    removeFromCart(btn.dataset.remove);
    showToast(`Removed "${item ? item.name : "item"}" from your cart.`, "info");
    renderCart();
  }));

  // tailoring note editor
  $$("[data-edit-m]", root).forEach((btn) => btn.addEventListener("click", () => {
    const editor = $(`[data-editor="${btn.dataset.editM}"]`, root);
    editor.classList.toggle("hidden");
  }));
  $$("[data-m-cancel]", root).forEach((btn) => btn.addEventListener("click", () => {
    $(`[data-editor="${btn.dataset.mCancel}"]`, root).classList.add("hidden");
  }));
  $$("[data-m-save]", root).forEach((btn) => btn.addEventListener("click", () => {
    const id = btn.dataset.mSave;
    const item = cart.find((i) => Number(i.product_id) === Number(id));
    const text = $(`[data-m-input="${id}"]`, root).value.trim();
    if (item) {
      item.measurements = text;
      saveCart(cart);
      showToast("Tailoring note saved.");
      renderCart();
    }
  }));
}

async function initCart() {
  const cart = getCart();
  if (cart.length > 0) {
    try {
      const { data, error } = await supabaseClient
        .from("products")
        .select("id, price, stock, is_active")
        .in("id", cart.map((item) => Number(item.product_id)));

      if (error) {
        showToast("Could not refresh cart stock: " + error.message, "error");
        console.error("Could not refresh cart stock:", error);
      } else {
        cart.forEach((item) => {
          const product = (data || []).find((row) => Number(row.id) === Number(item.product_id) && row.is_active);
          item.is_available = !!product;
          item.stock = product ? Number(product.stock) : 0;
          if (product) item.price = Number(product.price);
          const maxQuantity = Math.min(item.stock, MAX_ORDER_QUANTITY);
          if (maxQuantity > 0 && item.quantity > maxQuantity) {
            item.quantity = maxQuantity;
            showToast(`Quantity for "${item.name}" was adjusted to the current stock.`, "info");
          }
        });
        saveCart(cart);
      }
    } catch (error) {
      showToast("Could not refresh cart stock. Please check product availability before ordering.", "error");
      console.error("Could not refresh cart stock:", error);
    }
  }
  renderCart();
}

document.addEventListener("DOMContentLoaded", initCart);
