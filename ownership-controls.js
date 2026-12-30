import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const AUTH_URL = "https://zkptfqvvsbubabzxmemv.supabase.co";
const PUBLIC_KEY = "sb_publishable_TPLoszTU2WlPF7bxjdOSXQ_KRiI8PyS";
const OWNER_API = AUTH_URL + "/functions/v1/ownership-controls-api";

function fetchWithTimeout(url, options, timeoutMs) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const requestOptions = Object.assign({}, options || {});
  const delay = Number(timeoutMs) > 0 ? Number(timeoutMs) : 15000;
  let timer;
  const timeout = new Promise(function (resolve, reject) {
    timer = window.setTimeout(function () {
      if (controller) controller.abort();
      reject(new Error("Network request timed out. Please try again."));
    }, delay);
  });
  if (controller) requestOptions.signal = controller.signal;
  return Promise.race([fetch(url, requestOptions), timeout]).finally(function () {
    window.clearTimeout(timer);
  });
}

const authClient = createClient(AUTH_URL, PUBLIC_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: "vvg_owner_auth_session"
  }
});

const loginShell = document.getElementById("owner-login-shell");
const dashboard = document.getElementById("owner-dashboard");
const loginForm = document.getElementById("owner-login-form");
const loginButton = document.getElementById("owner-login-button");
const loginStatus = document.getElementById("owner-login-status");
const loadStatus = document.getElementById("owner-load-status");
const entryList = document.getElementById("owner-entry-list");
const searchInput = document.getElementById("owner-search");
const refreshButton = document.getElementById("owner-refresh");
const signOutButton = document.getElementById("owner-sign-out");

let businessEnquiries = [];
let vehicleRequests = [];
let financialSummary = { completedSales: 0, companyBalanceUsd: 0, companyBalancePkr: 0, payoutBalanceUsd: 0, payoutAccountRisk: false, payoutBalanceRecordedAt: null };
let currentFilter = "all";
let isLoading = false;

function setStatus(element, message, isError) {
  if (!element) return;
  element.textContent = message || "";
  element.hidden = !message;
  element.classList.toggle("is-error", Boolean(isError));
}

function setOwnerView(isSignedIn) {
  if (loginShell) loginShell.hidden = Boolean(isSignedIn);
  if (dashboard) dashboard.hidden = !isSignedIn;
}

