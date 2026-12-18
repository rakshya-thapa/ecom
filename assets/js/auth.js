// ============================================================
//  HAMRO POSHAK — login + register
// ============================================================

// Only allow simple relative pages as "next" (prevents open redirects)
function safeNext() {
  const next = getParam("next");
  if (!next) return "";
  if (/^[a-z0-9_\-]+\.html(\?[a-z0-9_\-=&%.]+)?$/i.test(next)) return next;
  if (/^admin\/[a-z0-9_\-]+\.html$/i.test(next)) return next;
  return "";
}

function showAuthMessage(text, type = "error") {
  const box = $("#auth-message");
  if (!box) return;
  box.className = (type === "success" ? "form-success" : "form-error");
  box.innerHTML = text;
  box.classList.remove("hidden");
}

// Turns a Supabase AuthError (or a plain message) into something a human can act on.
function friendlyAuthError(error) {
  const message = typeof error === "string" ? error : (error && error.message) || "";
  const code = (error && typeof error === "object" && error.code) || "";
  const status = (error && typeof error === "object" && error.status) || 0;
  const m = message.toLowerCase();

  // ---- Project settings that must be switched on in the Supabase dashboard ----
  if (code === "signup_disabled" || m.includes("signups not allowed"))
    return "New sign-ups are turned off for this Supabase project. In your Supabase dashboard open <b>Authentication → Sign In / Providers → Email</b> and switch on <b>Allow new users to sign up</b>, then try again.";
  if (code === "email_provider_disabled" || m.includes("email logins are disabled") || m.includes("email provider is disabled"))
    return "Email + password logins are turned off for this Supabase project. In your Supabase dashboard open <b>Authentication → Sign In / Providers → Email</b> and switch on <b>Enable Email provider</b>.";
  if (code === "over_email_send_rate_limit" || m.includes("email rate limit"))
    return "Too many confirmation emails were sent from this project. Please wait a few minutes, or switch off <b>Confirm email</b> in Authentication → Sign In / Providers → Email.";
  if (code === "over_request_rate_limit" || m.includes("too many requests"))
    return "Too many attempts. Please wait a minute and try again.";

  // ---- Ordinary user-facing problems ----
  if (code === "invalid_credentials" || m.includes("invalid login credentials"))
    return "Incorrect email or password. Please try again.";
  if (code === "email_not_confirmed" || m.includes("email not confirmed"))
    return "Please confirm your email address first, then log in. (Or switch off <b>Confirm email</b> in Authentication → Sign In / Providers → Email.)";
  if (code === "user_already_exists" || code === "email_exists" || m.includes("user already registered"))
    return "An account with this email already exists. Try logging in instead.";
  if (code === "weak_password" || m.includes("password should be at least"))
    return "Password must be at least 6 characters long.";
  if (code === "validation_failed" || m.includes("unable to validate email") || m.includes("invalid email") || m.includes("invalid format"))
    return "Please enter a valid email address.";
  if (status === 422 && !message)
    return "Supabase rejected the request (422). Check <b>Authentication → Sign In / Providers</b> in your dashboard: sign-ups must be allowed.";
  if (m.includes("failed to fetch") || m.includes("networkerror"))
    return "Could not reach Supabase. Check your internet connection, the URL in <b>assets/js/config.js</b>, and that the site is served over http:// (not opened as a file).";
  return message || "Something went wrong. Please try again.";
}

async function initLogin() {
  await waitForAuth();
  const next = safeNext();

  // If already logged in, go straight to the right page
  if (currentUser && currentProfile) {
    if (next) { location.href = next; return; }
    if (currentProfile.role === "admin") { location.href = "admin/index.html"; return; }
  }

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("#login-email").value.trim().toLowerCase();
    const password = $("#login-password").value;
    const btn = $("#login-btn");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthMessage("Please enter a valid email address.");
      return;
    }
    if (!password) {
      showAuthMessage("Please enter your password.");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Logging in…";

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
      showAuthMessage(friendlyAuthError(error));
      btn.disabled = false;
      btn.textContent = "Log In";
      return;
    }

    const profile = await fetchProfile(data.user);
    showToast("Welcome back, " + ((profile.full_name || "friend").split(" ")[0]) + "!");
    if (next) location.href = next;
    else if (profile.role === "admin") location.href = "admin/index.html";
    else location.href = "index.html";
  });
}

async function initRegister() {
  const next = safeNext();

  $("#register-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const fullName = $("#reg-name").value.trim();
    const email = $("#reg-email").value.trim().toLowerCase();
    const phone = $("#reg-phone").value.trim();
    const password = $("#reg-password").value;
    const confirm = $("#reg-confirm").value;
    const btn = $("#register-btn");

    const problems = [];
    if (fullName.length < 2) problems.push("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("Please enter a valid email address.");
    if (!/^9[6-8]\d{8}$/.test(phone)) problems.push("Please enter a valid 10-digit Nepali mobile number (e.g. 9801234567).");
    if (password.length < 6) problems.push("Password must be at least 6 characters long.");
    if (password !== confirm) problems.push("Passwords do not match. Please re-type them.");

    if (problems.length > 0) {
      showAuthMessage(problems.join("<br>"));
      return;
    }

    btn.disabled = true;
    btn.textContent = "Creating your account…";

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone: phone } }
    });

    if (error) {
      showAuthMessage(friendlyAuthError(error));
      btn.disabled = false;
      btn.textContent = "Create My Account";
      return;
    }

    // Supabase hides "email already taken" when Confirm email is on: it returns
    // a user with an empty identities array and no session instead of an error.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      showAuthMessage("An account with this email already exists. Try logging in instead.");
      btn.disabled = false;
      btn.textContent = "Create My Account";
      return;
    }

    if (data.user && data.session) {
      // Logged in right away
      showToast("Account created — welcome to Hamro Poshak, " + fullName.split(" ")[0] + "!");
      if (next) location.href = next;
      else location.href = "index.html";
      return;
    }

    // If email confirmation is switched ON in Supabase
    showAuthMessage("Account created! Please check your email inbox and click the confirmation link, then log in.", "success");
    btn.disabled = false;
    btn.textContent = "Create My Account";
    $("#register-form").reset();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "login") initLogin();
  if (page === "register") initRegister();
});
