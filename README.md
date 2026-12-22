# Hamro Poshak — हाम्रो पोशाक

**An online marketplace for authentic Nepali traditional dresses and matching jewelry.**
College project built with plain **HTML, CSS and JavaScript** on the front end and **Supabase** (PostgreSQL, Auth, Row Level Security) as the back end — no PHP, no MySQL, no build step.

Customers can browse outfits by culture, category and occasion, see the cultural story behind each piece, discover the **Complete Look** (matching jewelry), optionally add tailoring measurements, add items to a cart and place a **Cash on Delivery** order anywhere in Nepal. Admins manage the whole catalogue, matching jewelry links, taxonomy, customers and orders from a separate dashboard.

---

## 1. Quick start

The site is already connected to a live Supabase project (URL and anon key are in `assets/js/config.js`), so you only need to serve the folder over HTTP:

1. Open this folder in VS Code.
2. Install the **Live Server** extension (if not already installed).
3. Right-click `index.html` → **Open with Live Server**.
   Make sure it runs at **`http://127.0.0.1:5500`** (Live Server's default port). If it picks another port, the site still works — any static HTTP server is fine.
4. Visit **http://127.0.0.1:5500** in a browser.

Other ways to serve the folder (run from the project root):

```powershell
npx serve -l 5500 .
# or
python -m http.server 5500
```

> Do **not** open `index.html` by double-clicking it (`file://`). ES modules and Supabase Auth need a real HTTP origin.

### Demo accounts

| Role | Email | Password | What you see |
|---|---|---|---|
| **Admin** | `admin@hamroposhak.com` | `Admin@12345` | Admin dashboard: sales summary, orders, products, customers, taxonomy |
| **Customer** | `sita@example.com` | `Sita@12345` | Two sample orders (`HP-2026-0001` Delivered, `HP-2026-0002` Pending) and a saved profile |

You can also create a brand-new customer account from **Sign up** — email confirmation is turned off on the Supabase project so new users are logged in immediately.

---

## 2. What the site can do

### Customer side

| Page | File | Features |
|---|---|---|
| Home | `index.html` | Hero, quick search, shop-by-culture cards, featured products, shop-by-occasion, "Complete the Look" explanation, trust strip |
| Shop | `shop.html` | All active products; search by name/description; filter by type (dress/jewelry), culture, category, occasion and price; sort (featured, price, newest); filters stay in the URL so links can be shared |
| Product details | `product.html` | Large illustration, price, exact stock count and per-order quantity limit, **cultural background**, facts (culture, category, occasion), **Complete the Look** matching jewelry, optional custom tailoring measurements |
| Cart | `cart.html` | Cart kept in `localStorage`; refreshes current stock and prices when opened; quantity stepper capped by stock and the 20-item per-product order limit; remove, per-line measurements, subtotal, delivery charge, grand total |
| Checkout | `checkout.html` | Requires login; Nepal delivery address, phone validation, order note, order summary, Cash on Delivery plus study-only Khalti/eSewa simulations. No real payment is processed. Confirmation offers a downloadable receipt and Print / Save as PDF |
| My Account | `account.html` | Order history with expandable details, receipt download / print-to-PDF, visual status tracker, cancel a Pending order (stock is returned automatically), profile editing |
| Login / Register | `login.html`, `register.html` | Supabase Auth email + password, friendly error messages, redirect back to the page you came from |

**Order status flow:** Pending → Processing → Shipped → Delivered, or Cancelled.
Customers can cancel only while an order is **Pending** — the database trigger puts the items back into stock.

### Admin side

| Page | File | Features |
|---|---|---|
| Dashboard | `admin/index.html` | Stat cards (Total Sales excluding cancelled orders, Total Orders with pending/delivered, Products with low-stock/hidden count, Customers), Recent Orders table, Low Stock Alert with restock links, Orders by Status bar chart, Quick Actions |
| Orders | `admin/orders.html` | Search by code/customer/phone, status filter with counts, inline status change, cancel with confirmation, detail modal with items, **tailoring measurements**, shipping address and totals |
| Products | `admin/products.html` | Table of all products (incl. hidden/inactive), stock badges, featured badge, search, quick hide/show, edit, delete |
| Add / Edit product | `admin/product-form.html` | Name, description, cultural background, price, stock, featured toggle, active (visibility) toggle, culture, category, occasion, image path with live preview, **matching jewelry picker** (for dresses) |
| Customers | `admin/customers.html` | Stat cards, search, role filter, per-customer order count and lifetime spend, detail modal with profile and full order history |
| Taxonomy | `admin/taxonomy.html` | Tabs for Categories / Cultures / Occasions: add, edit, delete (with friendly messages when an item is still used by products), product counts, auto slug generation |

Admin pages are protected: the guard reads the logged-in user's `profiles.role` and bounces anyone who is not an admin back to the store. The public header shows an **Admin** button only to administrators.

---

## 3. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Markup / style | HTML5 + one hand-written CSS file (`assets/css/style.css`) | Warm cream / crimson / marigold / teal palette, Fraunces + DM Sans + Noto Sans Devanagari, responsive down to 320 px |
| Logic | Vanilla JavaScript (ES modules are not required; scripts are plain `<script>` tags per page) | `assets/js/common.js` renders the shared header/footer, auth state and helpers |
| Auth | Supabase Auth (email + password) | A database trigger creates a `profiles` row on sign-up |
| Database | Supabase PostgreSQL with Row Level Security | `supabase/schema.sql` |
| Server-side logic | PostgreSQL functions called with `supabase.rpc()` | `place_order`, `cancel_order` — prices, delivery fee and totals are recalculated inside the database |
| Libraries | `assets/vendor/supabase.js` (supabase-js v2) and local font files | Everything is vendored, so the site works offline except for Supabase API calls |
| Images | Original hand-coded SVG illustrations (`assets/img/products/*.svg`, `assets/img/site/*.svg`) | No external images, no stock photos |

### Folder structure

```
ecom/
├── index.html  shop.html  product.html  cart.html  checkout.html
├── login.html  register.html  account.html
├── admin/
│   ├── index.html          dashboard
│   ├── orders.html         order management
│   ├── products.html       product list
│   ├── product-form.html   add / edit product
│   ├── customers.html      customer list
│   └── taxonomy.html       categories · cultures · occasions
├── assets/
│   ├── css/style.css
│   ├── fonts/              local Fraunces / DM Sans / Noto Sans Devanagari
│   ├── img/
│   │   ├── products/       25 product illustrations (SVG)
│   │   └── site/           hero, favicon, placeholder
│   ├── js/
│   │   ├── config.js       Supabase URL + anon key
│   │   ├── common.js       header/footer, auth state, cart helpers, toasts, formatters
│   │   ├── auth.js · account.js · home.js · shop.js · product.js · cart.js · checkout.js
│   │   ├── admin-common.js admin shell + guards
│   │   └── admin-dashboard.js · admin-orders.js · admin-products.js · admin-product-form.js · admin-customers.js · admin-taxonomy.js
│   └── vendor/supabase.js
├── supabase/
│   ├── schema.sql          tables, RLS policies, triggers, RPCs (complete, up to date)
│   ├── seed.sql            demo catalogue: 6 cultures, 11 categories, 7 occasions, 25 products, 12 matches
│   ├── patch_01_profile_role.sql   small fix for older databases
│   ├── patch_02_place_order.sql    small fix for older databases
│   └── patch_03_demo_payment_methods.sql  adds simulated payment method choices for existing databases
└── README.md
```

---

## 4. Database setup (for reference / fresh installs)

The Supabase project currently linked in `assets/js/config.js` is already set up. These steps document how to recreate it from scratch (useful if you move the project to your own Supabase account).

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the whole of `supabase/schema.sql`.
   It creates the tables, helper functions, triggers, RPCs and all Row Level Security policies.
3. In a new query, run the whole of `supabase/seed.sql`.
   It inserts the demo catalogue with every product pointing at its real photo in `assets/img/products/real/`. Products, cultures and matches are looked up by slug/name, so the script does not depend on specific numeric IDs.
   If you seeded an older copy of the database (the one using `assets/img/products/*.svg` drawings), run `supabase/update_product_images.sql` once to switch all 25 products to the real photos.
4. Go to **Authentication → Sign In / Providers → Email** and:
   - switch **Enable Email provider** ON,
   - switch **Allow new users to sign up** ON (without this, sign-up fails with `422 Signups not allowed for this instance`),
   - turn **Confirm email** OFF (for local demo use; otherwise every new user must click a link in their inbox before they can log in).
5. Create the two demo users. The quickest way is to paste the whole of `supabase/create_demo_users.sql` into the **SQL Editor** and run it — it creates both accounts, confirms their emails and promotes the admin in one go.
   The manual way is **Authentication → Users → Add user** (tick *Auto Confirm User*):
   - `admin@hamroposhak.com` / `Admin@12345` — user metadata `full_name`: `Hamro Poshak Admin`
   - `sita@example.com` / `Sita@12345` — user metadata `full_name`: `Sita Shrestha`
   Signing up normally from the website also works; the `on_auth_user_created` trigger creates the matching `profiles` row.
6. Promote the admin account (the trigger deliberately blocks self-promotion from the browser, so do this in the SQL Editor — `create_demo_users.sql` already does it):

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'admin@hamroposhak.com');
   ```

7. Copy your project URL and **anon / publishable** key into `assets/js/config.js`:

   ```js
   const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
   const SUPABASE_KEY = "YOUR-ANON-KEY";
   ```

   Never put the `service_role` / secret key in `config.js` or anywhere in the project.

> **Existing database created with an earlier version of `schema.sql`?**
> `supabase/patch_01_profile_role.sql` (role protection fix) and `supabase/patch_02_place_order.sql` (fixes a "column reference `order_code` is ambiguous" error when placing an order) are small patches for older database versions. Both have already been applied to the linked project. Fresh installs do **not** need them because `schema.sql` includes both fixes.
>
> To enable the study-only payment choices on an existing database, run `supabase/patch_03_demo_payment_methods.sql` in the Supabase SQL Editor. It records COD, Khalti (Demo), or eSewa (Demo) on the order; it does not connect to either provider or process a charge. Fresh installs already get this function from `schema.sql`.

---

## 5. How the important rules work

- **Price safety.** The browser never sends prices to the database. `place_order` receives only product IDs, quantities and measurement strings, then re-reads prices, stock and active flags, calculates the delivery fee and totals, locks stock with `for update`, inserts the order + items, and reduces stock — all in one transaction.
- **Study-only payments.** Khalti and eSewa are simulated labels for project demonstrations. They never call a payment provider or charge a customer. COD remains available.
- **Per-product quantity limit.** Customers can order up to 20 units of one product per order, and checkout still checks current stock in the database.
- **Order receipts.** Customers can download a standalone HTML receipt or use the browser's Print dialog to save it as PDF, both immediately after checkout and from order history.
- **Delivery fee.** Rs. 150 flat inside Nepal; **free** when the subtotal is Rs. 5,000 or more. Calculation lives in `place_order` (the cart shows the same rule).
- **Order codes.** `HP-<year>-<4-digit sequence>` from the `order_code_seq` sequence, e.g. `HP-2026-0003`.
- **Stock return.** Updating an order's status to `Cancelled` fires the `restock_cancelled_order` trigger, which adds the item quantities back to `products.stock` once. Cancelled orders cannot be re-activated in the admin UI.
- **Row Level Security.**
  - `cultures`, `categories`, `occasions`, `product_matches` (select), and active `products` are readable by everyone.
  - Admin-only writes check `public.is_admin()`, which reads the caller's `profiles.role`.
  - Customers can read only their own orders and order items; admins can read all.
  - A customer can update only their own profile.
- **No privilege escalation.** The `protect_profile_role` trigger stops any logged-in user from changing their own `role` (or anyone else's) to `admin`; only the SQL Editor / service role can promote admins. `place_order` and `cancel_order` are executable only by the `authenticated` role, and `cancel_order` verifies that the order belongs to the caller and is still Pending.
- **Complete Look.** Stored in `product_matches (dress_id, jewelry_id)`. The product page shows it in both directions. Admins pick matching jewelry inside the product form.

### Order statuses

`Pending` → `Processing` → `Shipped` → `Delivered` — or `Cancelled` (from Pending / Processing). Customers see a four-step tracker; cancelled orders show a clear note that stock was returned.

---

## 6. Security notes

- Only the **anon (publishable)** key is stored in the front end. It is designed to be public; the Row Level Security policies decide what it may do.
- The `service_role` key is **not** part of this project and must never be added to it.
- All user-supplied text is escaped before being inserted into HTML (`escapeHtml` in `common.js`, `admin-common.js`).
- The login redirect parameter (`?next=`) accepts only local `.html` pages, preventing open redirects.
- Passwords are handled entirely by Supabase Auth; the project never stores or logs them.

---

## 7. Verification performed

The site was tested end-to-end in headless Microsoft Edge driven over the Chrome DevTools Protocol against the live Supabase project:

- **Customer flow (71 checks):** home rendering, shop search / filters / sort / URL sync, product page, Complete the Look in both directions, tailoring measurements, cart editing and totals, guest checkout → login redirect, COD order placement (verified in the database: totals, measurements, stock decrement), order history, status tracker, cancelling a Pending order (stock restored), profile update, new customer registration, non-admin blocked from admin pages.
- **Admin flow (69 checks):** admin guard, login + dashboard figures, orders list / search / filter / inline status change / detail modal / cancel with stock restore, product create + edit + delete + matching jewelry assignment, customers list / search / role filter / detail modal, full taxonomy CRUD on categories, cultures and occasions including duplicate-slug error handling.
- **Responsive header (66 checks):** three header states (logged out, customer, admin) at 22 widths from 320 px to 1440 px — no horizontal scrolling, no overlapping or wrapped controls.
- All test orders, test products, test taxonomy rows and test accounts created during testing were removed afterwards; the live database is back to the seeded state.

---

## 8. Known limitations

- Khalti and eSewa are demo simulations; no live payment gateway or online charges are connected.
- Local demo setup: email confirmation is turned off and emails are not sent.
- Product images are illustrations (SVG) rather than photographs; admins choose an image path rather than uploading files (no Supabase Storage bucket is configured).
- District/ward are free-text fields; there is no courier integration.
- Intended to be run locally (`http://127.0.0.1:5500`); deploying to a static host would only require serving this folder as-is.

---

## 9. Project documentation

A separate written report (introduction, objectives, requirement analysis, ER diagram, table structures, screenshots, testing table, conclusion) is prepared separately from this file.
