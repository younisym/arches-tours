// =========================================================
// Arches Tours — Main script
// Handles: i18n / language switch, navbar, mobile menu,
// reveal animations, reviews carousel, dynamic rendering
// =========================================================

const LANG_KEY = "arches-lang";
function getLang() {
  const stored = (typeof localStorage !== "undefined") ? localStorage.getItem(LANG_KEY) : null;
  if (stored === "en" || stored === "ar") return stored;
  return "en";
}
function setLang(lang) {
  if (typeof localStorage !== "undefined") localStorage.setItem(LANG_KEY, lang);
  applyLang(lang);
}
function t() {
  return I18N[getLang()];
}

// =========================================================
// Apply language (dir, html lang, all data-i18n elements)
// =========================================================
function applyLang(lang) {
  const dict = I18N[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = dict.dir;
  document.body.dir = dict.dir;

  // text nodes via data-i18n="path.to.key"
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const path = el.getAttribute("data-i18n");
    const value = path.split(".").reduce((o, k) => (o && o[k] !== undefined) ? o[k] : null, dict);
    if (value !== null && typeof value === "string") {
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") el.placeholder = value;
      else el.textContent = value;
    }
  });

  // placeholders via data-i18n-placeholder
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const path = el.getAttribute("data-i18n-placeholder");
    const value = path.split(".").reduce((o, k) => (o && o[k] !== undefined) ? o[k] : null, dict);
    if (typeof value === "string") el.placeholder = value;
  });

  // re-render dynamic sections that depend on translations
  if (typeof renderDestinationsGrid === "function") renderDestinationsGrid();
  if (typeof renderServices === "function") renderServices();
  if (typeof renderReviews === "function") renderReviews();
  if (typeof renderWhy === "function") renderWhy();
  if (typeof renderTrust === "function") renderTrust();
  if (typeof renderDestDetail === "function") renderDestDetail();
  if (typeof renderBookingDestSelect === "function") renderBookingDestSelect();
  if (typeof updateBookingSummary === "function") updateBookingSummary();
  if (typeof renderRelated === "function") renderRelated();
}

// =========================================================
// Common widgets: navbar, mobile menu, WhatsApp float
// =========================================================
function mountCommon() {
  // Navbar scroll state.
  // On pages without a hero (booking, destinations), the navbar must ALWAYS
  // stay in the .scrolled state — otherwise cream-on-cream text becomes invisible.
  const nav = document.querySelector(".navbar");
  if (nav) {
    const hasHero = !!document.querySelector(".hero, .dest-hero");
    if (!hasHero) {
      nav.classList.add("scrolled");
    } else {
      const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
  }

  // Mobile drawer (premium side panel) + legacy fallback to old .mobile-menu
  const toggle = document.querySelector(".menu-toggle");
  const drawer = document.querySelector(".mobile-drawer, .mobile-menu");
  const closeBtn = document.querySelector(".drawer-close");
  const backdrop = document.querySelector(".drawer-backdrop");

  const closeDrawer = () => {
    if (!drawer) return;
    if (toggle) toggle.classList.remove("open");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  const openDrawer = () => {
    if (!drawer) return;
    if (toggle) toggle.classList.add("open");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  if (toggle && drawer) {
    toggle.addEventListener("click", () => {
      drawer.classList.contains("open") ? closeDrawer() : openDrawer();
    });
  }
  if (closeBtn)  closeBtn.addEventListener("click", closeDrawer);
  if (backdrop)  backdrop.addEventListener("click", closeDrawer);
  if (drawer) {
    // Close when clicking nav links (but NOT when clicking the lang toggle)
    drawer.querySelectorAll(".drawer-nav a, .drawer-contact a").forEach(a => {
      a.addEventListener("click", closeDrawer);
    });
  }
  // ESC to close
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer && drawer.classList.contains("open")) closeDrawer();
  });

  // Language toggle
  document.querySelectorAll(".lang-btn").forEach(b => {
    b.addEventListener("click", () => setLang(getLang() === "en" ? "ar" : "en"));
  });

  // WhatsApp float href
  document.querySelectorAll(".wa-float, .js-whatsapp").forEach(a => {
    a.href = WHATSAPP_URL;
    a.target = "_blank";
    a.rel = "noopener";
  });
}

