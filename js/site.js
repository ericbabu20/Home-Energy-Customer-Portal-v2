// Home Energy public website: header menus, banners, prototype settings, quote form and the Warm Home Discount journey.
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const root = document.documentElement;
  const page = document.body.dataset.page || "";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const KEYS = {
    banner: "he-site-banner",
    cookies: "he-site-cookies",
    whd: "he-site-whd",
    quote: "he-site-quote",
    whdResult: "he-site-whd-result",
    whdApp: "he-site-whd-app",
  };

  const PROTO = {
    whd: { area: "sessionStorage", key: KEYS.whd, fallback: "on" },
    quote: { area: "sessionStorage", key: KEYS.quote, fallback: "maint" },
    whdResult: { area: "sessionStorage", key: KEYS.whdResult, fallback: "ok" },
  };

  const store = {
    get(area, key) {
      try {
        return window[area].getItem(key);
      } catch (_) {
        return null;
      }
    },
    set(area, key, value) {
      try {
        window[area].setItem(key, value);
      } catch (_) {}
    },
    remove(area, key) {
      try {
        window[area].removeItem(key);
      } catch (_) {}
    },
  };

  const protoValue = (name) => store.get(PROTO[name].area, PROTO[name].key) || PROTO[name].fallback;

  function readApp() {
    try {
      return JSON.parse(store.get("sessionStorage", KEYS.whdApp)) || {};
    } catch (_) {
      return {};
    }
  }

  function saveApp(patch) {
    store.set("sessionStorage", KEYS.whdApp, JSON.stringify({ ...readApp(), ...patch }));
  }

  /* ---------- Toast ---------- */

  let toastTimer;
  function toast(message) {
    const el = $("[data-toast]");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------- Appearance ---------- */

  function syncThemeControls() {
    const pref = window.HETheme.get();
    $$("[data-theme-control] [data-theme-value]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.themeValue === pref));
    });
  }

  function initTheme() {
    $$("[data-theme-control]").forEach((group) => {
      group.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-theme-value]");
        if (!btn) return;
        window.HETheme.set(btn.dataset.themeValue);
        syncThemeControls();
      });
      group.addEventListener("keydown", (e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        const items = $$("[data-theme-value]", group);
        const i = items.indexOf(document.activeElement);
        if (i < 0) return;
        const next = items[(i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length];
        next.focus();
        next.click();
        e.preventDefault();
      });
    });
    syncThemeControls();
  }

  /* ---------- Header and dropdowns ---------- */

  function initHeader() {
    const header = $("[data-header]");
    if (!header) return;
    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });

    const toggles = $$("[data-drop-toggle]");
    const menuFor = (btn) => document.getElementById(btn.getAttribute("aria-controls"));
    const visibleLinks = (menu) => $$("a", menu).filter((a) => a.offsetParent !== null);

    function setDrop(btn, open) {
      btn.setAttribute("aria-expanded", String(open));
      menuFor(btn).hidden = !open;
    }

    function closeAll(except) {
      toggles.forEach((btn) => {
        if (btn !== except) setDrop(btn, false);
      });
    }

    toggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") !== "true";
        closeAll(btn);
        setDrop(btn, open);
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown") return;
        closeAll(btn);
        setDrop(btn, true);
        visibleLinks(menuFor(btn))[0]?.focus();
        e.preventDefault();
      });
      const menu = menuFor(btn);
      menu.addEventListener("keydown", (e) => {
        if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
        const links = visibleLinks(menu);
        const i = links.indexOf(document.activeElement);
        links[(i + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length]?.focus();
        e.preventDefault();
      });
      btn.closest(".w-nav-group").addEventListener("focusout", (e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setDrop(btn, false);
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".w-nav-group")) closeAll();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = toggles.find((btn) => btn.getAttribute("aria-expanded") === "true");
      if (!open) return;
      setDrop(open, false);
      open.focus();
    });
  }

  /* ---------- Mobile menu sheet ---------- */

  function initMenu() {
    const sheet = $("[data-menu]");
    const opener = $("[data-menu-open]");
    if (!sheet || !opener) return;
    const backdrop = $(".sheet-backdrop");

    $$(".w-sheet-group", sheet).forEach((group) => {
      if ($("[aria-current]", group)) group.open = true;
    });

    function open() {
      sheet.classList.add("open");
      backdrop.classList.add("open");
      opener.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      setTimeout(() => $("[data-menu-close]", sheet)?.focus(), 50);
    }

    function close() {
      if (!sheet.classList.contains("open")) return;
      sheet.classList.remove("open");
      backdrop.classList.remove("open");
      opener.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      opener.focus();
    }

    opener.addEventListener("click", open);
    $$("[data-menu-close]").forEach((el) => el.addEventListener("click", close));
    sheet.addEventListener("click", (e) => {
      if (e.target.closest("a[href]:not([href='#'])")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && sheet.classList.contains("open")) {
        const focusables = $$("a[href], button:not([disabled]), summary", sheet).filter((el) => el.offsetParent !== null);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) close();
    });
  }

  /* ---------- Banners, chat and demo links ---------- */

  function initBanners() {
    $("[data-banner-close]")?.addEventListener("click", () => {
      store.set("sessionStorage", KEYS.banner, "off");
      root.setAttribute("data-banner", "off");
      $("[data-header] .wordmark")?.focus();
    });

    $$("[data-cookie-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.set("localStorage", KEYS.cookies, btn.dataset.cookieChoice);
        root.setAttribute("data-cookies", "set");
      });
    });

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-chat]")) {
        toast("Live chat isn't part of this demo yet");
        return;
      }
      const demo = e.target.closest("[data-demo]");
      if (!demo) return;
      e.preventDefault();
      toast(`${demo.dataset.demo} isn't part of this demo yet`);
    });
  }

  /* ---------- Prototype settings ---------- */

  function guardWhd() {
    if (page.startsWith("whd") && protoValue("whd") === "off") {
      window.location.replace("site.html");
      return true;
    }
    return false;
  }

  function initProto() {
    const toggle = $("[data-proto-toggle]");
    const panel = $("[data-proto-panel]");
    if (!toggle || !panel) return;

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }

    function sync() {
      $$("[data-proto]", panel).forEach((btn) => {
        btn.setAttribute("aria-checked", String(protoValue(btn.dataset.proto) === btn.dataset.value));
      });
    }

    toggle.addEventListener("click", () => setOpen(panel.hidden));
    document.addEventListener("click", (e) => {
      if (!panel.hidden && !e.target.closest(".proto-menu")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || panel.hidden) return;
      setOpen(false);
      toggle.focus();
    });

    panel.addEventListener("click", (e) => {
      const choice = e.target.closest("[data-proto]");
      if (choice) {
        const setting = PROTO[choice.dataset.proto];
        store.set(setting.area, setting.key, choice.dataset.value);
        if (choice.dataset.proto === "whd") {
          if (choice.dataset.value === "off") root.setAttribute("data-whd", "off");
          else root.removeAttribute("data-whd");
          if (guardWhd()) return;
        }
        sync();
        return;
      }
      const reset = e.target.closest("[data-proto-reset]");
      if (!reset) return;
      if (reset.dataset.protoReset === "banner") {
        store.remove("sessionStorage", KEYS.banner);
        root.removeAttribute("data-banner");
        toast("The top banner is showing again");
      } else {
        store.remove("localStorage", KEYS.cookies);
        root.removeAttribute("data-cookies");
        toast("The cookie banner is showing again");
      }
    });

    sync();
  }

  /* ---------- Homepage: quote form, tariffs and reviews ---------- */

  const POSTCODE = /^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i;

  function initQuote() {
    const form = $("[data-quote]");
    if (!form) return;
    const input = $("#quote-postcode", form);
    const hint = $("#quote-postcode-hint", form);
    const dialog = $("[data-maint]");

    function check() {
      const value = input.value.trim();
      const message = !value ? "Postcode is required" : POSTCODE.test(value) ? "" : "Invalid UK postcode format";
      hint.textContent = message;
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
      return !message;
    }

    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) check();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!check()) {
        input.focus();
        return;
      }
      if (protoValue("quote") === "maint" && dialog) dialog.showModal();
      else toast("The quote journey isn't part of this demo yet");
    });

    $("[data-maint-close]")?.addEventListener("click", () => dialog.close());

    function focusQuote() {
      form.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }

    $$("[data-get-started]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        focusQuote();
      });
    });

    if (window.location.hash === "#quote") focusQuote();
  }

  function initCarousel() {
    $$("[data-carousel]").forEach((list) => {
      const buttons = $$(`[data-carousel-step][aria-controls="${list.id}"]`);

      function update() {
        const max = list.scrollWidth - list.clientWidth - 8;
        buttons.forEach((btn) => {
          btn.disabled = Number(btn.dataset.carouselStep) < 0 ? list.scrollLeft <= 8 : list.scrollLeft >= max;
        });
      }

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const card = list.firstElementChild;
          const step = card ? card.getBoundingClientRect().width + 16 : list.clientWidth;
          list.scrollBy({ left: step * Number(btn.dataset.carouselStep), behavior: reducedMotion ? "auto" : "smooth" });
        });
      });

      list.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    });
  }

  /* ---------- Terms: highlight the section in view ---------- */

  function initToc() {
    const links = $$(".w-toc a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) => a.removeAttribute("aria-current"));
          byId.get(entry.target.id)?.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-110px 0px -65% 0px" }
    );
    $$(".w-terms-section").forEach((section) => observer.observe(section));
  }

  /* ---------- Warm Home Discount journey ---------- */

  const APOSTROPHE = "'\u2019";
  const NAME_CHARS = new RegExp(`^[\\p{L}\\s${APOSTROPHE}-]+$`, "u");
  const ADDRESS_CHARS = new RegExp(`^[\\p{L}\\d\\s${APOSTROPHE}.,-]+$`, "u");

  function textRule(value, label, { required, min, max, chars, charsMessage }) {
    if (!value) return required ? `${label} is required` : "";
    if (min && value.length < min) return `${label} must be at least ${min} characters`;
    if (value.length >= max) return `${label} must be less than ${max} characters`;
    if (!chars.test(value)) return `${label} can only contain ${charsMessage}`;
    return "";
  }

  const LETTERS = "letters, spaces, hyphens, and apostrophes";
  const ADDRESS = "letters, numbers, spaces, hyphens, apostrophes, periods, and commas";

  const DETAIL_RULES = {
    account: (v) => (v ? "" : "Account number is required"),
    title: (v) => (v ? "" : "Title is required"),
    first: (v) => textRule(v, "First name", { required: true, min: 2, max: 50, chars: NAME_CHARS, charsMessage: LETTERS }),
    last: (v) => textRule(v, "Last name", { required: true, min: 2, max: 50, chars: NAME_CHARS, charsMessage: LETTERS }),
    email: (v, form) => {
      const hasPhone = form.elements.landline.value.trim() || form.elements.mobile.value.trim();
      return hasPhone || v ? "" : "Email is required when no telephone number is provided";
    },
    dob: (v) => (v ? "" : "Date of birth is required"),
    line1: (v) => textRule(v, "Address Line 1", { required: true, min: 5, max: 100, chars: ADDRESS_CHARS, charsMessage: ADDRESS }),
    line2: (v) => textRule(v, "Address Line 2", { required: false, max: 100, chars: ADDRESS_CHARS, charsMessage: ADDRESS }),
    city: (v) => textRule(v, "City/Town", { required: true, min: 2, max: 50, chars: NAME_CHARS, charsMessage: LETTERS }),
    postcode: (v) => (v ? "" : "Postcode is required"),
  };

  const DETAIL_FIELDS = ["account", "ni", "title", "first", "last", "landline", "mobile", "noPhone", "email", "dob", "line1", "line2", "city", "postcode"];

  function setFieldError(field, message) {
    const hint = (field.getAttribute("aria-describedby") || "")
      .split(" ")
      .map((id) => document.getElementById(id))
      .find((el) => el && el.classList.contains("hint"));
    if (hint) hint.textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function initWhdDetails(form) {
    const noPhone = form.elements.noPhone;
    const emailField = $("[data-email-field]", form);
    const saved = readApp().details || {};

    DETAIL_FIELDS.forEach((name) => {
      const el = form.elements[name];
      if (!el || saved[name] === undefined) return;
      if (el.type === "checkbox") el.checked = Boolean(saved[name]);
      else el.value = saved[name];
    });

    const syncEmail = () => {
      emailField.hidden = !noPhone.checked;
    };
    noPhone.addEventListener("change", syncEmail);
    syncEmail();

    const validate = (name) => {
      const el = form.elements[name];
      const message = DETAIL_RULES[name](el.value.trim(), form);
      setFieldError(el, message);
      return message;
    };

    Object.keys(DETAIL_RULES).forEach((name) => {
      const el = form.elements[name];
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        if (el.hasAttribute("aria-invalid")) validate(name);
      });
      el.addEventListener("blur", () => {
        if (el.value.trim() || el.hasAttribute("aria-invalid")) validate(name);
      });
    });

    form.elements.dob.addEventListener("input", (e) => {
      if (e.inputType && e.inputType.startsWith("delete")) return;
      const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
      e.target.value = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const invalid = Object.keys(DETAIL_RULES).filter((name) => validate(name));
      if (invalid.includes("email")) {
        noPhone.checked = true;
        syncEmail();
      }
      if (invalid.length) {
        form.elements[invalid[0]].focus();
        return;
      }
      const details = {};
      DETAIL_FIELDS.forEach((name) => {
        const el = form.elements[name];
        details[name] = el.type === "checkbox" ? el.checked : el.value.trim();
      });
      saveApp({ details });
      window.location.href = "site-whd-eligibility.html";
    });
  }

  function initChecklist(form, { name, every, message, savedKey, next }) {
    const boxes = $$(`input[name="${name}"]`, form);
    const fieldset = $(".w-fieldset", form);
    const hint = document.getElementById(fieldset.getAttribute("aria-describedby"));
    const saved = readApp()[savedKey] || [];
    boxes.forEach((box) => {
      box.checked = saved.includes(box.value);
    });

    const passes = () => (every ? boxes.every((b) => b.checked) : boxes.some((b) => b.checked));
    const clear = () => {
      fieldset.removeAttribute("aria-invalid");
      hint.textContent = "";
    };

    form.addEventListener("change", () => {
      if (fieldset.hasAttribute("aria-invalid") && passes()) clear();
      saveApp({ [savedKey]: boxes.filter((b) => b.checked).map((b) => b.value) });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!passes()) {
        fieldset.setAttribute("aria-invalid", "true");
        hint.textContent = message;
        (boxes.find((b) => !b.checked) || boxes[0]).focus();
        return;
      }
      clear();
      next();
    });
  }

  function initWhdTerms(form) {
    const submit = $("[data-whd-submit]", form);
    const success = $("[data-whd-success]");
    const fail = $("[data-whd-fail]");

    function send() {
      submit.setAttribute("aria-busy", "true");
      submit.disabled = true;
      setTimeout(() => {
        submit.removeAttribute("aria-busy");
        submit.disabled = false;
        if (protoValue("whdResult") === "fail") fail.showModal();
        else success.showModal();
      }, 800);
    }

    initChecklist(form, {
      name: "consent",
      every: true,
      savedKey: "consents",
      message: "[Tick every statement to submit your application – wording to confirm]",
      next: send,
    });

    $("[data-whd-done]").addEventListener("click", () => success.close());
    success.addEventListener("close", () => {
      store.remove("sessionStorage", KEYS.whdApp);
      window.location.href = "site.html";
    });
    $("[data-whd-fail-close]").addEventListener("click", () => fail.close());
    $("[data-whd-retry]").addEventListener("click", () => {
      fail.close();
      send();
    });
  }

  function initWhd() {
    const form = $("[data-whd-form]");
    if (!form) return;
    const step = form.dataset.whdForm;
    if (step === "details") initWhdDetails(form);
    if (step === "eligibility") {
      initChecklist(form, {
        name: "benefit",
        every: false,
        savedKey: "benefits",
        message: "[Select at least one option to continue – wording to confirm]",
        next: () => {
          window.location.href = "site-whd-terms.html";
        },
      });
    }
    if (step === "terms") initWhdTerms(form);
  }

  if (guardWhd()) return;
  initTheme();
  initHeader();
  initMenu();
  initBanners();
  initProto();
  initQuote();
  initCarousel();
  initToc();
  initWhd();
})();
