/*
  Translations for the compound calculator (EU Personal Finance).
  Loaded on every language version of the page, with the same footer code.
  Each block below checks the page language itself and does nothing on other
  languages. The code was moved here unchanged from the localized page footers
  in Webflow (NL/PL), so the result is the same as before.
*/

/* ======================== PL ======================== */
/*
  PL — Kalkulator procentu składanego: lokalizacja runtime (v2, naprawiona)
  ------------------------------------------------------------
  POPRAWKA: poprzednia wersja przy szukaniu zdania podsumowania
  trafiała w kontener-rodzic i nadpisując jego innerHTML kasowała
  karty/wykres/tabelę (pusta strona). Teraz wybieramy NAJBARDZIEJ
  szczegółowy element (najkrótszy tekst) i nigdy duży kontener.

  Robi: € → zł, słowo "euro" → "złotych", zdanie podsumowania → PL,
  nagłówki tabeli → PL, wykres (Chart.js) € + etykiety → PL.

  GDZIE: Page settings > Custom code > "Before </body> tag",
  NA KOŃCU (pod <script src="...">). Tylko /pl/.
*/
(function () {
  if (!/^\/pl(\/|$)/.test(location.pathname)) return;

  var ZL = "zł";

  var TERM_MAP = {
    "Year": "Rok", "Years": "Lata", "Month": "Miesiąc", "Period": "Rok",
    "Invested capital": "Wpłacony kapitał", "Invested": "Wpłaty",
    "Investments": "Wpłaty", "Total investments": "Łączne wpłaty",
    "Contributions": "Wpłaty", "Interest": "Odsetki",
    "Accumulated interest": "Skumulowane odsetki", "Total interest": "Łączne odsetki",
    "Total capital": "Kapitał całkowity", "Capital": "Kapitał",
    "Final capital": "Kapitał końcowy", "Total": "Razem",
    "Balance": "Saldo", "Final balance": "Saldo końcowe"
  };

  function eurToZl(s) {
    if (!s || s.indexOf("€") === -1) return s;
    s = s.replace(/€\s*(\d[\d.,   ]*)/g, "$1 " + ZL);
    s = s.replace(/€/g, ZL);
    s = s.replace(/(\d)\s*zł/g, "$1 " + ZL);
    s = s.replace(/ {2,}(zł)/g, " $1");
    return plThousands(s);
  }
  /* Polish thousands separator: "45.923,81 zł" -> "45 923,81 zł" (U+00A0, as on the PL mortgage page) */
  function plThousands(s) {
    return s ? s.replace(/\d{1,3}(?:\.\d{3})+(?=(?:,\d{1,2})?(?:\s*zł|$))/g, function (x) { return x.replace(/\./g, "\u00a0"); }) : s;
  }
  function wordEuro(s) { return s ? s.replace(/\beuro\b/gi, "złotych") : s; }

  function convertTextNodes(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n, nodes = [];
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var v = node.nodeValue, nv = v;
      if (v.indexOf("€") !== -1) nv = eurToZl(nv);
      if (/\beuro\b/i.test(nv)) nv = wordEuro(nv);
      if (nv !== v) node.nodeValue = nv;
    });
  }

  function plLata(n) {
    n = parseInt(n, 10);
    if (n === 1) return "rok";
    var d = n % 10, dd = n % 100;
    if (d >= 2 && d <= 4 && !(dd >= 12 && dd <= 14)) return "lata";
    return "lat";
  }

  /* ── Podsumowanie: wybierz NAJKRÓTSZY pasujący element ── */
  function findSummaryEl() {
    var cands = document.querySelectorAll("p, span, div");
    var best = null, bestLen = Infinity;
    for (var i = 0; i < cands.length; i++) {
      var t = cands[i].textContent || "";
      if (/initial investment of/i.test(t) && /accumulated interest/i.test(t) && t.length < bestLen) {
        best = cands[i]; bestLen = t.length;
      }
    }
    /* tylko jeśli to faktyczne zdanie (krótkie), nigdy duży kontener */
    return (best && bestLen < 700) ? best : null;
  }
  function num(x) { return plThousands((x || "").replace(/€/g, "").trim()); }
  /* Podatek Belki (19%, art. 30a / 30b ustawy o PIT), liczony od zysku raz, na końcu okresu. */
  function toNum(x) { return parseFloat(String(x).replace(/[^\d,]/g, "").replace(",", ".")) || 0; }
  function zl(v) { return plThousands(v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " " + ZL); }
  function belka(finalTxt, interestTxt) {
    var tax = Math.round(toNum(interestTxt) * 19) / 100;
    if (!(tax > 0)) return "";
    return " Po odjęciu podatku Belki (19% od zysku, czyli <strong>" + zl(tax) + "</strong>) zostaje <strong>" +
      zl(toNum(finalTxt) - tax) + "</strong>, jeśli podatek płacisz raz, na końcu okresu. Na lokacie bank pobiera go przy każdej wypłacie odsetek, więc wynik będzie trochę niższy.";
  }
  function translateSummary() {
    var el = findSummaryEl();
    if (!el) return;
    var m = (el.textContent || "").match(/initial investment of\s*€?\s*([\d.,\s]+?)\s*and invest\s*€?\s*([\d.,\s]+?)\s*per month at an annual rate of\s*([\d.,]+)\s*%?\s*for\s*(\d+)\s*years?,?\s*you will reach a final capital of\s*€?\s*([\d.,\s]+?)\s*\.\s*This amount consists of\s*€?\s*([\d.,\s]+?)\s*in investments and\s*€?\s*([\d.,\s]+?)\s*in accumulated interest/i);
    if (!m) return;
    var ini = num(m[1]), mon = num(m[2]), rate = num(m[3]), yrs = parseInt(m[4], 10),
        fin = num(m[5]), inv = num(m[6]), intr = num(m[7]);
    el.innerHTML =
      "Zaczynając od początkowej inwestycji <strong>" + ini + " " + ZL + "</strong> " +
      "i wpłacając <strong>" + mon + " " + ZL + "</strong> miesięcznie " +
      "przy rocznej stopie <strong>" + rate + "%</strong> " +
      "przez <strong>" + yrs + " " + plLata(yrs) + "</strong>, " +
      "osiągniesz kapitał końcowy <strong>" + fin + " " + ZL + "</strong>. " +
      "Kwota ta składa się z <strong>" + inv + " " + ZL + " wpłat</strong> " +
      "oraz <strong>" + intr + " " + ZL + " narosłych odsetek</strong>." + belka(m[5], m[7]);
  }

  function translateTable() {
    document.querySelectorAll(".table-content th").forEach(function (c) {
      var t = (c.textContent || "").trim();
      if (TERM_MAP[t]) c.textContent = TERM_MAP[t];
    });
  }

  /* ── Wykres: bezpieczne opakowanie Chart.js ──────── */
  if (window.Chart && !window.__plChartWrapped) {
    var _Chart = window.Chart;
    function mapTerm(s) { return (typeof s === "string" && TERM_MAP[s]) ? TERM_MAP[s] : s; }
    /* Tooltip title comes as "1 year" / "N years" from calculadora-juros.js. */
    function yearsPl(r) {
      var m = /^\s*(\d+)\s+years?\s*$/i.exec(r);
      return m ? m[1] + " " + plLata(m[1]) : r;
    }
    function wrapCb(obj, key) {
      if (obj && typeof obj[key] === "function") {
        var orig = obj[key];
        obj[key] = function () {
          var r = orig.apply(this, arguments);
          return (typeof r === "string") ? yearsPl(eurToZl(r)) : r;
        };
      }
    }
    function patch(cfg) {
      try {
        if (cfg && cfg.data && cfg.data.datasets)
          cfg.data.datasets.forEach(function (d) { if (d && d.label) d.label = mapTerm(d.label); });
        var o = cfg && cfg.options;
        if (o && o.scales) ["x", "y"].forEach(function (ax) {
          if (o.scales[ax]) {
            if (o.scales[ax].ticks) wrapCb(o.scales[ax].ticks, "callback");
            if (o.scales[ax].title && typeof o.scales[ax].title.text === "string")
              o.scales[ax].title.text = mapTerm(o.scales[ax].title.text);
          }
        });
        if (o && o.plugins) {
          if (o.plugins.title && typeof o.plugins.title.text === "string")
            o.plugins.title.text = mapTerm(o.plugins.title.text);
          if (o.plugins.tooltip && o.plugins.tooltip.callbacks)
            ["label", "title", "afterLabel"].forEach(function (k) { wrapCb(o.plugins.tooltip.callbacks, k); });
        }
      } catch (e) {}
      return cfg;
    }
    function PLChart(ctx, cfg) { return new _Chart(ctx, patch(cfg)); }
    /* skopiuj WSZYSTKIE właściwości statyczne (też nie-enumerowalne: register, defaults...) */
    Object.getOwnPropertyNames(_Chart).forEach(function (k) {
      if (k === "length" || k === "name" || k === "prototype") return;
      try { Object.defineProperty(PLChart, k, Object.getOwnPropertyDescriptor(_Chart, k)); } catch (e) {}
    });
    PLChart.prototype = _Chart.prototype;
    window.Chart = PLChart;
    window.__plChartWrapped = true;
  }

  /* The compounding option "Roczny" lives in the select choices, which the Webflow
     localization API cannot edit. Fixed here, on the option and on the custom
     dropdown links Finsweet builds from it. Runs once right away too, before the
     deferred Finsweet script reads the options. */
  function fixFrequencyLabels() {
    var els = document.querySelectorAll("select option, a.dropdown-calculadora, .dropdown-toggle > div");
    for (var i = 0; i < els.length; i++) {
      if ((els[i].textContent || "").trim() === "Roczny") els[i].textContent = "Rocznie";
    }
  }
  fixFrequencyLabels();

  function run() {
    fixFrequencyLabels();
    translateSummary();
    convertTextNodes(document.body);
    translateTable();
  }
  var running = false;
  function safeRun() { if (running) return; running = true; try { run(); } finally { running = false; } }
  function start() {
    safeRun();
    setTimeout(safeRun, 300);
    setTimeout(safeRun, 1000);
    var deb;
    new MutationObserver(function () { clearTimeout(deb); deb = setTimeout(safeRun, 80); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener("click", function (e) { if (e.target.closest("#calcular")) setTimeout(safeRun, 250); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* ======================== NL ======================== */
/*
  Box 3 in de rente-op-rente calculator. Twee extra velden (box 3 en fiscale partner) en twee
  extra regels bij de resultaten. Regels 2027 van de Belastingdienst (gecontroleerd op 28-12-2026):
  36% over het fictieve rendement (beleggingen 6,38%, spaargeld voorlopig 1,27%) van het vermogen
  boven 60.280 euro per persoon op 1 januari. Het nieuwe stelsel met werkelijk rendement gaat in per
  2029 (Rijksoverheid). Elk jaar bijwerken: alleen de waarden in B3.
  Moet zonder defer na het formulier staan, voordat Finsweet de dropdowns opbouwt.
*/
(function () {
  if (!/^\/nl(\/|$)/.test(location.pathname)) return;
  var B3 = { jaar: 2027, tarief: 0.36, vrij: 60280, beleggen: 0.0638, sparen: 0.0127 };

  var freq = document.getElementById("Frequ-ncia");
  var freqW = freq && freq.closest(".form_field-wrapper");
  var calc = document.getElementById("calcular");
  if (!freqW || !calc) return;

  function field(type, label, tip, opts, z) {
    var w = freqW.cloneNode(true), s = w.querySelector("select"), nav = s.parentNode;
    w.querySelector(".form_label").textContent = label;
    w.querySelector(".form_label").setAttribute("for", type);
    w.querySelector(".help-text_wrapper .text-weight-medium > div").textContent = tip;
    s.id = s.name = type; s.setAttribute("data-name", type); s.setAttribute("data-type", type);
    s.innerHTML = opts.map(function (o, i) { return '<option value="' + o[0] + '"' + (i ? "" : " selected") + ">" + o[1] + "</option>"; }).join("");
    nav.querySelectorAll("a").forEach(function (a) { a.remove(); });
    opts.forEach(function (o, i) {
      var a = document.createElement("a");
      a.href = "#"; a.className = "dropdown-calculadora w-dropdown-link" + (i ? "" : " w--current");
      a.setAttribute("role", "option"); a.setAttribute("aria-selected", i ? "false" : "true"); a.textContent = o[1];
      nav.appendChild(a);
    });
    w.querySelector(".dropdown-toggle > div").textContent = opts[0][1];
    w.querySelector(".dropdown-general-calculadora").style.zIndex = z;
    var d = document.createElement("div"), sp = document.createElement("div");
    sp.className = "spacer-1-5";
    d.appendChild(sp); d.appendChild(w);
    return d;
  }
  freqW.querySelector(".dropdown-general-calculadora").style.zIndex = 13;
  var box = field("box3", "Box 3-belasting", "Kies wat voor vermogen het is. We rekenen elk jaar met de regels van " + B3.jaar + " en gaan ervan uit dat dit je hele vermogen in box 3 is.",
    [["nee", "Niet meerekenen"], ["beleggen", "Beleggingen (6,38%)"], ["sparen", "Spaargeld (1,27%)"]], 12);
  var partner = field("partner", "Fiscale partner", "Met een fiscale partner is het vrijgestelde bedrag twee keer zo hoog.", [["nee", "Nee"], ["ja", "Ja"]], 11);
  partner.style.display = "none";
  freqW.parentNode.insertBefore(box, freqW.nextSibling);
  freqW.parentNode.insertBefore(partner, box.nextSibling);
  var boxS = box.querySelector("select"), partnerS = partner.querySelector("select");

  /* Twee regels onder de bestaande resultaten */
  var rows = document.querySelectorAll(".all-results_wrapper .resultados_component");
  var last = rows[rows.length - 1], taxRow, netRow;
  if (last) {
    taxRow = last.cloneNode(true); netRow = rows[0].cloneNode(true);
    [taxRow, netRow].forEach(function (r) {
      r.querySelectorAll("*").forEach(function (e) {
        ["capital-final-value", "total-juros-acumulados-value"].forEach(function (a) { if (e.hasAttribute(a)) { e.removeAttribute(a); e.setAttribute("b3-value", ""); } });
      });
      r.style.display = "none";
    });
    label(taxRow, "Betaalde box 3-belasting"); label(netRow, "Eindsaldo na box 3");
    last.parentNode.insertBefore(taxRow, last.nextSibling);
    taxRow.parentNode.insertBefore(netRow, taxRow.nextSibling);
  }
  function label(r, t) {
    var e = r.firstElementChild;
    while (e.firstElementChild) e = e.firstElementChild;
    e.textContent = t;
  }

  function num(type) {
    return parseFloat(document.querySelector('[data-type="' + type + '"]').value.replace(/\./g, "").replace(",", ".")) || 0;
  }
  function eur(v) {
    return "\u20ac" + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  /* Een jaar groei, met dezelfde methode als calculadora-juros.js */
  function year(s, m, y, f) {
    var i, c = 0, q = 1 + y / 4;
    if (f === "Monthly") { for (i = 0; i < 12; i++) s = s * (1 + y / 12) + m; return s; }
    if (f === "Quarterly") { for (i = 0; i < 4; i++) s = s * q + m * (Math.pow(q, 2 / 3) + Math.pow(q, 1 / 3) + 1); return s; }
    for (i = 0; i < 12; i++) c += m * Math.pow(1 + y, i / 12);
    return s * (1 + y) + c;
  }
  /* Belasting over het vermogen op 1 januari, betaald aan het einde van dat jaar */
  function box3(o) {
    var s = o.start, tax = 0, i, t, free = B3.vrij * (o.partner ? 2 : 1);
    for (i = 0; i < o.jaren; i++) {
      t = B3.tarief * B3[o.soort] * Math.max(0, s - free);
      s = year(s, o.maand, o.rente, o.freq);
      t = Math.min(t, s);
      s -= t; tax += t;
    }
    return { belasting: tax, saldo: s };
  }
  window.EUPF_BOX3 = box3;

  function sync() {
    [boxS, partnerS].forEach(function (s) {
      if (!s.options[s.selectedIndex]) s.selectedIndex = 0;
      var t = s.options[s.selectedIndex].textContent, d = s.closest('[fs-selectcustom-element="dropdown"]'), seen = {};
      d.querySelector(".dropdown-toggle > div").textContent = t;
      Array.prototype.slice.call(d.querySelectorAll("a.dropdown-calculadora")).reverse().forEach(function (a) {
        var x = a.textContent.trim();
        if (seen[x]) { a.remove(); return; }
        seen[x] = 1;
        a.classList.toggle("w--current", x === t);
        a.setAttribute("aria-selected", x === t ? "true" : "false");
      });
    });
    partner.style.display = boxS.value === "nee" ? "none" : "";
  }
  document.addEventListener("change", function (e) { if (e.target === boxS || e.target === partnerS) sync(); });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".dropdown-calculadora")) setTimeout(sync, 60); });
  /* Na share-juros-compostos.js, die de velden uit de link invult */
  document.addEventListener("DOMContentLoaded", function () { setTimeout(sync, 100); setTimeout(sync, 1200); });

  calc.addEventListener("click", function () {
    var on = boxS.value !== "nee";
    [taxRow, netRow].forEach(function (r) { if (r) r.style.display = on ? "" : "none"; });
    if (!on) return;
    var p = partnerS.value === "ja", free = B3.vrij * (p ? 2 : 1);
    var res = box3({ start: num("initial-investment"), maand: num("monthly-investment"), jaren: parseInt(document.querySelector('[data-type="period-years"]').value, 10) || 0, rente: num("yield") / 100, freq: freq.value, soort: boxS.value, partner: p });
    if (taxRow) taxRow.querySelector("[b3-value]").textContent = eur(res.belasting);
    if (netRow) netRow.querySelector("[b3-value]").textContent = eur(res.saldo);
    var text = document.querySelector("[resume-text]");
    if (!text) return;
    var vrij = eur(free).replace(",00", "");
    text.insertAdjacentHTML("beforeend", (res.belasting > 0.004
      ? " In box 3 betaal je in totaal <b>" + eur(res.belasting) + "</b> belasting, waardoor je op <b>" + eur(res.saldo) + "</b> uitkomt."
      : " Je betaalt geen box 3-belasting, omdat je vermogen op 1 januari nooit boven de vrijstelling van " + vrij + " komt.") +
      " We gebruiken voor elk jaar de regels van " + B3.jaar + ": 36% over een fictief rendement van " + (boxS.value === "sparen" ? "1,27% (voorlopig)" : "6,38%") + " op het vermogen boven " + vrij +
      "." + (res.belasting > 0.004 && num("yield") / 100 < B3[boxS.value] ? " Is je werkelijke rendement lager dan het fictieve rendement, dan kun je dat doorgeven en betaal je mogelijk minder." : "") +
      " Vanaf 2029 gaat box 3 over je werkelijke rendement. Bron: <a href=\"https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3/content/berekening-box-3-inkomen-" + B3.jaar + "\" target=\"_blank\" rel=\"noopener\">Belastingdienst</a>.");
  });
})();
