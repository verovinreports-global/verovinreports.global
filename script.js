(function () {
  "use strict";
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
        var requestResponse = await fetch(checkoutEndpoint, {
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
        });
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

        // Web3Forms accepts JSON and custom fields; do not redirect until it confirms success.
        var emailResponse = await fetch(web3FormsEndpoint, {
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
        });
        var emailResult = await emailResponse.json().catch(function () { return null; });
        if (!emailResponse.ok || !emailResult || emailResult.success !== true) {
          throw new Error("notification_failed");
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
        var saveResponse = await fetch(enquiryEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ name: name, email: email, topic: topic, message: message, website: trap })
        });
        var saveResult = await saveResponse.json().catch(function () { return null; });
        if (!saveResponse.ok || !saveResult || saveResult.success !== true ||
            typeof saveResult.requestReference !== "string") {
          throw new Error("Your enquiry could not be submitted. Please try again.");
        }

        // A trap hit is deliberately treated as accepted, without storing or emailing spam.
        var isTrapSubmission = saveResult.requestReference === "VVG-RECEIVED";
        if (!isTrapSubmission) {
          try {
            var notificationResponse = await fetch("https://api.web3forms.com/submit", {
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
            });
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

  // The owner selector opens after 18 logo clicks. The panel itself still requires owner sign-in.
  (function installOwnerLogoTrigger() {
    var brandLinks = document.querySelectorAll(".site-header .brand");
    var storageKey = "vvg_owner_selector_clicks_v2";
    var maxGapMs = 180000;

    function readCounter() {
      try {
        var raw = localStorage.getItem(storageKey);
        var record = raw ? JSON.parse(raw) : null;
        if (!record || typeof record.count !== "number" || typeof record.startedAt !== "number") {
          return { count: 0, startedAt: Date.now() };
        }
        if (Date.now() - record.startedAt > maxGapMs) return { count: 0, startedAt: Date.now() };
        return record;
      } catch (error) {
        return { count: 0, startedAt: Date.now() };
      }
    }

    function saveCounter(record) {
      try { localStorage.setItem(storageKey, JSON.stringify(record)); } catch (error) {}
    }

    function clearCounter() {
      try { localStorage.removeItem(storageKey); } catch (error) {}
    }

    function openSelector() {
      if (document.querySelector(".vvg-owner-selector-backdrop")) return;
      var backdrop = document.createElement("div");
      backdrop.className = "vvg-owner-selector-backdrop";
      backdrop.setAttribute("role", "presentation");

      var dialog = document.createElement("section");
      dialog.className = "vvg-owner-selector-card";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-labelledby", "vvg-owner-selector-title");

      var close = document.createElement("button");
      close.className = "vvg-owner-selector-close";
      close.type = "button";
      close.setAttribute("aria-label", "Close panel selector");
      close.textContent = "×";

      var mark = document.createElement("div");
      mark.className = "vvg-owner-selector-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = "VV";

      var eyebrow = document.createElement("span");
      eyebrow.className = "section-kicker";
      eyebrow.textContent = "VERO VIN GLOBAL · PRIVATE WORKSPACE";

      var heading = document.createElement("h2");
      heading.id = "vvg-owner-selector-title";
      heading.textContent = "Choose your workspace";

      var description = document.createElement("p");
      description.textContent = "A private space to manage incoming vehicle requests and business enquiries.";

      var actions = document.createElement("div");
      actions.className = "vvg-owner-selector-actions";

      var open = document.createElement("a");
      open.className = "vvg-owner-workspace-link";
      open.href = "ownership-controls.html";

      var workspaceIcon = document.createElement("span");
      workspaceIcon.className = "vvg-owner-workspace-icon";
      workspaceIcon.setAttribute("aria-hidden", "true");
      workspaceIcon.textContent = "▦";

      var workspaceCopy = document.createElement("span");
      workspaceCopy.className = "vvg-owner-workspace-copy";
      var workspaceTitle = document.createElement("strong");
      workspaceTitle.textContent = "Ownership Controls";
      var workspaceSubtitle = document.createElement("small");
      workspaceSubtitle.textContent = "Entries, enquiries and request statuses";
      workspaceCopy.appendChild(workspaceTitle);
      workspaceCopy.appendChild(workspaceSubtitle);

      var workspaceArrow = document.createElement("span");
      workspaceArrow.className = "vvg-owner-workspace-arrow";
      workspaceArrow.setAttribute("aria-hidden", "true");
      workspaceArrow.textContent = "↗";

      open.appendChild(workspaceIcon);
      open.appendChild(workspaceCopy);
      open.appendChild(workspaceArrow);

      var cancel = document.createElement("button");
      cancel.className = "vvg-owner-selector-cancel";
      cancel.type = "button";
      cancel.textContent = "Maybe later";

      function closeDialog() {
        document.removeEventListener("keydown", onKeyDown);
        backdrop.remove();
      }
      function onKeyDown(event) {
        if (event.key === "Escape") closeDialog();
      }

      close.addEventListener("click", closeDialog);
      cancel.addEventListener("click", closeDialog);
      backdrop.addEventListener("click", function (event) {
        if (event.target === backdrop) closeDialog();
      });
      document.addEventListener("keydown", onKeyDown);

      actions.appendChild(open);
      actions.appendChild(cancel);

      var secureFoot = document.createElement("div");
      secureFoot.className = "vvg-owner-selector-foot";
      var secureFootIcon = document.createElement("span");
      secureFootIcon.setAttribute("aria-hidden", "true");
      secureFootIcon.textContent = "◆";
      var secureFootText = document.createElement("span");
      secureFootText.textContent = "Owner sign-in required · Private workspace";
      secureFoot.appendChild(secureFootIcon);
      secureFoot.appendChild(secureFootText);

      dialog.appendChild(close);
      dialog.appendChild(mark);
      dialog.appendChild(eyebrow);
      dialog.appendChild(heading);
      dialog.appendChild(description);
      dialog.appendChild(actions);
      dialog.appendChild(secureFoot);
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      close.focus();
    }

    brandLinks.forEach(function (brand) {
      brand.addEventListener("click", function (event) {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

        var counter = readCounter();
        counter.count += 1;
        saveCounter(counter);

        var isHome = location.pathname.endsWith("/index.html") || location.pathname.endsWith("/");
        if (counter.count >= 18) {
          event.preventDefault();
          clearCounter();
          openSelector();
          return;
        }

        // Preserve the logo's normal home navigation from inner pages.
        // Once on the home page, prevent navigation so every click counts reliably.
        if (isHome) event.preventDefault();
      });
    });
  })();
})();