// =========================================================
// Reveal-on-scroll animations (defensive)
// Content is VISIBLE by default in CSS. This function adds
// .anim-init only to elements that are currently below the
// fold, so they get a subtle entrance animation as they
// scroll into view. A 2.5s safety-net timeout force-shows
// anything still hidden in case IntersectionObserver misfires.
// =========================================================
function mountReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) return; // CSS default already visible

  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  const animatable = [];
  els.forEach(el => {
    const rect = el.getBoundingClientRect();
    // Only elements that start below the visible fold get the animation
    if (rect.top > viewportH * 0.85) {
      el.classList.add("anim-init");
      animatable.push(el);
    }
  });
  if (!animatable.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("show");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.05, rootMargin: "0px 0px 100px 0px" });
  animatable.forEach(el => io.observe(el));

  // Safety net: any element still in anim-init without .show after 2.5s
  // gets revealed (covers cases where IO fails or the user scrolls past
  // very quickly before the observer attaches).
  setTimeout(() => {
    document.querySelectorAll(".reveal.anim-init:not(.show)").forEach(el => {
      el.classList.add("show");
    });
  }, 2500);
}

// =========================================================
// Home page renderers
// =========================================================
function renderTrust() {
  const wrap = document.getElementById("trust-track");
  if (!wrap) return;
  wrap.innerHTML = t().trust.map(item => `<span>${item}</span>`).join("");
}

function renderDestinationsGrid() {
  const grid = document.getElementById("destinations-grid");
  if (!grid) return;
  const lang = getLang();
  const dict = t().destinations;
  grid.innerHTML = DEST_ORDER.map(slug => {
    const d = DESTINATIONS[slug];
    const tag = d.tag[lang];
    const name = d.shortName[lang];
    return `
      <a class="dest-card reveal" href="destinations/${slug}.html">
        <img src="${DESTINATION_IMAGES[slug]}" alt="${name}" loading="lazy"
             onerror="this.style.display='none'; this.parentElement.classList.add('img-fallback');" />
        <span class="dest-tag">${tag}</span>
        <div class="dest-overlay">
          <h3 class="dest-name">${name}</h3>
          <p class="dest-price">${dict.from} $${d.fromPrice} <span style="opacity:.7">· ${dict.perPerson}</span></p>
          <span class="dest-link">${dict.viewDetails} →</span>
        </div>
      </a>`;
  }).join("");
}

function renderServices() {
  const grid = document.getElementById("services-grid");
  if (!grid) return;
  grid.innerHTML = t().services.items.map(s => `
    <div class="service-card reveal">
      <div class="service-icon">${s.icon}</div>
      <h3 class="service-title">${s.title}</h3>
      <p class="service-desc">${s.desc}</p>
    </div>`).join("");
}

function renderWhy() {
  const list = document.getElementById("why-items");
  if (!list) return;
  list.innerHTML = t().why.items.map(w => `
    <div class="why-item reveal">
      <div class="why-num">${w.num}</div>
      <div>
        <h3 class="why-title">${w.title}</h3>
        <p class="why-desc">${w.desc}</p>
      </div>
    </div>`).join("");
}

// Reviews carousel
let reviewIndex = 0;
let reviewTimer = null;
function renderReviews() {
  const track = document.getElementById("reviews-track");
  const dots = document.getElementById("review-dots");
  if (!track || !dots) return;
  const lang = getLang();
  const items = t().reviews.items;
  const verified = t().reviews.verified;
  track.innerHTML = items.map((r, i) => `
    <div class="review-slide ${i === reviewIndex ? 'active' : ''}" data-idx="${i}">
      <div class="review-stars">★ ★ ★ ★ ★</div>
      <p class="review-quote">"${r.text}"</p>
      <div class="review-author">${r.name}</div>
      <div class="review-location">${r.location}</div>
      <span class="review-verified">${verified}</span>
    </div>`).join("");
  dots.innerHTML = items.map((_, i) => `<button aria-label="Review ${i+1}" class="${i === reviewIndex ? 'active' : ''}" data-idx="${i}"></button>`).join("");
  dots.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      reviewIndex = +b.dataset.idx;
      updateReviewActive();
      restartReviewTimer();
    });
  });
  restartReviewTimer();
}
function updateReviewActive() {
  document.querySelectorAll("#reviews-track .review-slide").forEach((s, i) => {
    s.classList.toggle("active", i === reviewIndex);
  });
  document.querySelectorAll("#review-dots button").forEach((d, i) => {
    d.classList.toggle("active", i === reviewIndex);
  });
}
function restartReviewTimer() {
  if (reviewTimer) clearInterval(reviewTimer);
  reviewTimer = setInterval(() => {
    const total = t().reviews.items.length;
    reviewIndex = (reviewIndex + 1) % total;
    updateReviewActive();
  }, 6000);
}

