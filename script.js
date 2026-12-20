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
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      status.hidden = false;
      status.textContent = "Your details are complete in this form. A vehicle-search request has not been sent from this page. Report availability, record coverage and final price should be confirmed before an order is placed.";
      status.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "nearest"
      });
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
    contactForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      contactStatus.hidden = false;
      contactStatus.textContent = "Your enquiry has not been sent from this page. Please use the verified customer-support contact channel for order-specific questions.";
      contactStatus.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
})();