function formatDate(value) {
  if (!value) return "Date not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return date.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

function createElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function makeSelect(label, value, options, onChange) {
  const wrap = createElement("label", "owner-status-control");
  wrap.appendChild(createElement("span", "", label));
  const select = document.createElement("select");
  select.setAttribute("aria-label", label);
  options.forEach(function (item) {
    const option = document.createElement("option");
    option.value = item.value;
    option.textContent = item.label;
    option.selected = item.value === value;
    select.appendChild(option);
  });
  select.addEventListener("change", function () {
    const nextValue = select.value;
    select.disabled = true;
    onChange(nextValue).finally(function () { select.disabled = false; });
  });
  wrap.appendChild(select);
  return wrap;
}

async function getSessionOrThrow() {
  const result = await authClient.auth.getSession();
  if (result.error) throw result.error;
  const session = result.data && result.data.session;
  if (!session || !session.access_token) throw new Error("Please sign in again.");
  return session;
}

async function apiRequest(method, body) {
  const session = await getSessionOrThrow();
  const response = await fetchWithTimeout(OWNER_API, {
    method: method,
    headers: {
      "apikey": PUBLIC_KEY,
      "Authorization": "Bearer " + session.access_token,
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  }, 15000);
  const result = await response.json().catch(function () { return null; });
  if (response.status === 401 || response.status === 403) {
    await authClient.auth.signOut();
    setOwnerView(false);
    throw new Error(result && result.message ? result.message : "This account does not have ownership access.");
  }
  if (!response.ok || !result || result.success !== true) {
    throw new Error(result && result.message ? result.message : "The request could not be completed.");
  }
  return result;
}

function combinedEntries() {
  const enquiries = businessEnquiries.map(function (item) {
    return Object.assign({}, item, {
      entryKind: "enquiry",
      reference: "ENQ-" + String(item.id).slice(0, 8).toUpperCase(),
      searchable: [item.name, item.email, item.topic, item.message, item.status, item.id].join(" ").toLowerCase()
    });
  });
  const requests = vehicleRequests.map(function (item) {
    return Object.assign({}, item, {
      entryKind: "vehicle",
      reference: "VVG-" + String(item.id).slice(0, 8).toUpperCase(),
      searchable: [item.customer_email, item.country, item.vehicle_identifier, item.identifier_type, item.vehicle_type, item.request_status, item.payment_status, item.id].join(" ").toLowerCase()
    });
  });
  return enquiries.concat(requests).sort(function (a, b) {
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });
}

function renderStats() {
  const total = businessEnquiries.length + vehicleRequests.length;
  const pending = vehicleRequests.filter(function (item) {
    return item.payment_status === "pending";
  }).length;
  document.getElementById("stat-total").textContent = String(total);
  document.getElementById("stat-vehicles").textContent = String(vehicleRequests.length);
  document.getElementById("stat-enquiries").textContent = String(businessEnquiries.length);
  document.getElementById("stat-pending").textContent = String(pending);
  const usd = document.getElementById("company-balance-usd");
  const pkr = document.getElementById("company-balance-pkr");
  const sales = document.getElementById("company-completed-sales");
  if (usd) usd.textContent = formatUsd(financialSummary.companyBalanceUsd);
  if (pkr) pkr.textContent = "PKR " + formatNumber(financialSummary.companyBalancePkr);
  if (sales) sales.textContent = String(financialSummary.completedSales);
  const payoutBalance = document.getElementById("payout-balance-usd");
  const payoutRisk = document.getElementById("owner-payout-risk");
  const payoutRecorded = document.getElementById("payout-balance-recorded");
  const payoutUsd = Number(financialSummary.payoutBalanceUsd || 0);
  if (payoutBalance) payoutBalance.textContent = (payoutUsd < 0 ? "−$" : "$") + formatNumber(Math.abs(payoutUsd)) + " USD";
  if (payoutRisk) payoutRisk.hidden = financialSummary.payoutAccountRisk !== true;
  if (payoutRecorded) payoutRecorded.textContent = financialSummary.payoutBalanceRecordedAt
    ? "Balance snapshot last saved " + formatDate(financialSummary.payoutBalanceRecordedAt) + " · not live-synced."
    : "Owner-reported balance snapshot · not live-synced.";
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatUsd(value) {
  return "$" + formatNumber(value) + " USD";
}
function makeTextInput(label, value, placeholder, type) {
  const wrap = createElement("label", "owner-status-control owner-payment-field");
  wrap.appendChild(createElement("span", "", label));
  const input = document.createElement("input");
  input.type = type || "number";
  input.value = value === undefined || value === null ? "" : String(value);
  input.placeholder = placeholder || "";
  input.setAttribute("aria-label", label);
  if (input.type === "number") {
    input.min = "0";
    input.step = "any";
    input.inputMode = "decimal";
  }
  wrap.appendChild(input);
  return { wrap: wrap, input: input };
}

async function confirmPayment(entry, amountInput, rateInput, button) {
  const amountUsd = Number(amountInput.value);
  const fxRate = Number(rateInput.value);
  if (!amountInput.value.trim() || !Number.isFinite(amountUsd) || amountUsd <= 0) {
    setStatus(loadStatus, "Enter the actual payment amount in USD before confirming.", true);
    amountInput.focus();
    return;
  }
  if (!rateInput.value.trim() || !Number.isFinite(fxRate) || fxRate < 100 || fxRate > 500) {
    setStatus(loadStatus, "Enter a valid USD-to-PKR exchange rate (100–500).", true);
    rateInput.focus();
    return;
  }
  if (!window.confirm("Confirm that payment for this request has actually been received?\n\nAmount: " + formatUsd(amountUsd) + "\nRate: 1 USD = PKR " + fxRate.toFixed(4) + "\nEstimated PKR: " + formatNumber(amountUsd * fxRate))) return;
  button.disabled = true;
  button.textContent = "Confirming…";
  setStatus(loadStatus, "Saving payment confirmation…", false);
  try {
    await apiRequest("POST", { action: "complete-payment", id: entry.id, amountUsd: amountUsd, fxRate: fxRate });
    setStatus(loadStatus, "Payment confirmed and company balances updated.", false);
    await loadEntries({ silent: true, keepStatus: true });
  } catch (error) {
    setStatus(loadStatus, error.message || "Payment confirmation failed. Refresh and try again.", true);
    button.disabled = false;
    button.textContent = "✓ Complete Payment Confirmation";
  }
}

async function deleteEntry(entry, button) {
  const type = entry.entryKind;
  const label = type === "vehicle" ? "vehicle request" : "business enquiry";
  if (!window.confirm("Delete this " + label + " from the active panel? Historical data is retained for audit purposes. Deleted vehicle sales are excluded from company balances and completed-sales totals.")) return;
  button.disabled = true;
  button.textContent = "Deleting…";
  setStatus(loadStatus, "Deleting entry…", false);
  try {
    await apiRequest("POST", { action: "delete-entry", id: entry.id, entryType: type });
    setStatus(loadStatus, "Entry deleted from the active panel.", false);
    await loadEntries({ silent: true, keepStatus: true });
  } catch (error) {
    setStatus(loadStatus, error.message || "Delete failed. Refresh and try again.", true);
    button.disabled = false;
    button.textContent = "Delete";
  }
}

async function updateEntry(entry, action, status) {
  setStatus(loadStatus, "Saving your update…", false);
  try {
    await apiRequest("POST", { action: action, id: entry.id, status: status });
    if (action === "update-business-status") {
      businessEnquiries = businessEnquiries.map(function (item) {
        return item.id === entry.id ? Object.assign({}, item, { status: status, updated_at: new Date().toISOString() }) : item;
      });
    } else if (action === "update-request-status") {
      vehicleRequests = vehicleRequests.map(function (item) {
        return item.id === entry.id ? Object.assign({}, item, { request_status: status }) : item;
      });
    } else if (action === "update-payment-status") {
      vehicleRequests = vehicleRequests.map(function (item) {
        return item.id === entry.id ? Object.assign({}, item, { payment_status: status }) : item;
      });
    }
    if (action === "update-payment-status") {
      await loadEntries({ silent: true, keepStatus: true });
    } else {
      renderEntries();
      renderStats();
    }
    setStatus(loadStatus, "Update saved.", false);
  } catch (error) {
    setStatus(loadStatus, error.message || "Update failed. Refresh and try again.", true);
    await loadEntries({ silent: true, keepStatus: true });
  }
}

function addDetail(container, label, value) {
  const row = createElement("div", "owner-detail-row");
  row.appendChild(createElement("span", "owner-detail-label", label));
  row.appendChild(createElement("span", "owner-detail-value", value || "—"));
  container.appendChild(row);
}

function renderEntry(entry) {
  const card = createElement("article", "owner-entry-card");
  const header = createElement("div", "owner-entry-card-head");
  const titleWrap = createElement("div", "owner-entry-title-wrap");
  const kindLabel = entry.entryKind === "vehicle" ? "Vehicle report request" : "Business enquiry";
  titleWrap.appendChild(createElement("span", "owner-entry-kind", kindLabel));
  titleWrap.appendChild(createElement("h3", "", entry.entryKind === "vehicle" ? (entry.country || "Vehicle request") : (entry.topic || "Business enquiry")));
  titleWrap.appendChild(createElement("div", "owner-entry-ref", entry.reference + " · " + formatDate(entry.created_at)));
  header.appendChild(titleWrap);
  const badge = createElement("span", "owner-entry-badge " + (entry.entryKind === "vehicle" ? "badge-vehicle" : "badge-enquiry"), entry.entryKind === "vehicle" ? (entry.payment_status || "pending") : (entry.status || "new"));
  header.appendChild(badge);
  card.appendChild(header);

  const details = createElement("div", "owner-entry-details");
  if (entry.entryKind === "enquiry") {
    addDetail(details, "Name", entry.name);
    addDetail(details, "Email", entry.email);
    addDetail(details, "Enquiry type", entry.topic);
    const message = createElement("div", "owner-message-block");
    message.appendChild(createElement("span", "owner-detail-label", "Message"));
    message.appendChild(createElement("p", "", entry.message || "No message supplied."));
    details.appendChild(message);
  } else {
    addDetail(details, "Customer email", entry.customer_email);
    addDetail(details, "Vehicle country", entry.country);
    addDetail(details, "Registration / VIN", entry.vehicle_identifier);
    addDetail(details, "Identifier type", entry.identifier_type);
    addDetail(details, "Vehicle type", entry.vehicle_type);
  }
  card.appendChild(details);

  const controls = createElement("div", "owner-entry-controls");
  if (entry.entryKind === "enquiry") {
    controls.appendChild(makeSelect("Enquiry status", entry.status || "new", [
      { value: "new", label: "New" }, { value: "reviewed", label: "Reviewed" },
      { value: "replied", label: "Replied" }, { value: "closed", label: "Closed" }
    ], function (next) { return updateEntry(entry, "update-business-status", next); }));
    const reply = createElement("a", "owner-reply-link", "Reply by email ↗");
    if (entry.email) reply.href = "mailto:" + encodeURIComponent(entry.email) + "?subject=" + encodeURIComponent("Vero Vin Global enquiry");
    else { reply.href = "#"; reply.setAttribute("aria-disabled", "true"); }
    controls.appendChild(reply);
  } else {
    controls.appendChild(makeSelect("Request status", entry.request_status || "received", [
      { value: "received", label: "Received" }, { value: "processing", label: "Processing" },
      { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }
    ], function (next) { return updateEntry(entry, "update-request-status", next); }));
    const paymentOptions = [{ value: "pending", label: "Pending" }];
    if (entry.payment_status === "paid") paymentOptions.push({ value: "paid", label: "Paid" });
    paymentOptions.push({ value: "failed", label: "Failed" }, { value: "refunded", label: "Refunded" });
    controls.appendChild(makeSelect("Payment status", entry.payment_status || "pending", paymentOptions,
      function (next) { return updateEntry(entry, "update-payment-status", next); }));
    if (entry.payment_status === "paid" && entry.payment_confirmed_at) {
      const paidSummary = createElement("div", "owner-paid-summary");
      paidSummary.appendChild(createElement("strong", "", "✓ Payment confirmation completed"));
      paidSummary.appendChild(createElement("span", "", formatUsd(entry.amount_usd) + " · PKR " + formatNumber(entry.amount_pkr)));
      paidSummary.appendChild(createElement("small", "", "Rate saved: 1 USD = PKR " + Number(entry.fx_rate_pkr_per_usd || 0).toFixed(4)));
      controls.appendChild(paidSummary);
    } else {
      const paymentBox = createElement("div", "owner-payment-box");
      const paymentHeading = createElement("div", "owner-payment-box-heading");
      paymentHeading.appendChild(createElement("strong", "", "Payment confirmation"));
      paymentHeading.appendChild(createElement("small", "", "Enter the received USD amount and conversion rate."));
      paymentBox.appendChild(paymentHeading);
      const amountField = makeTextInput("Amount (USD)", "", "Actual amount received", "number");
      amountField.input.min = "0.01";
      amountField.input.step = "0.01";
      const rateField = makeTextInput("USD → PKR rate", "276.1626", "PKR per 1 USD", "number");
      rateField.input.min = "100";
      rateField.input.max = "500";
      rateField.input.step = "0.0001";
      const paymentFields = createElement("div", "owner-payment-fields");
      paymentFields.appendChild(amountField.wrap);
      paymentFields.appendChild(rateField.wrap);
      paymentBox.appendChild(paymentFields);
      const preview = createElement("p", "owner-payment-preview", "PKR estimate: enter amount to calculate.");
      const updatePreview = function () {
        const amount = Number(amountField.input.value);
        const rate = Number(rateField.input.value);
        preview.textContent = amount > 0 && rate >= 100 && rate <= 500
          ? "PKR estimate: " + formatNumber(amount * rate)
          : "PKR estimate: enter amount to calculate.";
      };
      amountField.input.addEventListener("input", updatePreview);
      rateField.input.addEventListener("input", updatePreview);
      paymentBox.appendChild(preview);
      const confirmButton = createElement("button", "btn btn-primary owner-confirm-payment", "✓ Complete Payment Confirmation");
      confirmButton.type = "button";
      confirmButton.addEventListener("click", function () {
        confirmPayment(entry, amountField.input, rateField.input, confirmButton);
      });
      paymentBox.appendChild(confirmButton);
      controls.appendChild(paymentBox);
    }
    if (entry.customer_email) {
      const reply = createElement("a", "owner-reply-link", "Email customer ↗");
      reply.href = "mailto:" + encodeURIComponent(entry.customer_email) + "?subject=" + encodeURIComponent("Your Vero Vin Global vehicle request");
      controls.appendChild(reply);
    }
  }
  const deleteButton = createElement("button", "owner-delete-entry", "Delete");
  deleteButton.type = "button";
  deleteButton.addEventListener("click", function () { deleteEntry(entry, deleteButton); });
  controls.appendChild(deleteButton);
  card.appendChild(controls);
  return card;
}

function renderEntries() {
  if (!entryList) return;
  const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const rows = combinedEntries().filter(function (entry) {
    if (currentFilter === "vehicles" && entry.entryKind !== "vehicle") return false;
    if (currentFilter === "enquiries" && entry.entryKind !== "enquiry") return false;
    if (query && !entry.searchable.includes(query)) return false;
    return true;
  });
  entryList.replaceChildren();
  if (!rows.length) {
    const empty = createElement("div", "owner-empty-state");
    empty.appendChild(createElement("div", "owner-empty-icon", "⌕"));
    empty.appendChild(createElement("h3", "", query ? "No matching entries" : "No entries yet"));
    empty.appendChild(createElement("p", "", query ? "Try a different search term or select another entry type." : "New vehicle requests and business enquiries will appear here when submitted."));
    entryList.appendChild(empty);
  } else {
    rows.forEach(function (entry) { entryList.appendChild(renderEntry(entry)); });
  }
  const noun = rows.length === 1 ? "entry" : "entries";
  const count = document.getElementById("owner-entry-count");
  if (count) count.textContent = rows.length + " " + noun;
}

async function loadEntries(options) {
  options = options || {};
  if (isLoading) return false;
  isLoading = true;
  if (refreshButton) { refreshButton.disabled = true; refreshButton.textContent = "Refreshing…"; }
  if (!options.keepStatus) setStatus(loadStatus, "Loading entries…", false);
  try {
    const data = await apiRequest("GET");
    businessEnquiries = Array.isArray(data.businessEnquiries) ? data.businessEnquiries : [];
    vehicleRequests = Array.isArray(data.vehicleRequests) ? data.vehicleRequests : [];
    financialSummary = data.financialSummary && typeof data.financialSummary === "object"
      ? data.financialSummary
      : { completedSales: 0, companyBalanceUsd: 0, companyBalancePkr: 0, payoutBalanceUsd: 0, payoutAccountRisk: false, payoutBalanceRecordedAt: null };
    setOwnerView(true);
    renderStats();
    renderEntries();
    const stamp = document.getElementById("owner-last-refresh");
    if (stamp) stamp.textContent = "Last refreshed " + formatDate(data.refreshedAt);
    if (!options.keepStatus) setStatus(loadStatus, "", false);
    return true;
  } catch (error) {
    const dashboardWasVisible = Boolean(dashboard && !dashboard.hidden);
    if (dashboardWasVisible) {
      setStatus(loadStatus, error.message || "Entries could not be loaded. Please refresh and try again.", true);
    } else if (!options.silent) {
      setStatus(loginStatus, error.message || "Sign in to access this workspace.", true);
    }
    return false;
  } finally {
    isLoading = false;
    if (refreshButton) { refreshButton.disabled = false; refreshButton.textContent = "↻ Refresh entries"; }
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;

    const accessCodeInput = document.getElementById("owner-access-code");
    const accessCode = accessCodeInput ? accessCodeInput.value : "";
    loginButton.disabled = true;
    loginButton.setAttribute("aria-busy", "true");
    loginButton.innerHTML = "Checking access…";

    setStatus(loginStatus, "Checking your access code securely…", false);
    try {
      const response = await fetchWithTimeout(AUTH_URL + "/functions/v1/owner-code-login", {
        method: "POST",
        headers: {
          "apikey": PUBLIC_KEY,
          "Authorization": "Bearer " + PUBLIC_KEY,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ accessCode: accessCode }),
        cache: "no-store"
      }, 15000);
      const result = await response.json().catch(function () { return null; });
      if (!response.ok || !result || result.success !== true || !result.session ||
          typeof result.session.access_token !== "string" ||
          typeof result.session.refresh_token !== "string") {
        throw new Error(result && result.message ? result.message : "Access could not be verified. Please try again.");
      }

      const sessionResult = await authClient.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token
      });
      if (sessionResult.error) throw sessionResult.error;
      if (accessCodeInput) accessCodeInput.value = "";

      const allowed = await loadEntries({ silent: false });
      if (!allowed) throw new Error("Access could not be verified. Please try again.");
      setStatus(loginStatus, "", false);
    } catch (error) {
      await authClient.auth.signOut();
      setOwnerView(false);
      const message = error && error.message === "The access code is incorrect."
        ? "The access code is incorrect."
        : (error && error.message === "Too many attempts. Please wait 15 minutes before trying again."
          ? error.message
          : "We couldn't unlock the workspace. Check your access code and try again.");
      setStatus(loginStatus, message, true);
    } finally {
      loginButton.disabled = false;
      loginButton.removeAttribute("aria-busy");
      loginButton.innerHTML = 'Unlock Ownership Controls <span>→</span>';
    }
  });
}

if (searchInput) searchInput.addEventListener("input", renderEntries);
document.querySelectorAll("[data-entry-filter]").forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.getAttribute("data-entry-filter") || "all";
    document.querySelectorAll("[data-entry-filter]").forEach(function (item) {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", active ? "true" : "false");
    });
    renderEntries();
  });
});
if (refreshButton) refreshButton.addEventListener("click", function () { loadEntries({ silent: false }); });
if (signOutButton) {
  signOutButton.addEventListener("click", async function () {
    await authClient.auth.signOut();
    businessEnquiries = [];
    vehicleRequests = [];
    setOwnerView(false);
    loginForm.reset();
    setStatus(loginStatus, "You have signed out.", false);
  });
}

(async function restoreOwnerSession() {
  setOwnerView(false);
  const { data } = await authClient.auth.getSession();
  if (data && data.session) await loadEntries({ silent: true });
})();