// =========================================================
// Destination detail page renderer
// =========================================================
function renderDestDetail() {
  const root = document.getElementById("dest-detail");
  if (!root) return;
  const slug = root.dataset.slug;
  const d = DESTINATIONS[slug];
  if (!d) return;
  const lang = getLang();
  const dp = t().destPage;
  const dest = t().destinations;

  document.title = `${d.shortName[lang]} — Arches Tours`;

  // Hero
  const heroBg = root.querySelector(".dest-hero-bg");
  if (heroBg) heroBg.style.backgroundImage = `url(${d.hero})`;
  root.querySelector(".dest-crumbs").innerHTML = `
    <a href="../index.html">${dp.crumbHome}</a>
    <span>›</span>
    <a href="../index.html#destinations">${dp.crumbDest}</a>
    <span>›</span>
    <span>${d.shortName[lang]}</span>`;
  root.querySelector(".dest-hero h1").textContent = d.name[lang];
  root.querySelector(".dest-hero .lede").textContent = d.summary[lang];
  const ledeText = root.querySelector(".lede-text");
  if (ledeText) ledeText.textContent = d.summary[lang];
  root.querySelector(".dest-meta").innerHTML = `
    <span>📅 <strong>${dp.duration}:</strong> ${d.duration[lang]}</span>
    <span>☀ <strong>${dp.bestTime}:</strong> ${d.bestTime[lang]}</span>
    <span>👥 <strong>${dp.groupSize}:</strong> ${d.groupSize[lang]}</span>`;

  // Section headings
  root.querySelectorAll("[data-section]").forEach(s => {
    const key = s.dataset.section;
    if (dp[key]) s.textContent = dp[key];
  });

  // Highlights
  const hwrap = root.querySelector("#dest-highlights");
  if (hwrap) {
    hwrap.innerHTML = d.highlights[lang].map(h => `
      <div class="dest-highlight">
        <span class="check">✦</span>
        <div><strong>${h.t}</strong><span>${h.d}</span></div>
      </div>`).join("");
  }

  // Itinerary
  const iwrap = root.querySelector("#dest-itinerary");
  if (iwrap) {
    iwrap.innerHTML = d.itinerary[lang].map(it => {
      const [labelPart, numPart] = (() => {
        // "Day 01" -> show "Day" small + "01" big; "اليوم ١" -> show first word small + rest big
        const m = it.day.match(/^(\S+)\s+(.+)$/);
        return m ? [m[1], m[2]] : ["", it.day];
      })();
      return `
      <li>
        <div class="day">${labelPart}<strong>${numPart}</strong></div>
        <div class="step"><strong>${it.title}</strong><p>${it.desc}</p></div>
      </li>`;
    }).join("");
  }

  // Pricing
  const pwrap = root.querySelector("#dest-pricing");
  if (pwrap) {
    pwrap.innerHTML = d.pricing.map(p => `
      <div class="price-card ${p.featured ? 'featured' : ''}">
        <div class="price-tier">${p.tier[lang]}</div>
        <div class="price-amount">$${p.price}<small>${dest.from.replace(/^./, c => c)} · ${dest.perPerson}</small></div>
        <p class="muted" style="font-size:.85rem;margin:.6rem 0">${p.hotel[lang]}</p>
        <ul class="price-includes">${p.includes[lang].map(x => `<li>${x}</li>`).join("")}</ul>
        <a class="btn btn-navy" href="../booking.html?dest=${d.slug}&tier=${encodeURIComponent(p.tier.en)}">${dp.bookThis}</a>
      </div>`).join("");
  }

  // Gallery
  const gwrap = root.querySelector("#dest-gallery");
  if (gwrap) {
    gwrap.innerHTML = d.gallery.map(src => `<img src="${src}" alt="${d.shortName[lang]}" loading="lazy"
        onerror="this.style.background='linear-gradient(135deg,var(--gold-pale),var(--cream-dark))';this.removeAttribute('src');">`).join("");
  }

  // Sidebar
  const sidebar = root.querySelector("#dest-sidebar");
  if (sidebar) {
    sidebar.innerHTML = `
      <h3>${d.shortName[lang]}</h3>
      <p class="price">${dp.from} <strong>$${d.fromPrice}</strong></p>
      <p class="price-note">${dp.perPerson}</p>
      <ul>
        <li><span>${dp.duration}</span><span>${d.duration[lang]}</span></li>
        <li><span>${dp.bestTime}</span><span>${d.bestTime[lang]}</span></li>
        <li><span>${dp.groupSize}</span><span>${d.groupSize[lang]}</span></li>
      </ul>
      <a class="btn btn-gold" href="../booking.html?dest=${d.slug}">${dp.bookThis}</a>
      <a class="btn btn-whatsapp" target="_blank" rel="noopener"
         href="${buildWhatsAppUrl(`Hi Arches Tours, I'm interested in your ${d.shortName.en} package (from $${d.fromPrice}/pp). Could you share more details?`)}">
        ${dp.whatsappQuick}
      </a>`;
  }
}

function renderRelated() {
  const wrap = document.getElementById("related-grid");
  if (!wrap) return;
  const root = document.getElementById("dest-detail");
  const currentSlug = root && root.dataset.slug;
  const lang = getLang();
  const dest = t().destinations;
  const related = DEST_ORDER.filter(s => s !== currentSlug).slice(0, 3);
  wrap.innerHTML = related.map(slug => {
    const d = DESTINATIONS[slug];
    return `
      <a class="dest-card" href="${slug}.html">
        <img src="${DESTINATION_IMAGES[slug]}" alt="${d.shortName[lang]}" loading="lazy"
             onerror="this.style.display='none'; this.parentElement.classList.add('img-fallback');" />
        <span class="dest-tag">${d.tag[lang]}</span>
        <div class="dest-overlay">
          <h3 class="dest-name">${d.shortName[lang]}</h3>
          <p class="dest-price">${dest.from} $${d.fromPrice}</p>
          <span class="dest-link">${dest.viewDetails} →</span>
        </div>
      </a>`;
  }).join("");
}

// =========================================================
// Booking page — form handling, summary, submit
// =========================================================
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function renderBookingDestSelect() {
  const sel = document.getElementById("booking-dest");
  if (!sel) return;
  const lang = getLang();
  const dict = t().booking;
  const preDest = getQueryParam("dest");
  sel.innerHTML = `<option value="">${dict.destChoose}</option>` +
    DEST_ORDER.map(s => `<option value="${s}" ${s === preDest ? 'selected' : ''}>${DESTINATIONS[s].shortName[lang]}</option>`).join("");
}

function buildAgeFields() {
  const wrap = document.getElementById("ages-grid");
  if (!wrap) return;
  const adults = +document.getElementById("adults").value || 0;
  const children = +document.getElementById("children").value || 0;
  const infants = +document.getElementById("infants").value || 0;
  const dict = t().booking;
  const cells = [];
  for (let i = 0; i < adults; i++) {
    cells.push(`<div class="age-cell"><label>${dict.ageAdult} ${i+1}</label><input type="number" min="12" max="99" placeholder="30" data-cat="adult" data-i="${i}"></div>`);
  }
  for (let i = 0; i < children; i++) {
    cells.push(`<div class="age-cell"><label>${dict.ageChild} ${i+1}</label><input type="number" min="2" max="11" placeholder="8" data-cat="child" data-i="${i}"></div>`);
  }
  for (let i = 0; i < infants; i++) {
    cells.push(`<div class="age-cell"><label>${dict.ageInfant} ${i+1}</label><input type="number" min="0" max="1" placeholder="1" data-cat="infant" data-i="${i}"></div>`);
  }
  wrap.innerHTML = cells.join("") || `<p class="muted" style="font-size:.88rem;grid-column:1/-1">—</p>`;
  wrap.querySelectorAll("input").forEach(inp => inp.addEventListener("input", updateBookingSummary));
}

function getFormState() {
  const fmt = (id) => document.getElementById(id);
  const destSlug = fmt("booking-dest").value;
  const adults = +fmt("adults").value || 0;
  const children = +fmt("children").value || 0;
  const infants = +fmt("infants").value || 0;
  const depart = fmt("depart").value;
  const ret = fmt("return").value;
  const hotel = (document.querySelector('input[name="hotel"]:checked') || {}).value || "";
  const style = (document.querySelector('input[name="style"]:checked') || {}).value || "";
  return {
    destSlug,
    adults, children, infants,
    depart, ret,
    hotel, style,
    requests: fmt("requests").value,
    name: fmt("name").value,
    email: fmt("email").value,
    phone: fmt("phone").value,
    country: fmt("country").value,
  };
}

function nightsBetween(a, b) {
  if (!a || !b) return 0;
  const da = new Date(a), db = new Date(b);
  return Math.max(0, Math.round((db - da) / (1000 * 60 * 60 * 24)));
}

function tierMultiplier(style, hotel) {
  let m = 1;
  if (hotel === "3star") m *= 0.85;
  else if (hotel === "4star") m *= 1.0;
  else if (hotel === "5star") m *= 1.4;
  else if (hotel === "luxury") m *= 2.0;
  if (style === "premium") m *= 1.15;
  else if (style === "luxury") m *= 1.5;
  else if (style === "honeymoon") m *= 1.25;
  return m;
}

function estimateTotal(s) {
  if (!s.destSlug) return 0;
  const base = DESTINATIONS[s.destSlug].fromPrice;
  const pax = s.adults + s.children * 0.7 + s.infants * 0.1;
  const mult = tierMultiplier(s.style, s.hotel);
  return Math.round(base * pax * mult);
}

function updateBookingSummary() {
  const s = getFormState();
  const dict = t().booking;
  const lang = getLang();
  const list = document.getElementById("summary-list");
  if (!list) return;

  const destName = s.destSlug ? DESTINATIONS[s.destSlug].shortName[lang] : dict.notSelected;
  const dates = (s.depart && s.ret)
    ? `${s.depart} → ${s.ret}` : (s.depart || dict.notSelected);
  const nights = nightsBetween(s.depart, s.ret);
  // Language-aware pluralisation — uses dedicated plural keys (ageAdults, ageChildren, ageInfants)
  const travelersParts = [];
  if (s.adults)   travelersParts.push(`${s.adults} ${s.adults   > 1 ? dict.ageAdults  : dict.ageAdult}`);
  if (s.children) travelersParts.push(`${s.children} ${s.children > 1 ? dict.ageChildren : dict.ageChild}`);
  if (s.infants)  travelersParts.push(`${s.infants} ${s.infants  > 1 ? dict.ageInfants : dict.ageInfant}`);
  const travelers = travelersParts.join(lang === "ar" ? "، " : ", ") || dict.notSelected;
  const hotelMap = { "3star": dict.hotelStar3, "4star": dict.hotelStar4, "5star": dict.hotelStar5, "luxury": dict.hotelLuxury };
  const styleMap = { "standard": dict.tripStyleStandard, "premium": dict.tripStylePremium, "luxury": dict.tripStyleLuxury, "honeymoon": dict.tripStyleHoneymoon };

  list.innerHTML = `
    <li><span>${dict.summaryDest}</span><span>${destName}</span></li>
    <li><span>${dict.summaryDates}</span><span>${dates}</span></li>
    <li><span>${dict.summaryNights}</span><span>${nights || "—"}</span></li>
    <li><span>${dict.summaryTravelers}</span><span>${travelers}</span></li>
    <li><span>${dict.summaryHotel}</span><span>${hotelMap[s.hotel] || dict.notSelected}</span></li>
    <li><span>${dict.summaryStyle}</span><span>${styleMap[s.style] || dict.notSelected}</span></li>`;
  const total = estimateTotal(s);
  document.getElementById("summary-total").innerHTML = total
    ? `<span>${dict.summaryEstimate}</span><strong>$${total.toLocaleString()}</strong>`
    : `<span>${dict.summaryEstimate}</span><strong>—</strong>`;
}

function collectAges() {
  const ages = { adult: [], child: [], infant: [] };
  document.querySelectorAll("#ages-grid input").forEach(inp => {
    const cat = inp.dataset.cat;
    const v = inp.value;
    if (v !== "") ages[cat].push(v);
  });
  return ages;
}

function buildBookingMessage() {
  const s = getFormState();
  const ages = collectAges();
  const lang = getLang();
  const dict = t().booking;
  const destName = s.destSlug ? DESTINATIONS[s.destSlug].shortName[lang] : "—";
  const total = estimateTotal(s);
  const hotelMap = { "3star": "3★", "4star": "4★", "5star": "5★", "luxury": "Luxury" };
  const styleMap = { "standard": "Standard", "premium": "Premium", "luxury": "Luxury", "honeymoon": "Honeymoon" };

  let msg = `🌟 NEW BOOKING INQUIRY — ARCHES TOURS\n\n`;
  msg += `— Destination: ${destName}${s.destSlug ? ` (${DESTINATIONS[s.destSlug].shortName.en})` : ''}\n`;
  msg += `— Depart: ${s.depart || '—'}\n`;
  msg += `— Return: ${s.ret || '—'}\n`;
  msg += `— Nights: ${nightsBetween(s.depart, s.ret) || '—'}\n\n`;

  msg += `TRAVELERS\n`;
  msg += `— Adults (12+): ${s.adults}${ages.adult.length ? ' (ages: ' + ages.adult.join(', ') + ')' : ''}\n`;
  msg += `— Children (2-11): ${s.children}${ages.child.length ? ' (ages: ' + ages.child.join(', ') + ')' : ''}\n`;
  msg += `— Infants (<2): ${s.infants}${ages.infant.length ? ' (ages: ' + ages.infant.join(', ') + ')' : ''}\n\n`;

  msg += `PREFERENCES\n`;
  msg += `— Hotel: ${hotelMap[s.hotel] || '—'}\n`;
  msg += `— Trip style: ${styleMap[s.style] || '—'}\n`;
  if (s.requests) msg += `— Special requests: ${s.requests}\n`;
  msg += `\nCONTACT\n`;
  msg += `— Name: ${s.name}\n`;
  msg += `— Email: ${s.email}\n`;
  msg += `— Phone: ${s.phone || '—'}\n`;
  msg += `— Country: ${s.country || '—'}\n\n`;
  msg += `— Estimated total: $${total.toLocaleString()} USD (indicative)\n\n`;
  msg += `Please confirm availability and send a tailored itinerary. Thank you!`;
  return msg;
}

function showToast(message) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3500);
}

function validateBooking() {
  const s = getFormState();
  const dict = t().booking;
  if (!s.name || !s.email || !s.depart || !s.destSlug) {
    showToast(dict.validateFill);
    return false;
  }
  if (s.ret && s.depart && new Date(s.ret) <= new Date(s.depart)) {
    showToast(dict.validateDates);
    return false;
  }
  if (s.adults === 0) {
    showToast(dict.validateTravelers);
    return false;
  }
  return true;
}

function submitWhatsApp(e) {
  e.preventDefault();
  if (!validateBooking()) return;
  const msg = buildBookingMessage();
  showToast(t().booking.toastSuccess);
  setTimeout(() => {
    window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
  }, 300);
}

function submitEmail(e) {
  e.preventDefault();
  if (!validateBooking()) return;
  const msg = buildBookingMessage();
  const subject = `New Booking Inquiry — Arches Tours`;
  showToast(t().booking.toastEmail);
  setTimeout(() => {
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
  }, 300);
}

function mountBookingForm() {
  const form = document.getElementById("booking-form");
  if (!form) return;
  renderBookingDestSelect();
  buildAgeFields();
  updateBookingSummary();
  // Listeners
  ["booking-dest", "depart", "return", "name", "email", "phone", "country", "requests"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", updateBookingSummary);
  });
  ["adults", "children", "infants"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => { buildAgeFields(); updateBookingSummary(); });
  });
  document.querySelectorAll('input[name="hotel"], input[name="style"]').forEach(r => {
    r.addEventListener("change", updateBookingSummary);
  });
  document.getElementById("btn-whatsapp-submit").addEventListener("click", submitWhatsApp);
  document.getElementById("btn-email-submit").addEventListener("click", submitEmail);
  form.addEventListener("submit", submitWhatsApp);

  // Min date = today
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("depart").min = today;
  document.getElementById("return").min = today;
  document.getElementById("depart").addEventListener("change", (e) => {
    document.getElementById("return").min = e.target.value;
  });
}

// =========================================================
// Hero / about / cta images injected from data
// =========================================================
function mountHeroImage() {
  const hero = document.querySelector(".hero-bg");
  if (hero) hero.style.backgroundImage = `url(${HERO_IMAGE})`;
  const about = document.getElementById("about-image");
  if (about) about.src = PROMISE_IMAGE;
  const why = document.getElementById("why-image");
  if (why) why.src = WHY_IMAGE;
  const cta = document.querySelector(".cta-bg");
  if (cta) cta.style.backgroundImage = `url(${CTA_IMAGE})`;
}

// =========================================================
// Init
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  mountCommon();
  mountHeroImage();
  // Home renderers
  renderTrust();
  renderDestinationsGrid();
  renderServices();
  renderReviews();
  renderWhy();
  // Destination detail
  renderDestDetail();
  renderRelated();
  // Booking
  mountBookingForm();
  // Animations
  applyLang(getLang());
  mountReveal();
});
