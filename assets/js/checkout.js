// ============================================================
//  HAMRO POSHAK — checkout page (Cash on Delivery)
// ============================================================

const PROVINCES = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];

async function initCheckout() {
  const root = $("#checkout-root");
  const cart = getCart();

  if (cart.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="big">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Add a dress or jewelry to your cart before checking out.</p>
        <a class="btn btn-primary" href="shop.html">Go to Shop</a>
      </div>`;
    return;
  }

  // Must be logged in to place an order
  const auth = await requireLogin();
  if (!auth) return;
  const profile = auth.profile || {};

  const subtotal = cartSubtotal();
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;

  root.innerHTML = `
    <div class="two-col">
      <!-- ============ DELIVERY FORM ============ -->
      <form class="panel" id="checkout-form" novalidate>
        <div class="panel-title">1. Delivery details</div>
        <div id="checkout-error" class="form-error hidden"></div>

        <div class="field-row">
          <div class="field">
            <label for="co-name">Full name <span class="req">*</span></label>
            <input type="text" id="co-name" value="${escapeHtml(profile.full_name || "")}" placeholder="e.g. Sita Gurung" required>
          </div>
          <div class="field">
            <label for="co-phone">Mobile number <span class="req">*</span></label>
            <input type="tel" id="co-phone" value="${escapeHtml(profile.phone || "")}" placeholder="98XXXXXXXX" maxlength="10" required>
            <div class="hint">10-digit Nepali mobile number</div>
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="co-province">Province <span class="req">*</span></label>
            <select id="co-province" required>
              <option value="">Select province</option>
              ${PROVINCES.map((p) => `<option value="${p}" ${profile.province === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="co-district">District <span class="req">*</span></label>
            <input type="text" id="co-district" value="${escapeHtml(profile.district || "")}" placeholder="e.g. Kaski" required>
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="co-city">Municipality / City <span class="req">*</span></label>
            <input type="text" id="co-city" value="${escapeHtml(profile.city || "")}" placeholder="e.g. Pokhara" required>
          </div>
          <div class="field">
            <label for="co-ward">Ward no.</label>
            <input type="text" id="co-ward" value="${escapeHtml(profile.ward || "")}" placeholder="e.g. 8" maxlength="4">
          </div>
        </div>

        <div class="field">
          <label for="co-address">Street / tole / landmark <span class="req">*</span></label>
          <textarea id="co-address" placeholder="e.g. Lakeside Road, near Barahi Chowk, house no. 12" required>${escapeHtml(profile.address || "")}</textarea>
        </div>

        <div class="field">
          <label for="co-notes">Order note (optional)</label>
          <input type="text" id="co-notes" maxlength="200" placeholder="e.g. Please call before delivery">
        </div>

        <div class="panel-title mt-3">2. Payment method</div>
        <div class="cod-box">
          <span class="radio-dot"></span>
          <div>
            <strong>Cash on Delivery (COD)</strong>
            <span>Pay <b>${formatNPR(total)}</b> in cash when your order is delivered. No online payment needed.</span>
          </div>
        </div>

        <button class="btn btn-primary btn-lg btn-block mt-3" id="place-order-btn" type="submit">
          Place Order · ${formatNPR(total)}
        </button>
        <p class="small muted mt-1" style="text-align:center">By placing the order you agree to pay the amount on delivery.</p>
        <div class="mt-2"><a class="btn-link" href="cart.html" style="font-size:.88rem">← Back to cart</a></div>
      </form>

      <!-- ============ ORDER SUMMARY ============ -->
      <aside class="panel" style="position:sticky;top:96px">
        <div class="panel-title">Order Summary (${cartItemCount()} item${cartItemCount() > 1 ? "s" : ""})</div>
        ${cart.map((item) => `
          <div class="checkout-item">
            <img src="${imgUrl(item.image_url)}" alt="${escapeHtml(item.name)}">
            <div style="flex:1;min-width:0">
              <div style="font-weight:600;line-height:1.3">${escapeHtml(item.name)}</div>
              <div class="qty-tag">Qty ${item.quantity} × ${formatNPR(item.price)}</div>
              ${item.measurements ? `<div class="small" style="color:var(--teal)">✂ ${escapeHtml(item.measurements)}</div>` : ""}
            </div>
            <div style="font-weight:600;white-space:nowrap">${formatNPR(item.price * item.quantity)}</div>
          </div>`).join("")}
        <div class="summary-row mt-2"><span>Subtotal</span><span>${formatNPR(subtotal)}</span></div>
        <div class="summary-row"><span>Delivery charge</span><span>${delivery === 0 ? "FREE" : formatNPR(delivery)}</span></div>
        <div class="summary-row total"><span>Total to pay</span><span>${formatNPR(total)}</span></div>
        <p class="small muted mt-1">Delivering to: ${escapeHtml(profile.address || profile.city || "your address")}</p>
      </aside>
    </div>`;

  $("#checkout-form").addEventListener("submit", placeOrder);
}

async function placeOrder(event) {
  event.preventDefault();
  const errorBox = $("#checkout-error");
  const btn = $("#place-order-btn");
  errorBox.classList.add("hidden");

  const payload = {
    p_full_name: $("#co-name").value.trim(),
    p_phone: $("#co-phone").value.trim(),
    p_province: $("#co-province").value,
    p_district: $("#co-district").value.trim(),
    p_city: $("#co-city").value.trim(),
    p_ward: $("#co-ward").value.trim(),
    p_address: $("#co-address").value.trim(),
    p_notes: $("#co-notes").value.trim()
  };

  // ---------- simple validation ----------
  const problems = [];
  if (payload.p_full_name.length < 2) problems.push("Please enter your full name.");
  if (!/^9[6-8]\d{8}$/.test(payload.p_phone)) problems.push("Please enter a valid 10-digit Nepali mobile number (e.g. 9801234567).");
  if (!payload.p_province) problems.push("Please select your province.");
  if (!payload.p_district) problems.push("Please enter your district.");
  if (!payload.p_city) problems.push("Please enter your municipality or city.");
  if (payload.p_address.length < 5) problems.push("Please enter a complete street / landmark address.");

  if (problems.length > 0) {
    errorBox.innerHTML = problems.map((p) => `• ${escapeHtml(p)}`).join("<br>");
    errorBox.classList.remove("hidden");
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const cart = getCart();
  const items = cart.map((item) => ({
    product_id: Number(item.product_id),
    quantity: Number(item.quantity),
    measurements: item.measurements || ""
  }));

  btn.disabled = true;
  btn.textContent = "Placing your order…";

  const { data, error } = await supabaseClient.rpc("place_order", {
    p_items: items,
    p_full_name: payload.p_full_name,
    p_phone: payload.p_phone,
    p_province: payload.p_province,
    p_district: payload.p_district,
    p_city: payload.p_city,
    p_ward: payload.p_ward,
    p_address: payload.p_address,
    p_notes: payload.p_notes
  });

  if (error) {
    btn.disabled = false;
    btn.textContent = "Place Order";
    errorBox.textContent = "Could not place your order: " + error.message;
    errorBox.classList.remove("hidden");
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  // Success! The database function returns the new order id, code and total.
  const order = Array.isArray(data) ? data[0] : data;
  saveCart([]);

  $("#checkout-root").innerHTML = `
    <div class="success-card">
      <div class="success-check">✓</div>
      <span class="eyebrow">Order confirmed</span>
      <h2>Dhanyabad, ${escapeHtml(payload.p_full_name.split(" ")[0])}! Your order is placed.</h2>
      <p class="muted">A confirmation has been saved to your account. Our team will call you on <b>${escapeHtml(payload.p_phone)}</b> to confirm delivery.</p>
      <div class="order-code-box">${escapeHtml(order.order_code)}</div>
      <div class="summary-row" style="max-width:340px;margin:0 auto"><span>Amount to pay on delivery</span><span><b>${formatNPR(order.total)}</b></span></div>
      <p class="small muted">Payment method: Cash on Delivery · Delivering to ${escapeHtml(payload.p_city)}, ${escapeHtml(payload.p_district)}, ${escapeHtml(payload.p_province)}</p>
      <div class="flex gap-1 wrap mt-3" style="justify-content:center">
        <a class="btn btn-primary" href="account.html">View My Orders</a>
        <a class="btn btn-outline" href="shop.html">Continue Shopping</a>
      </div>
    </div>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", initCheckout);
