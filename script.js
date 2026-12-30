(function () {
  "use strict";

  function installNewYearRibbon() {
    if (!document.body || document.getElementById("vvg-new-year-ribbon")) return;

    var ribbon = document.createElement("section");
    ribbon.id = "vvg-new-year-ribbon";
    ribbon.className = "vvg-new-year-ribbon";
    ribbon.setAttribute("role", "region");
    ribbon.setAttribute("aria-label", "Vero Vin Global New Year 2027 celebration");
    ribbon.innerHTML =
      '<div class="vvg-new-year-content">' +
        '<div class="vvg-ny-copy">' +
          '<span class="vvg-ny-kicker">A NEW CHAPTER BEGINS</span>' +
          '<strong class="vvg-ny-greeting">HAPPY NEW YEAR <span>2027</span></strong>' +
          '<span class="vvg-ny-message">Wishing you a bright start to the year</span>' +
        '</div>' +
        '<div class="vvg-ny-timer-wrap">' +
          '<span class="vvg-ny-countdown-label" id="vvg-new-year-label">COUNTDOWN TO 2027</span>' +
          '<time class="vvg-ny-countdown" id="vvg-new-year-countdown" datetime="2027-01-01T00:00">Calculating…</time>' +
        '</div>' +
      '</div>';

    document.body.insertBefore(ribbon, document.body.firstChild);
    document.documentElement.classList.add("vvg-new-year-active");

    function updateRibbonOffset() {
      document.documentElement.style.setProperty("--vvg-new-year-offset", ribbon.getBoundingClientRect().height + "px");
    }
    updateRibbonOffset();
    window.addEventListener("resize", updateRibbonOffset, { passive: true });

    var countdown = document.getElementById("vvg-new-year-countdown");
    var countdownLabel = document.getElementById("vvg-new-year-label");
    var greeting = ribbon.querySelector(".vvg-ny-greeting");
    var newYearDate = new Date(2027, 0, 1, 0, 0, 0, 0);
    var intervalId = null;

    function updateCountdown() {
      var remaining = newYearDate.getTime() - Date.now();
      if (remaining <= 0) {
        countdownLabel.textContent = "CELEBRATING THE NEW YEAR";
        countdown.textContent = "WELCOME TO 2027";
        greeting.innerHTML = "HAPPY NEW YEAR <span>2027</span>";
        if (intervalId !== null) window.clearInterval(intervalId);
        return;
      }

      var secondsTotal = Math.floor(remaining / 1000);
      var days = Math.floor(secondsTotal / 86400);
      var hours = Math.floor((secondsTotal % 86400) / 3600);
      var minutes = Math.floor((secondsTotal % 3600) / 60);
      var seconds = secondsTotal % 60;
      function pad2(value) { return String(value).padStart(2, "0"); }
      countdown.textContent = pad2(days) + "d  " + pad2(hours) + "h  " +
        pad2(minutes) + "m  " + pad2(seconds) + "s";
    }

    updateCountdown();
    intervalId = window.setInterval(updateCountdown, 1000);
  }
  installNewYearRibbon();

  function fetchWithTimeout(url, options, timeoutMs) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var requestOptions = Object.assign({}, options || {});
    var delay = Number(timeoutMs) > 0 ? Number(timeoutMs) : 12000;
    var timer;
    var timeout = new Promise(function (resolve, reject) {
      timer = window.setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error("Network request timed out."));
      }, delay);
    });
    if (controller) requestOptions.signal = controller.signal;
    return Promise.race([fetch(url, requestOptions), timeout]).finally(function () {
      window.clearTimeout(timer);
    });
  }

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  // A consistent report shortcut is available beside the menu on pages with a shared header.
  var navToggle = document.querySelector(".nav-toggle");
  var primaryNav = document.querySelector(".site-header .primary-nav");
  var reportHeaderAnchor = navToggle || primaryNav;
  if (reportHeaderAnchor && reportHeaderAnchor.parentElement && !document.querySelector(".header-report-cta")) {
    var reportCta = document.createElement("a");
    reportCta.className = "btn btn-primary header-report-cta";
    reportCta.href = "index.html#vehicle-check";
    reportCta.textContent = "Get a Report";
    reportCta.setAttribute("aria-label", "Go to the vehicle report request form");
    reportHeaderAnchor.parentElement.insertBefore(reportCta, reportHeaderAnchor);
  }
  var nav = document.querySelector(".primary-nav");
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open navigation");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var revealNodes = document.querySelectorAll(".reveal");
  revealNodes.forEach(function (node) {
    var parent = node.parentElement;
    if (!parent) return;
    var siblings = Array.prototype.filter.call(parent.children, function (item) {
      return item.classList.contains("reveal");
    });
    var position = siblings.indexOf(node);
    node.style.setProperty("--reveal-delay", (Math.max(0, Math.min(position, 5)) * 75) + "ms");
  });
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealNodes.forEach(function (node) { observer.observe(node); });
  } else {
    revealNodes.forEach(function (node) { node.classList.add("is-visible"); });
  }

  var form = document.getElementById("availability-form");
  var status = document.getElementById("availability-status");
  var countrySelect = document.getElementById("country");
  var params = new URLSearchParams(window.location.search);
  var requestedCountry = params.get("country");
  if (requestedCountry && countrySelect) {
    Array.prototype.forEach.call(countrySelect.options, function (option) {
      if (option.value === requestedCountry || option.textContent === requestedCountry) {
        countrySelect.value = option.value || option.textContent;
      }
    });
  }
  if (form && status) {
    var checkoutEndpoint = "https://zkptfqvvsbubabzxmemv.supabase.co/functions/v1/submit-vehicle-request";
    var web3FormsEndpoint = "https://api.web3forms.com/submit";
    var web3FormsAccessKey = "41b3b862-155d-4be7-87a5-ec2e3acf5f34";
    var checkoutButton = form.querySelector('button[type="submit"]');
    var checkoutButtonLabel = checkoutButton ? checkoutButton.innerHTML : "";
    var isSubmittingVehicleRequest = false;
    var progressTimer = null;
    var progressStartedAt = 0;
    var progressBar = null;
    var progressValue = null;
    var progressTitle = null;
    var progressDetail = null;
    var reportModal = null;

    function setVehicleStatus(message, kind) {
      status.textContent = message;
      status.hidden = false;
      status.classList.toggle("is-error", kind === "error");
    }

    function makeRequestId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (ch) {
        var r = Math.random() * 16 | 0;
        return (ch === "x" ? r : (r & 0x3 | 0x8)).toString(16);
      });
    }

    function ensureReportModal() {
      if (reportModal) return reportModal;
      reportModal = document.createElement("div");
      reportModal.className = "vvg-report-modal";
      reportModal.hidden = true;
      reportModal.setAttribute("role", "dialog");
      reportModal.setAttribute("aria-modal", "true");
      reportModal.setAttribute("aria-labelledby", "vvg-report-modal-title");
      reportModal.innerHTML =
        '<div class="vvg-report-backdrop"></div>' +
        '<section class="vvg-report-dialog" role="document">' +
          '<div class="vvg-report-icon-wrap"><svg class="vvg-report-icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M18 7h20l11 11v38H18z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M38 7v12h11M25 29h17M25 36h17M25 43h11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="45" cy="46" r="10" fill="#eaf8f0" stroke="#16965b" stroke-width="2.5"/><path d="m40 46 3.3 3.2 6.2-6.4" fill="none" stroke="#16965b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
          '<span class="vvg-report-eyebrow">VERO VIN GLOBAL</span>' +
          '<h2 id="vvg-report-modal-title">Preparing your report request</h2>' +
          '<p class="vvg-report-detail">We’re securely submitting your vehicle details and preparing the next step.</p>' +
          '<div class="vvg-report-customer-details" hidden></div>' +
          '<div class="vvg-report-progress-row"><span class="vvg-report-progress-label">Request progress</span><strong class="vvg-report-percent">0%</strong></div>' +
          '<div class="vvg-report-progress-track" role="progressbar" aria-label="Request preparation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="vvg-report-progress-fill"></span></div>' +
          '<div class="vvg-report-modal-status" aria-live="polite">Please keep this window open for a moment.</div>' +
          '<div class="vvg-report-success-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#e9f8ef"/><path d="m13 24 7 7 15-16" fill="none" stroke="#168c52" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
        '</section>';
      document.body.appendChild(reportModal);
      progressBar = reportModal.querySelector(".vvg-report-progress-fill");
      progressValue = reportModal.querySelector(".vvg-report-percent");
      progressTitle = reportModal.querySelector("#vvg-report-modal-title");
      progressDetail = reportModal.querySelector(".vvg-report-detail");
      return reportModal;
    }

    function openReportModal(email, country, vehicleType, identifier) {
      var modal = ensureReportModal();
      var details = modal.querySelector(".vvg-report-customer-details");
      var maskedId = identifier.length > 4 ? "•••• " + identifier.slice(-4) : identifier;
      details.innerHTML = '<span><small>Email</small><strong></strong></span><span><small>Market</small><strong></strong></span><span><small>Vehicle</small><strong></strong></span><span><small>Identifier</small><strong></strong></span>';
      var values = [email, country, vehicleType, maskedId];
      details.querySelectorAll("strong").forEach(function (node, index) { node.textContent = values[index]; });
      details.hidden = false;
      modal.hidden = false;
      document.body.classList.add("vvg-report-modal-open");
      modal.querySelector(".vvg-report-modal-status").textContent = "Please keep this window open for a moment.";
      modal.querySelector(".vvg-report-success-mark").classList.remove("is-visible");
      modal.querySelector(".vvg-report-modal-status").classList.remove("is-success");
      var existingRetry = modal.querySelector(".vvg-report-retry");
      if (existingRetry) existingRetry.hidden = true;
      progressTitle.textContent = "Preparing your report request";
      progressDetail.textContent = "We’re securely submitting your vehicle details and preparing the next step.";
      modal.querySelector(".vvg-report-progress-label").textContent = "Request progress";
      progressBar.style.width = "0%";
      progressValue.textContent = "0%";
      modal.querySelector(".vvg-report-progress-track").setAttribute("aria-valuenow", "0");
      return modal;
    }

    function updateProgress(percent) {
      var safePercent = Math.max(0, Math.min(100, Math.floor(percent)));
      if (!progressBar || !progressValue || !reportModal) return;
      progressBar.style.width = safePercent + "%";
      progressValue.textContent = safePercent + "%";
      reportModal.querySelector(".vvg-report-progress-track").setAttribute("aria-valuenow", String(safePercent));
      if (safePercent >= 100) {
        reportModal.querySelector(".vvg-report-progress-label").textContent = "Finalising request";
        reportModal.querySelector(".vvg-report-modal-status").textContent = "Confirming your request details…";
      }
    }

    function stopProgress() {
      if (progressTimer !== null) window.clearInterval(progressTimer);
      progressTimer = null;
    }

    function startProgress() {
      progressStartedAt = Date.now();
      stopProgress();
      updateProgress(0);
      progressTimer = window.setInterval(function () {
        var elapsed = Date.now() - progressStartedAt;
        updateProgress(Math.min(100, elapsed / 10000 * 100));
        if (elapsed >= 10000) stopProgress();
      }, 100);
    }

    function showRequestSuccess(reference) {
      stopProgress();
      updateProgress(100);
      progressTitle.textContent = "Your request is ready";
      progressDetail.textContent = "Your vehicle details have been received successfully. Continue to secure checkout to complete your order.";
      reportModal.querySelector(".vvg-report-progress-label").textContent = "Request submitted";
      reportModal.querySelector(".vvg-report-modal-status").textContent = reference ? "Reference: " + reference : "Opening secure checkout…";
      reportModal.querySelector(".vvg-report-modal-status").classList.add("is-success");
      reportModal.querySelector(".vvg-report-success-mark").classList.add("is-visible");
      reportModal.querySelector(".vvg-report-icon-wrap").classList.add("is-success");
    }

    function showRequestError(message) {
      stopProgress();
      progressTitle.textContent = "We couldn’t submit your request";
      progressDetail.textContent = message || "Please check your connection and try again. You won’t be sent to payment until the request is saved.";
      reportModal.querySelector(".vvg-report-modal-status").textContent = "No payment has been started.";
      reportModal.querySelector(".vvg-report-modal-status").classList.remove("is-success");
      reportModal.querySelector(".vvg-report-progress-label").textContent = "Request not submitted";
      reportModal.querySelector(".vvg-report-success-mark").classList.remove("is-visible");
      var closeButton = reportModal.querySelector(".vvg-report-retry");
      if (!closeButton) {
        closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "vvg-report-retry";
        closeButton.textContent = "Close and try again";
        closeButton.addEventListener("click", function () {
          reportModal.hidden = true;
          document.body.classList.remove("vvg-report-modal-open");
        });
        reportModal.querySelector(".vvg-report-dialog").appendChild(closeButton);
      }
      closeButton.hidden = false;
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (isSubmittingVehicleRequest || !form.reportValidity()) return;

      var customerEmailInput = document.getElementById("customer-email");
      var customerEmail = customerEmailInput ? customerEmailInput.value.trim().toLowerCase() : "";
      var websiteTrapInput = form.querySelector('[name="website"]');
      var websiteTrap = websiteTrapInput ? websiteTrapInput.value.trim() : "";
      var country = countrySelect ? countrySelect.value.trim() : "";
      var identifierInput = document.getElementById("vehicle-id");
      var identifierSelect = document.getElementById("lookup-kind");
      var vehicleTypeSelect = document.getElementById("vehicle-type");
      var vehicleIdentifier = identifierInput ? identifierInput.value.trim().toUpperCase() : "";
      var identifierType = identifierSelect ? identifierSelect.value : "unsure";
      var vehicleType = vehicleTypeSelect ? vehicleTypeSelect.value : "Car";

      if (!form.dataset.requestId) form.dataset.requestId = makeRequestId();
      var requestId = form.dataset.requestId;
      isSubmittingVehicleRequest = true;
      openReportModal(customerEmail, country, vehicleType, vehicleIdentifier);
      startProgress();
      if (checkoutButton) {
        checkoutButton.disabled = true;
        checkoutButton.setAttribute("aria-busy", "true");
        checkoutButton.textContent = "Preparing your request…";
      }

      try {
        var requestResponse = await fetchWithTimeout(checkoutEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            country: country,
            customerEmail: customerEmail,
            vehicleIdentifier: vehicleIdentifier,
            identifierType: identifierType,
            vehicleType: vehicleType,
            requestId: requestId,
            website: websiteTrap
          })
        }, 15000);
        var requestResult = await requestResponse.json().catch(function () { return null; });
        if (!requestResponse.ok || !requestResult || requestResult.success !== true ||
            typeof requestResult.requestReference !== "string" ||
            typeof requestResult.checkoutUrl !== "string") {
          throw new Error("request_save_failed");
        }

        var checkoutUrl = new URL(requestResult.checkoutUrl);
        if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "whop.com") {
          throw new Error("invalid_checkout_url");
        }

        var submittedAt = new Date().toISOString();
        var message = [
          "New Vero Vin Global vehicle report request",
          "",
          "Request reference: " + requestResult.requestReference,
          "Customer email: " + customerEmail,
          "Vehicle country / market: " + country,
          "Registration number / VIN: " + vehicleIdentifier,
          "Identifier type: " + identifierType,
          "Vehicle type: " + vehicleType,
          "Payment status: Pending",
          "Submitted (UTC): " + submittedAt,
          "Checkout URL: " + checkoutUrl.toString()
        ].join("\n");

        // Notifications are best-effort; they must never hold up checkout.
        fetchWithTimeout(web3FormsEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            access_key: web3FormsAccessKey,
            subject: "New Vero Vin Global Request — " + requestResult.requestReference,
            from_name: "Vero Vin Global Website",
            email: customerEmail,
            replyto: customerEmail,
            message: message,
            "Customer email": customerEmail,
            "Request reference": requestResult.requestReference,
            "Vehicle country / market": country,
            "Registration number / VIN": vehicleIdentifier,
            "Identifier type": identifierType,
            "Vehicle type": vehicleType,
            "Payment status": "Pending",
            "Submitted (UTC)": submittedAt,
            "Checkout URL": checkoutUrl.toString(),
            botcheck: false
          })
        }, 8000).then(function (emailResponse) {
          return emailResponse.json().then(function (emailResult) {
            if (!emailResponse.ok || !emailResult || emailResult.success !== true) {
              console.warn("Request saved; email notification did not complete.");
            }
          });
        }).catch(function () {
          console.warn("Request saved; email notification did not complete.");
        });

        var remainingDisplayTime = Math.max(0, 10000 - (Date.now() - progressStartedAt));
        if (remainingDisplayTime > 0) await new Promise(function (resolve) { window.setTimeout(resolve, remainingDisplayTime); });
        updateProgress(100);
        showRequestSuccess(requestResult.requestReference);
        if (checkoutButton) checkoutButton.textContent = "Request received ✓";
        window.setTimeout(function () {
          window.location.assign(checkoutUrl.toString());
        }, 2000);
      } catch (error) {
        console.error("Vehicle request submission could not be completed.");
        showRequestError("Please check your connection and try again. Your request must be saved before checkout can open.");
        isSubmittingVehicleRequest = false;
        if (checkoutButton) {
          checkoutButton.disabled = false;
          checkoutButton.removeAttribute("aria-busy");
          checkoutButton.innerHTML = checkoutButtonLabel;
        }
      }
    });
  }
  var marketSearch = document.querySelector("[data-country-search]");
  if (marketSearch) {
    marketSearch.addEventListener("input", function () {
      var query = marketSearch.value.trim().toLowerCase();
      document.querySelectorAll("[data-market-card]").forEach(function (card) {
        card.hidden = !(card.getAttribute("data-market-name") || "").toLowerCase().includes(query);
      });
    });
  }

  var contactForm = document.getElementById("contact-form");
  var contactStatus = document.getElementById("contact-form-status");
  if (contactForm && contactStatus) {
    var contactButton = contactForm.querySelector('button[type="submit"]');
    var contactButtonLabel = contactButton ? contactButton.innerHTML : "";
    var contactSending = false;
    var enquiryEndpoint = "https://zkptfqvvsbubabzxmemv.supabase.co/functions/v1/submit-business-enquiry";
    var enquiryWeb3Key = "41b3b862-155d-4be7-87a5-ec2e3acf5f34";

    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (contactSending || !contactForm.reportValidity()) return;

      var name = (document.getElementById("contact-name")?.value || "").trim();
      var email = (document.getElementById("contact-email")?.value || "").trim().toLowerCase();
      var topic = document.getElementById("contact-topic")?.value || "";
      var message = (document.getElementById("contact-message")?.value || "").trim();
      var trap = (contactForm.querySelector('[name="website"]')?.value || "").trim();

      contactSending = true;
      if (contactButton) {
        contactButton.disabled = true;
        contactButton.setAttribute("aria-busy", "true");
        contactButton.textContent = "Sending enquiry…";
      }
      contactStatus.hidden = false;
      contactStatus.classList.remove("is-error");
      contactStatus.textContent = "Sending your enquiry…";

      try {
        // First save the enquiry so it appears in the private owner workspace.
        var saveResponse = await fetchWithTimeout(enquiryEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ name: name, email: email, topic: topic, message: message, website: trap })
        }, 15000);
        var saveResult = await saveResponse.json().catch(function () { return null; });
        if (!saveResponse.ok || !saveResult || saveResult.success !== true ||
            typeof saveResult.requestReference !== "string") {
          throw new Error("Your enquiry could not be submitted. Please try again.");
        }

        // A trap hit is deliberately treated as accepted, without storing or emailing spam.
        var isTrapSubmission = saveResult.requestReference === "VVG-RECEIVED";
        if (!isTrapSubmission) {
          try {
            var notificationResponse = await fetchWithTimeout("https://api.web3forms.com/submit", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify({
                access_key: enquiryWeb3Key,
                subject: "Vero Vin Global Enquiry — " + saveResult.requestReference,
                from_name: "Vero Vin Global Website",
                name: name,
                email: email,
                replyto: email,
                topic: topic,
                message: message,
                "Enquiry reference": saveResult.requestReference,
                botcheck: false
              })
            }, 8000);
            var notificationResult = await notificationResponse.json().catch(function () { return null; });
            if (!notificationResponse.ok || !notificationResult || notificationResult.success !== true) {
              console.warn("Email notification was not completed; the saved enquiry remains in the owner workspace.");
            }
          } catch (notificationError) {
            console.warn("Email notification was not completed; the saved enquiry remains in the owner workspace.");
          }
        }

        contactStatus.textContent = isTrapSubmission
          ? "Thank you. Your enquiry has been received."
          : "Thank you. Your enquiry has been received. Reference: " + saveResult.requestReference;
        contactForm.reset();
        contactSending = false;
        if (contactButton) {
          contactButton.disabled = false;
          contactButton.removeAttribute("aria-busy");
          contactButton.textContent = "Send another enquiry →";
        }
      } catch (error) {
        contactStatus.classList.add("is-error");
        contactStatus.textContent = error.message || "We couldn't submit your enquiry just now. Please try again.";
        contactSending = false;
        if (contactButton) {
          contactButton.disabled = false;
          contactButton.removeAttribute("aria-busy");
          contactButton.innerHTML = contactButtonLabel;
        }
      }

      contactStatus.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "nearest"
      });
    });
  }

  // Hidden owner selector: 18 quick clicks on the Business partnerships card on the For Business page.
  (function installBusinessPartnershipTrigger() {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".contact-info-card"));
    var target = cards.find(function (card) {
      var heading = card.querySelector("h3");
      return heading && heading.textContent.trim().toLowerCase() === "business partnerships";
    });
    if (!target) return;

    var clickCount = 0;
    var lastClickAt = 0;
    var maxGapMs = 20000;
    target.addEventListener("click", function (event) {
      if (event.target && event.target.closest("a, button, input, select, textarea")) return;
      var now = Date.now();
      if (lastClickAt === 0 || now - lastClickAt > maxGapMs) clickCount = 0;
      lastClickAt = now;
      clickCount += 1;
      if (clickCount >= 18) {
        clickCount = 0;
        window.location.assign("panel-selector.html");
      }
    });
  })();
})();