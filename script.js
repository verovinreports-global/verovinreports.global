(function () {
  "use strict";

  function installNewYearRibbon() {
    if (!document.body || document.getElementById("vvg-new-year-ribbon")) return;

    var ribbon = document.createElement("div");
    ribbon.id = "vvg-new-year-ribbon";
    ribbon.className = "vvg-new-year-ribbon";
    ribbon.setAttribute("role", "region");
    ribbon.setAttribute("aria-label", "Happy New Year 2027 countdown");
    ribbon.innerHTML =
      '<div class="vvg-new-year-content">' +
        '<span class="vvg-ny-confetti vvg-ny-confetti-left" aria-hidden="true">🎊 ✨</span>' +
        '<strong class="vvg-ny-greeting">🎉 HAPPY NEW YEAR 2027 🎊</strong>' +
        '<span class="vvg-ny-divider" aria-hidden="true">✦</span>' +
        '<span class="vvg-ny-countdown-label" id="vvg-new-year-label">New Year 2027 arrives in</span>' +
        '<time class="vvg-ny-countdown" id="vvg-new-year-countdown" datetime="2027-01-01T00:00:00+05:00">Calculating…</time>' +
        '<span class="vvg-ny-timezone">Pakistan Time · PKT</span>' +
        '<span class="vvg-ny-confetti vvg-ny-confetti-right" aria-hidden="true">🎆 🎉</span>' +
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
    var newYearTimestamp = Date.parse("2027-01-01T00:00:00+05:00");
    var intervalId = null;

    function updateCountdown() {
      var remaining = newYearTimestamp - Date.now();
      if (remaining <= 0) {
        countdownLabel.textContent = "The New Year is here!";
        countdown.textContent = "Welcome to 2027! 🎆";
        greeting.textContent = "🎆 HAPPY NEW YEAR 2027! 🎉";
        if (intervalId !== null) window.clearInterval(intervalId);
        return;
      }

      var secondsTotal = Math.floor(remaining / 1000);
      var days = Math.floor(secondsTotal / 86400);
      var hours = Math.floor((secondsTotal % 86400) / 3600);
      var minutes = Math.floor((secondsTotal % 3600) / 60);
      var seconds = secondsTotal % 60;
      var parts = [];

      if (days > 0) parts.push(days + (days === 1 ? " day" : " days"));
      if (days > 0 || hours > 0) parts.push(hours + (hours === 1 ? " hour" : " hours"));
      parts.push(minutes + (minutes === 1 ? " minute" : " minutes"));
      parts.push(seconds + (seconds === 1 ? " second" : " seconds"));
      countdown.textContent = parts.join(" · ");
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

  var navToggle = document.querySelector(".nav-toggle");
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

    function setVehicleStatus(message, kind) {
      status.textContent = message;
      status.hidden = false;
      status.classList.toggle("is-error", kind === "error");
      status.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "nearest"
      });
    }

    function makeRequestId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0;
        return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
      });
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
      if (checkoutButton) {
        checkoutButton.disabled = true;
        checkoutButton.setAttribute("aria-busy", "true");
        checkoutButton.textContent = "Submitting your request…";
      }
      setVehicleStatus("Submitting your vehicle details securely…");

      try {
        // Save the request first, so the business has a record before checkout.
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

        // The request is already saved. Email is best-effort so a delayed notifier cannot trap the customer on this page.
        try {
          var emailResponse = await fetchWithTimeout(web3FormsEndpoint, {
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
          }, 8000);
          var emailResult = await emailResponse.json().catch(function () { return null; });
          if (!emailResponse.ok || !emailResult || emailResult.success !== true) {
            console.warn("Vehicle request saved, but its email notification did not complete.");
          }
        } catch (notificationError) {
          console.warn("Vehicle request saved, but its email notification did not complete.");
        }

        setVehicleStatus("Your request has been received. Opening secure checkout…");
        if (checkoutButton) checkoutButton.textContent = "Request received ✓";
        window.setTimeout(function () {
          window.location.assign(checkoutUrl.toString());
        }, 900);
      } catch (error) {
        console.error("Vehicle request submission could not be completed.");
        setVehicleStatus("We couldn't complete your request. Please check your connection and try again. You won't be redirected to payment until your request is submitted successfully.", "error");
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
        if (contactButton) contactButton.textContent = "Enquiry received ✓";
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