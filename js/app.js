(() => {
  const SESSION_KEY = "he-session";
  const CUSTOMER_KEY = "he-customer";
  const DAY = 86400000;
  const CUSTOMERS = {
    smart: "This customer has a smart meter. Readings come in on their own.",
    offline: "This customer’s smart meter is not communicating. The last reading is still on the account.",
    trad: "This customer has a traditional meter. They can book a smart meter, and they type readings on the Meter readings page.",
  };
  const CUSTOMER_LABEL = {
    smart: "Prototype customers, smart meter",
    offline: "Prototype customers, not communicating",
    trad: "Prototype customers, traditional meter",
  };

  function customer() {
    const id = sessionStorage.getItem(CUSTOMER_KEY);
    return CUSTOMERS[id] ? id : "smart";
  }

  const customerHooks = [];
  function onCustomerChange(fn) {
    customerHooks.push(fn);
  }

  function paintCustomer() {
    const id = customer();
    document.documentElement.setAttribute("data-meter", id);
    $$("[data-customer]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.customer === id)));
    const note = $("[data-customer-note]");
    if (note) note.textContent = CUSTOMERS[id];
    const toggle = $("[data-proto-toggle]");
    if (toggle) {
      toggle.setAttribute("aria-label", CUSTOMER_LABEL[id]);
    }
  }

  function setCustomer(id) {
    if (!CUSTOMERS[id] || id === customer()) return;
    sessionStorage.setItem(CUSTOMER_KEY, id);
    paintCustomer();
    customerHooks.forEach((fn) => fn(id));
  }

  /* ---------- Tariff journey prototype state ---------- */

  const TARIFF_KEY = "he-tariff";
  const TARIFF_OUTCOME_KEY = "he-tariff-outcome";
  const TARIFF_DONE_KEY = "he-tariff-done";
  const TARIFF_TYPE_KEY = "he-tariff-type";
  const TARIFF_VIEW_KEY = "he-tariff-view";
  const TOAST_KEY = "he-toast";
  const TARIFF_SCENARIOS = {
    change: "Change tariff",
    renewal: "Tariff renewal",
    pob: "Pay on bill to Direct Debit",
  };
  const TARIFF_NOTES = {
    change: "On a variable tariff, paying by Direct Debit. Compare tariffs is on Your tariff.",
    renewal: "On a fixed tariff that ends soon. See renewal options is on Home and Your tariff.",
    pob: "Paying on bill. Switch to Direct Debit is on Home and Your tariff.",
  };
  const TARIFF_OUTCOMES = {
    change: [
      ["ok", "Everything works"],
      ["unavailable", "Tariff is no longer available"],
      ["fail", "Tariff change fails"],
    ],
    renewal: [
      ["ok", "Everything works"],
      ["moved", "Fixed tariff ends while choosing"],
      ["closed", "Renewal window closes"],
      ["ended", "Fixed tariff has already ended"],
      ["noOptions", "No renewal options online"],
      ["fail", "Renewal fails"],
    ],
    pob: [
      ["ok", "Everything works"],
      ["inelig", "Can’t set up Direct Debit online"],
      ["bankFail", "Bank details can’t be checked"],
      ["partial", "Tariff changes, Direct Debit fails"],
      ["fail", "Everything fails"],
    ],
  };
  const TARIFFS = {
    fx1: { name: "[Fixed tariff name A]", kind: "Fixed", group: "fixed", best: true, cmp: "cheaper", diff: 353, month: 468.5, term: "Fixed for [12] months", end: "[end date]", exit: "£75 per fuel", exitFee: "£75", fuels: ["elec", "gas"], rates: { elec: [51.2, 23.1], gas: [29.62, 19.4] } },
    fx2: { name: "[Fixed tariff name B]", kind: "Fixed", group: "fixed", cmp: "more", diff: 172, month: 512.25, term: "Fixed for [24] months", end: "[end date]", exit: "£100 per fuel", exitFee: "£100", fuels: ["elec", "gas"], rates: { elec: [52.8, 25.9], gas: [30.15, 21.05] } },
    fx3: { name: "[Fixed tariff name C]", kind: "Fixed", group: "fixed", cmp: "cheaper", diff: 216, month: 479.9, term: "Fixed for [18] months", end: "[end date]", exit: "£50 per fuel", exitFee: "£50", fuels: ["elec", "gas"], rates: { elec: [50.95, 24.1], gas: [29.8, 19.85] } },
    vr1: { name: "[Variable tariff name]", kind: "Variable", group: "variable", cmp: "cheaper", diff: 95, month: 489.95, term: "Prices follow the Ofgem price cap", end: "No end date", exit: "", fuels: ["elec", "gas"], rates: { elec: [53.35, 24.5], gas: [32.67, 20.1] } },
    sm1: { name: "[Smart tariff name A]", kind: "Smart", group: "smart", cmp: "more", diff: 86, month: 505.1, term: "Fixed for [12] months", end: "[end date]", exit: "£75 per fuel", exitFee: "£75", fuels: ["elec", "gas"], dayNight: true, rates: { elec: [54.1, 30.2, 13.5], gas: [31.2, 20.9] } },
    cur: { name: "Fair Variable Dual", kind: "Variable", group: "variable", current: true, month: 497.85, term: "Prices follow the Ofgem price cap", end: "No end date", exit: "", fuels: ["elec", "gas"], dayNight: true, rates: { elec: [53.35, 29.47, 14.86], gas: [12.81, 20.76] } },
    curFixed: { name: "[Current fixed tariff name]", kind: "Fixed", group: "fixed", current: true, month: 482.4, term: "Fixed for [12] months", end: "[end date]", exit: "£60 per fuel", exitFee: "£60", fuels: ["elec", "gas"], dayNight: true, rates: { elec: [50.1, 27.8, 13.95], gas: [28.9, 18.7] } },
  };

  const gbp = (n) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const pence = (n) => `${n.toFixed(2)}p`;

  const TOU_QUOTE = {
    RequestedTariffType: "Fixed + Variable",
    RequestedFuelType: "Dual Fuel",
    RequestedBillingType: "Standard + TOU",
    TariffID: 1342,
    TariffName: "My EV v8.0",
    TariffFamilyName: "TOU",
    TariffShortDescription: null,
    TariffLongDescription: null,
    BillingType: "TOU",
    TariffType: "Smart",
    TariffFuelType: "Dual Fuel",
    DualFuelOnly: true,
    IsFixed: true,
    IsTracker: false,
    FixedMonths: 12,
    ExitFee: 75.0,
    YearlyTotalExVat: 1489.0779695,
    YearlyTotalIncVat: 1531.011492975,
    MonthlyTotalExVat: 124.08983079166667,
    MonthlyTotalIncVat: 127.58429108125,
    PriceCapMaximumYearlyTotalIncVat: 0.0,
    AnnualSaving: 0.0,
    PercentageDifference: 0.0,
    IsFeatured: false,
    Electricity: [
      {
        Eac: 1800,
        NightEac: 0,
        RegionId: 11,
        ProfileClass: "01",
        StandingCharge: 0.5661,
        VatRate: 1.0,
        TotalExVat: 650.4075,
        TotalIncVat: 650.4075,
        ElectricityRates: [
          { RateLabel: " Offpeak EV Rate (00:00 - 05:30) UTC", RateValue: 0.095, EacProportion: 50.0, RateEac: 900, VatRate: 1.0, TotalExVat: 85.5, TotalIncVat: 85.5 },
          { RateLabel: "Day Rate(05:30-00:00) UTC", RateValue: 0.39809, EacProportion: 50.0, RateEac: 900, VatRate: 1.0, TotalExVat: 358.281, TotalIncVat: 358.281 },
        ],
      },
    ],
    Gas: [{ Aq: 7500, RegionId: 11, StandingCharge: 0.2801143, UnitRate: 0.0981905, VatRate: 1.05, TotalExVat: 838.6704695, TotalIncVat: 880.603992975 }],
  };

  const vatPence = (pounds, vatRate) => pence(pounds * vatRate * 100);
  const toMinutes = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };
  const toHhmm = (mins) => {
    const t = ((mins % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };

  function timesFromLabel(label = "") {
    const match = label.match(/(\d{1,2})[:.](\d{2})\s*(?:-|–|—|to)\s*(\d{1,2})[:.](\d{2})/i);
    if (!match) return null;
    const [, h1, m1, h2, m2] = match;
    return { start: `${h1.padStart(2, "0")}:${m1}`, end: `${h2.padStart(2, "0")}:${m2}` };
  }

  function touView(quote) {
    const elec = quote.Electricity[0];
    const gas = quote.Gas[0];
    const rates = elec.ElectricityRates.map((r) => ({ ...r, times: timesFromLabel(r.RateLabel) })).sort((a, b) => a.RateValue - b.RateValue);
    const off = rates[0];
    const day = rates[rates.length - 1];
    const hasTimes = Boolean(off.times && day.times);
    const offStart = hasTimes ? toMinutes(off.times.start) : 0;
    const offLength = hasTimes ? (toMinutes(off.times.end) - offStart + 1440) % 1440 : 0;
    const range = (t, sep) => (hasTimes ? `${t.start}${sep}${t.end}` : "");
    return {
      name: quote.TariffName,
      exit: quote.ExitFee ? `£${quote.ExitFee} per fuel` : "No exit fees",
      elec: {
        standing: vatPence(elec.StandingCharge, elec.VatRate),
        day: { price: vatPence(day.RateValue, day.VatRate), times: range(day.times, " to ") },
        off: { price: vatPence(off.RateValue, off.VatRate), times: range(off.times, " to ") },
        usage: elec.Eac.toLocaleString("en-GB"),
      },
      gas: {
        standing: vatPence(gas.StandingCharge, gas.VatRate),
        unit: vatPence(gas.UnitRate, gas.VatRate),
        usage: gas.Aq.toLocaleString("en-GB"),
      },
      hasTimes,
      offStart,
      offLength,
      winter: range(off.times, "–"),
      summer: hasTimes ? `${toHhmm(offStart + 60)}–${toHhmm(offStart + offLength + 60)}` : "",
    };
  }

  function tariffScenario() {
    const id = sessionStorage.getItem(TARIFF_KEY);
    return TARIFF_SCENARIOS[id] ? id : "change";
  }

  function tariffOutcome() {
    const id = sessionStorage.getItem(TARIFF_OUTCOME_KEY);
    return TARIFF_OUTCOMES[tariffScenario()].some(([value]) => value === id) ? id : "ok";
  }

  function tariffFixed() {
    const type = sessionStorage.getItem(TARIFF_TYPE_KEY);
    if (type === "fixed" || type === "variable") return type === "fixed";
    return tariffScenario() === "renewal" && tariffOutcome() !== "ended";
  }

  function tariffView() {
    const view = sessionStorage.getItem(TARIFF_VIEW_KEY);
    return view === "v2" || view === "v3" ? view : "v1";
  }

  function tariffTou() {
    return sessionStorage.getItem(TARIFF_TYPE_KEY) === "tou" && tariffView() !== "v1";
  }

  function tariffDone() {
    try {
      return JSON.parse(sessionStorage.getItem(TARIFF_DONE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function setTariffDone(patch) {
    sessionStorage.setItem(TARIFF_DONE_KEY, JSON.stringify({ ...tariffDone(), ...patch }));
  }

  const tariffHooks = [];
  function onTariffChange(fn) {
    tariffHooks.push(fn);
  }

  function paintTariffControls() {
    const scenario = tariffScenario();
    const outcome = tariffOutcome();
    $$("[data-tariff-scenario]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.tariffScenario === scenario)));
    const view = tariffView();
    const type = tariffTou() ? "tou" : tariffFixed() ? "fixed" : "variable";
    $$("[data-tariff-type]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.tariffType === type));
      if (btn.dataset.tariffType === "tou") btn.hidden = view === "v1";
    });
    $$("[data-tariff-view]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.tariffView === view)));
    const note = $("[data-tariff-scenario-note]");
    if (note) note.textContent = TARIFF_NOTES[scenario];
    const box = $("[data-tariff-outcomes]");
    if (!box) return;
    box.replaceChildren(
      ...TARIFF_OUTCOMES[scenario].map(([value, label]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("role", "radio");
        btn.dataset.tariffOutcome = value;
        btn.setAttribute("aria-checked", String(value === outcome));
        btn.textContent = label;
        return btn;
      })
    );
  }

  function changeTariffPrototype(scenario, outcome) {
    sessionStorage.setItem(TARIFF_KEY, scenario);
    if (outcome && outcome !== "ok") sessionStorage.setItem(TARIFF_OUTCOME_KEY, outcome);
    else sessionStorage.removeItem(TARIFF_OUTCOME_KEY);
    sessionStorage.removeItem(TARIFF_DONE_KEY);
    sessionStorage.removeItem(TARIFF_TYPE_KEY);
    paintTariffControls();
    tariffHooks.forEach((fn) => fn());
  }

  function setTariffType(type) {
    sessionStorage.setItem(TARIFF_TYPE_KEY, type);
    paintTariffControls();
    tariffHooks.forEach((fn) => fn());
  }

  function setTariffView(view) {
    sessionStorage.setItem(TARIFF_VIEW_KEY, view);
    paintTariffControls();
    tariffHooks.forEach((fn) => fn());
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* Split a supply address so the street can shrink and the postcode stays whole. */
  function splitAddress(fullAddress) {
    const address = String(fullAddress || "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const match = address.match(/^(.*?)(?:,\s*)?([A-Z]{1,2}\d[A-Z\d]{0,2})\s+(\d[A-Z]{2})$/i);
    if (!match) return { address, start: address, postcode: "" };
    return {
      address,
      start: match[1].replace(/[\s,]+$/, ""),
      postcode: `${match[2].toUpperCase()} ${match[3].toUpperCase()}`,
    };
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

  /* ---------- Session (demo only) ---------- */

  const session = {
    get() {
      try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY));
      } catch (_) {
        return null;
      }
    },
    start(email, single) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email, at: Date.now(), single: !!single }));
      if (single) sessionStorage.setItem("he-supply-id", "sandon");
    },
    end() {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem("he-supply-id");
    },
    single() {
      return !!this.get()?.single;
    },
  };

  /* ---------- Sign-in page ---------- */

  function initLogin() {
    const form = $("[data-login]");
    if (!form) return;
    if (session.get()) {
      location.replace("portal.html");
      return;
    }

    const email = $("#email");
    const password = $("#password");

    function setError(input, message) {
      const hint = $("#" + input.getAttribute("aria-describedby"));
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (hint) hint.textContent = message;
    }

    function validate() {
      let ok = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        setError(email, "Enter an email address like name@example.com.");
        ok = false;
      } else setError(email, "");

      if (password.value.length < 6) {
        setError(password, "Enter a password with at least 6 characters.");
        ok = false;
      } else setError(password, "");
      return ok;
    }

    [email, password].forEach((input) =>
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") validate();
      })
    );

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate()) {
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }
      session.start(email.value.trim());
      location.href = "portal.html";
    });

    $("[data-demo-login]")?.addEventListener("click", () => {
      session.start("demo@homeenergy.co.uk");
      location.href = "portal.html";
    });

    $("[data-solo-login]")?.addEventListener("click", () => {
      session.start("solo@homeenergy.co.uk", true);
      location.href = "portal.html";
    });

    $("[data-reveal]")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const show = password.type === "password";
      password.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", String(show));
    });
  }

  /* ---------- Portal ---------- */

  function formatDate(d) {
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function formatRange(a, b) {
    const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    if (sameMonth) {
      return `${a.getDate()}\u2013${formatDate(b)}`;
    }
    return `${a.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} \u2013 ${formatDate(b)}`;
  }

  function supplyTarget() {
    let t = Number(sessionStorage.getItem("he-supply-at"));
    if (!t || t < Date.now()) {
      t = Date.now() + 8 * DAY + 6 * 3600000 + 41 * 60000;
      sessionStorage.setItem("he-supply-at", String(t));
    }
    return t;
  }

  function initDates(target) {
    const signedUpAt = target - 10 * DAY;
    const supply = new Date(target);
    const started = new Date(signedUpAt);
    const windowStart = new Date(signedUpAt + 2 * DAY);
    const windowEnd = new Date(target + 5 * DAY);
    const values = {
      supply: formatDate(supply),
      started: formatDate(started),
      window: formatRange(windowStart, windowEnd),
    };
    $$("[data-date]").forEach((el) => {
      el.textContent = values[el.dataset.date] || "";
    });
  }

  function initCountdown(target) {
    const root = $("[data-countdown]");
    if (!root) return;
    const parts = {
      d: $('[data-cd="d"]', root),
      h: $('[data-cd="h"]', root),
      m: $('[data-cd="m"]', root),
      s: $('[data-cd="s"]', root),
    };
    const pad = (n) => String(n).padStart(2, "0");
    const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

    function tick() {
      const left = Math.max(0, Math.floor((target - Date.now()) / 1000));
      const d = Math.floor(left / 86400);
      const h = Math.floor((left % 86400) / 3600);
      const m = Math.floor((left % 3600) / 60);
      const s = left % 60;
      parts.d.textContent = pad(d);
      parts.h.textContent = pad(h);
      parts.m.textContent = pad(m);
      parts.s.textContent = pad(s);
      const text = `${plural(d, "day")} ${plural(h, "hour")}`;
      $$("[data-cd-text]").forEach((el) => (el.textContent = text));
      root.setAttribute("aria-label", `Your supply starts in ${text}`);
    }

    tick();
    setInterval(tick, 1000);
  }

  function initMenu() {
    const sheet = $("[data-menu]");
    const opener = $("[data-menu-open]");
    if (!sheet || !opener) return;
    const backdrop = $(".sheet-backdrop");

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
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && sheet.classList.contains("open")) {
        const focusables = $$("a[href], button:not([disabled])", sheet);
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

  function initAddress() {
    const dialog = $("[data-address-dialog]");
    const backdrop = $(".address-backdrop");
    if (!dialog || !backdrop) return;

    const KEY = "he-supply-id";
    let opener = null;

    function storedId() {
      if (session.single()) return "sandon";
      try {
        return sessionStorage.getItem(KEY) || "sandon";
      } catch (_) {
        return "sandon";
      }
    }

    let fullAddress = "";

    function lineParts(el) {
      let start = el.querySelector(".value-start");
      let postcode = el.querySelector(".value-postcode");
      if (!start || !postcode) {
        el.replaceChildren();
        start = document.createElement("span");
        start.className = "value-start";
        postcode = document.createElement("span");
        postcode.className = "value-postcode";
        el.append(start, postcode);
      }
      return { start, postcode };
    }

    function fitSupplyLine(el, parts) {
      const street = parts.start || parts.address;
      const tail = parts.postcode ? `, ${parts.postcode}` : "";
      const { start, postcode } = lineParts(el);
      postcode.textContent = tail;
      if (el.clientWidth <= 0) {
        start.textContent = street;
        return;
      }
      const room = el.clientWidth - postcode.offsetWidth;
      if (room <= 8) {
        start.textContent = "";
        postcode.textContent = parts.postcode || street;
        return;
      }
      start.textContent = street;
      if (start.scrollWidth <= room) return;
      let low = 0;
      let high = street.length;
      let best = "…";
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const candidate = `${street.slice(0, mid).replace(/[\s,]+$/, "")}…`;
        start.textContent = candidate;
        if (start.scrollWidth <= room) {
          best = candidate;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      start.textContent = best;
    }

    function showAddress(full) {
      const parts = splitAddress(full);
      fullAddress = parts.address;
      $$("[data-supply-line]").forEach((el) => {
        el.title = fullAddress;
        el.dataset.addressFull = fullAddress;
        if (el.closest(".address-chip")) {
          el.textContent = fullAddress;
          return;
        }
        fitSupplyLine(el, parts);
      });
      $$("[data-site-address]").forEach((el) => {
        el.textContent = fullAddress;
      });
      const chip = $(".address-chip");
      if (chip) chip.setAttribute("aria-label", `Supply address ${fullAddress}`);
    }

    function applyAvailability() {
      const single = session.single();
      $$("[data-address-open]").forEach((btn) => {
        const line = $(".value", btn)?.dataset.addressFull || $(".value", btn)?.textContent?.trim() || "";
        btn.disabled = single;
        btn.setAttribute("aria-disabled", String(single));
        if (single) {
          btn.removeAttribute("aria-haspopup");
          btn.removeAttribute("aria-controls");
          btn.setAttribute("aria-expanded", "false");
          btn.setAttribute(
            "aria-label",
            `Supply address ${line}. This is your only supply address, so it can't be changed.`
          );
          btn.title = "You only have one supply address";
        } else {
          btn.disabled = false;
          btn.setAttribute("aria-haspopup", "dialog");
          btn.setAttribute("aria-controls", "address-dialog");
          btn.setAttribute("aria-label", `Supply address ${line}`);
          btn.removeAttribute("title");
        }
      });
    }

    function inputFor(id) {
      return $(`input[name="supply-address"][value="${id}"]`, dialog);
    }

    function chosen() {
      return $('input[name="supply-address"]:checked', dialog);
    }

    function syncApply() {
      const apply = $("[data-address-apply]", dialog);
      const pick = chosen();
      if (!apply || !pick) return;
      const same = pick.value === storedId();
      apply.disabled = same;
      apply.textContent = same ? "Already selected" : "Switch to this address";
    }

    function paint(id) {
      const input = inputFor(id) || chosen();
      if (!input) return;
      showAddress(input.dataset.full);
      const accountEl = $("[data-account]");
      if (accountEl) accountEl.textContent = input.dataset.account;
      $$("[data-account-number]").forEach((el) => {
        el.textContent = input.dataset.account;
      });
      const copy = $("[data-copy]");
      if (copy) copy.dataset.copy = input.dataset.account;
      $$(".address-option", dialog).forEach((label) => {
        const radio = $("input", label);
        label.classList.toggle("is-current", radio && radio.value === input.value);
      });
      input.checked = true;
      try {
        sessionStorage.setItem(KEY, input.value);
      } catch (_) {}
      syncApply();
      applyAvailability();
    }

    function open(from) {
      if (session.single()) return;
      opener = from;
      const current = inputFor(storedId());
      if (current) current.checked = true;
      syncApply();
      dialog.classList.add("open");
      dialog.setAttribute("aria-hidden", "false");
      backdrop.classList.add("open");
      $$("[data-address-open]").forEach((btn) => {
        btn.setAttribute("aria-expanded", String(btn === from));
      });
      document.body.style.overflow = "hidden";
      setTimeout(() => (current || chosen() || $("[data-address-close]", dialog))?.focus(), 50);
    }

    function close() {
      if (!dialog.classList.contains("open")) return;
      dialog.classList.remove("open");
      dialog.setAttribute("aria-hidden", "true");
      backdrop.classList.remove("open");
      $$("[data-address-open]").forEach((btn) => btn.setAttribute("aria-expanded", "false"));
      document.body.style.overflow = "";
      if (opener) opener.focus();
    }

    paint(storedId());
    const addressWatcher = new ResizeObserver(() => {
      if (!fullAddress) return;
      const parts = splitAddress(fullAddress);
      $$(".address-picker [data-supply-line]").forEach((el) => fitSupplyLine(el, parts));
    });
    $$(".address-picker").forEach((picker) => addressWatcher.observe(picker));

    $$("[data-address-open]").forEach((btn) => {
      btn.addEventListener("click", () => open(btn));
    });
    $$("[data-address-close]").forEach((el) => el.addEventListener("click", close));
    dialog.addEventListener("change", (e) => {
      if (e.target.name === "supply-address") syncApply();
    });
    $("[data-address-apply]", dialog)?.addEventListener("click", () => {
      const pick = chosen();
      if (!pick || pick.value === storedId()) return;
      paint(pick.value);
      toast("Supply address updated");
      close();
    });
    document.addEventListener("keydown", (e) => {
      if (!dialog.classList.contains("open")) return;
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = $$("input, button:not([disabled])", dialog);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    });
  }

  function initHeaderEdge() {
    const header = $("[data-header]");
    if (!header) return;
    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function initTips() {
    const row = $("[data-tips]");
    const dots = $$("[data-dots] span");
    if (!row || !dots.length) return;
    row.addEventListener(
      "scroll",
      () => {
        const card = row.firstElementChild;
        if (!card) return;
        const step = card.getBoundingClientRect().width + 12;
        const i = Math.min(dots.length - 1, Math.round(row.scrollLeft / step));
        dots.forEach((d, n) => d.classList.toggle("on", n === i));
      },
      { passive: true }
    );
  }

  function initCopy() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const value = btn.dataset.copy;
      const label = btn.dataset.copyLabel || "Account number";
      try {
        await navigator.clipboard.writeText(value);
        toast(`${label} ${value} copied`);
      } catch (_) {
        toast(`${label}: ${value}`);
      }
    });
  }

  function initReadings() {
    const root = $("[data-readings]");
    if (!root) return;

    const fuels = {
      elec: {
        historyTitle: "Meter reading history",
        pointLabel: "Meter Point Administration Number",
        serial: "22L4399661",
        point: "1100018058472",
        date: "25 Apr 2026",
        figures: [
          { label: "Last reading - Day", value: "35,137", unit: "kWh" },
          { label: "Last reading - Night", value: "17,851", unit: "kWh" },
        ],
        history: [
          { date: "25 Apr 2026", src: "Last reading on your account", rows: [["Day Reading", "35,137 kWh"], ["Night Reading", "17,851 kWh"]] },
          { date: "15 Mar 2026", src: "Submitted by your smart meter", rows: [["Day Reading", "34,891 kWh"], ["Night Reading", "17,604 kWh"]] },
          { date: "18 Feb 2026", src: "Submitted by you", rows: [["Day Reading", "34,522 kWh"], ["Night Reading", "17,238 kWh"]] },
          { date: "15 Jan 2026", src: "Submitted by your smart meter", rows: [["Day Reading", "34,129 kWh"], ["Night Reading", "16,941 kWh"]] },
          { date: "15 Dec 2025", src: "Submitted by your smart meter", rows: [["Day Reading", "33,872 kWh"], ["Night Reading", "16,774 kWh"]] },
          { date: "15 Nov 2025", src: "Estimated based on your past usage", rows: [["Day Reading", "33,497 kWh"], ["Night Reading", "16,567 kWh"]] },
        ],
      },
      gas: {
        historyTitle: "Meter reading history",
        pointLabel: "Meter Point Reference Number",
        serial: "G4A00918273",
        point: "7400193826",
        date: "23 September 2026",
        figures: [{ label: "Last reading", value: "8,462", unit: "m³" }],
        history: [
          { date: "23 Sep 2026", src: "Submitted by your smart meter", rows: [["Reading", "8,462 m³"]] },
          { date: "23 Aug 2026", src: "Submitted by your smart meter", rows: [["Reading", "8,431 m³"]] },
          { date: "23 Jul 2026", src: "Submitted by your smart meter", rows: [["Reading", "8,405 m³"]] },
          { date: "23 Jun 2026", src: "Submitted by you", rows: [["Reading", "8,377 m³"]] },
        ],
      },
    };

    const copyIcon =
      '<svg class="icon" viewBox="0 0 15 15" aria-hidden="true"><rect x="4.5" y="4.5" width="9" height="9" rx="2" /><path d="M10.5 2.5v-.5A1 1 0 0 0 9.5 1H2a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h.5" /></svg>';
    const gaugeIcon =
      '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M3.2 12.2a5.8 5.8 0 1 1 11.6 0" /><path d="M9 12.2 12.2 8" /><circle cx="9" cy="12.2" r="1" fill="currentColor" stroke="none" /></svg>';
    const calIcon =
      '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><rect x="3" y="4" width="12" height="11" rx="2" /><path d="M3 8h12M6.5 2.5v3M11.5 2.5v3" /></svg>';
    const pageSize = 4;
    let fuel = "elec";
    let shown = pageSize;

    const figures = $("[data-figures]", root);
    const ids = $("[data-ids]", root);
    const list = $("[data-history-list]", root);
    const more = $("[data-load-more]", root);
    const panel = $("#history-panel");
    const toggle = $(".history-toggle", root);
    const chev = $("[data-history-chev]", root);

    function paint() {
      const data = fuels[fuel];
      $("[data-meter-date]", root).textContent = data.date;
      $("[data-history-title]", root).textContent = data.historyTitle;
      $("[data-history-serial]", root).textContent = data.serial;
      figures.classList.toggle("single", data.figures.length === 1);
      figures.innerHTML = data.figures
        .map(
          (f) =>
            `<div class="figure"><span>${f.label}</span><strong>${f.value} <em>${f.unit}</em></strong></div>`
        )
        .join("");
      const offline = customer() === "offline";
      const tradCustomer = customer() === "trad";
      const chip = $("[data-meter-chip]", root);
      if (chip) {
        chip.classList.toggle("is-quiet", offline);
        $("[data-meter-dot]", root).classList.toggle("is-quiet", offline);
        $("[data-meter-chip-text]", root).textContent = tradCustomer ? "Traditional meter" : offline ? "Not communicating" : "Smart meter connected";
        $("[data-meter-headline]", root).textContent = tradCustomer
          ? "Enter your meter reading"
          : offline
            ? "We can’t connect to your smart meter"
            : "Your smart meter is sending us readings";
        $("[data-meter-lead]", root).hidden = tradCustomer;
        $("[data-meter-lead]", root).textContent = offline
          ? `Last meter reading received on ${data.date}.`
          : "We’re receiving readings automatically, so you don’t need to submit them manually";
        figures.hidden = tradCustomer;
        chip.hidden = tradCustomer;
        $("[data-meter-when]", root).hidden = offline || tradCustomer;
        const manual = $("[data-offline-submit]", root);
        manual.hidden = !offline;
        manual.textContent = root.classList.contains("is-manual") ? "Hide manual reading" : "Submit a reading manually";
      }
      const shortPoint = data.pointLabel.startsWith("Meter Point Reference") ? "MPRN" : "MPAN";
      const rows = [
        [shortPoint, data.point, data.pointLabel],
        ["Meter serial number", data.serial, "Meter serial number"],
      ];
      ids.innerHTML = rows
        .map(
          ([label, value, name]) =>
            `<div class="id-tile"><div><span class="id-kicker">${label}</span><b>${value}</b></div><button type="button" class="copy-sq" data-copy="${value}" data-copy-label="${name}" aria-label="Copy ${name}">${copyIcon}</button></div>`
        )
        .join("");
      list.innerHTML = data.history
        .map((item, i) => {
            const src = customer() === "trad" ? item.src.replace("Submitted by your smart meter", "Submitted by you") : item.src;
            const cells = item.rows
            .map(
              ([label, value]) =>
                `<div class="hist-row"><span class="hist-label">${label}</span><span class="hist-value">${value}</span><span class="hist-src">${src}</span></div>`
            )
            .join("");
          return `<article class="hist"${i >= shown ? " hidden" : ""}><div class="hist-date"><span>${item.date}</span><span class="hist-src-mobile">${src}</span></div><div class="hist-grid${item.rows.length === 1 ? " single" : ""}">${cells}</div></article>`;
        })
        .join("");
      more.hidden = shown >= data.history.length;
      if (customer() === "trad") renderTrad();
    }

    $$("[data-fuel]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        fuel = btn.dataset.fuel;
        shown = pageSize;
        $$("[data-fuel]", root).forEach((other) => other.setAttribute("aria-checked", String(other === btn)));
        paint();
      });
    });

    root.querySelector(".fuel").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const buttons = $$("[data-fuel]", root);
      const next = buttons[(buttons.indexOf(document.activeElement) + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length];
      next.focus();
      next.click();
      e.preventDefault();
    });

    function toggleHistory() {
      const open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      chev.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", toggleHistory);
    $(".history-chev-btn", root).addEventListener("click", toggleHistory);

    more.addEventListener("click", () => {
      shown = fuels[fuel].history.length;
      paint();
    });

    $("[data-download]", root).addEventListener("click", () => {
      const data = fuels[fuel];
      const head = data.figures.length > 1 ? ["Date", "Day reading", "Night reading", "Source"] : ["Date", "Reading", "Source"];
      const lines = [head.join(",")].concat(
        data.history.map((item) => {
          const values = item.rows.map((row) => row[1]);
          const src = customer() === "trad" ? item.src.replace("Submitted by your smart meter", "Submitted by you") : item.src;
          return [item.date, ...values, src].map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",");
        })
      );
      const blob = new Blob([lines.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fuel === "gas" ? "gas-meter-readings.csv" : "electricity-meter-readings.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast("Meter reading history downloaded");
    });

    const registers = {
      elec: [
        { k: "day", label: "DY-Day reading", last: 35137, date: "25 April 2026", unit: "kWh", hi: 3000 },
        { k: "night", label: "NT-Night reading", last: 17851, date: "25 April 2026", unit: "kWh", hi: 3000 },
      ],
      gas: [{ k: "gas", label: "Enter reading", last: 8462, date: "23 September 2026", unit: "m³", hi: 500 }],
    };
    const trad = {
      elec: { values: {}, touched: {}, tried: false, confirm: false, done: false, res: [] },
      gas: { values: {}, touched: {}, tried: false, confirm: false, done: false, res: [] },
      help: false,
    };
    const fmt = (n) => n.toLocaleString("en-GB");

    function checkReading(reg, raw) {
      const name = reg.k === "day" || reg.k === "night" ? `${reg.k} ` : "";
      const text = (raw || "").trim().replace(/,/g, "");
      if (!text) return { type: "err", message: `Enter your ${name}reading` };
      if (!/^\d+$/.test(text)) return { type: "err", message: "Use numbers only. Don’t include spaces, letters or decimal points" };
      if (text.length > 8) return { type: "err", message: "A reading can’t be longer than 8 digits" };
      const n = Number(text);
      if (n < reg.last) {
        return { type: "err", message: `This is lower than your previous ${name}reading of ${fmt(reg.last)} ${reg.unit}. Check the number and try again` };
      }
      if (n - reg.last > reg.hi) return { type: "warn", message: "This is much higher than usual. Check the number, or submit it if it’s right", n };
      return { type: "ok", n };
    }

    function renderTrad() {
      const box = $("[data-trad-only]", root);
      if (!box) return;
      const regs = registers[fuel];
      const state = trad[fuel];
      const results = regs.map((reg) => ({ reg, result: checkReading(reg, state.values[reg.k]) }));
      const errs = results.filter((item) => item.result.type === "err").map((item) => item.result.message);
      const warn = results.some((item) => item.result.type === "warn");
      const alert = $("[data-trad-alert]", root);
      alert.hidden = !(state.tried && errs.length);
      $("[data-trad-errs]", root).innerHTML = errs.map((message) => `<li>${message}</li>`).join("");
      const fields = $("[data-trad-fields]", root);
      fields.classList.toggle("single", regs.length === 1);
      fields.hidden = state.done;
      fields.innerHTML = results
        .map(({ reg, result }) => {
          const show = (state.tried || state.touched[reg.k]) && result.type !== "ok";
          const tone = !show ? "" : result.type === "warn" ? " is-warn" : " is-err";
          const name = reg.label;
          return `<div class="trad-field">
            <h3>${name}</h3>
            <div class="trad-entry${tone}${!show && state.touched[reg.k] && result.type === "ok" ? " is-ok" : ""}">
              <input data-trad-input="${reg.k}" inputmode="numeric" autocomplete="off" placeholder="Enter reading" aria-label="${name} in ${reg.unit}" value="${state.values[reg.k] || ""}" />
              <em>${reg.unit}</em>
            </div>
            <p class="trad-field-msg${result.type === "warn" ? " is-warn" : ""}"${show ? "" : " hidden"}>${result.message || ""}</p>
            <p class="trad-hint">Previous reading <b>${fmt(reg.last)} ${reg.unit}</b> on ${reg.date}</p>
          </div>`;
        })
        .join("");
      const actions = $("[data-trad-actions]", root);
      actions.hidden = state.done;
      $("[data-trad-submit]", root).textContent = state.confirm && warn ? "Yes, submit reading" : "Submit reading";
      $("[data-trad-edit]", root).hidden = !(state.confirm && warn);
      const help = $("[data-trad-help-panel]", root);
      help.hidden = !trad.help;
      $("[data-trad-help]", root).setAttribute("aria-expanded", String(trad.help));
      const steps =
        fuel === "gas"
          ? ["Find the meter box", "Skip red digits and decimals", "Use the m³ figure"]
          : ["Find the meter cupboard", "Skip red digits", "DY is day, NT is night"];
      $("[data-trad-steps]", root).innerHTML = steps.map((text, i) => `<li><span>${i + 1}</span><p>${text}</p></li>`).join("");
      const done = $("[data-trad-done]", root);
      done.hidden = !state.done;
      $("[data-trad-res]", root).innerHTML = state.res
        .map((item) => `<div><span>${item.label}</span><b>${item.value}</b></div>`)
        .join("");
    }

    let manualOpen = false;

    function applyCustomerMode() {
      const id = customer();
      if (id !== "offline") manualOpen = false;
      root.classList.toggle("is-trad", id === "trad");
      root.classList.toggle("is-offline", id === "offline");
      root.classList.toggle("is-manual", id === "offline" && manualOpen);
      if (id === "trad" || (id === "offline" && manualOpen)) renderTrad();
      paint();
    }

    root.addEventListener("input", (e) => {
      const input = e.target.closest("[data-trad-input]");
      if (!input) return;
      trad[fuel].values[input.dataset.tradInput] = input.value;
      trad[fuel].confirm = false;
      $("[data-trad-submit]", root).textContent = "Submit reading";
      $("[data-trad-edit]", root).hidden = true;
    });

    root.addEventListener("focusout", (e) => {
      const input = e.target.closest("[data-trad-input]");
      if (!input || !input.value.trim()) return;
      trad[fuel].touched[input.dataset.tradInput] = true;
      if (e.relatedTarget && e.relatedTarget.closest("[data-trad-submit], [data-trad-edit], [data-trad-help], [data-fuel]")) return;
      renderTrad();
    });

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-offline-submit]")) {
        manualOpen = !manualOpen;
        applyCustomerMode();
        if (manualOpen) $("[data-trad-only]", root)?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (customer() !== "trad" && !(customer() === "offline" && manualOpen)) return;
      if (e.target.closest("[data-trad-help]")) {
        trad.help = !trad.help;
        renderTrad();
        return;
      }
      if (e.target.closest("[data-trad-edit]")) {
        trad[fuel].confirm = false;
        renderTrad();
        return;
      }
      if (e.target.closest("[data-trad-reset]")) {
        trad[fuel] = { values: {}, touched: {}, tried: false, confirm: false, done: false, res: [] };
        renderTrad();
        return;
      }
      if (!e.target.closest("[data-trad-submit]")) return;
      const state = trad[fuel];
      const results = registers[fuel].map((reg) => ({ reg, result: checkReading(reg, state.values[reg.k]) }));
      if (results.some((item) => item.result.type === "err")) {
        state.tried = true;
        renderTrad();
        return;
      }
      if (results.some((item) => item.result.type === "warn") && !state.confirm) {
        state.tried = true;
        state.confirm = true;
        renderTrad();
        return;
      }
      state.done = true;
      state.res = results.map(({ reg, result }) => ({
        label: reg.label.replace("Enter reading", "Reading"),
        value: `${fmt(result.n)} ${reg.unit}`,
      }));
      renderTrad();
    });

    onCustomerChange(applyCustomerMode);
    applyCustomerMode();
  }

  function initBills() {
    const root = $("[data-bills]");
    if (!root) return;

    const bolt = '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M10.2 1.2 3.4 10.2h4.2L7.2 16.8l7.4-9.6H10z" /></svg>';
    const flame = '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 16.2c2.6-1.6 4.2-4 4.2-6.6 0-2.2-1.1-3.6-2.2-5.1-.3 1.8-1.2 2.6-2 2.6.2-2.2-.6-4-2.2-5.6-.2 2.6-.8 4.1-2.2 5.5C3.4 8.4 2.6 9.8 2.6 11.4c0 3 2.6 4.8 6.4 4.8z" /></svg>';
    const dlIcon = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7M4.8 6.8 8 10l3.2-3.2M3 13h10" /></svg>';
    const pageSize = 10;
    const files = new Map();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const closeIcon = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>';
    const chevIcon = '<svg class="icon chev" viewBox="0 0 14 14" aria-hidden="true"><polyline points="2,5 7,10 12,5" /></svg>';
    const statement = window.HEBillsData;
    const insights = window.HEBillsInsights;
    if (!statement || !insights) {
      console.error("Bills page needs js/bills-insights.js and js/bills-data.js before app.js");
      return;
    }
    // TODO: the statement API has no payment method or next Direct Debit yet. Switch to "api" when it does.
    const PAYMENT_METHOD_SOURCE = "prototype";
    const plan = PAYMENT_METHOD_SOURCE === "prototype" && new URLSearchParams(location.search).get("plan") === "bill" ? "bill" : "dd";
    const DISMISSED_KEY = "he-bill-insights-dismissed";

    let transactions = [];
    let bills = [];

    let txShown = pageSize;
    let billShown = pageSize;
    let txNewest = true;
    let billNewest = true;
    let filter = "all";
    let tab = "history";

    const txList = $("[data-tx-list]", root);
    const billList = $("[data-bill-list]", root);
    const txMore = $("[data-tx-more]", root);
    const billMore = $("[data-bill-more]", root);
    const txEmpty = $("[data-tx-empty]", root);
    const filterMenu = $("#tx-filter");
    const filterBtn = $("[data-filter-open]", root);

    function ordered(list, newest) {
      return list
        .map((item, index) => ({ item, index }))
        .sort((a, b) => {
          const diff = a.item.date.localeCompare(b.item.date);
          if (diff !== 0) return newest ? -diff : diff;
          return a.index - b.index;
        })
        .map((row) => row.item);
    }

    function saveFile(id, name, lines) {
      files.set(id, { name, body: lines.join("\n") });
      return id;
    }

    const pounds = (value) => (String(value).startsWith("-") ? `-£${String(value).slice(1)}` : `£${value}`);
    const billFileName = (item) => `HomeEnergy-bill-${item.inv ? `${item.inv}-` : ""}${item.date}.txt`;
    const isZero = (item) => Number(item.amount.replace(/,/g, "")) === 0;

    function balanceLine(item) {
      if (isZero(item)) return "Balance £0.00";
      return `Balance £${item.amount} ${item.dir} (${item.dir === "CR" ? "in credit" : "in debit"})`;
    }

    function balanceHtml(item) {
      if (isZero(item)) return '<p class="tx-bal">£0.00</p>';
      const word = item.dir === "CR" ? "in credit" : "in debit";
      const cls = item.dir === "CR" ? "is-credit" : "is-debit";
      return `<p class="tx-bal ${cls}">£${item.amount} ${item.dir}<span class="sr-only">, ${word}</span></p>`;
    }

    function txText(item) {
      const chip = item.chip === "whd" ? '<a class="tx-chip" href="site-whd-details.html">Warm Home Discount</a>' : "";
      return `<div><p class="tx-date"><time datetime="${item.date}">${item.label}</time></p><p class="tx-desc${item.unmapped ? " is-tbc" : ""}">${item.text}</p>${chip}</div>`;
    }

    function paintTx() {
      const matched = ordered(
        transactions.filter((item) => filter === "all" || item.kind === filter),
        txNewest
      );
      txList.innerHTML = matched
        .map((item, i) => {
          const download = item.kind === "bill"
            ? `<button type="button" class="tx-download" data-file="${saveFile(`tx-${i}`, billFileName(item), [item.label, item.text, balanceLine(item)])}">Download ${dlIcon}</button>`
            : "";
          const group = item.group
            ? `<button type="button" class="tx-more" data-tx-group aria-expanded="false" aria-controls="tx-group-${i}"><span>Show original payments</span>${chevIcon}</button><ul class="tx-group" id="tx-group-${i}" hidden>${item.group.map((row) => `<li>${txText(row)}<div class="tx-side">${balanceHtml(row)}</div></li>`).join("")}</ul>`
            : "";
          return `<article class="tx"${i >= txShown ? " hidden" : ""}>${txText(item)}<div class="tx-side">${balanceHtml(item)}${download}</div>${group}</article>`;
        })
        .join("");
      const visible = Math.min(txShown, matched.length);
      $("[data-tx-count]", root).textContent = `Showing ${visible} of ${matched.length} transaction${matched.length === 1 ? "" : "s"}`;
      txMore.hidden = visible >= matched.length;
      txEmpty.hidden = matched.length > 0;
    }

    function paintBills() {
      const matched = ordered(bills, billNewest);
      billList.innerHTML = matched
        .map((item, i) => {
          const id = `bill-${i}`;
          const hasSplit = item.elec != null && item.gas != null;
          saveFile(id, billFileName(item), [
            item.label,
            item.inv,
            `Total ${pounds(item.total)}`,
            ...(hasSplit ? [`Electricity £${item.elec}`, `Gas £${item.gas}`] : []),
          ].filter(Boolean));
          const split = hasSplit
            ? `<p class="bill-split"><span><span class="fuel-tile" aria-hidden="true">${bolt}</span>Electricity £${item.elec}</span><span><span class="fuel-tile" aria-hidden="true">${flame}</span>Gas £${item.gas}</span></p>`
            : "";
          return `<article class="bill-card"${i >= billShown ? " hidden" : ""}><div class="bill-card-top"><div><p class="bill-date"><time datetime="${item.date}">${item.label}</time></p><p class="bill-inv">${item.inv}</p></div><button type="button" class="bill-dl" data-file="${id}">Download bill ${dlIcon}</button></div><p class="bill-total">${pounds(item.total)}</p>${split}</article>`;
        })
        .join("");
      const visible = Math.min(billShown, matched.length);
      $("[data-bill-count]", root).textContent = `Showing ${visible} of ${matched.length} bills`;
      billMore.hidden = visible >= matched.length;
    }

    function paintSummary(rows) {
      const summary = statement.paymentSummary(rows);
      const balancePence = insights.pence(summary.balance);
      const word = balancePence > 0 ? "in debit" : balancePence < 0 ? "in credit" : "";
      $$("[data-pay-balance]", root).forEach((el) => {
        el.innerHTML = `${insights.formatMoney(summary.balance)}${word ? ` <span>${word}</span>` : ""}`;
      });
      const dateEl = $("[data-last-pay-date]", root);
      const amountEl = $("[data-last-pay-amount]", root);
      const last = summary.lastPayment;
      dateEl.closest("div").hidden = !last;
      amountEl.closest("div").hidden = !last;
      if (!last) return;
      dateEl.dateTime = last.date;
      dateEl.textContent = last.label;
      amountEl.textContent = insights.formatMoney(last.amount);
    }

    const insightSection = $("[data-insights]", root);
    const insightList = $("[data-insight-list]", root);

    function dismissedInsights() {
      try {
        return JSON.parse(sessionStorage.getItem(DISMISSED_KEY)) || [];
      } catch {
        return [];
      }
    }

    function insightCard(id, heading, body) {
      return `<article class="bill-insight" data-insight="${id}" aria-labelledby="insight-${id}"><div class="bill-insight-head"><h3 id="insight-${id}">${heading}</h3><button type="button" class="bill-insight-close" data-insight-dismiss aria-label="Dismiss ${heading}">${closeIcon}</button></div>${body}</article>`;
    }

    function paintInsights(rows) {
      const money = insights.formatMoney;
      const cards = [];

      const yoy = insights.yearOnYear(rows);
      if (yoy) {
        const copy = insights.yearOnYearText(yoy);
        cards.push(["year-on-year", "Compared with last year", `<p class="bill-insight-text">${copy.sentence}</p>${copy.detail ? `<p class="bill-insight-sub">${copy.detail}</p>` : ""}`]);
      }

      const year = insights.lastTwelveMonths(rows);
      if (year && year.billMonths) {
        const stat = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
        cards.push(["last-12-months", "Your last 12 months", `<p class="bill-insight-text">From ${insights.monthName(year.firstMonth)} to ${insights.monthName(year.lastMonth)}.</p><dl class="bill-insight-stats">${stat("Billed", money(year.billed))}${stat("Paid", money(year.paid))}${stat("Credits", money(year.credits))}${stat("Average bill", money(year.averageBill))}</dl>`]);
      }

      const higher = insights.higherBill(rows);
      if (higher) {
        cards.push(["higher-bill", "Why is this bill higher?", `<p class="bill-insight-text">Your latest bill of ${money(higher.amount)} is more than your recent average of ${money(higher.average)}.</p><button type="button" class="bill-insight-toggle" data-insight-toggle aria-expanded="false" aria-controls="insight-higher-reasons"><span>Show possible reasons</span>${chevIcon}</button><ul class="bill-insight-reasons" id="insight-higher-reasons" hidden>${higher.reasons.map((reason) => `<li>${reason}</li>`).join("")}</ul>`]);
      }

      const meter = insights.meterNudge(rows);
      if (meter) {
        cards.push(["meter-reading", "Help keep your bills accurate", `<p class="bill-insight-text"><a href="${meter.href}">Submit a meter reading.</a></p>`]);
      }

      const winter = insights.winterHeadsUp(rows);
      if (winter) {
        cards.push(["winter", "Winter is on its way", `<p class="bill-insight-text">Last winter your bills averaged ${money(winter.average)} a month.</p>`]);
      }

      const hidden = dismissedInsights();
      const shown = cards.filter(([id]) => !hidden.includes(id));
      insightList.innerHTML = shown.map((card) => insightCard(...card)).join("");
      insightSection.hidden = shown.length === 0;
    }

    insightList.addEventListener("click", (e) => {
      const toggle = e.target.closest("[data-insight-toggle]");
      if (toggle) {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        toggle.querySelector("span").textContent = open ? "Hide possible reasons" : "Show possible reasons";
        $(`#${toggle.getAttribute("aria-controls")}`).hidden = !open;
        return;
      }
      const close = e.target.closest("[data-insight-dismiss]");
      if (!close) return;
      const card = close.closest("[data-insight]");
      const next = card.nextElementSibling || card.previousElementSibling;
      try {
        sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...dismissedInsights(), card.dataset.insight]));
      } catch {}
      card.remove();
      if (next) {
        $("[data-insight-dismiss]", next).focus();
      } else {
        insightSection.hidden = true;
        $("[data-bill-tab][aria-selected=true]", root).focus();
      }
    });

    txList.addEventListener("click", (e) => {
      const toggle = e.target.closest("[data-tx-group]");
      if (!toggle) return;
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector("span").textContent = open ? "Hide original payments" : "Show original payments";
      $(`#${toggle.getAttribute("aria-controls")}`).hidden = !open;
    });

    $$("[data-plan]", root).forEach((el) => {
      el.hidden = el.dataset.plan !== plan;
    });
    const planLink = $("[data-plan-link]", root);
    planLink.hidden = PAYMENT_METHOD_SOURCE !== "prototype";
    planLink.innerHTML = plan === "bill"
      ? 'Previewing pay on bill. <a href="bills.html">Back to Direct Debit</a>'
      : 'This is the Direct Debit layout. <a href="bills.html?plan=bill">Preview pay on bill</a>';

    function selectTab(next, animate) {
      if (animate && next === tab) return;
      const apply = () => {
        tab = next;
        $$("[data-bill-tab]", root).forEach((btn) => {
          const on = btn.dataset.billTab === next;
          btn.setAttribute("aria-selected", String(on));
          btn.tabIndex = on ? 0 : -1;
        });
        $$("[data-bill-panel]", root).forEach((panel) => {
          panel.hidden = panel.dataset.billPanel !== next;
        });
      };
      const panels = $$("[data-bill-panel]", root);
      if (!animate || reduceMotion) {
        apply();
        return;
      }
      const current = panels.find((panel) => !panel.hidden);
      current.style.setProperty("--swap-x", next === "bills" ? "1" : "-1");
      current.classList.add("is-leaving");
      window.setTimeout(() => {
        apply();
        const incoming = panels.find((panel) => !panel.hidden);
        incoming.classList.remove("is-leaving");
        incoming.classList.add("is-entering");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => incoming.classList.remove("is-entering"));
        });
      }, 170);
    }

    $$("[data-bill-tab]", root).forEach((btn) => {
      btn.addEventListener("click", () => selectTab(btn.dataset.billTab, true));
    });

    root.querySelector("[role=tablist]").addEventListener("keydown", (e) => {
      const tabs = $$("[data-bill-tab]", root);
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      let next = index;
      if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      else return;
      tabs[next].focus();
      selectTab(tabs[next].dataset.billTab, true);
      e.preventDefault();
    });

    $("[data-sort]", root).addEventListener("click", (e) => {
      txNewest = !txNewest;
      e.currentTarget.setAttribute("aria-pressed", String(!txNewest));
      e.currentTarget.textContent = txNewest ? "Newest first" : "Oldest first";
      paintTx();
    });

    $("[data-bill-sort]", root).addEventListener("click", (e) => {
      billNewest = !billNewest;
      e.currentTarget.setAttribute("aria-pressed", String(!billNewest));
      e.currentTarget.textContent = billNewest ? "Newest first" : "Oldest first";
      paintBills();
    });

    const filterItems = $$("[data-filter]", root);
    filterItems.forEach((btn) => {
      btn.tabIndex = -1;
    });

    function setFilterOpen(open, focusItem) {
      filterMenu.hidden = !open;
      filterBtn.setAttribute("aria-expanded", String(open));
      if (open && focusItem) focusItem.focus();
    }

    const checkedFilter = () => filterItems.find((btn) => btn.getAttribute("aria-checked") === "true") || filterItems[0];

    filterBtn.addEventListener("click", () => setFilterOpen(filterMenu.hidden, checkedFilter()));
    filterBtn.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      setFilterOpen(true, e.key === "ArrowDown" ? filterItems[0] : filterItems[filterItems.length - 1]);
    });
    filterMenu.addEventListener("keydown", (e) => {
      const index = filterItems.indexOf(document.activeElement);
      if (e.key === "Tab") {
        setFilterOpen(false);
        return;
      }
      if ((e.key === "Enter" || e.key === " ") && index >= 0) {
        e.preventDefault();
        filterItems[index].click();
        return;
      }
      let next;
      if (e.key === "ArrowDown") next = (index + 1) % filterItems.length;
      else if (e.key === "ArrowUp") next = (index - 1 + filterItems.length) % filterItems.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = filterItems.length - 1;
      else return;
      e.preventDefault();
      filterItems[next].focus();
    });
    filterItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        filter = btn.dataset.filter;
        txShown = pageSize;
        $$("[data-filter]", root).forEach((other) => other.setAttribute("aria-checked", String(other === btn)));
        $("[data-filter-label]", root).textContent = btn.textContent === "All" ? "Filter" : btn.textContent;
        setFilterOpen(false);
        filterBtn.focus();
        paintTx();
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".filter-wrap")) setFilterOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !filterMenu.hidden) {
        setFilterOpen(false);
        filterBtn.focus();
      }
    });

    txMore.addEventListener("click", () => {
      txShown = transactions.length;
      paintTx();
    });
    billMore.addEventListener("click", () => {
      billShown = bills.length;
      paintBills();
    });

    const videoOpen = $("[data-bill-video-open]", root);
    const videoDialog = $("[data-bill-video-dialog]");
    const videoPlayer = $("[data-bill-video-player]");
    if (videoOpen && videoDialog && videoPlayer) {
      const showLength = () => {
        const secs = Math.round(videoPlayer.duration);
        if (!Number.isFinite(secs)) return;
        $("[data-bill-video-length]", root).textContent = ` · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      };
      if (videoPlayer.readyState >= HTMLMediaElement.HAVE_METADATA) showLength();
      else videoPlayer.addEventListener("loadedmetadata", showLength, { once: true });
      videoOpen.addEventListener("click", () => {
        videoDialog.showModal();
        videoPlayer.play().catch(() => {});
      });
      videoDialog.addEventListener("click", (e) => {
        if (e.target === videoDialog || e.target.closest("[data-bill-video-close]")) videoDialog.close();
      });
      videoDialog.addEventListener("keydown", (e) => {
        if (e.key === "Escape") videoDialog.close();
      });
      videoDialog.addEventListener("close", () => {
        videoPlayer.pause();
        videoOpen.focus();
      });
    }

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-file]");
      if (!btn) return;
      const file = files.get(btn.dataset.file);
      if (!file) return;
      const url = URL.createObjectURL(new Blob([file.body], { type: "text/plain" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
      toast("Download started");
    });

    statement
      .getStatement()
      .then((rows) => {
        transactions = statement.toTransactions(rows);
        bills = statement.toBills(rows);
        paintSummary(rows);
        paintInsights(rows);
        paintTx();
        paintBills();
      })
      .catch((error) => {
        console.error(error);
        toast("We couldn't load your account history. Please try again later.");
      });
  }

  function initTariff() {
    const btn = $("[data-vat]");
    const more = $("[data-vat-more]");
    if (btn && more) {
      btn.addEventListener("click", () => {
        const open = more.hidden;
        more.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
      });
    }
    const info = $("[data-tariff-info]");
    const note = $("[data-tariff-note]");
    if (info && note) {
      info.addEventListener("click", () => {
        const open = note.hidden;
        note.hidden = !open;
        info.setAttribute("aria-expanded", String(open));
      });
    }
    const touInfo = $("[data-tou-info]");
    const touDialog = $("[data-tou-dialog]");
    if (touInfo && touDialog) {
      touInfo.addEventListener("click", () => touDialog.showModal());
      touDialog.addEventListener("click", (e) => {
        if (e.target === touDialog || e.target.closest("[data-tou-close]")) touDialog.close();
      });
      touDialog.addEventListener("close", () => touInfo.focus());
    }
    const fuelSwitch = $("[data-fuel-switch]");
    if (fuelSwitch) {
      fuelSwitch.addEventListener("click", (e) => {
        const choice = e.target.closest("[data-fuel-value]");
        if (!choice) return;
        $("[data-tariff]").dataset.fuelView = choice.dataset.fuelValue;
        $$("[data-fuel-value]", fuelSwitch).forEach((btn) => btn.setAttribute("aria-checked", String(btn === choice)));
      });
    }
    paintTariffPage();
  }

  function paintTariffPage() {
    const hero = $("[data-tariff-hero]");
    if (!hero) return;
    const leadText = (el) => ({ node: el.firstChild, text: el.firstChild.textContent });
    const rateCells = $$("[data-tariff-rates] .rate-list > div:not(.rate-usage):not(.tou-row) dd").map(leadText);
    const usageCells = [$$("[data-tariff-rates] .rate-usage dd").map(leadText), $$("[data-tariff-usage] strong").map(leadText)];
    const touQuote = touView(TOU_QUOTE);
    let closedDismissed = false;
    const set = (sel, text) => {
      const el = $(sel);
      if (el) el.textContent = text;
    };

    function paint() {
      const scenario = tariffScenario();
      const outcome = tariffOutcome();
      const done = tariffDone();
      const renewal = scenario === "renewal";
      const fixed = tariffFixed();
      const ddDone = scenario === "pob" && Boolean(done.dd);
      const closed = renewal && outcome === "closed" && done.closed;
      const show = {
        closed: closed && !closedDismissed,
        ended: renewal && outcome === "ended",
        renew: renewal && fixed && !done.renewal && !closed && outcome !== "noOptions",
        "renew-done": renewal && Boolean(done.renewal),
        "no-options": renewal && outcome === "noOptions" && !done.renewal,
        "pay-link": scenario === "pob" && !ddDone,
        promo: scenario === "pob" && !ddDone,
        entry: scenario === "change" || (renewal && (outcome === "ended" || closed)),
      };
      const view = tariffView();
      if (view === "v3") {
        ["closed", "no-options", "pay-link", "promo"].forEach((key) => {
          show[key] = false;
        });
      }
      $$("[data-tariff-show]").forEach((el) => {
        el.hidden = !show[el.dataset.tariffShow];
      });
      [hero, $("[data-tariff-rates]"), $("[data-tariff-usage]")].forEach((el) => {
        if (el) el.hidden = show.closed;
      });

      set("[data-tariff-chip]", fixed ? "Fixed tariff" : "Variable tariff");
      set("[data-tariff-name]", fixed ? "[Current fixed tariff name]" : renewal ? "[Standard variable tariff name]" : "Fair Variable Dual");
      set("[data-tenure-since]", fixed ? "[start date]" : renewal ? "[date]" : "24 June 2024");
      set("[data-tenure-length]", fixed ? "[48] days left" : renewal ? "" : "2 years 4 months");
      set("[data-tenure-start]", fixed ? "[Start month]" : renewal ? "[Start month]" : "Jun 2024");
      set("[data-tenure-end]", fixed ? "[End date]" : "No end date");
      set("[data-fact-end]", fixed ? "[end date]" : "No end date");
      set("[data-fact-exit]", fixed ? TARIFFS.curFixed.exit : "No exit fees");
      set("[data-fact-pay]", scenario === "pob" && !ddDone ? "Pay on bill" : "Direct Debit");
      set(
        "[data-tariff-note]",
        fixed
          ? "A fixed tariff keeps your rates the same until the end date. You pay an exit fee if you leave early."
          : "On a variable tariff, your energy rates and daily standing charge can change with market conditions and Ofgem’s price cap. Your bill can change even if your energy use stays the same."
      );
      const tou = tariffTou();
      if (tou) {
        set("[data-tariff-chip]", "Time of use tariff");
        set("[data-tariff-name]", touQuote.name);
        set("[data-tenure-since]", "[start date]");
        set("[data-tenure-length]", "[48] days left");
        set("[data-tenure-start]", "[Start month]");
        set("[data-tenure-end]", "[End date]");
        set("[data-fact-end]", "[end date]");
        set("[data-fact-exit]", touQuote.exit);
        set("[data-tariff-note]", "A time of use tariff charges different rates for electricity at different times of day. Using more energy in the off-peak hours can lower your bill.");
        paintTouTimes();
      }
      const info = $("[data-tariff-info]");
      if (info) info.setAttribute("aria-label", tou ? "About a time of use tariff" : fixed ? "About a fixed tariff" : "About a variable tariff");
      $("[data-tariff]").classList.toggle("is-v2", view !== "v1");
      $("[data-tariff]").classList.toggle("is-v3", view === "v3");
      $("[data-tariff]").classList.toggle("is-tou", tou);
      const tenure = $("[data-tariff-tenure]");
      tenure.classList.toggle("is-fixed", fixed || tou);
      tenure.hidden = !(fixed || tou);

      set("[data-tariff-renewed]", TARIFFS[done.renewal] ? TARIFFS[done.renewal].name : "");
      const fixedRates = [...TARIFFS.curFixed.rates.elec, ...TARIFFS.curFixed.rates.gas];
      const touRates = [touQuote.elec.standing, null, null, touQuote.gas.standing, touQuote.gas.unit];
      rateCells.forEach(({ node, text }, i) => {
        if (tou) node.textContent = touRates[i] ? `${touRates[i]} ` : text;
        else node.textContent = fixed ? `${pence(fixedRates[i])} ` : text;
      });
      const touUsage = [touQuote.elec.usage, touQuote.gas.usage];
      usageCells.forEach((cells) =>
        cells.forEach(({ node, text }, i) => {
          node.textContent = tou ? `${touUsage[i]} ` : text;
        })
      );
    }

    function paintTouTimes() {
      ["day", "off"].forEach((band) => {
        set(`[data-tou-times="${band}"]`, touQuote.elec[band].times);
        const times = $(`[data-tou-times="${band}"]`);
        if (times) times.hidden = !touQuote.hasTimes;
        const price = $(`[data-tou-price="${band}"]`);
        if (price) price.firstChild.textContent = `${touQuote.elec[band].price} `;
      });
      const clock = $("[data-tou-clock]");
      if (clock) clock.hidden = !touQuote.hasTimes;
      if (!touQuote.hasTimes) return;
      set('[data-tou-season="winter"]', touQuote.winter);
      set('[data-tou-season="summer"]', touQuote.summer);
      const atPercent = (mins) => `${+((mins / 1440) * 100).toFixed(2)}%`;
      const bar = $("[data-tou-bar]");
      if (bar) {
        const { offStart, offLength } = touQuote;
        const pieces = offStart + offLength > 1440 ? [[offStart, 1440 - offStart], [0, offStart + offLength - 1440]] : [[offStart, offLength]];
        bar.innerHTML = pieces.map(([from, width]) => `<span class="tou-bar-off" style="--from: ${atPercent(from)}; --width: ${atPercent(width)}"></span>`).join("");
      }
      const scale = $("[data-tou-scale]");
      if (scale) {
        const marks = [0, 720, 1080, 1440];
        [touQuote.offStart, touQuote.offStart + touQuote.offLength].forEach((m) => {
          const at = m % 1440 || (m ? 1440 : 0);
          if (!marks.some((x) => Math.abs(x - at) < 120)) marks.push(at);
        });
        scale.innerHTML = marks
          .sort((a, b) => a - b)
          .map((m) => `<span style="--at: ${atPercent(m)}">${m === 1440 ? "24:00" : toHhmm(m)}</span>`)
          .join("");
      }
    }

    const dismiss = $("[data-tariff-dismiss-closed]");
    if (dismiss) {
      dismiss.addEventListener("click", () => {
        closedDismissed = true;
        paint();
        $("[data-tariff-name]").setAttribute("tabindex", "-1");
        $("[data-tariff-name]").focus();
      });
    }
    onTariffChange(() => {
      closedDismissed = false;
      paint();
    });
    paint();
  }

  function initHomeTariff() {
    const cards = $$("[data-home-tariff]");
    if (!cards.length) return;
    function paint() {
      const scenario = tariffScenario();
      const outcome = tariffOutcome();
      const done = tariffDone();
      cards.forEach((card) => {
        const kind = card.dataset.homeTariff;
        let visible = kind === scenario;
        if (kind === "renewal") visible = visible && !done.renewal && !done.closed && outcome !== "ended";
        if (kind === "pob") visible = visible && !done.dd;
        card.hidden = !visible;
      });
    }
    onTariffChange(paint);
    paint();
  }

  /* ---------- Moving out (change of tenancy) ---------- */

  const MOVE_KEY = "he-move-notice";
  const MOVE_SCENARIO = "he-move-scenario";
  const MOVE_MAX_DAYS = 90;
  const MOVE_PAST_DAYS = 28;
  const MOVE_METERS = [
    { id: "22L4395847", fuel: "Electricity", point: "1200085549032", unit: "kWh", registers: [{ key: "single", label: "Reading", prev: 7365 }] },
    {
      id: "E19P102938",
      fuel: "Electricity",
      point: "1200085549032",
      unit: "kWh",
      registers: [
        { key: "day", label: "DY-Day reading", prev: 67301 },
        { key: "night", label: "NT-Night reading", prev: 234412 },
      ],
    },
    { id: "K18A765432", fuel: "Gas", point: "7654321098", unit: "m³", registers: [{ key: "single", label: "Reading", prev: 47210 }] },
  ];
  const MOVE_ICON = {
    Electricity: '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M10.2 1.2 3.4 10.2h4.2L7.2 16.8l7.4-9.6H10z" /></svg>',
    Gas: '<svg class="icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 16.2c2.6-1.6 4.2-4 4.2-6.6 0-2.2-1.1-3.6-2.2-5.1-.3 1.8-1.2 2.6-2 2.6.2-2.2-.6-4-2.2-5.6-.2 2.6-.8 4.1-2.2 5.5C3.4 8.4 2.6 9.8 2.6 11.4c0 3 2.6 4.8 6.4 4.8z" /></svg>',
    ok: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>',
    alert: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" /></svg>',
  };

  function moveDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function moveToday() {
    return moveDay(new Date());
  }
  function moveAddDays(date, n) {
    const d = moveDay(date);
    d.setDate(d.getDate() + n);
    return d;
  }
  function moveIso(date) {
    const p = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
  }
  function moveParse(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function moveOrdinal(date) {
    const n = date.getDate();
    const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
    return `${n}${suffix} ${date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
  }
  function moveSlash(date) {
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function moveIsNow(iso) {
    return moveParse(iso) <= moveToday();
  }
  function moveLoad() {
    try {
      return JSON.parse(sessionStorage.getItem(MOVE_KEY));
    } catch {
      return null;
    }
  }
  function moveSave(notice) {
    sessionStorage.setItem(MOVE_KEY, JSON.stringify(notice));
    window.dispatchEvent(new Event("he-move-change"));
  }
  function moveClear() {
    sessionStorage.removeItem(MOVE_KEY);
    window.dispatchEvent(new Event("he-move-change"));
  }
  function moveScenario() {
    return sessionStorage.getItem(MOVE_SCENARIO) === "fail" ? "fail" : "ok";
  }
  function moveSample(kind) {
    const now = kind === "now";
    const date = moveAddDays(moveToday(), now ? -2 : 16);
    const readings = now
      ? Object.fromEntries(
          MOVE_METERS.map((m) => [
            m.id,
            { date: moveIso(date), values: Object.fromEntries(m.registers.map((r) => [r.key, String(r.prev + 214)])) },
          ])
        )
      : null;
    return {
      date: moveIso(date),
      email: "k.bastian@example.com",
      mobile: "07846 949694",
      phone: "01162 109888",
      address: "42 Baker Street, London, NW1 6XE",
      occupier: { name: "John Smith", email: "john.smith@example.com", mobile: "07700 900456", phone: "" },
      readings,
    };
  }
  function moveFill(scope, data) {
    $$("[data-out]", scope).forEach((el) => {
      if (el.dataset.out in data) el.textContent = data[el.dataset.out];
    });
  }
  function reminderEvent(iso) {
    return {
      start: iso.replace(/-/g, ""),
      end: moveIso(moveAddDays(moveParse(iso), 1)).replace(/-/g, ""),
      title: "Submit your final meter readings - Home Energy",
      details:
        "Today is your moving out date. Sign in to Home Energy and submit your final meter readings online. If possible, take clear photos of the readings for your records.",
    };
  }
  function reviewReadingsHtml(readings) {
    const meters = MOVE_METERS.filter((m) => readings[m.id]);
    const read = meters.length ? `<div><dt>Date you read your meters</dt><dd>${moveOrdinal(moveParse(readings[meters[0].id].date))}</dd></div>` : "";
    return (
      read +
      meters
        .map((m) => {
          const values = readings[m.id].values;
          const regs = m.registers
            .map((r) => {
              const n = Number(String(values[r.key] || "").replace(/\D/g, "")).toLocaleString("en-GB");
              const label = m.registers.length > 1 ? `<span>${r.key === "day" ? "Day" : "Night"}</span>` : "";
              return `<span class="mo-rv-reg">${label}<b>${n}</b> ${m.unit}</span>`;
            })
            .join("");
          return `<div class="mo-rv-meter">
            <span class="fuel-tile" aria-hidden="true">${MOVE_ICON[m.fuel]}</span>
            <dt>${m.fuel}<small>${m.id}</small></dt>
            <dd>${regs}</dd>
          </div>`;
        })
        .join("")
    );
  }
  function moveReadingsHtml(readings) {
    return ["Electricity", "Gas"]
      .map((fuel) => {
        const meters = MOVE_METERS.filter((m) => m.fuel === fuel && readings && readings[m.id]);
        if (!meters.length) return "";
        const cards = meters
          .map((m) => {
            const values = readings[m.id].values;
            const regs = m.registers
              .map((r) => `<div><dt>${r.label}</dt><dd>${String(values[r.key] || "").replace(/\D/g, "")}</dd></div>`)
              .join("");
            return `<div class="mo-mcard">
              <p class="mo-mcard-head"><b>Meter serial number: ${m.id}</b><span>${fuel === "Gas" ? "MPRN" : "MPAN"}: ${m.point}</span></p>
              <dl class="mo-mcard-body">${regs}</dl>
            </div>`;
          })
          .join("");
        return `<h4 class="mo-fuel">${MOVE_ICON[fuel]}${fuel}</h4><div class="mo-mcards">${cards}</div>`;
      })
      .join("");
  }

  function moveModal({ tone, title, text, actions }) {
    let dlg = $("[data-mo-modal]");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "book-modal";
      dlg.setAttribute("data-mo-modal", "");
      dlg.setAttribute("aria-labelledby", "mo-modal-title");
      dlg.setAttribute("aria-describedby", "mo-modal-text");
      dlg.innerHTML = `
        <span class="book-badge" data-mo-modal-badge aria-hidden="true"></span>
        <h2 id="mo-modal-title" data-mo-modal-title></h2>
        <p id="mo-modal-text" data-mo-modal-text></p>
        <div class="book-actions is-fill" data-mo-modal-actions></div>`;
      document.body.append(dlg);
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) dlg.close();
      });
      dlg.addEventListener("close", () => {
        if (dlg.opener && dlg.opener.isConnected) dlg.opener.focus();
      });
    }
    dlg.opener = document.activeElement;
    const badge = $("[data-mo-modal-badge]", dlg);
    badge.className = `book-badge ${tone === "alert" ? "is-alert" : "is-info"}`;
    badge.innerHTML = MOVE_ICON.alert;
    $("[data-mo-modal-title]", dlg).textContent = title;
    $("[data-mo-modal-text]", dlg).innerHTML = text;
    const row = $("[data-mo-modal-actions]", dlg);
    row.replaceChildren(
      ...actions.map(([label, kind, run]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `btn btn-${kind}`;
        btn.textContent = label;
        btn.addEventListener("click", () => {
          dlg.close();
          if (run) run();
        });
        return btn;
      })
    );
    dlg.showModal();
    const primary = $(".btn-primary", row);
    if (primary) primary.focus();
  }

  function moveGuide(opener) {
    let dlg = $("[data-mo-guide]");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "book-modal mo-guide";
      dlg.setAttribute("data-mo-guide", "");
      dlg.setAttribute("aria-labelledby", "mo-guide-title");
      dlg.innerHTML = `
        <h2 id="mo-guide-title">Important guidance on meter photo</h2>
        <button type="button" class="icon-btn mo-guide-close" data-mo-guide-close aria-label="Close">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <div class="mo-tabs" role="tablist" aria-label="Meter type">
          <button type="button" role="tab" id="mo-tab-elec" aria-controls="mo-panel-elec" aria-selected="true">Electricity</button>
          <button type="button" role="tab" id="mo-tab-gas" aria-controls="mo-panel-gas" aria-selected="false" tabindex="-1">Gas</button>
        </div>
        <div class="mo-guide-panel" role="tabpanel" id="mo-panel-elec" aria-labelledby="mo-tab-elec">
          <img src="assets/img/meter-photo-electricity.webp" width="240" height="300" alt="A phone photo showing the whole electricity meter, with the meter serial number marked." />
          <p class="mo-guide-tip">Include the full face of meter and its serial number for your electricity meter.</p>
        </div>
        <div class="mo-guide-panel" role="tabpanel" id="mo-panel-gas" aria-labelledby="mo-tab-gas" hidden>
          <img src="assets/img/meter-photo-gas.webp" width="240" height="412" alt="A phone photo showing the whole gas meter, with the meter serial number and the yellow sticker marked." />
          <p class="mo-guide-tip">Include the full face of meter, its serial number, and the yellow sticker (if there is one) for the gas meter.</p>
        </div>`;
      document.body.append(dlg);
      const tabs = $$('[role="tab"]', dlg);
      const select = (tab, focus) => {
        tabs.forEach((t) => {
          const on = t === tab;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          $(`#${t.getAttribute("aria-controls")}`, dlg).hidden = !on;
        });
        if (focus) tab.focus();
      };
      dlg.selectTab = (fuel) => select(tabs[fuel === "Gas" ? 1 : 0], false);
      tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => select(tab, false));
        tab.addEventListener("keydown", (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          select(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length], true);
        });
      });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("[data-mo-guide-close]")) dlg.close();
      });
      dlg.addEventListener("close", () => {
        if (dlg.opener && dlg.opener.isConnected) dlg.opener.focus();
      });
    }
    dlg.opener = opener;
    dlg.selectTab(opener.dataset.moGuideOpen);
    dlg.showModal();
    $('[role="tab"][aria-selected="true"]', dlg).focus();
  }

  function initMoveShared() {
    const panel = $("[data-proto-panel]");
    if (panel) {
      const controls = document.createElement("div");
      controls.className = "proto-group";
      controls.innerHTML = `
        <p class="proto-note">Moving out notice</p>
        <div class="proto-choices" role="radiogroup" aria-label="Updating a moving out notice">
          <button type="button" role="radio" data-mo-scenario="ok" aria-checked="false">Everything works</button>
          <button type="button" role="radio" data-mo-scenario="fail" aria-checked="false">Updating the notice fails</button>
        </div>
        <button type="button" class="link-btn" data-mo-sample="later">Add a notice for a future date</button>
        <button type="button" class="link-btn" data-mo-sample="now">Add a notice with readings sent</button>
        <button type="button" class="link-btn" data-mo-reset>Clear the moving out notice</button>`;
      panel.append(controls);
    }
    const paintScenario = () =>
      $$("[data-mo-scenario]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.moScenario === moveScenario())));
    paintScenario();

    document.addEventListener("click", (e) => {
      const guide = e.target.closest("[data-mo-guide-open]");
      if (guide) {
        moveGuide(guide);
        return;
      }
      if (e.target.closest("[data-mo-cancel]")) {
        moveModal({
          tone: "info",
          title: "Cancel your moving out notice?",
          text: "We'll keep supplying this property and your account will stay open.",
          actions: [
            ["Keep notice", "secondary"],
            [
              "Cancel notice",
              "primary",
              () => {
                moveClear();
                toast("Your moving out notice has been cancelled");
              },
            ],
          ],
        });
        return;
      }
      const scenario = e.target.closest("[data-mo-scenario]");
      if (scenario) {
        sessionStorage.setItem(MOVE_SCENARIO, scenario.dataset.moScenario);
        paintScenario();
        return;
      }
      const sample = e.target.closest("[data-mo-sample]");
      if (sample) {
        moveSave(moveSample(sample.dataset.moSample));
        toast("Sample moving out notice added");
        return;
      }
      if (e.target.closest("[data-mo-reset]")) {
        moveClear();
        toast("Moving out notice cleared");
      }
    });

    const card = $("[data-mo-home]");
    if (!card) return;
    const paintCard = () => {
      const notice = moveLoad();
      card.hidden = !notice;
      if (!notice) return;
      const sent = Boolean(notice.readings);
      moveFill(card, { date: moveOrdinal(moveParse(notice.date)) });
      $("[data-mo-home-read]", card).classList.toggle("is-done", sent);
      $$("[data-mo-home-later]", card).forEach((el) => (el.hidden = sent));
      $("[data-mo-home-sent]", card).hidden = !sent;
    };
    window.addEventListener("he-move-change", paintCard);
    paintCard();
  }

  function initMovingOut() {
    const root = $("[data-moving]");
    if (!root) return;

    const today = moveToday();
    const STEPS = {
      date: [1, "Moving out date"],
      contact: [2, "Contact details"],
      address: [3, "Forwarding address"],
      occupier: [4, "New occupier"],
      reminder: [5, "Final meter readings"],
      readings: [5, "Final meter readings"],
      review: [6, "Review and submit"],
    };
    const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
    const views = $$("[data-view]", root);
    const field = (key) => $(`[data-f="${key}"]`, root);
    const value = (key) => field(key).value.trim();

    const state = {
      mode: "new",
      view: "date",
      draft: blankDraft(),
      original: null,
      meter: 0,
      reached: 0,
      readDate: null,
      returnTo: null,
      editDate: false,
      editAddress: false,
    };

    function blankDraft() {
      return { date: null, email: "", mobile: "", phone: "", address: "", occupier: { name: "", email: "", mobile: "", phone: "" }, readings: null };
    }
    function startOfMonth(date) {
      return new Date(date.getFullYear(), date.getMonth(), 1);
    }
    function addMonths(date, n) {
      return new Date(date.getFullYear(), date.getMonth() + n, 1);
    }
    function sameDay(a, b) {
      return Boolean(a && b) && a.getTime() === b.getTime();
    }
    function draftDate() {
      return state.draft.date ? moveParse(state.draft.date) : null;
    }
    function tooFar(iso) {
      return moveParse(iso) > moveAddDays(today, MOVE_MAX_DAYS);
    }
    function dateChanged() {
      return Boolean(state.original) && state.draft.date !== state.original.date;
    }

    /* Calendars */
    const calendars = [];
    function calendar(key, opts) {
      const box = $(`[data-mo-cal="${key}"]`, root);
      const pop = $("[data-cal-pop]", box);
      const grid = $("[data-cal-grid]", box);
      const toggle = $("[data-cal-toggle]", box);
      const cal = { month: startOfMonth(today) };
      function render() {
        const selected = opts.value();
        const min = opts.min();
        const max = opts.max();
        $("[data-cal-title]", box).textContent = cal.month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
        $("[data-cal-prev]", box).disabled = cal.month <= startOfMonth(min);
        $("[data-cal-next]", box).disabled = addMonths(cal.month, 1) > max;
        grid.replaceChildren();
        WEEK.forEach((label) => {
          const dow = document.createElement("span");
          dow.className = "move-dow";
          dow.textContent = label;
          dow.setAttribute("aria-hidden", "true");
          grid.append(dow);
        });
        for (let i = 0; i < (cal.month.getDay() + 6) % 7; i++) {
          const pad = document.createElement("span");
          pad.className = "move-day is-pad";
          grid.append(pad);
        }
        const days = new Date(cal.month.getFullYear(), cal.month.getMonth() + 1, 0).getDate();
        for (let n = 1; n <= days; n++) {
          const date = new Date(cal.month.getFullYear(), cal.month.getMonth(), n);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "move-day";
          btn.disabled = date < min || date > max;
          btn.classList.toggle("is-selected", sameDay(date, selected));
          btn.classList.toggle("is-today", sameDay(date, today));
          btn.setAttribute("aria-pressed", String(sameDay(date, selected)));
          btn.setAttribute("aria-label", date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
          btn.textContent = String(n);
          btn.addEventListener("click", () => {
            opts.onPick(date);
            setOpen(false);
            toggle.focus();
          });
          grid.append(btn);
        }
      }
      function setOpen(open) {
        pop.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        if (!open) return;
        cal.month = startOfMonth(opts.value() || today);
        render();
        const target = $(".move-day.is-selected", grid) || $(".move-day.is-today:not(:disabled)", grid) || $(".move-day:not(:disabled)", grid);
        if (target) target.focus();
      }
      toggle.addEventListener("click", () => setOpen(pop.hidden));
      $("[data-cal-prev]", box).addEventListener("click", () => {
        cal.month = addMonths(cal.month, -1);
        render();
      });
      $("[data-cal-next]", box).addEventListener("click", () => {
        cal.month = addMonths(cal.month, 1);
        render();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !pop.hidden) {
          e.stopPropagation();
          setOpen(false);
          toggle.focus();
        }
      });
      document.addEventListener("click", (e) => {
        if (!pop.hidden && !box.contains(e.target)) setOpen(false);
      });
      const api = { close: () => setOpen(false), box };
      calendars.push(api);
      return api;
    }

    const moveDateOpts = {
      value: draftDate,
      min: () => moveAddDays(today, -MOVE_PAST_DAYS),
      max: () => moveAddDays(today, 365),
    };
    calendar("move", {
      ...moveDateOpts,
      onPick(date) {
        state.draft.date = moveIso(date);
        paintDate();
      },
    });
    calendar("edit", {
      ...moveDateOpts,
      onPick(date) {
        state.draft.date = moveIso(date);
        paintEdit();
      },
    });
    calendar("read", {
      value: () => moveParse(readDate()),
      min: () => {
        const earliest = moveAddDays(draftDate(), -7);
        return earliest > today ? today : earliest;
      },
      max: () => today,
      onPick(date) {
        state.readDate = moveIso(date);
        Object.values(state.draft.readings || {}).forEach((r) => (r.date = state.readDate));
        paintReadDate();
      },
    });

    /* Views */
    function show(view, focus = true) {
      state.view = view;
      calendars.forEach((c) => c.close());
      views.forEach((el) => (el.hidden = el.dataset.view !== view));
      const step = state.mode === "new" ? STEPS[view] : null;
      const steps = $("[data-mo-steps]", root);
      steps.hidden = !step;
      if (step) {
        $("[data-mo-step]", root).textContent = `Step ${step[0]} of 6: ${step[1]}`;
        $("[data-mo-progress]", root).setAttribute("aria-valuenow", String(step[0]));
        $$("[data-mo-progress] span", root).forEach((bar, i) => bar.classList.toggle("is-on", i < step[0]));
      }
      $("[data-mo-title]", root).textContent = view === "readings" && state.mode === "edit" ? "Final meter readings" : "Moving out";
      $("[data-mo-heading]", root).hidden = view === "done";
      root.classList.toggle("is-done", view === "done");
      paint(view);
      const heading = $(`[data-view="${view}"] [tabindex="-1"]`, root);
      $("[data-mo-live]", root).textContent = heading ? heading.textContent.trim() : "";
      if (focus) {
        window.scrollTo({ top: 0 });
        if (heading) heading.focus({ preventScroll: true });
      }
    }

    function paint(view) {
      const d = state.draft;
      const long = d.date ? moveOrdinal(moveParse(d.date)) : "";
      if (view === "date") paintDate();
      if (view === "address") gateAddress();
      if (view === "reminder") {
        const box = $('[data-view="reminder"]', root);
        const ev = reminderEvent(d.date);
        moveFill(box, { date: long });
        $("[data-mo-cal-google]", box).href =
          `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}` +
          `&dates=${ev.start}/${ev.end}&details=${encodeURIComponent(ev.details)}`;
      }
      if (view === "readings") paintReadings();
      if (view === "edit") paintEdit();
      if (view === "review") {
        const box = $('[data-view="review"]', root);
        const o = d.occupier;
        moveFill(box, {
          date: long,
          address: d.address,
          email: d.email,
          mobile: d.mobile,
          phone: d.phone || "Not provided",
          "occ-name": o.name || "Not provided",
          "occ-email": o.email || "Not provided",
          "occ-mobile": o.mobile || "Not provided",
          "occ-phone": o.phone || "Not provided",
        });
        $$(".mo-rv-list dd", box).forEach((dd) => dd.classList.toggle("is-empty", dd.textContent === "Not provided"));
        $("[data-mo-rv-occ]", box).hidden = state.mode === "edit";
        const showRead = Boolean(d.readings) && moveIsNow(d.date);
        $("[data-mo-rv-read]", box).hidden = !showRead;
        $("[data-mo-rv-reads]", box).hidden = !showRead;
        $("[data-mo-rv-remind]", box).hidden = showRead;
        $("[data-mo-rv-reads]", box).innerHTML = showRead ? reviewReadingsHtml(d.readings) : "";
      }
      if (view === "notice") {
        const notice = moveLoad();
        const box = $('[data-view="notice"]', root);
        moveFill(box, { date: moveOrdinal(moveParse(notice.date)), address: notice.address, email: notice.email });
        $("[data-mo-nt-remind]", box).hidden = Boolean(notice.readings);
        $("[data-mo-nt-read]", box).innerHTML = notice.readings ? moveReadingsHtml(notice.readings) : "";
      }
      if (view === "done") {
        const box = $('[data-view="done"]', root);
        const now = moveIsNow(d.date);
        $("[data-mo-done-title]", box).textContent = state.mode === "edit" ? "Moving out notice updated" : "We've got your moving out notice";
        $("[data-mo-done-remind]", box).hidden = now;
        $("[data-mo-done-bill]", box).hidden = !now;
        const count = d.readings ? Object.keys(d.readings).length : 0;
        moveFill(box, {
          date: long,
          email: d.email,
          address: d.address,
          "read-status": now && count ? `Sent for ${count} meter${count === 1 ? "" : "s"}` : `Due on ${long}`,
        });
      }
    }

    function paintDate() {
      const date = draftDate();
      const box = $('[data-view="date"]', root);
      const out = $("[data-cal-value]", box);
      out.textContent = date ? moveOrdinal(date) : "Choose a date";
      out.classList.toggle("is-set", Boolean(date));
      const far = Boolean(date) && tooFar(state.draft.date);
      $("[data-mo-date-note]", box).hidden = !date || far;
      $("[data-mo-far]", box).hidden = !far;
      $('[data-act="date-next"]', box).disabled = !date || far;
    }

    function gateAddress() {
      const ready = ["house", "line1", "town", "post"].every((key) => value(key));
      $('[data-act="address-next"]', root).disabled = !ready;
    }

    function paintEdit() {
      const box = $('[data-view="edit"]', root);
      const d = state.draft;
      const date = draftDate();
      moveFill(box, { date: moveOrdinal(moveParse(state.original.date)), address: state.original.address });
      $("[data-mo-edit-date-view]", box).hidden = state.editDate;
      $('[data-mo-cal="edit"]', box).hidden = !state.editDate;
      const out = $('[data-mo-cal="edit"] [data-cal-value]', box);
      out.textContent = moveOrdinal(date);
      out.classList.add("is-set");
      const far = tooFar(d.date);
      $("[data-mo-far]", box).hidden = !far;
      const note = $("[data-mo-edit-note]", box);
      note.parentElement.hidden = far;
      if (!dateChanged()) note.textContent = "Editing your moving out date might require you to submit new meter readings";
      else if (moveIsNow(d.date)) note.textContent = "As you have edited your moving out date we will require you to submit meter readings on the next screen";
      else note.innerHTML = `On <b>${moveOrdinal(date)}</b> you'll need to submit the final meter readings online.`;
      $("[data-mo-edit-addr-view]", box).hidden = state.editAddress;
      field("edit-address").hidden = !state.editAddress;
      const addr = state.editAddress ? value("edit-address") : state.original.address;
      $('[data-act="edit-next"]', box).disabled = far || !(dateChanged() || (addr && addr !== state.original.address));
    }

    /* Final meter readings */
    const READ_OK = /^\d{1,8}$/;
    function currentMeter() {
      return MOVE_METERS[state.meter];
    }
    function readDate() {
      if (!state.readDate) {
        const first = Object.values(state.draft.readings || {}).find((r) => r.date);
        state.readDate = first ? first.date : moveIso(today);
      }
      return state.readDate;
    }
    function readingFor(m) {
      if (!state.draft.readings) state.draft.readings = {};
      if (!state.draft.readings[m.id]) state.draft.readings[m.id] = { date: readDate(), values: {} };
      return state.draft.readings[m.id];
    }
    function currentReading() {
      return readingFor(currentMeter());
    }
    function meterComplete(m) {
      const r = state.draft.readings && state.draft.readings[m.id];
      return Boolean(r) && m.registers.every((reg) => READ_OK.test(r.values[reg.key] || ""));
    }
    function storeInputs() {
      const reading = currentReading();
      reading.date = readDate();
      $$("[data-reg]", root).forEach((input) => (reading.values[input.dataset.reg] = input.value));
    }
    function regName(m, r) {
      if (m.registers.length === 1) return { name: "Reading", code: "" };
      const [code, name] = r.label.split("-");
      return { name, code };
    }
    function paintReadDate() {
      const date = moveParse(readDate());
      $('[data-mo-cal="read"] [data-cal-value]', root).textContent = sameDay(date, today) ? `Today, ${moveOrdinal(date)}` : moveOrdinal(date);
    }
    function paintFeedback(input) {
      const m = currentMeter();
      const r = m.registers.find((reg) => reg.key === input.dataset.reg);
      const out = $(`[data-mo-fb="${r.key}"]`, root);
      const value = input.value;
      let tone = "";
      let text = "";
      if (READ_OK.test(value)) {
        const used = Number(value) - r.prev;
        if (used < 0) {
          tone = "warn";
          text = `This is lower than your last reading of ${r.prev.toLocaleString("en-GB")} ${m.unit}. Please check you've entered it correctly.`;
        } else {
          tone = "ok";
          text = `That's ${used.toLocaleString("en-GB")} ${m.unit} used since your last reading.`;
        }
      }
      out.className = `mo-rd-fb${tone ? ` is-${tone}` : ""}`;
      out.innerHTML = text ? `${tone === "warn" ? MOVE_ICON.alert : MOVE_ICON.ok}<span>${text}</span>` : "";
    }
    function paintReadings() {
      const m = currentMeter();
      const reading = currentReading();
      const box = $('[data-view="readings"]', root);
      const last = state.meter === MOVE_METERS.length - 1;
      state.reached = Math.max(state.reached, state.meter);
      moveFill(box, {
        "meter-count": String(MOVE_METERS.length),
        "meter-title": `${m.fuel} meter ${state.meter + 1} of ${MOVE_METERS.length}`,
      });
      $("[data-mo-fuel-ico]", box).innerHTML = MOVE_ICON[m.fuel];
      $("[data-mo-meters]", box).innerHTML = MOVE_METERS.map((meter, i) => {
        const now = i === state.meter;
        const done = !now && meterComplete(meter);
        const status = now ? "Entering now" : done ? "Reading added" : "To do";
        const open = i <= state.reached && !now;
        return `<li>
          <button type="button" class="mo-rd-tab${now ? " is-now" : ""}${done ? " is-done" : ""}" data-mo-meter="${i}"${now ? ' aria-current="step"' : ""}${open ? "" : " disabled"}>
            <span class="${done ? "mo-rd-tab-ico" : "fuel-tile mo-rd-tab-ico"}" aria-hidden="true">${done ? MOVE_ICON.ok : MOVE_ICON[meter.fuel]}</span>
            <span class="mo-rd-tab-text"><b>${meter.fuel}</b><small>${meter.id}</small></span>
            <span class="sr-only">, ${status}</span>
          </button>
        </li>`;
      }).join("");
      paintReadDate();
      const lastSent = moveAddDays(today, -17).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
      $("[data-mo-enter]", box).innerHTML = m.registers
        .map((r) => {
          const { name, code } = regName(m, r);
          return `<div class="mo-rd-field">
            <label for="mo-reg-${r.key}">${name}${code ? ` <span class="mo-rd-code">(${code} on your meter)</span>` : ""}</label>
            <span class="mo-unit">
              <input class="mo-input mo-rd-input" id="mo-reg-${r.key}" type="text" inputmode="numeric" autocomplete="off" maxlength="8" data-reg="${r.key}" value="${reading.values[r.key] || ""}" aria-describedby="mo-last-${r.key} mo-fb-${r.key}" />
              <span aria-hidden="true">${m.unit}</span>
            </span>
            <p class="mo-rd-last" id="mo-last-${r.key}">Whole numbers only. Last reading ${r.prev.toLocaleString("en-GB")} ${m.unit} on ${lastSent}.</p>
            <p class="mo-rd-fb" id="mo-fb-${r.key}" data-mo-fb="${r.key}" aria-live="polite"></p>
          </div>`;
        })
        .join("");
      $$("[data-reg]", box).forEach(paintFeedback);
      $('[data-act="reading-next"]', box).textContent = last ? "Continue to review" : `Continue to meter ${state.meter + 2}`;
      gateReading();
    }
    function gateReading() {
      const inputs = $$("[data-reg]", root);
      $('[data-act="reading-next"]', root).disabled = !inputs.every((input) => READ_OK.test(input.value));
    }
    function goToMeter(i) {
      state.meter = i;
      show("readings", false);
      const m = currentMeter();
      $("[data-mo-live]", root).textContent = `Meter ${i + 1} of ${MOVE_METERS.length}: ${m.fuel}, serial number ${m.id}`;
      const input = $("[data-reg]", root);
      if (input) input.focus();
    }

    /* Moving between views */
    function back() {
      calendars.forEach((c) => c.close());
      if (state.returnTo && ["date", "contact", "address", "occupier"].includes(state.view)) {
        show(state.returnTo);
        return;
      }
      const v = state.view;
      if (v === "contact") show(state.mode === "edit" ? "review" : "date");
      else if (v === "address") show("contact");
      else if (v === "occupier") show("address");
      else if (v === "reminder") show(state.mode === "edit" ? "edit" : "occupier");
      else if (v === "readings") {
        storeInputs();
        if (state.meter > 0) goToMeter(state.meter - 1);
        else show(state.mode === "edit" ? "edit" : "occupier");
      } else if (v === "review") {
        if (state.mode === "edit" && !dateChanged()) show("edit");
        else if (moveIsNow(state.draft.date)) {
          state.meter = MOVE_METERS.length - 1;
          show("readings");
        } else show("reminder");
      }
    }

    function toStepFive() {
      if (moveIsNow(state.draft.date)) {
        state.meter = 0;
        state.reached = 0;
        state.readDate = null;
        show("readings");
      } else {
        state.draft.readings = null;
        show("reminder");
      }
    }

    function nextOrReview(view) {
      if (state.returnTo) {
        state.returnTo = null;
        show("review");
      } else show(view);
    }

    function setError(key, message) {
      const el = $(`[data-err="${key}"]`, root);
      el.hidden = !message;
      el.textContent = message || "";
      field(key).setAttribute("aria-invalid", String(Boolean(message)));
      return !message;
    }

    function digits(text) {
      return text.replace(/\D/g, "");
    }

    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const CHECKS = {
      email: () => (EMAIL.test(value("email")) ? "" : "Enter an email address like name@example.com"),
      mobile: () => (/^07\d{9}$/.test(digits(value("mobile"))) ? "" : "Enter a mobile number like 07700 900123"),
      phone: () => (!value("phone") || digits(value("phone")).length >= 10 ? "" : "Enter a telephone number like 01632 960001"),
      post: () => (/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(value("post").toUpperCase().replace(/\s+/g, "")) ? "" : "Enter a postcode like NW1 6XE"),
      "occ-email": () => (!value("occ-email") || EMAIL.test(value("occ-email")) ? "" : "Enter an email address like name@example.com"),
    };
    function check(key) {
      return setError(key, CHECKS[key]());
    }

    function validContact() {
      const ok = ["email", "mobile", "phone"].map(check).every(Boolean);
      const first = $('[data-view="contact"] [aria-invalid="true"]', root);
      if (first) first.focus();
      return ok;
    }

    function addressText() {
      const house = value("house");
      const street = /^\d+[a-z]?$/i.test(house) ? `${house} ${value("line1")}` : `${house}, ${value("line1")}`;
      const post = value("post").toUpperCase().replace(/\s+/g, "").replace(/^(.+)(\d[A-Z]{2})$/, "$1 $2");
      return [street, value("line2"), value("town"), post].filter(Boolean).join(", ");
    }

    function startNew() {
      state.mode = "new";
      state.original = null;
      state.returnTo = null;
      state.meter = 0;
      state.readDate = null;
      state.draft = blankDraft();
      show("date", false);
    }

    function startEdit(focus = true) {
      const notice = moveLoad();
      state.mode = "edit";
      state.original = notice;
      state.draft = JSON.parse(JSON.stringify(notice));
      state.returnTo = null;
      state.readDate = null;
      state.editDate = false;
      state.editAddress = false;
      field("edit-address").value = notice.address;
      show("edit", focus);
    }

    function submit() {
      const d = state.draft;
      if (!moveIsNow(d.date)) d.readings = null;
      if (state.mode === "edit" && moveScenario() === "fail") {
        moveModal({
          tone: "alert",
          title: "Moving out notice update failed",
          text: "Something went wrong while updating your notice. Please contact us to proceed.",
          actions: [
            ["Return home", "secondary", () => (location.href = "portal.html")],
            ["Contact us", "primary", () => toast("Contact us isn't part of this demo yet")],
          ],
        });
        return;
      }
      moveSave(JSON.parse(JSON.stringify(d)));
      show("done");
    }

    root.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const a = act.dataset.act;
      const d = state.draft;
      if (a === "back") back();
      else if (a === "date-next") {
        if (state.returnTo) toStepFive();
        else show("contact");
      } else if (a === "contact-next") {
        if (!validContact()) return;
        d.email = value("email");
        d.mobile = value("mobile");
        d.phone = value("phone");
        nextOrReview("address");
      } else if (a === "address-next") {
        if (!check("post")) {
          field("post").focus();
          return;
        }
        d.address = addressText();
        nextOrReview("occupier");
      } else if (a === "occupier-next") {
        if (!check("occ-email")) {
          field("occ-email").focus();
          return;
        }
        d.occupier = { name: value("occ-name"), email: value("occ-email"), mobile: value("occ-mobile"), phone: value("occ-phone") };
        if (state.returnTo) nextOrReview();
        else toStepFive();
      } else if (a === "reminder-next") show("review");
      else if (a === "reading-next") {
        storeInputs();
        const missing = MOVE_METERS.findIndex((m) => !meterComplete(m));
        if (state.meter < MOVE_METERS.length - 1) goToMeter(state.meter + 1);
        else if (missing >= 0) goToMeter(missing);
        else show("review");
      } else if (a === "goto-date") {
        if (state.mode === "edit") show("edit");
        else {
          state.returnTo = "review";
          show("date");
        }
      } else if (a === "goto-address") {
        if (state.mode === "edit") {
          state.editAddress = true;
          show("edit");
          field("edit-address").focus();
        } else {
          state.returnTo = "review";
          show("address");
        }
      } else if (a === "goto-contact") {
        field("email").value = d.email;
        field("mobile").value = d.mobile;
        field("phone").value = d.phone;
        state.returnTo = "review";
        show("contact");
      } else if (a === "goto-occupier") {
        state.returnTo = "review";
        show("occupier");
      } else if (a === "goto-readings") {
        state.meter = 0;
        show("readings");
      } else if (a === "submit") submit();
      else if (a === "start-edit") startEdit();
      else if (a === "edit-cancel") show("notice");
      else if (a === "edit-date") {
        state.editDate = true;
        paintEdit();
        setTimeout(() => $('[data-mo-cal="edit"] [data-cal-toggle]', root).click());
      } else if (a === "edit-address") {
        state.editAddress = true;
        paintEdit();
        field("edit-address").focus();
      } else if (a === "edit-next") {
        if (state.editAddress && value("edit-address")) d.address = value("edit-address");
        if (dateChanged()) {
          if (moveIsNow(d.date)) d.readings = {};
          toStepFive();
        } else show("review");
      }
    });

    root.addEventListener("focusout", (e) => {
      const key = e.target.dataset && e.target.dataset.f;
      if (key in CHECKS && e.target.value.trim()) check(key);
    });

    root.addEventListener("input", (e) => {
      if (e.target.matches("[data-reg]")) {
        const clean = e.target.value.replace(/\D/g, "");
        if (clean !== e.target.value) e.target.value = clean;
        paintFeedback(e.target);
        gateReading();
      } else if (e.target.closest('[data-view="address"]')) {
        if (e.target.matches('[data-f="post"]')) setError("post", "");
        gateAddress();
      } else if (e.target.matches('[data-f="edit-address"]')) paintEdit();
      else if (e.target.matches("[data-f]") && $(`[data-err="${e.target.dataset.f}"]`, root)) setError(e.target.dataset.f, "");
    });

    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-mo-meter]");
      if (!tab || tab.disabled) return;
      storeInputs();
      goToMeter(Number(tab.dataset.moMeter));
    });

    root.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !e.target.matches("[data-reg]")) return;
      e.preventDefault();
      const inputs = $$("[data-reg]", root);
      const next = inputs[inputs.indexOf(e.target) + 1];
      const go = $('[data-act="reading-next"]', root);
      if (next) next.focus();
      else if (!go.disabled) go.click();
    });

    window.addEventListener("he-move-change", () => {
      const notice = moveLoad();
      if (notice && ["date", "notice"].includes(state.view)) {
        state.mode = "edit";
        show("notice", false);
      } else if (!notice && state.view !== "done") startNew();
    });

    const notice = moveLoad();
    if (!notice) startNew();
    else if (new URLSearchParams(location.search).get("edit")) startEdit(false);
    else {
      state.mode = "edit";
      show("notice", false);
    }
  }

  function initBooking() {
    const root = $("[data-booking]");
    if (!root) return;
    if (customer() !== "trad") {
      location.replace("readings.html");
      return;
    }

    onCustomerChange((id) => {
      if (id !== "trad") location.href = "readings.html";
    });

    const STORE = "he-booking";
    const SCENARIO = "he-book-scenario";
    const SCENARIOS = ["ok", "fail", "online", "no-slots", "notice"];
    const SLOT_TEXT = {
      morning: "Morning, 8am to 12pm",
      afternoon: "Afternoon, 12pm to 4pm",
      evening: "Evening, 4pm to 8pm",
    };
    const TITLES = {
      slots: "Get a smart meter",
      property: "Get a smart meter",
      review: "Get a smart meter",
      "no-slots": "Get a smart meter",
      manage: "Your smart meter appointment",
      notice: "Your smart meter appointment",
      reschedule: "Reschedule appointment",
      "reschedule-review": "Reschedule appointment",
      cancel: "Cancel appointment",
    };
    const STEPS = {
      slots: [1, "Slot booking"],
      property: [2, "Property details"],
      review: [3, "Review and confirm"],
    };
    const ICON_OK =
      '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>';
    const ICON_ALERT =
      '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" /></svg>';
    const DONE = [
      ["Manage appointment", "manage", "secondary"],
      ["Done", "home", "primary"],
    ];
    const CONTACT = [["Contact us", "contact", "primary"]];
    const MODALS = {
      booked: {
        tone: "ok",
        title: "Your smart meter appointment has been booked",
        text: "If you need to make any changes, you can manage your appointment through your account.",
        note: true,
        actions: DONE,
      },
      rescheduled: {
        tone: "ok",
        title: "Your smart meter appointment has been rescheduled",
        text: "Your appointment has been updated. You can make further changes from your account.",
        actions: DONE,
      },
      cancelled: {
        title: "Your smart meter appointment has been cancelled",
        text: "If you change your mind, you can book a new appointment from your account.",
        actions: [
          ["Book appointment", "rebook", "secondary"],
          ["Done", "home", "primary"],
        ],
      },
      "book-error": {
        tone: "alert",
        title: "Your smart meter booking was unsuccessful",
        text: "Unfortunately, we couldn’t complete your booking. Please try again later, or contact us for assistance.",
        actions: CONTACT,
      },
      "reschedule-error": {
        tone: "alert",
        title: "We couldn’t reschedule your smart meter appointment",
        text: "Sorry, we weren’t able to reschedule your appointment right now. Please try again later or contact us for assistance.",
        actions: CONTACT,
      },
      "cancel-error": {
        tone: "alert",
        title: "We couldn’t cancel your smart meter appointment",
        text: "Sorry, we weren’t able to cancel your appointment right now. Please try again later or contact us for assistance.",
        actions: CONTACT,
      },
      online: {
        tone: "alert",
        title: "We’re unable to book your smart meter online",
        text: "Please contact us so we can help arrange your smart meter booking.",
        actions: CONTACT,
      },
    };

    const heading = $("[data-book-heading]", root);
    const title = $("[data-book-title]", root);
    const steps = $("[data-book-steps]", root);
    const modal = $("[data-book-modal]", root);
    const questions = $$("[data-question]", root).map((el) => ({ name: el.dataset.question, label: el.dataset.label }));
    const moveReason = $('[data-reason="move"]', root);
    const cancelReason = $('[data-reason="cancel"]', root);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function saved() {
      try {
        return JSON.parse(sessionStorage.getItem(STORE));
      } catch (_) {
        return null;
      }
    }

    function store(booking) {
      sessionStorage.setItem(STORE, JSON.stringify(booking));
    }

    function scenario() {
      const id = sessionStorage.getItem(SCENARIO);
      return SCENARIOS.includes(id) ? id : "ok";
    }

    /* Bookings need 2 working days' notice, so the first slot is the third working day from today. */
    function workingDays(count, skip) {
      const out = [];
      const day = new Date();
      day.setHours(12, 0, 0, 0);
      let seen = 0;
      while (out.length < count) {
        day.setDate(day.getDate() + 1);
        if (day.getDay() === 0 || day.getDay() === 6) continue;
        seen += 1;
        if (seen > skip) out.push(new Date(day));
      }
      return out;
    }

    function ordinal(n) {
      const suffix = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
    }

    const shortDate = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    function longDate(iso) {
      const d = new Date(iso);
      const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
      const month = d.toLocaleDateString("en-GB", { month: "long" });
      return `${weekday}, ${ordinal(d.getDate())} ${month} ${d.getFullYear()}`;
    }

    const when = (slot) => (slot && slot.date && slot.time ? `${longDate(slot.date)} - ${SLOT_TEXT[slot.time]}` : "");

    function picker(name, onPick) {
      const box = $(`[data-picker="${name}"]`, root);
      const btn = $("[data-picker-btn]", box);
      const value = $("[data-picker-value]", box);
      const list = $("[data-picker-list]", box);
      const empty = value.textContent;
      let picked = "";

      workingDays(7, 2).forEach((d) => {
        const li = document.createElement("li");
        const opt = document.createElement("button");
        opt.type = "button";
        opt.setAttribute("role", "option");
        opt.setAttribute("aria-selected", "false");
        opt.dataset.date = d.toISOString();
        opt.textContent = shortDate(d);
        opt.addEventListener("click", () => {
          set(opt.dataset.date);
          open(false);
          btn.focus();
          onPick();
        });
        li.append(opt);
        list.append(li);
      });

      const options = () => $$("[role='option']", list);

      function open(state) {
        list.hidden = !state;
        btn.setAttribute("aria-expanded", String(state));
        if (state) (options().find((o) => o.dataset.date === picked) || options()[0]).focus();
      }

      function set(iso) {
        picked = iso || "";
        const match = options().find((o) => o.dataset.date === picked);
        if (!match) picked = "";
        options().forEach((o) => o.setAttribute("aria-selected", String(o === match)));
        value.textContent = match ? match.textContent : empty;
        value.classList.toggle("is-set", !!match);
      }

      btn.addEventListener("click", () => open(list.hidden));
      list.addEventListener("keydown", (e) => {
        const all = options();
        const i = all.indexOf(document.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const step = e.key === "ArrowDown" ? 1 : -1;
          all[(i + step + all.length) % all.length].focus();
        } else if (e.key === "Escape") {
          e.stopPropagation();
          open(false);
          btn.focus();
        }
      });
      document.addEventListener("click", (e) => {
        if (!box.contains(e.target)) open(false);
      });

      return { get: () => picked, set };
    }

    function slots(name, onPick) {
      const group = $(`[data-slots="${name}"]`, root);
      const buttons = $$("[data-slot]", group);
      let picked = "";

      function set(slot) {
        picked = slot || "";
        buttons.forEach((b) => {
          const on = b.dataset.slot === picked;
          b.setAttribute("aria-checked", String(on));
          b.tabIndex = on || (!picked && b === buttons[0]) ? 0 : -1;
        });
      }

      group.addEventListener("click", (e) => {
        const b = e.target.closest("[data-slot]");
        if (!b) return;
        set(b.dataset.slot);
        onPick();
      });
      group.addEventListener("keydown", (e) => {
        if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
        e.preventDefault();
        const i = buttons.indexOf(document.activeElement);
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        const next = buttons[(i + step + buttons.length) % buttons.length];
        next.focus();
        next.click();
      });

      set("");
      return { get: () => picked, set };
    }

    const bookDate = picker("book", sync);
    const bookTime = slots("book", sync);
    const moveDate = picker("move", sync);
    const moveTime = slots("move", sync);

    const gates = {
      slots: () => bookDate.get() && bookTime.get(),
      property: () => questions.every((q) => $(`input[name="${q.name}"]:checked`, root)),
      reschedule: () => moveDate.get() && moveTime.get() && moveReason.value,
      cancel: () => cancelReason.value,
    };

    function sync() {
      $$("[data-gate]", root).forEach((btn) => {
        if (btn.getAttribute("aria-busy") !== "true") btn.disabled = !gates[btn.dataset.gate]();
      });
    }

    function answers() {
      return questions.map((q) => ({ label: q.label, value: $(`input[name="${q.name}"]:checked`, root)?.value || "" }));
    }

    const needs = () => $$("[data-chips] [aria-pressed='true']", root).map((chip) => chip.textContent.trim());

    function fill(view, key, text) {
      $$(`[data-out="${key}"]`, $(`[data-view="${view}"]`, root)).forEach((el) => {
        el.textContent = text;
      });
    }

    function paintReview() {
      fill("review", "when", when({ date: bookDate.get(), time: bookTime.get() }));
      const dl = $('[data-out="answers"]', root);
      dl.replaceChildren(
        ...answers().map((a) => {
          const row = document.createElement("div");
          const dt = document.createElement("dt");
          const dd = document.createElement("dd");
          dt.textContent = `${a.label}:`;
          dd.textContent = a.value;
          row.append(dt, dd);
          return row;
        })
      );
      const box = $('[data-out="needs"]', root);
      const list = needs();
      if (!list.length) {
        const p = document.createElement("p");
        p.className = "book-plain";
        p.textContent = "None";
        box.replaceChildren(p);
        return;
      }
      const ol = document.createElement("ol");
      ol.className = "book-needs";
      list.forEach((need) => {
        const li = document.createElement("li");
        li.textContent = need;
        ol.append(li);
      });
      box.replaceChildren(ol);
    }

    function show(view, focus = true) {
      $$("[data-view]", root).forEach((section) => {
        section.hidden = section.dataset.view !== view;
      });
      title.textContent = TITLES[view];
      const step = STEPS[view];
      steps.hidden = !step;
      if (step) {
        $("[data-book-step]", root).textContent = `Step ${step[0]} of 3: ${step[1]}`;
        const bar = $("[data-book-progress]", root);
        bar.setAttribute("aria-valuenow", String(step[0]));
        bar.setAttribute("aria-valuetext", `Step ${step[0]} of 3`);
        $$("span", bar).forEach((seg, i) => seg.classList.toggle("is-on", i < step[0]));
      }
      if (view === "review") paintReview();
      if (view === "manage") fill("manage", "when", when(saved()));
      if (view === "reschedule-review") {
        fill("reschedule-review", "new-when", when({ date: moveDate.get(), time: moveTime.get() }));
        fill("reschedule-review", "move-reason", moveReason.value);
      }
      sync();
      if (focus) {
        heading.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
    }

    function resetBooking() {
      bookDate.set("");
      bookTime.set("");
      $$("[data-question] input", root).forEach((input) => {
        input.checked = false;
      });
      $$("[data-chips] [aria-pressed]", root).forEach((chip) => chip.setAttribute("aria-pressed", "false"));
    }

    function openModal(id) {
      const m = MODALS[id];
      const badge = $("[data-modal-badge]", modal);
      badge.hidden = !m.tone;
      badge.className = `book-badge ${m.tone === "alert" ? "is-alert" : "is-ok"}`;
      badge.innerHTML = m.tone === "alert" ? ICON_ALERT : m.tone ? ICON_OK : "";
      $("[data-modal-title]", modal).textContent = m.title;
      $("[data-modal-text]", modal).textContent = m.text;
      $("[data-modal-note]", modal).hidden = !m.note;
      const actions = $("[data-modal-actions]", modal);
      actions.classList.toggle("is-single", m.actions.length === 1);
      actions.replaceChildren(
        ...m.actions.map(([label, act, kind]) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `btn btn-${kind}`;
          btn.dataset.modalAct = act;
          btn.textContent = label;
          return btn;
        })
      );
      if (modal.open) modal.close();
      modal.showModal();
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.close();
        return;
      }
      const btn = e.target.closest("[data-modal-act]");
      if (!btn) return;
      const act = btn.dataset.modalAct;
      modal.close();
      if (act === "home") location.href = "portal.html";
      else if (act === "manage") show("manage");
      else if (act === "rebook") show("slots");
      else if (act === "contact") toast("Contact us isn't part of this demo yet");
    });

    const BUSY = { book: "Booking…", reschedule: "Rescheduling…", cancel: "Cancelling…" };

    function submit(kind, btn) {
      if (kind === "book" && scenario() === "online") {
        openModal("online");
        return;
      }
      const label = btn.textContent;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = BUSY[kind];
      setTimeout(() => {
        btn.textContent = label;
        btn.removeAttribute("aria-busy");
        btn.disabled = false;
        sync();
        if (scenario() === "fail") {
          openModal(`${kind}-error`);
          return;
        }
        if (kind === "book") {
          store({ date: bookDate.get(), time: bookTime.get(), answers: answers(), needs: needs() });
          show("manage", false);
          openModal("booked");
        } else if (kind === "reschedule") {
          store({ ...saved(), date: moveDate.get(), time: moveTime.get(), reason: moveReason.value });
          show("manage", false);
          openModal("rescheduled");
        } else {
          sessionStorage.removeItem(STORE);
          resetBooking();
          show("slots", false);
          openModal("cancelled");
        }
      }, 700);
    }

    root.addEventListener("click", (e) => {
      const next = e.target.closest("[data-next]");
      if (next) {
        show(next.dataset.next);
        return;
      }
      const chip = e.target.closest("[data-chips] [aria-pressed]");
      if (chip) {
        chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
        return;
      }
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const kind = act.dataset.act;
      if (kind === "start-reschedule" || kind === "start-cancel") {
        if (scenario() === "notice") {
          show("notice");
          return;
        }
        if (kind === "start-reschedule") {
          moveDate.set("");
          moveTime.set("");
          moveReason.value = "";
          show("reschedule");
        } else {
          cancelReason.value = "";
          show("cancel");
        }
        return;
      }
      submit(kind, act);
    });

    root.addEventListener("change", sync);

    function start() {
      if (modal.open) modal.close();
      if (saved()) {
        show("manage", false);
        return;
      }
      if (scenario() === "no-slots") {
        show("no-slots", false);
        return;
      }
      show("slots", false);
      if (scenario() === "online") openModal("online");
    }

    function paintScenario() {
      const id = scenario();
      $$("[data-book-scenario]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.bookScenario === id)));
    }

    document.addEventListener("click", (e) => {
      const choice = e.target.closest("[data-book-scenario]");
      if (choice) {
        sessionStorage.setItem(SCENARIO, choice.dataset.bookScenario);
        paintScenario();
        start();
        return;
      }
      if (e.target.closest("[data-book-reset]")) {
        sessionStorage.removeItem(STORE);
        resetBooking();
        start();
        toast("The booked appointment was cleared");
      }
    });

    paintScenario();
    start();
  }

  /* ---------- Tariff journeys: change, renewal, pay on bill to Direct Debit ---------- */

  function initTariffJourney() {
    const root = $("[data-tj]");
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const EXIT_URLS = { home: "portal.html", account: "account.html" };
    const exitUrl = EXIT_URLS[params.get("from")] || "tariff.html";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SCENARIO_FOR = { renewal: "renewal", dd: "pob" };
    const JOURNEY_FOR = { change: "change", renewal: "renewal", pob: "dd" };
    const DESC = "[Two-line tariff description. Short summary of what makes this tariff different and who it suits best.]";
    const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
    const FUEL_ICON = {
      elec: '<svg class="icon" viewBox="0 0 18 18"><path d="M10.2 1.2 3.4 10.2h4.2L7.2 16.8l7.4-9.6H10z" /></svg>',
      gas: '<svg class="icon" viewBox="0 0 18 18"><path d="M9 16.2c2.6-1.6 4.2-4 4.2-6.6 0-2.2-1.1-3.6-2.2-5.1-.3 1.8-1.2 2.6-2 2.6.2-2.2-.6-4-2.2-5.6-.2 2.6-.8 4.1-2.2 5.5C3.4 8.4 2.6 9.8 2.6 11.4c0 3 2.6 4.8 6.4 4.8z" /></svg>',
    };
    const GROUPS = [
      ["fixed", "Fixed tariffs"],
      ["variable", "Variable tariffs"],
      ["smart", "Smart tariffs"],
    ];
    const JOURNEYS = {
      change: {
        title: "Change tariff",
        steps: ["Choose tariff", "Review and confirm"],
        list: ["fx1", "fx2", "vr1", "cur", "sm1"],
        note: "Compare the tariffs available to you with your current one.",
        options: "Other tariffs you can switch to",
        summary: "Your new tariff",
        submit: "Confirm tariff change",
        successTitle: "Your tariff change is confirmed",
        toast: "Tariff change confirmed",
      },
      renewal: {
        title: "Renew your tariff",
        steps: ["Choose tariff", "Review and confirm"],
        list: ["fx1", "fx2", "fx3", "vr1"],
        note: "Choose your next tariff by [date]. If you do nothing, you’ll move to our [standard variable tariff name].",
        options: "Your renewal options",
        summary: "Your renewal",
        submit: "Confirm renewal",
        successTitle: "Your renewal is confirmed",
        toast: "Renewal confirmed",
      },
      dd: {
        title: "Set up Direct Debit",
        steps: ["Choose tariff", "Set up Direct Debit", "Review and confirm"],
        list: ["fx1", "fx2", "vr1", "sm1"],
        note: "To pay by Direct Debit, you’ll first change to a Direct Debit tariff.",
        options: "Choose a Direct Debit tariff",
        summary: "Your new tariff",
        submit: "Confirm and switch",
        successTitle: "You’re set up to pay by Direct Debit",
        toast: "Direct Debit set up",
      },
    };
    const STEP_OF = { pick: 0, confirm: 1, bank: 1, review: 2 };

    let journey = params.get("journey");
    if (!JOURNEYS[journey]) journey = JOURNEY_FOR[tariffScenario()];
    if (SCENARIO_FOR[journey] && tariffScenario() !== SCENARIO_FOR[journey]) {
      sessionStorage.setItem(TARIFF_KEY, SCENARIO_FOR[journey]);
      sessionStorage.removeItem(TARIFF_OUTCOME_KEY);
      paintTariffControls();
    }

    let state;
    const heading = $("[data-tj-heading]", root);
    const ordinal = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
    const J = () => JOURNEYS[journey];
    const outcome = () => (journey === "change" && tariffScenario() !== "change" ? "ok" : tariffOutcome());
    const sel = () => TARIFFS[state.sel];
    const fill = (key, text) => $$(`[data-out="${key}"]`, root).forEach((el) => (el.textContent = text));
    const amountText = () => gbp((sel() ? sel().month : 0) + state.amount);

    function fresh() {
      const done = tariffDone();
      const retry = journey === "dd" && TARIFFS[done.partial] ? done.partial : null;
      return {
        view: retry ? "bank" : "pick",
        sel: retry,
        retry: Boolean(retry),
        prev: journey === "renewal" && TARIFFS[done.renewal] ? done.renewal : null,
        gone: new Set(),
        open: new Set(),
        amount: 0,
        day: null,
        compare: false,
        failed: false,
        bankFailed: false,
        busy: false,
        dirty: false,
      };
    }

    function rateRows(t, fuel) {
      const rows = [["Standing charge", "per day"]];
      if (fuel === "elec" && t.dayNight) rows.push(["Day rate", "per kWh"], ["Night rate", "per kWh"]);
      else rows.push(["Unit rate", "per kWh"]);
      return rows;
    }

    function rateCards(t, level = 3) {
      return t.fuels
        .map(
          (fuel) => `
          <article class="rate-card">
            <h${level} class="rate-head"><span class="fuel-tile" aria-hidden="true">${FUEL_ICON[fuel]}</span>${fuel === "elec" ? "Electricity" : "Gas"}</h${level}>
            <dl class="rate-list">
              ${rateRows(t, fuel)
                .map(([label, unit], i) => `<div><dt>${label}</dt><dd>${pence(t.rates[fuel][i])} <span>${unit}</span></dd></div>`)
                .join("")}
            </dl>
          </article>`
        )
        .join("");
    }

    function rateMini(t, level = 5) {
      const fuels = t.fuels
        .map(
          (fuel) => `
          <section class="tj-mini-fuel">
            <h${level}><span class="fuel-tile" aria-hidden="true">${FUEL_ICON[fuel]}</span>${fuel === "elec" ? "Electricity" : "Gas"}</h${level}>
            <dl>
              ${rateRows(t, fuel)
                .map(([label, unit], i) => `<div><dt>${label}</dt><dd><b>${pence(t.rates[fuel][i])}</b> ${unit}</dd></div>`)
                .join("")}
            </dl>
          </section>`
        )
        .join("");
      return `<div class="tj-mini-rates">${fuels}</div>`;
    }

    function usageLine(t) {
      return `<p class="tj-usage">Est. usage · Electricity 9,185 kWh a year${t.fuels.includes("gas") ? " · Gas 17,000 kWh a year" : ""}</p>`;
    }

    function facts(rows) {
      return rows.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join("");
    }

    function tariffFacts(t, start) {
      return facts([
        ["Contract type", t.kind === "Smart" ? "Fixed" : t.kind],
        ...(start ? [["Start date", start]] : []),
        ["End date", t.end],
        ["Exit fees", t.exit || "No exit fees"],
        ["Payment method", "Direct Debit"],
      ]);
    }

    function details(t, level = 3) {
      return `
        <dl class="tj-facts">${tariffFacts(t)}</dl>
        <div class="rate-cards">${rateCards(t, level)}</div>
        <p class="tj-usage">Est. usage · Electricity 9,185 kWh a year${t.fuels.includes("gas") ? " · Gas 17,000 kWh a year" : ""}</p>`;
    }

    function currentTariff() {
      const fixed = journey === "renewal" && !state.moved;
      return {
        name: journey === "renewal" ? (fixed ? "[Current fixed tariff name]" : "[Standard variable tariff name]") : "Fair Variable Dual",
        type: fixed ? "Fixed" : "Variable",
        pay: journey === "dd" ? "Pay on bill" : "Direct Debit",
        rows: fixed
          ? [["Contract type", "Fixed"], ["Start date", "[start date]"], ["End date", "[end date]"], ["Exit fees", TARIFFS.curFixed.exit]]
          : [["Contract type", "Variable"], ["Start date", journey === "renewal" ? "[end date]" : "24 June 2024"], ["End date", "No end date"], ["Exit fees", "No exit fees"]],
      };
    }

    function cardCta(id, t) {
      if (t.current) return `<span class="tj-card-state">Your current tariff</span>`;
      if (id === state.prev) return `<span class="tj-card-state">Your renewal choice</span>`;
      if (t.off || state.gone.has(id)) return `<span class="tj-card-state is-off">Not available right now</span>`;
      const on = state.sel === id;
      return `<button type="button" class="btn btn-primary tj-choose" data-tj-choose="${id}" aria-label="Choose ${t.name}">${on ? "✓ Selected" : "Choose this tariff"}</button>`;
    }

    function card(id) {
      const t = TARIFFS[id];
      const open = state.open.has(id);
      const off = t.off || state.gone.has(id);
      const cmp = t.current
        ? ""
        : `<span class="tj-compare ${t.cmp === "cheaper" ? "is-cheaper" : "is-more"}">£${t.diff} a year ${t.cmp === "cheaper" ? "cheaper" : "more"}</span>`;
      const tick = '<svg class="icon" viewBox="0 0 14 14" aria-hidden="true"><polyline points="2.5,7.5 5.5,10.5 11.5,3.5" /></svg>';
      const points = [t.fuels.includes("gas") ? "Electricity and gas" : "Electricity only", t.term, "Pay by Direct Debit", t.exit ? `Exit fees of ${t.exit}` : "No exit fees"];
      return `
        <article class="tj-card${state.sel === id ? " is-selected" : ""}${off ? " is-off" : ""}${t.current ? " is-current" : ""}" aria-labelledby="tj-card-${id}">
          <div class="tj-card-head">
            <h4 id="tj-card-${id}">${t.name}</h4>
            <div class="tj-tags">${t.best ? '<span class="tj-chip is-best">Best value</span>' : ""}<span class="tj-tag">${t.kind}</span></div>
          </div>
          <p class="tj-desc">${DESC}</p>
          <div class="tj-cost">
            <div class="tj-cost-main">
              <span class="sr-only">Estimated cost</span>
              <span><b>${gbp(t.month)}</b> a month</span>
              <span class="tj-cost-year">${gbp(t.month * 12)} a year (estimate)</span>
            </div>
            ${cmp}
          </div>
          <ul class="tj-points">${points.map((p) => `<li>${tick}${p}</li>`).join("")}</ul>
          <button type="button" class="link-btn tj-more-btn" data-tj-more="${id}" aria-expanded="${open}" aria-controls="tj-more-${id}">${open ? "Hide tariff rates" : "View tariff rates"}<svg class="icon tj-caret" viewBox="0 0 14 14" aria-hidden="true"><polyline points="2,5 7,10 12,5" /></svg></button>
          <div class="tj-more" id="tj-more-${id}"${open ? "" : " hidden"}>${rateMini(t)}${usageLine(t)}</div>
          <div class="tj-card-cta">${cardCta(id, t)}</div>
        </article>`;
    }

    function paintPick() {
      const J0 = J();
      const out = outcome();
      const blocked = (journey === "dd" && out === "inelig") || (journey === "renewal" && out === "noOptions");
      $("[data-tj-pick-note]", root).textContent = J0.note;
      const cur = currentTariff();
      fill("cur-name", cur.name);
      fill("cur-type", cur.type);
      fill("cur-pay", cur.pay);
      $("[data-tj-cur-facts]", root).innerHTML = facts(cur.rows);
      const curRates = cur.type === "Fixed" ? TARIFFS.curFixed : TARIFFS.cur;
      $("[data-tj-cur-more]", root).innerHTML = `<h3 class="tj-more-title">Tariff rates</h3>${rateMini(curRates, 4)}${usageLine(curRates)}`;
      $("[data-tj-inelig]", root).hidden = !(journey === "dd" && out === "inelig");
      $("[data-tj-no-options]", root).hidden = !(journey === "renewal" && out === "noOptions");
      $("[data-tj-options]", root).hidden = blocked;
      $("[data-tj-options-title]", root).textContent = J0.options;
      $("[data-tj-default]", root).hidden = journey !== "renewal";
      $("[data-tj-groups]", root).innerHTML = GROUPS.map(([group, label]) => {
        const ids = J0.list.filter((id) => TARIFFS[id].group === group);
        if (!ids.length) return "";
        return `<section class="tj-group" aria-labelledby="tj-group-${group}"><h3 id="tj-group-${group}">${label}</h3><div class="tj-cards">${ids.map(card).join("")}</div></section>`;
      }).join("");
    }

    function paintConfirm() {
      const t = sel();
      const out = outcome();
      const unavailable = journey === "change" && out === "unavailable" && state.gone.has(state.sel);
      root.classList.toggle("is-unavailable", unavailable);
      $("[data-tj-unavailable]", root).hidden = !unavailable;
      $("[data-tj-changing]", root).hidden = !(journey === "renewal" && state.prev && state.prev !== state.sel);
      $("[data-tj-moved]", root).hidden = !state.moved;
      $("[data-tj-moved-note]", root).hidden = !state.moved;
      $("[data-tj-renewal-only]", root).hidden = journey !== "renewal";
      $("[data-tj-summary-label]", root).textContent = J().summary;
      fill("prev-name", state.prev ? TARIFFS[state.prev].name : "");
      fill("sel-kind", t.kind);
      $("[data-tj-sel-facts]", root).innerHTML = tariffFacts(t, "[date]");
      $("[data-tj-rates]", root).innerHTML = rateCards(t);
      $('[data-tj-submit="confirm"]', root).textContent = J().submit;
      paintCompare();
    }

    const CMP_ICON = {
      cost: '<svg class="icon" viewBox="0 0 18 18"><rect x="1.5" y="4" width="15" height="10.5" rx="2" /><path d="M1.5 7.5h15M5 11.5h3" /></svg>',
      contract: '<svg class="icon" viewBox="0 0 18 18"><path d="M4 1.5h6.5L14 5v11.5H4z" /><path d="M10.5 1.5V5H14M6.5 9h5M6.5 12h5" /></svg>',
      down: '<svg class="icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" /></svg>',
      up: '<svg class="icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" /></svg>',
    };

    function diffNote(cur, next, format) {
      const gap = Math.round((next - cur) * 100) / 100;
      if (!gap) return '<span class="tj-diff">No change</span>';
      const cheaper = gap < 0;
      return `<span class="tj-diff ${cheaper ? "is-cheaper" : "is-more"}">${cheaper ? CMP_ICON.down : CMP_ICON.up}${format(Math.abs(gap))} ${cheaper ? "less" : "more"}</span>`;
    }

    function compareVerdict(cur, curT, t) {
      const yearGap = Math.round((t.month - curT.month) * 1200) / 100;
      const monthGap = Math.abs(Math.round((t.month - curT.month) * 100) / 100);
      if (!yearGap) return `<div class="tj-verdict"><b>Costs about the same as ${cur.name}<span class="tj-est" aria-hidden="true">*</span></b></div>`;
      const cheaper = yearGap < 0;
      return `
        <div class="tj-verdict ${cheaper ? "is-cheaper" : "is-more"}">
          <span class="tj-verdict-ico" aria-hidden="true">${cheaper ? CMP_ICON.down : CMP_ICON.up}</span>
          <div>
            <b>You’d pay about ${gbp(Math.abs(yearGap))} ${cheaper ? "less" : "more"} a year<span class="tj-est" aria-hidden="true">*</span></b>
            <span>That’s ${gbp(monthGap)} a month ${cheaper ? "less" : "more"} than ${cur.name}.</span>
          </div>
        </div>`;
    }

    function compareTable(t) {
      const cur = currentTariff();
      const curT = cur.type === "Fixed" ? TARIFFS.curFixed : TARIFFS.cur;
      const muted = (text) => `<span class="tj-cmp-none">${text}</span>`;
      const row = (label, now, next, note) => `
        <tr>
          <th scope="row">${label}</th>
          <td>${now}</td>
          <td class="is-new">${next}${note ?? (now === next && !now.includes("[") ? '<span class="tj-diff">No change</span>' : "")}</td>
        </tr>`;
      const group = (label, icon, fill = false) => `
        <tr class="tj-compare-group">
          <th scope="colgroup" colspan="2"><span class="tj-cmp-ico${fill ? " is-fill" : ""}" aria-hidden="true">${icon}</span>${label}</th>
          <td class="is-new"></td>
        </tr>`;
      const rates = ["elec", "gas"]
        .filter((fuel) => curT.fuels.includes(fuel) || t.fuels.includes(fuel))
        .map((fuel) => {
          const curRows = curT.fuels.includes(fuel) ? rateRows(curT, fuel).map(([label]) => label) : [];
          const newRows = t.fuels.includes(fuel) ? rateRows(t, fuel).map(([label]) => label) : [];
          const labels = [
            ["Standing charge", "per day"],
            ["Day rate", "per kWh"],
            ["Night rate", "per kWh"],
            ["Unit rate", "per kWh"],
          ].filter(([label]) => curRows.includes(label) || newRows.includes(label));
          return `
            <tbody>
              ${group(fuel === "elec" ? "Electricity rates" : "Gas rates", FUEL_ICON[fuel], true)}
              ${labels
                .map(([label, unit]) => {
                  const a = curRows.indexOf(label);
                  const b = newRows.indexOf(label);
                  const now = a < 0 ? muted("Not on this tariff") : pence(curT.rates[fuel][a]);
                  const next = b < 0 ? muted("Not on this tariff") : pence(t.rates[fuel][b]);
                  const note = a < 0 || b < 0 ? "" : diffNote(curT.rates[fuel][a], t.rates[fuel][b], pence);
                  return row(`${label} <span class="tj-cmp-unit">${unit}</span>`, now, next, note);
                })
                .join("")}
            </tbody>`;
        })
        .join("");
      return `
        ${compareVerdict(cur, curT, t)}
        <table class="tj-compare-table">
          <thead>
            <tr>
              <td></td>
              <th scope="col"><span class="tj-cmp-who">Your tariff now</span>${cur.name}</th>
              <th scope="col" class="is-new"><span class="tj-cmp-who">Your new tariff</span>${t.name}</th>
            </tr>
          </thead>
          <tbody>
            ${group("Estimated cost", CMP_ICON.cost)}
            ${row(`Monthly<span class="tj-est" aria-hidden="true">*</span>`, gbp(curT.month), gbp(t.month), diffNote(curT.month, t.month, gbp))}
            ${row(`Yearly<span class="tj-est" aria-hidden="true">*</span>`, gbp(curT.month * 12), gbp(t.month * 12), diffNote(curT.month * 12, t.month * 12, gbp))}
          </tbody>
          <tbody>
            ${group("Contract", CMP_ICON.contract)}
            ${row("Contract type", cur.type, t.kind === "Smart" ? "Fixed" : t.kind)}
            ${row("End date", curT.end, t.end)}
            ${row("Exit fees", curT.exit || "No exit fees", t.exit || "No exit fees")}
            ${row("Payment method", cur.pay, "Direct Debit")}
          </tbody>
          ${rates}
        </table>`;
    }

    function paintCompare() {
      const section = $(`[data-tj-view="${state.view}"]`, root);
      const toggle = $("[data-tj-compare-toggle]", section);
      if (!toggle) return;
      const on = state.compare;
      toggle.setAttribute("aria-checked", String(on));
      $("[data-tj-compare-panel]", section).hidden = !on;
      $$("[data-tj-sel-facts], [data-tj-rates-section]", section).forEach((el) => (el.hidden = on));
      if (on) $("[data-tj-compare-table]", section).innerHTML = compareTable(sel());
    }

    function paintBank() {
      $("[data-tj-retry]", root).hidden = !state.retry;
      $("[data-tj-change-tariff]", root).hidden = state.retry;
      fill("amount", amountText());
      const amountInput = $("[data-tj-amount-input]", root);
      if (document.activeElement !== amountInput) amountInput.value = (sel().month + state.amount).toFixed(2);
      $("[data-tj-recommended]", root).hidden = state.amount !== 0;
      $("[data-tj-below]", root).hidden = state.amount >= 0;
      const daySelect = $("[data-tj-day-select]", root);
      if (!daySelect.options.length) {
        daySelect.innerHTML = `<option value="">Choose a date</option>${DAYS.map((day) => `<option value="${day}">${ordinal(day)} of the month</option>`).join("")}`;
      }
      daySelect.value = state.day ? String(state.day) : "";
      $("[data-tj-day-summary]", root).hidden = !state.day;
      fill("day", state.day ? ordinal(state.day) : "");
    }

    function field(name) {
      return $(`[data-tj-field="${name}"]`, root);
    }

    function paintReview() {
      const t = sel();
      const acct = field("acct").value;
      const rows = [
        ["Current tariff", "Fair Variable Dual (Pay on bill)", '<span class="tj-tag is-leave">Leaving</span>', ""],
        ["New tariff", t.name, '<span class="tj-tag is-join">Joining</span><button type="button" class="link-btn" data-tj-details="selected">View tariff details</button>', state.retry ? "" : "pick"],
        ["Direct Debit amount", amountText(), '<button type="button" class="link-btn" data-tj-review-open>Your Direct Debit may be reviewed</button>', "bank"],
        ["Payment date", `${ordinal(state.day)} of every month`, "", "bank"],
        ["Bank details", `${field("first").value.trim()} ${field("last").value.trim()}`, `<span>Account ending •••• ${acct.slice(-4)}</span>`, "bank"],
      ];
      $("[data-tj-review]", root).innerHTML = rows
        .map(
          ([dt, value, extra, edit]) => `
          <div>
            <dt>${dt}</dt>
            <dd><b>${value}</b>${extra ? `<span class="tj-review-extra">${extra}</span>` : ""}</dd>
            ${edit ? `<button type="button" class="link-btn tj-edit" data-tj-go="${edit}" aria-label="Edit ${dt.toLowerCase()}">Edit</button>` : ""}
          </div>`
        )
        .join("");
      paintCompare();
    }

    function paintOutcome(view) {
      const t = sel();
      const dd = journey === "dd";
      if (view === "success") {
        fill("success-title", J().successTitle);
        fill("success-text", dd ? `${t.name} starts on [date]. Your first payment of ${amountText()} is on or around [date].` : `${t.name} starts on [date].`);
        const steps = dd
          ? ["We’ll send a confirmation email within 24 hours.", "[Advance notice of first collection – Billing to confirm]", "Your payment method on Your tariff will show Direct Debit."]
          : ["We’ll send a confirmation email within 24 hours.", "Your new rates apply from [date]."];
        $("[data-tj-next-steps]", root).innerHTML = steps.map((s) => `<li>${s}</li>`).join("");
      }
      if (view === "error") {
        fill("error-title", dd ? "We couldn’t set up your Direct Debit" : "Something went wrong");
        fill(
          "error-text",
          dd
            ? "Something went wrong on our side. We’ve kept your details, apart from your account number. Please try again or contact us if this keeps happening."
            : "We couldn’t update your tariff right now. Please try again or contact us if this keeps happening."
        );
      }
    }

    function paintAgree(view) {
      const section = $(`[data-tj-view="${view}"]`, root);
      const t = sel();
      const exitRow = $("[data-tj-exit-row]", section);
      exitRow.hidden = !t || !t.exit;
      const agree = $("[data-tj-agree]", section).checked;
      const exit = exitRow.hidden || $("[data-tj-exit]", section).checked;
      const submit = $("[data-tj-submit]", section);
      submit.disabled = state.busy || !(agree && exit);
      if (state.busy) submit.textContent = "Confirming…";
      else submit.textContent = view === "confirm" ? J().submit : "Confirm and switch";
    }

    function paintSteps() {
      const steps = J().steps;
      const idx = STEP_OF[state.view];
      const box = $("[data-tj-steps]", root);
      box.hidden = idx === undefined || journey === "change" || (journey !== "dd" && state.view === "bank");
      if (box.hidden) return;
      $("[data-tj-step]", root).textContent = `Step ${idx + 1} of ${steps.length}: ${steps[idx]}`;
      const bar = $("[data-tj-progress]", root);
      bar.setAttribute("aria-valuemax", String(steps.length));
      bar.setAttribute("aria-valuenow", String(idx + 1));
      bar.setAttribute("aria-valuetext", `Step ${idx + 1} of ${steps.length}`);
      bar.style.setProperty("--steps", steps.length);
      bar.innerHTML = steps.map((_, i) => `<span${i <= idx ? ' class="is-on"' : ""}></span>`).join("");
    }

    function lockAddress(locked) {
      $$("[data-address-open]").forEach((btn) => {
        btn.disabled = locked;
        if (locked) btn.title = "Finish or cancel this change to switch address";
        else btn.removeAttribute("title");
      });
    }

    function show(view, focus = true) {
      state.view = view;
      $$("[data-tj-view]", root).forEach((section) => {
        section.hidden = section.dataset.tjView !== view;
      });
      const title = J().title;
      $("[data-tj-title]", root).textContent = title;
      $("[data-tj-crumb]", root).textContent = title;
      document.title = `${title} · Home Energy`;
      if (sel()) {
        fill("sel-month", gbp(sel().month));
        fill("sel-year", gbp(sel().month * 12));
        fill("exit-fee", sel().exitFee || "");
        fill("min-amount", gbp(sel().month));
      }
      if (view === "pick") paintPick();
      if (view === "confirm") paintConfirm();
      if (view === "bank") paintBank();
      if (view === "review") paintReview();
      if (view === "success" || view === "error") paintOutcome(view);
      if (view === "confirm" || view === "review") paintAgree(view);
      paintSteps();
      const finished = view === "success" || view === "partial";
      $$("[data-tj-leave]", root).forEach((el) => {
        if (el.matches("button")) el.hidden = finished;
      });
      lockAddress(!finished && view !== "error");
      if (focus) {
        heading.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
    }

    function start() {
      state = fresh();
      $$("[data-tj-agree], [data-tj-exit], [data-tj-holder]", root).forEach((box) => (box.checked = false));
      $$("[data-tj-field]", root).forEach((input) => {
        input.value = "";
        input.removeAttribute("aria-invalid");
      });
      $$("[data-tj-hint]", root).forEach((hint) => (hint.textContent = ""));
      $$("[data-tj-day-error], [data-tj-holder-error], [data-tj-bank-error]", root).forEach((el) => (el.hidden = true));
      $("[data-tj-paper]", root).hidden = false;
      fill("sel-name", state.sel ? sel().name : "");
      show(state.view, false);
    }

    function leave() {
      if (state.dirty && !["success", "partial"].includes(state.view)) {
        $("[data-tj-leave-modal]", root).showModal();
        return;
      }
      location.href = exitUrl;
    }

    function finish() {
      sessionStorage.setItem(TOAST_KEY, state.view === "partial" ? JOURNEYS.change.toast : J().toast);
      location.href = params.get("from") === "account" ? "account.html" : "tariff.html";
    }

    function openDrawer() {
      $("[data-tj-drawer-title]", root).textContent = sel().name;
      $("[data-tj-drawer-body]", root).innerHTML = details(sel());
      $("[data-tj-drawer]", root).showModal();
    }

    function toggleDisclosure(btn) {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      document.getElementById(btn.getAttribute("aria-controls")).hidden = !open;
      const label = $("[data-tj-toggle-label]", btn);
      if (label) label.textContent = open ? "Hide tariff details" : "View tariff details";
    }

    function submit(view) {
      const out = outcome();
      state.busy = true;
      paintAgree(view);
      setTimeout(() => {
        state.busy = false;
        if (journey === "change" && out === "unavailable" && !state.gone.size) {
          state.gone.add(state.sel);
          paintAgree(view);
          paintConfirm();
          heading.focus({ preventScroll: true });
          window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
          return;
        }
        if (journey === "renewal" && out === "closed") {
          setTariffDone({ closed: true });
          location.href = "tariff.html";
          return;
        }
        if (out === "fail" && !state.failed) {
          state.failed = true;
          show("error");
          return;
        }
        if (journey === "dd" && out === "partial" && !state.retry) {
          setTariffDone({ partial: state.sel });
          state.retry = true;
          show("partial");
          return;
        }
        if (journey === "change") setTariffDone({ change: state.sel });
        if (journey === "renewal") setTariffDone({ renewal: state.sel, closed: false });
        if (journey === "dd") setTariffDone({ dd: state.sel, partial: null });
        show("success");
      }, 1200);
    }

    function validateBank() {
      const checks = {
        first: (v) => (v.trim() ? "" : "Enter the account holder’s first name"),
        last: (v) => (v.trim() ? "" : "Enter the account holder’s last name"),
        acct: (v) => (/^\d{8}$/.test(v) ? "" : "Account number must be 8 digits"),
        sort: (v) => (/^\d{2}-\d{2}-\d{2}$/.test(v) ? "" : "Enter a valid sort code, like 00-00-00"),
      };
      let firstBad = null;
      Object.entries(checks).forEach(([name, check]) => {
        const input = field(name);
        const message = check(input.value);
        $(`[data-tj-hint="${name}"]`, root).textContent = message;
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
        if (message && !firstBad) firstBad = input;
      });
      const dayError = $("[data-tj-day-error]", root);
      dayError.hidden = Boolean(state.day);
      const daySelect = $("[data-tj-day-select]", root);
      if (state.day) daySelect.removeAttribute("aria-invalid");
      else daySelect.setAttribute("aria-invalid", "true");
      const holder = $("[data-tj-holder]", root).checked;
      $("[data-tj-holder-error]", root).hidden = holder;
      if (!state.day) {
        daySelect.focus();
        return false;
      }
      if (firstBad) {
        firstBad.focus();
        return false;
      }
      if (!holder) {
        $("[data-tj-holder]", root).focus();
        return false;
      }
      return true;
    }

    root.addEventListener("click", (e) => {
      const choose = e.target.closest("[data-tj-choose]");
      if (choose) {
        state.sel = choose.dataset.tjChoose;
        state.dirty = true;
        fill("sel-name", sel().name);
        if (journey === "renewal" && outcome() === "moved") state.moved = true;
        show(journey === "dd" ? "bank" : "confirm");
        return;
      }
      const more = e.target.closest("[data-tj-more]");
      if (more) {
        const id = more.dataset.tjMore;
        if (state.open.has(id)) state.open.delete(id);
        else state.open.add(id);
        paintPick();
        $(`[data-tj-more="${id}"]`, root).focus();
        return;
      }
      const go = e.target.closest("[data-tj-go]");
      if (go) {
        if (go.dataset.tjGo === "pick") root.classList.remove("is-unavailable");
        show(go.dataset.tjGo);
        return;
      }
      if (e.target.closest("[data-tj-back], [data-tj-leave]")) {
        e.preventDefault();
        leave();
        return;
      }
      if (e.target.closest("[data-tj-bank-back]")) {
        if (state.retry) leave();
        else show("pick");
        return;
      }
      const amount = e.target.closest("[data-tj-amount]");
      if (amount) {
        const total = Math.max(5, sel().month + state.amount + Number(amount.dataset.tjAmount));
        state.amount = Math.round((total - sel().month) * 100) / 100;
        state.dirty = true;
        paintBank();
        return;
      }
      if (e.target.closest("[data-tj-bank-next]")) {
        if (!validateBank()) return;
        const bankError = $("[data-tj-bank-error]", root);
        if (outcome() === "bankFail" && !state.bankFailed) {
          state.bankFailed = true;
          bankError.hidden = false;
          bankError.setAttribute("tabindex", "-1");
          bankError.focus();
          return;
        }
        bankError.hidden = true;
        show("review");
        return;
      }
      const submitBtn = e.target.closest("[data-tj-submit]");
      if (submitBtn && !submitBtn.disabled) {
        submit(submitBtn.dataset.tjSubmit);
        return;
      }
      if (e.target.closest("[data-tj-try-again]")) {
        if (journey === "dd") {
          field("acct").value = "";
          show("bank");
        } else {
          show("confirm");
          submit("confirm");
        }
        return;
      }
      if (e.target.closest("[data-tj-retry-dd]")) {
        field("acct").value = "";
        show("bank");
        return;
      }
      if (e.target.closest("[data-tj-finish]")) {
        finish();
        return;
      }
      if (e.target.closest("[data-tj-details]")) {
        openDrawer();
        return;
      }
      if (e.target.closest("[data-tj-compare-toggle]")) {
        state.compare = !state.compare;
        paintCompare();
        return;
      }
      const toggle = e.target.closest("[data-tj-toggle]");
      if (toggle) {
        toggleDisclosure(toggle);
        return;
      }
      if (e.target.closest("[data-tj-review-open]")) {
        $("[data-tj-review-modal]", root).showModal();
        return;
      }
      if (e.target.closest("[data-tj-review-close]")) {
        $("[data-tj-review-modal]", root).close();
        return;
      }
      if (e.target.closest("[data-tj-drawer-close]")) {
        $("[data-tj-drawer]", root).close();
        return;
      }
      if (e.target.closest("[data-tj-paper-close]")) {
        $("[data-tj-paper]", root).hidden = true;
        $('[data-tj-view="review"] [data-tj-agree]', root).focus();
        return;
      }
      if (e.target.closest("[data-tj-leave-confirm]")) {
        location.href = exitUrl;
        return;
      }
      if (e.target.closest("[data-tj-leave-cancel]")) {
        $("[data-tj-leave-modal]", root).close();
      }
    });

    root.addEventListener("change", (e) => {
      if (e.target.matches("[data-tj-agree], [data-tj-exit]")) {
        state.dirty = true;
        paintAgree(e.target.closest("[data-tj-view]").dataset.tjView);
      }
      if (e.target.matches("[data-tj-holder]")) {
        state.dirty = true;
        $("[data-tj-holder-error]", root).hidden = true;
      }
      if (e.target.matches("[data-tj-day-select]")) {
        state.day = Number(e.target.value) || null;
        state.dirty = true;
        $("[data-tj-day-error]", root).hidden = Boolean(state.day);
        if (state.day) e.target.removeAttribute("aria-invalid");
        paintBank();
      }
      if (e.target.matches("[data-tj-amount-input]")) {
        e.target.value = (sel().month + state.amount).toFixed(2);
      }
    });

    root.addEventListener("input", (e) => {
      if (e.target.matches("[data-tj-amount-input]")) {
        const cleaned = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
        if (cleaned !== e.target.value) e.target.value = cleaned;
        const typed = Number.parseFloat(cleaned);
        if (Number.isFinite(typed) && typed >= 5) {
          state.amount = Math.round((Math.min(typed, 2000) - sel().month) * 100) / 100;
          state.dirty = true;
          paintBank();
        }
        return;
      }
      const input = e.target.closest("[data-tj-field]");
      if (!input) return;
      state.dirty = true;
      if (input.dataset.tjField === "acct") input.value = input.value.replace(/\D/g, "").slice(0, 8);
      if (input.dataset.tjField === "sort") {
        const digits = input.value.replace(/\D/g, "").slice(0, 6);
        input.value = digits.match(/.{1,2}/g)?.join("-") || "";
      }
    });

    $$(".tj-drawer", root).forEach((dialog) =>
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      })
    );

    onTariffChange(() => {
      journey = JOURNEY_FOR[tariffScenario()];
      const url = new URL(location.href);
      url.searchParams.set("journey", journey);
      history.replaceState(null, "", url);
      start();
    });

    start();
  }

  function initPrototype() {
    const params = new URLSearchParams(location.search);
    if (CUSTOMERS[params.get("customer")]) sessionStorage.setItem(CUSTOMER_KEY, params.get("customer"));
    const panel = $("[data-proto-panel]");
    const toggle = $("[data-proto-toggle]");
    const menu = $(".proto-menu");
    if (!panel || !toggle || !menu) return;
    if ($("[data-account-menu]")) {
      const accountControls = document.createElement("div");
      accountControls.className = "proto-group";
      accountControls.innerHTML = `
        <p class="proto-note">Account button</p>
        <div class="proto-choices" role="radiogroup" aria-label="Account button">
          <button type="button" role="radio" data-account-mode="menu" aria-checked="false">Account menu</button>
          <button type="button" role="radio" data-account-mode="signout" aria-checked="false">Sign out only</button>
        </div>`;
      panel.append(accountControls);
    }
    const tariffControls = document.createElement("div");
    tariffControls.className = "proto-group";
    tariffControls.innerHTML = `
      <p class="proto-note">Tariff journey</p>
      <div class="proto-choices" role="radiogroup" aria-label="Tariff journey">
        ${Object.entries(TARIFF_SCENARIOS)
          .map(([value, label]) => `<button type="button" role="radio" data-tariff-scenario="${value}" aria-checked="false">${label}</button>`)
          .join("")}
      </div>
      <p class="proto-note" data-tariff-scenario-note></p>
      <p class="proto-note">Tariff outcome</p>
      <div class="proto-choices" role="radiogroup" aria-label="Tariff outcome" data-tariff-outcomes></div>
      <button type="button" class="link-btn" data-tariff-reset>Reset tariff journeys</button>`;
    if ($("[data-tariff-hero]")) {
      const typeControls = document.createElement("div");
      typeControls.className = "proto-group";
      typeControls.innerHTML = `
        <p class="proto-note">Page version</p>
        <div class="proto-choices" role="radiogroup" aria-label="Page version">
          <button type="button" role="radio" data-tariff-view="v1" aria-checked="false">Version 1</button>
          <button type="button" role="radio" data-tariff-view="v2" aria-checked="false">Version 2</button>
          <button type="button" role="radio" data-tariff-view="v3" aria-checked="false">Version 3</button>
        </div>
        <p class="proto-note">Tariff type</p>
        <div class="proto-choices" role="radiogroup" aria-label="Tariff type">
          <button type="button" role="radio" data-tariff-type="fixed" aria-checked="false">Fixed tariff</button>
          <button type="button" role="radio" data-tariff-type="variable" aria-checked="false">Variable tariff</button>
          <button type="button" role="radio" data-tariff-type="tou" aria-checked="false">Time of use tariff</button>
        </div>`;
      panel.append(typeControls);
    }
    panel.append(tariffControls);
    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-proto-toggle]")) {
        setOpen(panel.hidden);
        return;
      }
      const choice = e.target.closest("[data-customer]");
      if (choice) {
        setCustomer(choice.dataset.customer);
        return;
      }
      const accountMode = e.target.closest("[data-account-mode]");
      if (accountMode) {
        sessionStorage.setItem(ACCOUNT_MENU_KEY, accountMode.dataset.accountMode);
        paintAccountMenu();
        return;
      }
      const scenario = e.target.closest("[data-tariff-scenario]");
      if (scenario) {
        if (scenario.dataset.tariffScenario !== tariffScenario()) changeTariffPrototype(scenario.dataset.tariffScenario);
        return;
      }
      const view = e.target.closest("[data-tariff-view]");
      if (view) {
        if (view.dataset.tariffView !== tariffView()) setTariffView(view.dataset.tariffView);
        return;
      }
      const type = e.target.closest("[data-tariff-type]");
      if (type) {
        const current = tariffTou() ? "tou" : tariffFixed() ? "fixed" : "variable";
        if (type.dataset.tariffType !== current) setTariffType(type.dataset.tariffType);
        return;
      }
      const outcome = e.target.closest("[data-tariff-outcome]");
      if (outcome) {
        if (outcome.dataset.tariffOutcome !== tariffOutcome()) changeTariffPrototype(tariffScenario(), outcome.dataset.tariffOutcome);
        return;
      }
      if (e.target.closest("[data-tariff-reset]")) {
        changeTariffPrototype(tariffScenario(), tariffOutcome());
        toast("Tariff journeys reset");
        return;
      }
      if (!menu.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    paintCustomer();
    paintTariffControls();
    paintAccountMenu();
  }

  /* ---------- Account menu (header avatar) ---------- */

  const ACCOUNT_MENU_KEY = "he-account-menu";

  function accountMenuOff() {
    return sessionStorage.getItem(ACCOUNT_MENU_KEY) === "signout";
  }

  function paintAccountMenu() {
    const off = accountMenuOff();
    document.documentElement.classList.toggle("account-menu-off", off);
    $$("[data-account-mode]").forEach((btn) => btn.setAttribute("aria-checked", String((btn.dataset.accountMode === "signout") === off)));
    const toggle = $("[data-account-toggle]");
    if (!toggle) return;
    toggle.setAttribute("aria-label", off ? "Sign out of Keith Bastian's account" : "Account menu for Keith Bastian");
    if (off) {
      toggle.title = "Sign out";
      toggle.removeAttribute("aria-expanded");
      $("[data-account-pop]").hidden = true;
    } else {
      toggle.removeAttribute("title");
      toggle.setAttribute("aria-expanded", String(!$("[data-account-pop]").hidden));
    }
  }

  function initAccountMenu() {
    const wrap = $("[data-account-menu]");
    if (!wrap) return;
    const toggle = $("[data-account-toggle]", wrap);
    const pop = $("[data-account-pop]", wrap);
    const setOpen = (open) => {
      pop.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => {
      if (accountMenuOff()) {
        session.end();
        location.href = "index.html";
        return;
      }
      const open = pop.hidden;
      setOpen(open);
      if (open) $(".account-pop-item", pop).focus();
    });
    document.addEventListener("click", (e) => {
      if (!pop.hidden && !wrap.contains(e.target)) setOpen(false);
    });
    pop.addEventListener("click", (e) => {
      if (e.target.closest(".account-pop-item")) setOpen(false);
    });
    wrap.addEventListener("focusout", (e) => {
      if (!pop.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !pop.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    if (/\/account\.html$/.test(location.pathname)) {
      $$('a[href="account.html"]', document).forEach((link) => {
        if (link.closest("[data-account-pop], [data-account-new]")) link.setAttribute("aria-current", "page");
      });
    }
    paintAccountMenu();
  }

  function initPortal() {
    if (!$("[data-header]")) return;
    if (!session.get()) {
      location.replace("index.html");
      return;
    }
    const target = supplyTarget();
    initDates(target);
    initCountdown(target);
    initMenu();
    initAddress();
    initHeaderEdge();
    initTips();
    initCopy();
    initAccountMenu();
    initPrototype();
    initTariffJourney();
    initHomeTariff();
    const pendingToast = sessionStorage.getItem(TOAST_KEY);
    if (pendingToast) {
      sessionStorage.removeItem(TOAST_KEY);
      setTimeout(() => toast(pendingToast), 300);
    }
    initReadings();
    initBooking();
    initTariff();
    initBills();
    initMoveShared();
    initMovingOut();
    initAccount();
    initPsr();
    $$("[data-sign-out]").forEach((btn) =>
      btn.addEventListener("click", () => {
        session.end();
        location.href = "index.html";
      })
    );
  }

  /* ---------- Your account ---------- */

  const ACCOUNT_KEY = "he-account-v2";
  const ACCOUNT_LAYOUT_KEY = "he-account-layout";
  const PSR_CATEGORIES = [
    {
      id: "comm",
      label: "Communication support",
      icon: '<path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h9.6a1.7 1.7 0 0 1 1.7 1.7v6.1a1.7 1.7 0 0 1-1.7 1.7H8l-3.6 3v-3h-.2a1.7 1.7 0 0 1-1.7-1.7z" />',
      needs: ["Unable to communicate in English", "Speech impairment", "Additional presence preferred"],
    },
    {
      id: "hearing",
      label: "Hearing difficulties",
      icon: '<path d="M4.5 7a4.5 4.5 0 0 1 9 0c0 2.6-2.6 3.3-2.6 5.6a2.4 2.4 0 0 1-4.6 1" /><path d="M7 7.2a2 2 0 0 1 4 0" />',
      needs: ["Hearing impairment (including deaf)", "Unable to hear the doorbell or phone"],
    },
    {
      id: "visual",
      label: "Visual impairments",
      icon: '<path d="M1.5 9S4.2 4 9 4s7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5z" /><circle cx="9" cy="9" r="2.2" />',
      needs: ["Blind", "Partially sighted", "Need information in large print or braille"],
    },
    {
      id: "age",
      label: "Age related support",
      icon: '<path d="M9 15.5s-6-3.6-6-8.1A3.3 3.3 0 0 1 9 5.6a3.3 3.3 0 0 1 6 1.8c0 4.5-6 8.1-6 8.1z" />',
      needs: ["Pensionable age", "Unable to answer the door quickly"],
    },
    {
      id: "health",
      label: "Long-term health needs",
      icon: '<polyline points="1.5,9.5 5,9.5 7,4.5 10.5,14 12.5,9.5 16.5,9.5" />',
      needs: [
        "Chronic or serious illness",
        "Mental health condition",
        "Dementia or cognitive impairment",
        "Physical impairment or restricted movement",
        "Developmental condition",
        "Recovering from a stay in hospital",
      ],
    },
    {
      id: "medical",
      label: "Medical equipment dependency",
      icon: '<path d="M4 2.5v3.8a3.3 3.3 0 0 0 6.6 0V2.5" /><path d="M7.3 9.6v1.6a3.6 3.6 0 0 0 7.2 0V9.8" /><circle cx="14.5" cy="8.2" r="1.6" />',
      needs: [
        "Medically dependent on electricity",
        "Oxygen use",
        "Stair lift, hoist or electric bed",
        "Careline or telecare system",
        "Medicine that must be kept cold",
      ],
    },
    {
      id: "other",
      label: "Other support needs",
      icon: '<circle cx="9" cy="9" r="6.8" /><path d="M7.1 7.1a1.95 1.95 0 1 1 2.7 1.8c-.5.2-.8.6-.8 1.1v.5M9 12.7h.01" />',
      needs: ["Poor sense of smell or taste", "Temporary change in circumstances", "Something else"],
    },
  ];
  const PSR_NEEDS = PSR_CATEGORIES.flatMap((c) => c.needs);
  const READING_FREQ = { half: "Half-hourly", daily: "Daily", monthly: "Monthly" };
  const ACCOUNT_PAGES = ["login", "contact", "billing", "dd", "psr", "marketing", "smart", "support", "contactus", "faqs"];
  const accountDefaults = () => ({
    contact: { name: "Keith Bastian", email: "keith.bastian@gmail.com", mobile: "07700 900123", tel: "020 7123 4567" },
    username: "keith.bastian@gmail.com",
    mkt: { email: true, phone: false, sms: true },
    freq: "daily",
    dd: { set: null, holder: "Keith Bastian", last4: "4321", sortEnd: "21", day: 1 },
    psr: {
      reg: true,
      date: "12 January 2025",
      needs: ["Pensionable age", "Hearing impairment (including deaf)"],
      household: { pensioners: 1, children: 0, others: 1 },
      contact: "email",
      nominee: null,
      consent: true,
    },
    fail: false,
  });
  const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
  const phoneDigits = (v) => v.replace(/[\s()-]/g, "");
  const ACCOUNT_CHECKS = {
    name: (v) => Boolean(v.trim()),
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    mobile: (v) => /^(07\d{9}|\+447\d{9})$/.test(phoneDigits(v)),
    tel: (v) => !v.trim() || /^(0\d{9,10}|\+44\d{9,10})$/.test(phoneDigits(v)),
  };

  function initAccount() {
    const root = $("[data-acct]");
    if (!root) return;
    let state;
    try {
      state = { ...accountDefaults(), ...JSON.parse(sessionStorage.getItem(ACCOUNT_KEY)) };
    } catch {
      state = accountDefaults();
    }
    const save = () => sessionStorage.setItem(ACCOUNT_KEY, JSON.stringify(state));
    const mobile = matchMedia("(max-width: 720px)");
    const dialog = $("[data-acct-modal]", root);
    const modalBody = $("[data-acct-modal-body]", root);
    const modalSubmit = $("[data-acct-modal-submit]", root);
    let editing = null;
    let draft = {};
    let touched = {};
    let busy = null;
    let error = null;
    let modal = null;
    let md = {};
    let mt = {};
    let mstep = 1;
    let opener = null;
    let lastPage = "menu";

    const isSmart = () => customer() !== "trad";
    const ddSet = () => state.dd.set ?? (tariffScenario() !== "pob" || Boolean(tariffDone().dd));
    const needsTariffChange = () => tariffScenario() === "pob" && !tariffDone().dd;
    const later = (ms, fn) => setTimeout(fn, ms);

    function setBusy(btn, on) {
      const spin = $(".acct-spin", btn);
      if (on && !spin) btn.insertAdjacentHTML("afterbegin", '<span class="acct-spin" aria-hidden="true"></span>');
      if (!on && spin) spin.remove();
      btn.toggleAttribute("aria-busy", on);
    }

    /* Pages on mobile */

    /* Version 2 on desktop: overview tiles, each section opens in a side panel */
    const overview = () => !mobile.matches && sessionStorage.getItem(ACCOUNT_LAYOUT_KEY) === "v2";
    const drawerOutside = () => [$("[data-header]"), $(".side-nav"), $("[data-acct-profile]", root), $("[data-acct-overview]", root), $(".acct-title", root)];

    function page() {
      const id = location.hash.slice(1);
      const valid = ACCOUNT_PAGES.includes(id) && !(id === "smart" && !isSmart());
      if (overview()) return valid ? id : "overview";
      return mobile.matches && valid ? id : "menu";
    }

    function paintPage() {
      const current = page();
      const isOverview = overview();
      const drawer = isOverview && current !== "overview";
      root.classList.toggle("is-overview", isOverview);
      root.dataset.acctPage = current;
      document.documentElement.classList.toggle("acct-drawer-open", drawer);
      drawerOutside().forEach((el) => el && (el.inert = drawer));
      $("[data-acct-back]", root).hidden = current === "menu" || isOverview;
      $$("[data-acct-card]", root).forEach((card) => card.classList.toggle("is-current", card.dataset.acctCard === current));
      if (current === lastPage) return;
      if (editing) cancelEdit();
      if (isOverview) {
        if (drawer) {
          $(".acct-grid", root).scrollTop = 0;
          const heading = $(`[data-acct-card="${current}"] h2`, root);
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        } else {
          const tile = $(`.acct-tile[href="#${lastPage}"]`, root);
          if (tile) tile.focus();
        }
        lastPage = current;
        return;
      }
      window.scrollTo(0, 0);
      if (current === "menu") {
        const row = $(`.acct-row[href="#${lastPage}"]`, root);
        if (row) row.focus();
      } else {
        const heading = $(`[data-acct-card="${current}"] h2`, root);
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      lastPage = current;
    }

    function goBack() {
      if (history.state && history.state.acct) {
        history.back();
        return;
      }
      history.replaceState(null, "", location.pathname + location.search);
      paintPage();
    }

    /* Cards */

    function paintValues() {
      $$("[data-acct-value]", root).forEach((el) => (el.textContent = state.contact[el.dataset.acctValue] || "Not provided"));
      $$("[data-acct-username]", root).forEach((el) => (el.textContent = state.username));
      $$("[data-acct-freq]", root).forEach((el) => (el.textContent = READING_FREQ[state.freq]));
      $$("[data-acct-smart-only]", root).forEach((el) => (el.hidden = !isSmart()));
    }

    function paintPrefs() {
      const prefs = editing === "marketing" ? draft : state.mkt;
      $$("[data-acct-pref]", root).forEach((btn) => {
        btn.setAttribute("aria-checked", String(Boolean(prefs[btn.dataset.acctPref])));
        btn.setAttribute("aria-disabled", String(editing !== "marketing"));
      });
      const count = Object.values(prefs).filter(Boolean).length;
      $$("[data-acct-optin]", root).forEach((el) => (el.textContent = `${count} of 3 opted in`));
      $("[data-acct-mkt-none]", root).hidden = !(editing === "marketing" && count === 0);
    }

    function paintDd() {
      const set = ddSet();
      $$("[data-acct-dd]", root).forEach((el) => (el.hidden = el.dataset.acctDd !== (set ? "set" : "none")));
      $("[data-acct-dd-journey]", root).hidden = !needsTariffChange();
      $("[data-acct-dd-modal]", root).hidden = needsTariffChange();
      const values = { ...state.dd, day: `${ordinal(state.dd.day)} of each month` };
      $$("[data-acct-dd-value]", root).forEach((el) => (el.textContent = values[el.dataset.acctDdValue]));
    }

    function paintPsr() {
      const reg = state.psr.reg ? "yes" : "no";
      $$("[data-acct-psr]", root).forEach((el) => (el.hidden = el.dataset.acctPsr !== reg));
      $("[data-acct-psr-date]", root).textContent = state.psr.date;
      $("[data-acct-needs]", root).innerHTML = state.psr.needs.map((need) => `<li>${need}</li>`).join("");
    }

    function paintAll() {
      paintValues();
      paintPrefs();
      paintDd();
      paintPsr();
      paintProto();
      paintPage();
    }

    /* Inline editing: contact, marketing, smart */

    function editValid() {
      if (editing === "contact") {
        const changed = Object.keys(ACCOUNT_CHECKS).some((k) => draft[k] !== state.contact[k]);
        return changed && Object.entries(ACCOUNT_CHECKS).every(([k, check]) => check(draft[k]));
      }
      if (editing === "marketing") {
        const changed = Object.keys(state.mkt).some((k) => draft[k] !== state.mkt[k]);
        return changed && Object.values(draft).some(Boolean);
      }
      if (editing === "smart") return draft.freq !== state.freq;
      return false;
    }

    function paintContactErrors() {
      Object.entries(ACCOUNT_CHECKS).forEach(([k, check]) => {
        const bad = editing === "contact" && touched[k] && !check(draft[k]);
        const input = $(`[data-acct-input="${k}"]`, root);
        if (bad) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
        $(`[data-acct-err="${k}"]`, root).hidden = !bad;
      });
    }

    function paintEdit() {
      ["contact", "marketing", "smart"].forEach((k) => {
        const on = editing === k;
        $$(`[data-acct-view="${k}"]`, root).forEach((el) => (el.hidden = on));
        $$(`[data-acct-form="${k}"]`, root).forEach((el) => (el.hidden = !on));
        $(`[data-acct-error="${k}"]`, root).hidden = error !== k;
        const btn = $(`[data-acct-save="${k}"]`, root);
        btn.setAttribute("aria-disabled", String(!(on && editValid()) || Boolean(busy)));
        setBusy(btn, busy === k);
      });
      paintContactErrors();
      paintPrefs();
    }

    function startEdit(k) {
      editing = k;
      draft = k === "contact" ? { ...state.contact } : k === "marketing" ? { ...state.mkt } : { freq: state.freq };
      touched = {};
      error = null;
      if (k === "contact") $$("[data-acct-input]", root).forEach((input) => (input.value = draft[input.dataset.acctInput]));
      if (k === "smart") $(`input[name="acct-freq"][value="${draft.freq}"]`, root).checked = true;
      paintEdit();
      const first = { contact: "[data-acct-input]", marketing: "[data-acct-pref]", smart: 'input[name="acct-freq"]:checked' }[k];
      $(`[data-acct-card="${k}"] ${first}`, root).focus();
    }

    function cancelEdit() {
      const k = editing;
      editing = null;
      draft = {};
      error = null;
      paintEdit();
      const edit = k && $(`[data-acct-edit="${k}"]`, root);
      if (edit && !edit.closest("[hidden]")) edit.focus();
    }

    function saveEdit() {
      const k = editing;
      if (busy || !k) return;
      if (!editValid()) {
        if (k !== "contact") return;
        Object.keys(ACCOUNT_CHECKS).forEach((name) => (touched[name] = true));
        paintContactErrors();
        const bad = $('[data-acct-input][aria-invalid="true"]', root);
        if (bad) bad.focus();
        return;
      }
      busy = k;
      error = null;
      paintEdit();
      later(1000, () => {
        busy = null;
        if (state.fail) {
          error = k;
          paintEdit();
          return;
        }
        if (k === "contact") state.contact = { ...draft };
        if (k === "marketing") state.mkt = { ...draft };
        if (k === "smart") state.freq = draft.freq;
        save();
        editing = null;
        draft = {};
        paintValues();
        paintEdit();
        $(`[data-acct-edit="${k}"]`, root).focus();
        toast(k === "contact" ? "Your details have been updated" : "Your preferences have been updated");
      });
    }

    /* Pop-ups: username, password, bank, PSR */

    const field = (label, key, attrs = "", errorText = "") => `
      <label class="acct-field">${label}
        <input data-m="${key}" ${attrs} ${errorText ? `aria-describedby="acct-m-err-${key}"` : ""} />
        ${errorText ? `<span class="acct-field-error" id="acct-m-err-${key}" data-m-err="${key}" hidden>${errorText}</span>` : ""}
      </label>`;

    function modalInfo() {
      const masked = state.username.replace(/^(.).*(@.*)$/, "$1••••$2");
      return {
        username:
          mstep === 1
            ? { title: "Change username", sub: "Your username is the email address you use to log in.", btn: "Send code" }
            : { title: "Check your email", sub: `We’ve sent a 6-digit code to ${masked}. Enter it to confirm your new username.`, btn: "Verify and save" },
        password: { title: "Change password", sub: "", btn: "Save changes" },
        bank: ddSet()
          ? { title: "Change bank details", sub: "We’ll use these details for your next payment.", btn: "Save changes" }
          : { title: "Set up Direct Debit", sub: "Pay automatically each month.", btn: "Set up Direct Debit" },
        psr: state.psr.reg
          ? { title: "Update PSR details", sub: "Choose the support your household needs.", btn: "Save changes" }
          : { title: "Join the Priority Services Register", sub: "Choose the support your household needs.", btn: "Join the register" },
        psrRemove: { title: "Remove your registration?", sub: "", btn: "Remove registration" },
      }[modal];
    }

    function modalBodyHtml() {
      if (modal === "username" && mstep === 1)
        return (
          field("New username (email)", "u", 'type="email" autocomplete="email" spellcheck="false"', "Enter an email address, like name@example.com") +
          field("Confirm new username", "c", 'type="email" autocomplete="off" spellcheck="false"', "Usernames don’t match")
        );
      if (modal === "username")
        return `
          <label class="acct-field">6-digit code
            <input class="acct-code" data-m="code" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" maxlength="6" />
          </label>
          <button type="button" class="link-btn acct-resend" data-acct-resend>Send a new code</button>`;
      if (modal === "password")
        return `
          ${field("Current password", "cur", 'type="password" autocomplete="current-password"')}
          ${field("New password", "nw", 'type="password" autocomplete="new-password" aria-describedby="acct-pw-rules"')}
          <ul class="acct-rules" id="acct-pw-rules" data-acct-rules></ul>
          ${field("Confirm new password", "cf", 'type="password" autocomplete="new-password"', "Passwords don’t match")}
          <label class="acct-check"><input type="checkbox" data-m-check="show" />Show passwords</label>`;
      if (modal === "bank")
        return `
          ${field("Account holder name", "holder", 'autocomplete="off"', "Enter the account holder’s name")}
          <div class="acct-pair">
            ${field("Account number", "acct", 'inputmode="numeric" autocomplete="off" placeholder="8 digits"', "Must be 8 digits")}
            ${field("Sort code", "sort", 'inputmode="numeric" autocomplete="off" placeholder="00-00-00"', "Use the format 00-00-00")}
          </div>
          ${
            ddSet()
              ? ""
              : `<label class="acct-field">Payment date
                  <span class="tj-select"><select data-m="day">${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}">${ordinal(i + 1)} of each month</option>`).join("")}</select></span>
                </label>`
          }
          <label class="acct-check is-top"><input type="checkbox" data-m-check="auth" /><span>I’m the account holder and I authorise Home Energy to collect payments from this account by Direct Debit.</span></label>
          <p class="acct-foot">Your payments are protected by the <a href="#" data-demo="Direct Debit Guarantee">Direct Debit Guarantee</a>.</p>`;
      if (modal === "psr")
        return `
          <fieldset class="acct-needs-pick">
            <legend class="sr-only">Support needs</legend>
            ${PSR_NEEDS.map((need, i) => `<label class="acct-need"><input type="checkbox" data-m-need="${i}" />${need}</label>`).join("")}
          </fieldset>
          <p class="acct-error" role="alert" data-acct-psr-none hidden>Choose at least one support need.</p>`;
      return `<p class="acct-copy-text">You’ll stop getting extra help, like advance notice of planned power cuts. You can join again at any time.</p>`;
    }

    function modalValid() {
      switch (modal) {
        case "username":
          return mstep === 1
            ? ACCOUNT_CHECKS.email(md.u) && md.u.trim() === md.c.trim() && md.u.trim() !== state.username
            : /^\d{6}$/.test(md.code);
        case "password":
          return Boolean(md.cur) && md.nw.length >= 8 && /\d/.test(md.nw) && /[A-Z]/.test(md.nw) && md.nw === md.cf && md.nw !== md.cur;
        case "bank":
          return Boolean(md.holder.trim()) && /^\d{8}$/.test(md.acct) && /^\d{2}-\d{2}-\d{2}$/.test(md.sort) && md.auth;
        case "psr": {
          const now = [...md.needs].sort().join("|");
          const was = state.psr.reg ? [...state.psr.needs].sort().join("|") : "";
          return md.needs.length > 0 && now !== was;
        }
        case "psrRemove":
          return true;
      }
      return false;
    }

    function modalErrors() {
      const e = {};
      if (modal === "username" && mstep === 1) {
        const same = md.u.trim() === state.username;
        e.u = mt.u && (!ACCOUNT_CHECKS.email(md.u) || same) ? (same ? "This is already your username" : "Enter an email address, like name@example.com") : "";
        e.c = mt.c && md.c !== md.u ? "Usernames don’t match" : "";
      }
      if (modal === "password") e.cf = mt.cf && md.cf !== md.nw ? "Passwords don’t match" : "";
      if (modal === "bank") {
        e.holder = mt.holder && !md.holder.trim() ? "Enter the account holder’s name" : "";
        e.acct = mt.acct && !/^\d{8}$/.test(md.acct) ? "Must be 8 digits" : "";
        e.sort = mt.sort && !/^\d{2}-\d{2}-\d{2}$/.test(md.sort) ? "Use the format 00-00-00" : "";
      }
      return e;
    }

    function paintModal() {
      const errors = modalErrors();
      $$("[data-m]", modalBody).forEach((input) => {
        const key = input.dataset.m;
        const msg = errors[key] || "";
        if (msg) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
        const hint = $(`[data-m-err="${key}"]`, modalBody);
        if (hint) {
          if (msg) hint.textContent = msg;
          hint.hidden = !msg;
        }
        if (modal === "password") input.type = md.show ? "text" : "password";
      });
      const rules = $("[data-acct-rules]", modalBody);
      if (rules)
        rules.innerHTML = [
          ["At least 8 characters", md.nw.length >= 8],
          ["At least one number", /\d/.test(md.nw)],
          ["At least one capital letter", /[A-Z]/.test(md.nw)],
        ]
          .map(([label, ok]) => `<li class="${ok ? "is-ok" : ""}"><span aria-hidden="true">${ok ? "✓" : "○"}</span>${label}<span class="sr-only">${ok ? ", done" : ", not done yet"}</span></li>`)
          .join("");
      const none = $("[data-acct-psr-none]", modalBody);
      if (none) none.hidden = !(mt.needs && md.needs.length === 0);
      const err = $("[data-acct-modal-error]", root);
      err.hidden = error !== "modal";
      $("[data-acct-modal-error-text]", root).textContent =
        modal === "username" && mstep === 2 ? "That code didn’t work. Check it and try again, or send a new code." : "We couldn’t save your changes. Please try again.";
      modalSubmit.setAttribute("aria-disabled", String(!modalValid() || Boolean(busy)));
      setBusy(modalSubmit, busy === "modal");
    }

    function renderModal() {
      const info = modalInfo();
      $("[data-acct-modal-title]", root).textContent = info.title;
      const sub = $("[data-acct-modal-sub]", root);
      sub.textContent = info.sub;
      sub.hidden = !info.sub;
      modalSubmit.textContent = info.btn;
      $("[data-acct-modal-cancel]", root).textContent = modal === "psrRemove" ? "Keep registration" : "Cancel";
      modalBody.innerHTML = modalBodyHtml();
      $$("[data-m]", modalBody).forEach((input) => (input.value = md[input.dataset.m] ?? ""));
      $$("[data-m-check]", modalBody).forEach((box) => (box.checked = Boolean(md[box.dataset.mCheck])));
      $$("[data-m-need]", modalBody).forEach((box) => (box.checked = md.needs.includes(PSR_NEEDS[box.dataset.mNeed])));
      paintModal();
      const first = $("input, select", modalBody) || modalSubmit;
      first.focus();
    }

    function openModal(kind, from) {
      if (editing) cancelEdit();
      modal = kind;
      mstep = 1;
      mt = {};
      error = null;
      md = {
        username: { u: "", c: "", code: "" },
        password: { cur: "", nw: "", cf: "", show: false },
        bank: { holder: "", acct: "", sort: "", day: String(state.dd.day || 1), auth: false },
        psr: { needs: state.psr.reg ? [...state.psr.needs] : [] },
        psrRemove: {},
      }[kind];
      opener = from;
      dialog.classList.toggle("is-confirm", kind === "psrRemove");
      dialog.showModal();
      renderModal();
    }

    function closeModal() {
      if (busy === "modal") return;
      dialog.close();
    }

    function submitModal() {
      if (busy) return;
      if (!modalValid()) {
        $$("[data-m]", modalBody).forEach((input) => (mt[input.dataset.m] = true));
        mt.needs = true;
        paintModal();
        const bad = $('[aria-invalid="true"]', modalBody);
        if (bad) bad.focus();
        return;
      }
      busy = "modal";
      error = null;
      paintModal();
      if (modal === "username" && mstep === 1) {
        later(800, () => {
          busy = null;
          mstep = 2;
          renderModal();
        });
        return;
      }
      later(1100, () => {
        busy = null;
        if (state.fail) {
          error = "modal";
          paintModal();
          return;
        }
        let message = "Your details have been updated";
        if (modal === "username") state.username = md.u.trim();
        if (modal === "bank") {
          if (!ddSet()) message = "Direct Debit set up";
          state.dd = { set: true, holder: md.holder.trim(), last4: md.acct.slice(-4), sortEnd: md.sort.slice(-2), day: Number(md.day) };
        }
        if (modal === "psr") {
          const date = state.psr.reg ? state.psr.date : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
          if (!state.psr.reg) message = "You’re now on the Priority Services Register";
          state.psr = { reg: true, date, needs: [...md.needs] };
        }
        if (modal === "psrRemove") {
          state.psr = { reg: false, date: "", needs: [] };
          message = "You’ve been removed from the Priority Services Register";
        }
        save();
        const kind = modal;
        dialog.close();
        paintAll();
        if (kind === "psr" || kind === "psrRemove") {
          const next = $(`[data-acct-psr="${state.psr.reg ? "yes" : "no"}"] .btn-primary`, root);
          if (next) next.focus();
        }
        toast(message);
      });
    }

    dialog.addEventListener("cancel", (e) => {
      if (busy === "modal") e.preventDefault();
    });

    dialog.addEventListener("close", () => {
      modal = null;
      md = {};
      mt = {};
      error = null;
      if (opener && document.contains(opener) && !opener.closest("[hidden]")) opener.focus();
      opener = null;
    });

    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeModal();
    });

    $("[data-acct-modal-form]", root).addEventListener("submit", (e) => {
      e.preventDefault();
      submitModal();
    });

    modalBody.addEventListener("input", (e) => {
      const input = e.target.closest("[data-m]");
      if (!input) return;
      const key = input.dataset.m;
      let value = input.value;
      if (key === "acct") value = value.replace(/\D/g, "").slice(0, 8);
      if (key === "code") value = value.replace(/\D/g, "").slice(0, 6);
      if (key === "sort") value = (value.replace(/\D/g, "").slice(0, 6).match(/.{1,2}/g) || []).join("-");
      if (value !== input.value) input.value = value;
      md[key] = value;
      if (error === "modal") error = null;
      paintModal();
    });

    modalBody.addEventListener("change", (e) => {
      const check = e.target.closest("[data-m-check]");
      if (check) md[check.dataset.mCheck] = check.checked;
      const need = e.target.closest("[data-m-need]");
      if (need) {
        const label = PSR_NEEDS[need.dataset.mNeed];
        md.needs = need.checked ? [...md.needs, label] : md.needs.filter((n) => n !== label);
        mt.needs = true;
      }
      if (e.target.matches('select[data-m="day"]')) md.day = e.target.value;
      paintModal();
    });

    modalBody.addEventListener(
      "blur",
      (e) => {
        const input = e.target.closest("[data-m]");
        if (!input) return;
        mt[input.dataset.m] = true;
        paintModal();
      },
      true
    );

    /* Events */

    $("[data-acct-form=contact]", root).addEventListener("submit", (e) => {
      e.preventDefault();
      saveEdit();
    });

    $$("[data-acct-input]", root).forEach((input) => {
      input.addEventListener("input", () => {
        draft[input.dataset.acctInput] = input.value;
        if (error === "contact") error = null;
        paintEdit();
      });
      input.addEventListener("blur", () => {
        touched[input.dataset.acctInput] = true;
        paintContactErrors();
      });
    });

    $$('input[name="acct-freq"]', root).forEach((radio) =>
      radio.addEventListener("change", () => {
        draft.freq = radio.value;
        paintEdit();
      })
    );

    root.addEventListener("click", (e) => {
      const tile = e.target.closest(".acct-tile");
      if (tile) {
        e.preventDefault();
        history.pushState({ acct: true }, "", tile.getAttribute("href"));
        paintPage();
        return;
      }
      if (e.target.closest("[data-acct-close]")) {
        goBack();
        return;
      }
      const row = e.target.closest(".acct-row");
      if (row && mobile.matches) {
        e.preventDefault();
        history.pushState({ acct: true }, "", row.getAttribute("href"));
        paintPage();
        return;
      }
      if (e.target.closest("[data-acct-back]")) {
        goBack();
        return;
      }
      const contactLink = e.target.closest("[data-acct-contact-link]");
      if (contactLink) {
        e.preventDefault();
        if (overview()) {
          history.replaceState(history.state, "", "#contactus");
          paintPage();
        } else if (mobile.matches) {
          history.pushState({ acct: true }, "", "#contactus");
          paintPage();
        } else {
          toast("Contact us isn't part of this demo yet");
        }
        return;
      }
      const edit = e.target.closest("[data-acct-edit]");
      if (edit) {
        startEdit(edit.dataset.acctEdit);
        return;
      }
      if (e.target.closest("[data-acct-cancel]")) {
        cancelEdit();
        return;
      }
      const saveBtn = e.target.closest("[data-acct-save]");
      if (saveBtn && saveBtn.type !== "submit") {
        saveEdit();
        return;
      }
      const pref = e.target.closest("[data-acct-pref]");
      if (pref) {
        if (editing !== "marketing") return;
        draft[pref.dataset.acctPref] = !draft[pref.dataset.acctPref];
        if (error === "marketing") error = null;
        paintEdit();
        return;
      }
      const open = e.target.closest("[data-acct-modal-open]");
      if (open) {
        openModal(open.dataset.acctModalOpen, open);
        return;
      }
      if (e.target.closest("[data-acct-modal-close]")) {
        closeModal();
        return;
      }
      if (e.target.closest("[data-acct-resend]")) {
        md.code = "";
        error = null;
        renderModal();
        toast("We’ve sent a new code");
        return;
      }
      const acc = e.target.closest("[data-acct-acc]");
      if (acc) {
        const isOpen = acc.getAttribute("aria-expanded") !== "true";
        acc.setAttribute("aria-expanded", String(isOpen));
        document.getElementById(acc.getAttribute("aria-controls")).hidden = !isOpen;
      }
    });

    window.addEventListener("popstate", paintPage);
    window.addEventListener("hashchange", paintPage);
    mobile.addEventListener("change", paintPage);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overview() && page() !== "overview" && !dialog.open) goBack();
    });

    /* Prototype controls */

    const panel = $("[data-proto-panel]");
    const proto = document.createElement("div");
    proto.className = "proto-group";
    proto.innerHTML = `
      <p class="proto-note">Your account</p>
      <div class="proto-choices" role="radiogroup" aria-label="Your account version">
        <button type="button" role="radio" data-acct-layout="v1" aria-checked="false">Version 1</button>
        <button type="button" role="radio" data-acct-layout="v2" aria-checked="false">Version 2</button>
      </div>
      <p class="proto-note">Version 2 shows every section as a tile on desktop and opens it in a side panel. Mobile is the same in both.</p>
      <label class="proto-check"><input type="checkbox" data-acct-proto="dd" />Direct Debit set up</label>
      <label class="proto-check"><input type="checkbox" data-acct-proto="psr" />On the Priority Services Register</label>
      <label class="proto-check"><input type="checkbox" data-acct-proto="fail" />Simulate save failure</label>
      <p class="proto-note">Smart meter preferences show for smart meter customers.</p>
      <button type="button" class="link-btn" data-acct-proto-reset>Reset Your account</button>`;
    if (panel) panel.append(proto);

    function paintProto() {
      const values = { dd: ddSet(), psr: state.psr.reg, fail: state.fail };
      $$("[data-acct-proto]", proto).forEach((box) => (box.checked = values[box.dataset.acctProto]));
      const layout = sessionStorage.getItem(ACCOUNT_LAYOUT_KEY) === "v2" ? "v2" : "v1";
      $$("[data-acct-layout]", proto).forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.acctLayout === layout)));
    }

    proto.addEventListener("change", (e) => {
      const key = e.target.dataset.acctProto;
      if (key === "dd") state.dd.set = e.target.checked;
      if (key === "psr") state.psr = e.target.checked ? { ...accountDefaults().psr } : { reg: false, date: "", needs: [] };
      if (key === "fail") state.fail = e.target.checked;
      save();
      paintAll();
    });

    proto.addEventListener("click", (e) => {
      const layoutBtn = e.target.closest("[data-acct-layout]");
      if (layoutBtn) {
        sessionStorage.setItem(ACCOUNT_LAYOUT_KEY, layoutBtn.dataset.acctLayout);
        paintProto();
        paintPage();
        return;
      }
      if (!e.target.closest("[data-acct-proto-reset]")) return;
      state = accountDefaults();
      save();
      if (editing) cancelEdit();
      paintAll();
      toast("Your account reset");
    });

    paintAll();
    paintEdit();
    onTariffChange(paintAll);
    onCustomerChange(paintAll);
  }

  /* ---------- Demo-only actions ---------- */

  function initDemoActions() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-demo]");
      if (!el) return;
      e.preventDefault();
      toast(`${el.dataset.demo} isn't part of this demo yet`);
    });
  }

  function initChat() {
    const panel = $("[data-chat-panel]");
    const open = $("[data-chat-open]");
    if (!panel || !open) return;
    const input = $("#chat-message", panel);
    function setOpen(show) {
      panel.hidden = !show;
      open.setAttribute("aria-expanded", String(show));
      (show ? input : open).focus();
    }
    open.addEventListener("click", () => setOpen(true));
    $$("[data-chat-link]").forEach((link) =>
      link.addEventListener("click", (e) => {
        e.preventDefault();
        $("[data-menu-close]")?.click();
        setOpen(true);
      })
    );
    if (location.hash === "#chat") {
      history.replaceState(null, "", location.pathname + location.search);
      setOpen(true);
    }
    $("[data-chat-close]", panel).addEventListener("click", () => setOpen(false));
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    $("[data-chat-form]", panel).addEventListener("submit", (e) => {
      e.preventDefault();
      input.value = "";
      toast("Live chat isn't part of this demo yet");
    });
  }

  /* ---------- Priority Services Register ---------- */

  function initPsr() {
    const root = $("[data-psr]");
    if (!root) return;

    const SCENARIO = "he-psr-scenario";
    const STEPS = { needs: "Support needs", household: "Household", contact: "Contact and security" };
    const ORDER = Object.keys(STEPS);
    const KEY_RULE = /^[A-Za-z0-9]{4,20}$/;
    const MAX_PEOPLE = 10;
    const ICON_OK = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>';
    const ICON_ALERT = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" /></svg>';

    let account;
    try {
      account = { ...accountDefaults(), ...JSON.parse(sessionStorage.getItem(ACCOUNT_KEY)) };
    } catch {
      account = accountDefaults();
    }
    const saved = account.psr || {};
    const updating = Boolean(saved.reg);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const modal = $("[data-psr-modal]", root);
    const submitBtn = $("[data-psr-submit]", root);
    const keyInput = $('[data-psr-field="key"]', root);
    const consent = $('[data-psr-field="consent"]', root);
    const nomineeToggle = $("[data-psr-nominee-toggle]", root);
    const nomineePanel = $("[data-psr-nominee-panel]", root);
    const nomineeFields = { name: "nomName", relationship: "nomRel", phone: "nomPhone", email: "nomEmail" };
    const field = (name) => $(`[data-psr-field="${name}"]`, root);
    const scenario = () => (sessionStorage.getItem(SCENARIO) === "fail" ? "fail" : "ok");
    let view = "needs";
    let triedSubmit = false;
    let finished = false;

    /* Step 1: support needs */
    $("[data-psr-chips]", root).innerHTML = PSR_CATEGORIES.map(
      (c) =>
        `<button type="button" class="psr-chip" aria-pressed="false" aria-expanded="false" aria-controls="psr-panel-${c.id}" data-psr-chip="${c.id}"><svg class="icon" viewBox="0 0 18 18" aria-hidden="true">${c.icon}</svg>${c.label}</button>`
    ).join("");
    $("[data-psr-panels]", root).innerHTML = PSR_CATEGORIES.map(
      (c) => `<fieldset class="psr-panel" id="psr-panel-${c.id}" data-psr-panel="${c.id}" aria-describedby="psr-err-${c.id}" hidden>
          <legend>${c.label}</legend>
          ${c.needs.map((need) => `<label class="psr-check"><input type="checkbox" value="${need}" data-psr-need />${need}</label>`).join("")}
          ${
            c.id === "other"
              ? '<div class="psr-field psr-more"><label for="psr-more">Tell us more <span class="psr-optional">(optional)</span></label><textarea id="psr-more" rows="3" maxlength="200" data-psr-more></textarea></div>'
              : ""
          }
          <p class="psr-error" id="psr-err-${c.id}" hidden>Choose at least one option, or deselect ${c.label.toLowerCase()}.</p>
        </fieldset>`
    ).join("");

    const chip = (id) => $(`[data-psr-chip="${id}"]`, root);
    const panel = (id) => $(`[data-psr-panel="${id}"]`, root);
    const chosenCategories = () => PSR_CATEGORIES.filter((c) => chip(c.id).getAttribute("aria-pressed") === "true");
    const chosenNeeds = () => $$("[data-psr-need]:checked", root).map((box) => box.value);

    function panelError(id, on) {
      panel(id).classList.toggle("is-invalid", on);
      $(`#psr-err-${id}`, root).hidden = !on;
    }

    function syncNeeds() {
      const any = chosenCategories().length > 0;
      $('[data-psr-next="household"]', root).disabled = !any;
      $("[data-psr-chip-hint]", root).hidden = any;
    }

    function setCategory(id, on) {
      chip(id).setAttribute("aria-pressed", String(on));
      chip(id).setAttribute("aria-expanded", String(on));
      panel(id).hidden = !on;
      if (!on) {
        $$("[data-psr-need]", panel(id)).forEach((box) => (box.checked = false));
        const more = $("[data-psr-more]", panel(id));
        if (more) more.value = "";
        panelError(id, false);
      }
      syncNeeds();
    }

    function checkNeeds() {
      const empty = chosenCategories().filter((c) => !$("[data-psr-need]:checked", panel(c.id)));
      chosenCategories().forEach((c) => panelError(c.id, empty.includes(c)));
      if (empty.length) $("[data-psr-need]", panel(empty[0].id)).focus();
      return !empty.length;
    }

    $("[data-psr-chips]", root).addEventListener("click", (e) => {
      const btn = e.target.closest("[data-psr-chip]");
      if (btn) setCategory(btn.dataset.psrChip, btn.getAttribute("aria-pressed") !== "true");
    });
    $("[data-psr-panels]", root).addEventListener("change", (e) => {
      const box = e.target.closest("[data-psr-need]");
      if (box && box.checked) panelError(box.closest("[data-psr-panel]").dataset.psrPanel, false);
    });

    /* Step 2: household */
    const household = {};
    const live = $("[data-psr-live]", root);
    $$("[data-psr-count]", root).forEach((row) => {
      const key = row.dataset.psrCount;
      const dec = $("[data-psr-dec]", row);
      const inc = $("[data-psr-inc]", row);
      const set = (n, announce) => {
        household[key] = n;
        $("[data-psr-value]", row).textContent = n;
        dec.disabled = n <= 0;
        inc.disabled = n >= MAX_PEOPLE;
        if (announce) live.textContent = `${row.dataset.label}: ${n}`;
        if (document.activeElement && document.activeElement.disabled) (dec.disabled ? inc : dec).focus();
      };
      set(Math.min(MAX_PEOPLE, Math.max(0, Number(saved.household?.[key]) || 0)), false);
      dec.addEventListener("click", () => set(household[key] - 1, true));
      inc.addEventListener("click", () => set(household[key] + 1, true));
    });

    /* Step 3: contact and security */
    const contactNote = $("[data-psr-contact-note]", root);
    function paintContact() {
      const method = $('input[name="psr-contact"]:checked', root).value;
      const address = ($("[data-supply-line]") || {}).textContent || "your supply address";
      contactNote.textContent = method === "email" ? `We’ll email you at ${account.contact.email}.` : `We’ll post letters to ${address.trim()}.`;
    }
    $$('input[name="psr-contact"]', root).forEach((radio) => radio.addEventListener("change", paintContact));

    const reveal = $("[data-psr-reveal]", root);
    reveal.addEventListener("click", () => {
      const show = keyInput.type === "password";
      keyInput.type = show ? "text" : "password";
      reveal.setAttribute("aria-pressed", String(show));
    });

    function setNominee(open) {
      nomineeToggle.setAttribute("aria-expanded", String(open));
      nomineePanel.hidden = !open;
    }
    nomineeToggle.addEventListener("click", () => {
      const open = nomineeToggle.getAttribute("aria-expanded") !== "true";
      setNominee(open);
      if (open) field("nomName").focus();
    });
    $("[data-psr-nominee-clear]", root).addEventListener("click", () => {
      Object.values(nomineeFields).forEach((name) => (field(name).value = ""));
      if (triedSubmit) checkContact(false);
      setNominee(false);
      nomineeToggle.focus();
    });

    const nominee = () => Object.fromEntries(Object.entries(nomineeFields).map(([k, name]) => [k, field(name).value.trim()]));
    const hasNominee = () => Object.values(nominee()).some(Boolean);
    const ukPhone = (v) => ACCOUNT_CHECKS.mobile(v) || (Boolean(v) && ACCOUNT_CHECKS.tel(v));

    function contactErrors() {
      const errors = [];
      const key = keyInput.value.trim();
      if (!(updating && !key) && !KEY_RULE.test(key)) {
        errors.push(["key", key ? "Your security key must be 4 to 20 letters or numbers, with no spaces." : "Create a security key."]);
      }
      if (hasNominee()) {
        const n = nominee();
        if (!n.name) errors.push(["nomName", "Enter your nominee’s full name."]);
        if (!n.relationship) errors.push(["nomRel", "Choose how your nominee is related to you."]);
        if (!ukPhone(n.phone)) errors.push(["nomPhone", n.phone ? "Enter a UK phone number, like 07700 900123." : "Enter your nominee’s phone number."]);
        if (n.email && !ACCOUNT_CHECKS.email(n.email)) errors.push(["nomEmail", "Enter an email address in the correct format, like name@example.com."]);
      }
      if (!consent.checked) errors.push(["consent", "Tick the box to give your consent before you complete registration."]);
      return errors;
    }

    function checkContact(focusSummary) {
      const errors = contactErrors();
      ["key", ...Object.values(nomineeFields), "consent"].forEach((name) => {
        const match = errors.find(([n]) => n === name);
        const el = $(`[data-psr-err="${name}"]`, root);
        el.textContent = match ? match[1] : "";
        el.hidden = !match;
        field(name).setAttribute("aria-invalid", String(Boolean(match)));
      });
      const summary = $("[data-psr-errors]", root);
      summary.hidden = !errors.length;
      $("[data-psr-error-list]", root).innerHTML = errors
        .map(([name, text]) => `<li><a href="#${field(name).id}" data-psr-goto="${name}">${text}</a></li>`)
        .join("");
      if (errors.some(([name]) => name.startsWith("nom"))) setNominee(true);
      if (errors.length && focusSummary) summary.focus();
      return !errors.length;
    }

    $("[data-psr-errors]", root).addEventListener("click", (e) => {
      const link = e.target.closest("[data-psr-goto]");
      if (!link) return;
      e.preventDefault();
      field(link.dataset.psrGoto).focus();
    });
    $('[data-psr-view="contact"]', root).addEventListener("input", () => triedSubmit && checkContact(false));
    $('[data-psr-view="contact"]', root).addEventListener("change", () => triedSubmit && checkContact(false));

    /* Moving between steps */
    function show(next, focus = true) {
      view = next;
      $$("[data-psr-view]", root).forEach((section) => (section.hidden = section.dataset.psrView !== next));
      const steps = $("[data-psr-steps]", root);
      steps.hidden = next === "done";
      if (next !== "done") {
        const n = ORDER.indexOf(next) + 1;
        $("[data-psr-step]", steps).textContent = `Step ${n} of ${ORDER.length}: ${STEPS[next]}`;
        const bar = $("[data-psr-progress]", steps);
        bar.setAttribute("aria-valuenow", String(n));
        bar.setAttribute("aria-valuetext", `Step ${n} of ${ORDER.length}`);
        $$("span", bar).forEach((seg, i) => seg.classList.toggle("is-on", i < n));
      }
      if (next === "contact") paintContact();
      document.title = `${next === "done" ? "Registration complete" : STEPS[next]} · Priority Services Register · Home Energy`;
      if (focus) {
        $(`[data-psr-view="${next}"] h2`, root).focus({ preventScroll: true });
        root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }

    root.addEventListener("click", (e) => {
      const next = e.target.closest("[data-psr-next]");
      if (!next) return;
      if (view === "needs" && next.dataset.psrNext === "household" && !checkNeeds()) return;
      show(next.dataset.psrNext);
    });

    /* Result pop-up */
    function openModal(kind) {
      const ok = kind !== "fail";
      const badge = $("[data-psr-modal-badge]", modal);
      badge.className = `book-badge ${ok ? "is-ok" : "is-alert"}`;
      badge.innerHTML = ok ? ICON_OK : ICON_ALERT;
      $("[data-psr-modal-title]", modal).textContent = ok
        ? updating
          ? "Your Priority Services details have been updated"
          : "You’re now registered for Priority Services"
        : "We couldn’t complete your registration";
      $("[data-psr-modal-text]", modal).textContent = ok
        ? "Your additional support preferences have been saved. We’ll ensure you receive the right level of care during outages and when managing your account."
        : "Sorry, something went wrong on our side. Your answers are still here, so you can try again.";
      $("[data-psr-modal-actions]", modal).innerHTML = ok
        ? '<a class="btn btn-primary" href="account.html#psr">Return to your account</a>'
        : '<button type="button" class="btn btn-primary" data-psr-modal-close>Try again</button>';
      $("[data-psr-modal-actions]", modal).classList.add("is-single");
      modal.showModal();
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-psr-modal-close]")) modal.close();
    });
    modal.addEventListener("close", () => {
      if (finished) $('[data-psr-view="done"] h2', root).focus();
      else submitBtn.focus();
    });

    const LABEL = updating ? "Save changes" : "Complete registration";
    submitBtn.textContent = LABEL;
    submitBtn.addEventListener("click", () => {
      triedSubmit = true;
      if (!checkContact(true)) return;
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = updating ? "Saving…" : "Registering…";
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.removeAttribute("aria-busy");
        submitBtn.textContent = LABEL;
        if (scenario() === "fail") {
          openModal("fail");
          return;
        }
        const n = nominee();
        account.psr = {
          reg: true,
          date: updating ? saved.date : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
          needs: chosenNeeds(),
          more: ($("[data-psr-more]", root) || {}).value?.trim() || "",
          household: { ...household },
          contact: $('input[name="psr-contact"]:checked', root).value,
          nominee: hasNominee() ? n : null,
          consent: true,
        };
        sessionStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
        finished = true;
        keyInput.value = "";
        $("[data-psr-done-title]", root).textContent = updating ? "Your Priority Services details have been updated" : "You’re now registered for Priority Services";
        show("done", false);
        openModal("success");
      }, 700);
    });

    /* Prefill when updating an existing registration */
    if (updating) {
      $("[data-psr-updating]", root).hidden = false;
      $("[data-psr-key-hint]", root).textContent = "Use 4 to 20 letters or numbers. Leave this blank to keep your current security key.";
      $("label[for='psr-key']", root).textContent = "New security key (optional)";
      const needs = saved.needs || [];
      PSR_CATEGORIES.forEach((c) => {
        const ticked = c.needs.filter((need) => needs.includes(need));
        if (!ticked.length) return;
        setCategory(c.id, true);
        $$("[data-psr-need]", panel(c.id)).forEach((box) => (box.checked = ticked.includes(box.value)));
      });
      if (saved.more && $("[data-psr-more]", root)) $("[data-psr-more]", root).value = saved.more;
      const radio = $(`input[name="psr-contact"][value="${saved.contact}"]`, root);
      if (radio) radio.checked = true;
      if (saved.nominee) {
        Object.entries(nomineeFields).forEach(([k, name]) => (field(name).value = saved.nominee[k] || ""));
        setNominee(true);
      }
      consent.checked = Boolean(saved.consent);
    }

    /* Prototype controls */
    const paintProto = () => {
      $$("[data-psr-proto-status]").forEach((btn) => btn.setAttribute("aria-checked", String((btn.dataset.psrProtoStatus === "yes") === updating)));
      $$("[data-psr-scenario]").forEach((btn) => btn.setAttribute("aria-checked", String(btn.dataset.psrScenario === scenario())));
    };
    document.addEventListener("click", (e) => {
      const status = e.target.closest("[data-psr-proto-status]");
      if (status) {
        account.psr = status.dataset.psrProtoStatus === "yes" ? { ...accountDefaults().psr, consent: true } : { reg: false, date: "", needs: [] };
        sessionStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
        location.reload();
        return;
      }
      const outcome = e.target.closest("[data-psr-scenario]");
      if (outcome) {
        sessionStorage.setItem(SCENARIO, outcome.dataset.psrScenario);
        paintProto();
      }
    });

    paintProto();
    syncNeeds();
    show("needs", false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initDemoActions();
    initChat();
    initLogin();
    initPortal();
  });
})();
