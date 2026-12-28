/*
  S&P 500 calculator (EU Personal Finance): preset returns from live data + currency choice.

  Needs data/markets/markets.js (window.__eupfMarkets) loaded before this file, and must
  run before calculadora-sp500.js reads the radio values (it only reads them on click, so
  any order in the footer works).

  What it does:
  - Works out the annualized return of the S&P 500 (total return, dividends reinvested),
    MSCI World and MSCI ACWI (net return) over the last 20 full years in the data, in USD
    or in EUR (USD values converted with the ECB reference rate at each month-end).
    The data is refreshed monthly by GitHub Actions, so the presets never go stale.
  - Adds a "Currency" choice: € / £ / $ on the English page (pounds selected for visitors
    on UK time), € / $ on the Dutch page, zł / € / $ on the Polish page (złoty by default).
    PLN and GBP values use the ECB EUR/USD rate and then EUR/PLN or EUR/GBP.
  - Rewrites the note under "Expected return" with the real period, in the page language.
  - Sets window.__eupfCcy (and, on the Polish page, window.__eupfFmt), which
    calculadora-sp500.js uses to format amounts.
*/
(function () {
  var M = window.__eupfMarkets && window.__eupfMarkets.series;
  if (!M || !M.sp500 || !M.msciworld || !M.msciacwi || !M.eurusd) return;

  var lang = (/^\/(nl|pl)(\/|$)/.exec(location.pathname) || [0, "en"])[1];
  var YEARS = 20;

  function idx(s, ym) {
    var a = s.start.split("-").map(Number), b = ym.split("-").map(Number);
    return (b[0] - a[0]) * 12 + (b[1] - a[1]);
  }
  function at(s, ym) {
    var i = idx(s, ym);
    return i >= 0 && i < s.values.length ? s.values[i] : null;
  }
  function shift(ym, months) {
    var p = ym.split("-").map(Number), t = p[0] * 12 + (p[1] - 1) + months;
    return Math.floor(t / 12) + "-" + ("0" + ((t % 12) + 1)).slice(-2);
  }
  // Last month that every series has
  var hasPln = !!(M.eurpln && M.eurpln.values);
  var hasGbp = lang === "en" && !!(M.eurgbp && M.eurgbp.values);
  var end = [M.sp500, M.msciworld, M.msciacwi, M.eurusd].concat(lang === "pl" && hasPln ? [M.eurpln] : [], hasGbp ? [M.eurgbp] : []).map(function (s) { return s.end; }).sort()[0];
  var start = shift(end, -12 * YEARS);

  function annualized(key, ccy) {
    var s = M[key], a = at(s, start), b = at(s, end);
    if (a == null || b == null) return null;
    if (ccy !== "USD") {
      a = a / at(M.eurusd, start);
      b = b / at(M.eurusd, end);
    }
    if (ccy === "PLN") {
      a = a * at(M.eurpln, start);
      b = b * at(M.eurpln, end);
    }
    if (ccy === "GBP") {
      a = a * at(M.eurgbp, start);
      b = b * at(M.eurgbp, end);
    }
    return (Math.pow(b / a, 1 / YEARS) - 1) * 100;
  }

  function lastDay(ym) {
    var p = ym.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
    var sep = lang === "pl" ? "." : "/";
    return ("0" + d).slice(-2) + sep + ("0" + p[1]).slice(-2) + sep + p[0];
  }

  var NOTE = {
    en: function (ccy) {
      return "The preset returns are the annualized returns over the 20 years from " + lastDay(start) + " to " + lastDay(end) +
        ", in " + ({ EUR: "euros", GBP: "pounds", USD: "US dollars" }[ccy]) + ", with dividends reinvested (S&P 500 total return, MSCI World and MSCI ACWI net return). " +
        "They are updated every month. Past returns do not guarantee future results and should not be the sole factor when selecting an investment product or strategy.";
    },
    nl: function (ccy) {
      return "De vooraf ingestelde rendementen zijn de rendementen op jaarbasis over de 20 jaar van " + lastDay(start) + " tot " + lastDay(end) +
        ", in " + (ccy === "EUR" ? "euro" : "Amerikaanse dollar") + ", met herbelegde dividenden (S&P 500 total return, MSCI World en MSCI ACWI net return). " +
        "Ze worden elke maand bijgewerkt. Rendementen uit het verleden bieden geen garantie voor de toekomst en mogen niet de enige factor zijn bij de keuze van een beleggingsproduct of -strategie.";
    },
    pl: function (ccy) {
      return "Ustawione zwroty to zannualizowane zwroty z 20 lat, od " + lastDay(start) + " do " + lastDay(end) +
        ", " + ({ PLN: "w złotych", EUR: "w euro", USD: "w dolarach amerykańskich" }[ccy]) + ", z reinwestowaną dywidendą (S&P 500 total return, MSCI World i MSCI ACWI net return). " +
        "Aktualizujemy je co miesiąc. Wyniki z przeszłości nie gwarantują przyszłych rezultatów i nie powinny być jedynym czynnikiem przy wyborze produktu lub strategii inwestycyjnej.";
    }
  };

  var KEYS = { "S&P 500*": "sp500", "MSCI World*": "msciworld", "MSCI ACWI*": "msciacwi" };
  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="radio-sp"]'));
  var yieldInput = document.querySelector('[data-type="yield"]');
  var noteEl = Array.prototype.slice.call(document.querySelectorAll(".text-weight-medium > div")).find(function (e) {
    return e.children.length === 0 && /\d{2}[\/.]\d{2}[\/.]\d{4}/.test(e.textContent);
  });

  // Always a decimal comma: calculadora-sp500.js reads "." as a thousands separator
  function fmt(v) {
    return v.toFixed(2).replace(".", ",");
  }

  function inUk() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone === "Europe/London"; } catch (e) { return false; }
  }
  var ccy = lang === "pl" ? (hasPln ? "PLN" : "USD") : hasGbp && inUk() ? "GBP" : "EUR";
  var SYM = { EUR: "€", USD: "$", PLN: "zł", GBP: "£" };

  // Polish number format: 45 315,68 zł / 45 315,68 € / 45 315,68 USD
  function plMoney(v) {
    var p = Math.abs(v).toFixed(2).split(".");
    return (v < 0 ? "-" : "") + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "," + p[1] + "\u00a0" + (ccy === "USD" ? "USD" : SYM[ccy]);
  }

  function apply() {
    window.__eupfCcy = SYM[ccy];
    if (lang === "pl") window.__eupfFmt = plMoney;
    radios.forEach(function (r) {
      var label = r.closest("label");
      var name = label && label.querySelector("span") ? label.querySelector("span").textContent.trim() : "";
      var key = KEYS[name];
      if (!key) return;
      var v = annualized(key, ccy);
      if (v == null) return;
      r.value = fmt(v);
      if (r.checked && yieldInput) yieldInput.value = r.value;
    });
    if (noteEl) noteEl.textContent = NOTE[lang](ccy);
    // Unit next to the two amount fields
    ["initial-investment", "monthly-investment"].forEach(function (t) {
      var inp = document.querySelector('[data-type="' + t + '"]');
      var wrap = inp && inp.parentElement;
      if (!wrap) return;
      Array.prototype.forEach.call(wrap.querySelectorAll("div"), function (e) {
        if (e.children.length === 0 && /^([$€£]|zł)$/.test(e.textContent.trim())) e.textContent = window.__eupfCcy;
      });
    });
  }

  // Currency choice, built with the same Webflow classes as the return radios
  var OPTS = lang === "pl" && hasPln ? [["PLN", "zł PLN"], ["EUR", "€ EUR"], ["USD", "$ USD"]] : hasGbp ? [["EUR", "€ EUR"], ["GBP", "£ GBP"], ["USD", "$ USD"]] : [["EUR", "€ EUR"], ["USD", "$ USD"]];
  {
    var form = yieldInput && yieldInput.closest("form");
    if (form) {
      var LBL = { en: "Currency", nl: "Valuta", pl: "Waluta" }[lang];
      var wrap = document.createElement("div");
      wrap.className = "form_field-wrapper is-radios";
      wrap.innerHTML =
        '<div class="form-label-info_wrapper-2"><label class="form_label-2">' + LBL + "</label></div>" +
        '<div class="radio-group">' +
        OPTS.map(function (o) {
          return '<label class="form_radio-2 w-radio"><div class="w-form-formradioinput w-form-formradioinput--inputType-custom form_radio-icon-2 w-radio-input' +
            (o[0] === ccy ? " w--redirected-checked" : "") + '"></div><input type="radio" name="eupf-ccy" value="' + o[0] + '"' +
            (o[0] === ccy ? " checked" : "") + ' style="opacity:0;position:absolute;z-index:-1"><span class="form_radio-label-2 w-form-label">' + o[1] + "</span></label>";
        }).join("") + "</div>";
      var spacer = document.createElement("div");
      spacer.className = "spacer-1-5";
      form.insertBefore(spacer, form.firstChild);
      form.insertBefore(wrap, spacer);
      wrap.addEventListener("change", function (e) {
        if (e.target.name !== "eupf-ccy") return;
        ccy = e.target.value;
        Array.prototype.forEach.call(wrap.querySelectorAll(".w-radio-input"), function (ic) {
          ic.classList.toggle("w--redirected-checked", ic.parentElement.querySelector("input").checked);
        });
        apply();
      });
    }
  }

  apply();
})();
