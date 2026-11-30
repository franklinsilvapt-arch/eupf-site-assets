/*
  DCA calculator page (EU Personal Finance, /dca-calculator, /nl/dca-calculator, /pl/dca-calculator).
  Built with the LF kit. Needs, in this order: lf-kit.js, data/markets/markets.js, eupf/dca-engine.js, this file.
  Markup: the embed with id="dca" on the page (form ids below). The language comes from <html lang>
  (en, nl, pl); the embed's data-lfk-locale sets the number format (en-EU, nl-NL, pl-PL).
*/
(function () {
  var T = {
    en: {
      names: { gold: "Gold" },
      subject: { sp500: "the S&P 500", qqq: "the Nasdaq-100", msciworld: "the MSCI World", msciacwi: "the MSCI ACWI", gold: "gold", bitcoin: "Bitcoin" },
      mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      range: function (n, a, b) { return n + " data available from " + a + " to " + b + "."; },
      errAmount: "Enter a monthly amount or a starting amount.",
      errOrder: "The end date must be after the start date.",
      errRange: function (a, b) { return "Choose dates between " + a + " and " + b + "."; },
      monthly: function (amt, subj, ini, s, e, n) {
        return "Investing " + amt + " a month in " + subj + (ini ? ", plus " + ini + " at the start," : "") +
          " from " + s + " to " + e + " (" + n + (n === 1 ? " monthly purchase" : " monthly purchases") + ")";
      },
      once: function (amt, subj, s, e) { return "Investing " + amt + " in " + subj + " in " + s + " and holding it to " + e; },
      turned: function (inv, val) { return " would have turned " + inv + " into <b>" + val + "</b>."; },
      irr: function (p) { return " That is an annual return of " + p + " on the money you put in."; },
      lump: function (inv, s, v) { return " Investing the same " + inv + " all at once in " + s + " would have given " + v + "."; },
      value: "Portfolio value", invested: "Amount invested", investedReal: "Invested, in today's money",
      real: function (p, cut) { return " After inflation, the annual return was " + p + "" + (cut ? " (inflation data up to " + cut + ")" : "") + "."; },
      head: ["Date", "Invested", "Value", "Gain"], more: "Show more", less: "Show less",
      updated: function (e) { return "Data up to " + e + ", updated every month."; }
    },
    nl: {
      names: { gold: "Goud" },
      subject: { sp500: "de S&P 500", qqq: "de Nasdaq-100", msciworld: "de MSCI World", msciacwi: "de MSCI ACWI", gold: "goud", bitcoin: "Bitcoin" },
      mon: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
      range: function (n, a, b) { return "Gegevens voor " + n + " beschikbaar van " + a + " tot " + b + "."; },
      errAmount: "Vul een maandbedrag of een startbedrag in.",
      errOrder: "De einddatum moet na de startdatum liggen.",
      errRange: function (a, b) { return "Kies datums tussen " + a + " en " + b + "."; },
      monthly: function (amt, subj, ini, s, e, n) {
        return "Als je van " + s + " tot " + e + " elke maand " + amt + " in " + subj + " had belegd" +
          (ini ? ", plus " + ini + " bij de start," : "") + " (" + n + (n === 1 ? " maandelijkse aankoop" : " maandelijkse aankopen") + ")";
      },
      once: function (amt, subj, s, e) { return "Als je in " + s + " " + amt + " in " + subj + " had belegd en dat tot " + e + " had aangehouden"; },
      turned: function (inv, val) { return ", was " + inv + " uitgegroeid tot <b>" + val + "</b>."; },
      irr: function (p) { return " Dat is een jaarlijks rendement van " + p + " op je ingelegde geld."; },
      lump: function (inv, s, v) { return " Hetzelfde bedrag van " + inv + " in één keer beleggen in " + s + " had " + v + " opgeleverd."; },
      value: "Waarde portefeuille", invested: "Ingelegd bedrag", investedReal: "Ingelegd, in geld van nu",
      real: function (p, cut) { return " Na inflatie was het jaarlijkse rendement " + p + "" + (cut ? " (inflatiecijfers tot " + cut + ")" : "") + "."; },
      head: ["Datum", "Ingelegd", "Waarde", "Winst"], more: "Toon meer", less: "Toon minder",
      updated: function (e) { return "Gegevens tot " + e + ", maandelijks bijgewerkt."; }
    },
    pl: {
      names: { gold: "Złoto" },
      subject: { sp500: "S&P 500", qqq: "Nasdaq-100", msciworld: "MSCI World", msciacwi: "MSCI ACWI", gold: "złoto", bitcoin: "bitcoina" },
      mon: ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"],
      range: function (n, a, b) { return "Dane dla " + n + " dostępne od " + a + " do " + b + "."; },
      errAmount: "Wpisz kwotę miesięczną lub kwotę początkową.",
      errOrder: "Data końcowa musi być późniejsza niż data początkowa.",
      errRange: function (a, b) { return "Wybierz daty między " + a + " a " + b + "."; },
      monthly: function (amt, subj, ini, s, e, n) {
        return "Inwestycja " + amt + " miesięcznie w " + subj + (ini ? " oraz " + ini + " na start" : "") +
          " od " + s + " do " + e + " (" + n + " " + plPurchases(n) + ")";
      },
      once: function (amt, subj, s, e) { return "Jednorazowa inwestycja " + amt + " w " + subj + " w " + s + ", utrzymana do " + e + ","; },
      turned: function (inv, val) { return " zamieniłaby " + inv + " w <b>" + val + "</b>."; },
      irr: function (p) { return " To roczna stopa zwrotu " + p + " od wpłaconych pieniędzy."; },
      lump: function (inv, s, v) { return " Jednorazowe zainwestowanie tej samej kwoty (" + inv + ") w " + s + " dałoby " + v + "."; },
      value: "Wartość portfela", invested: "Wpłacona kwota", investedReal: "Wpłaty w dzisiejszych pieniądzach",
      real: function (p, cut) { return " Po uwzględnieniu inflacji roczna stopa zwrotu wyniosła " + p + "" + (cut ? " (dane o inflacji do " + cut + ")" : "") + "."; },
      head: ["Data", "Wpłaty", "Wartość", "Zysk"], more: "Pokaż więcej", less: "Pokaż mniej",
      updated: function (e) { return "Dane do " + e + ", aktualizowane co miesiąc."; }
    }
  };
  // Polish plural: 1 zakup, 2-4 zakupy, 5+ zakupów (12-14 zakupów)
  function plPurchases(n) {
    if (n === 1) return "comiesięczny zakup";
    var d = n % 10, h = n % 100;
    return (d >= 2 && d <= 4 && (h < 12 || h > 14)) ? "comiesięczne zakupy" : "comiesięcznych zakupów";
  }


  // Texts of the embed (data-t keys) and the guide's example table, in Dutch and Polish. The embed is the
  // same HTML in every locale (Webflow cannot translate embeds), so it is translated here. This runs as
  // soon as the script loads (footer), before the kit builds its dropdowns and menus on DOMContentLoaded.
  var DOM = {
    nl: {
      locale: "nl-NL", help: "Uitleg",
      title: "Simulator maandelijks beleggen", asset: "Waarin je belegt",
      assetHelp: "Indexen met herbelegde dividenden (S&P 500 total return, MSCI World en MSCI ACWI net return). De Nasdaq-100 volgt de Invesco QQQ ETF, na de kosten van die ETF. Goud volgt de prijs van COMEX-goudfutures. Goud en Bitcoin keren geen dividend uit.",
      acwi: "MSCI ACWI (wereld incl. opkomende markten)", gold: "Goud", currency: "Valuta", usd: "Amerikaanse dollar ($)",
      monthly: "Maandbedrag", monthlyHelp: "Het bedrag dat je aan het eind van elke maand belegt.",
      initial: "Startbedrag (optioneel)", initialHelp: "Een eenmalig bedrag in de eerste maand, bovenop het maandbedrag. Laat 0 staan als je alleen maandelijks belegt.",
      sm: "Startmaand", sy: "Startjaar", em: "Eindmaand", ey: "Eindjaar", calc: "Berekenen",
      empty: "Kies waarin je belegt, het bedrag en de datums en klik op <b>Berekenen</b> om de resultaten te zien.",
      results: "Resultaten", final: "Eindwaarde", invested: "Totaal ingelegd", investedReal: "Ingelegd, in geld van nu", irrReal: "Jaarlijks rendement na inflatie",
      realHelp: "Elke inleg omgerekend naar de prijzen van de eindmaand met de inflatie van je valuta: HICP van de eurozone (euro) of CPI van de VS (dollar).", gain: "Winst", irr: "Jaarlijks rendement op je geld",
      lump: "Zelfde totaal in één keer belegd", evolution: "Verloop", chart: "Grafiek", table: "Tabel",
      note: "Rendementen uit het verleden bieden geen garantie voor de toekomst. De simulatie houdt geen rekening met kosten, spreads en belastingen.",
      menu: { textChart: "Grafiek downloaden", textTable: "Tabel downloaden", textShare: "Resultaten delen", textCopied: "Link gekopieerd", textMenu: "Opties" },
      exHead: ["Belegging", "10 jaar", "20 jaar"]
    },
    pl: {
      locale: "pl-PL", help: "Pomoc",
      title: "Symulator regularnego inwestowania", asset: "W co inwestujesz",
      assetHelp: "Indeksy z reinwestowanymi dywidendami (S&P 500 total return, MSCI World i MSCI ACWI net return). Nasdaq-100 liczymy na podstawie ETF Invesco QQQ, po kosztach funduszu. Złoto według ceny kontraktów terminowych COMEX. Złoto i Bitcoin nie wypłacają dywidend.",
      acwi: "MSCI ACWI (świat z rynkami wschodzącymi)", gold: "Złoto", currency: "Waluta", usd: "Dolar amerykański (USD)",
      monthly: "Kwota miesięczna", monthlyHelp: "Kwota, którą inwestujesz na koniec każdego miesiąca.",
      initial: "Kwota początkowa (opcjonalnie)", initialHelp: "Jednorazowa kwota zainwestowana w pierwszym miesiącu, oprócz kwoty miesięcznej. Zostaw 0, jeśli inwestujesz tylko co miesiąc.",
      sm: "Miesiąc początkowy", sy: "Rok początkowy", em: "Miesiąc końcowy", ey: "Rok końcowy", calc: "Oblicz",
      empty: "Wybierz, w co inwestujesz, kwotę i daty, a następnie kliknij <b>Oblicz</b>, aby zobaczyć wyniki.",
      results: "Wyniki", final: "Wartość końcowa", invested: "Łącznie wpłacono", investedReal: "Wpłaty w dzisiejszych pieniądzach", irrReal: "Roczna stopa zwrotu po inflacji",
      realHelp: "Każda wpłata przeliczona na ceny z miesiąca końcowego według inflacji danej waluty: HICP Polski (złoty), HICP strefy euro (euro) lub CPI USA (dolar).", gain: "Zysk", irr: "Roczna stopa zwrotu",
      lump: "Ta sama kwota jednorazowo", evolution: "Przebieg", chart: "Wykres", table: "Tabela",
      note: "Wyniki z przeszłości nie gwarantują przyszłych wyników. Symulacja nie uwzględnia opłat, spreadów ani podatków.",
      menu: { textChart: "Pobierz wykres", textTable: "Pobierz tabelę", textShare: "Udostępnij wyniki", textCopied: "Link skopiowany", textMenu: "Opcje", file: "kalkulator-dca" },
      exHead: ["Aktywo", "10 lat", "20 lat"]
    }
  };
  function pageLang() { return (document.documentElement.lang || "en").slice(0, 2).toLowerCase(); }
  function translateDom() {
    var D = DOM[pageLang()], root = document.getElementById("dca");
    if (!D) return;
    // Polish page: złoty first and selected (needs the ECB EUR/PLN series in the data)
    var mk = window.__eupfMarkets && window.__eupfMarkets.series;
    if (root && pageLang() === "pl" && mk && mk.eurpln) {
      var radios = root.querySelector(".lfk-radios");
      if (radios && !radios.querySelector('input[value="PLN"]')) {
        var lab = document.createElement("label");
        lab.className = "lfk-radio";
        lab.innerHTML = '<input type="radio" name="dca-ccy" value="PLN"> <span>Złoty (zł)</span>';
        radios.insertBefore(lab, radios.firstChild);
        lab.querySelector("input").checked = true;
        root.querySelectorAll("[data-dca-unit]").forEach(function (u) { u.textContent = "zł"; });
        var mi = document.getElementById("dca-monthly"); if (mi) mi.value = "1000";
      }
    }
    if (root) {
      root.setAttribute("data-lfk-locale", D.locale);
      root.querySelectorAll("[data-t]").forEach(function (el) {
        var v = D[el.getAttribute("data-t")]; if (v == null) return;
        if (el.getAttribute("data-t") === "empty") { el.innerHTML = v; return; }
        // Labels keep their help icon: only the first text node changes
        var t = el.firstChild;
        if (el.children.length && t && t.nodeType === 3) t.nodeValue = v + " ";
        else el.textContent = v;
      });
      root.querySelectorAll(".lfk-help").forEach(function (h) { h.setAttribute("aria-label", D.help); });
      var m = root.querySelector(".lfk-menu");
      if (m) Object.keys(D.menu).forEach(function (k) { m.dataset[k] = D.menu[k]; });
    }
    // Example table of the guide: headers, "Gold" and the number format
    var ex = document.querySelector("#dca-example-table table");
    if (ex) {
      ex.querySelectorAll("thead th").forEach(function (th, i) { if (D.exHead[i]) th.textContent = D.exHead[i]; });
      ex.querySelectorAll("tbody td").forEach(function (td) {
        var t = td.textContent.trim();
        if (t === "Gold") { td.textContent = D.gold; return; }
        var m2 = t.match(/^€([\d,]+)$/); if (!m2) return;
        var n = m2[1].replace(/,/g, "");
        var g = n.replace(/\B(?=(\d{3})+(?!\d))/g, pageLang() === "pl" ? " " : ".");
        td.textContent = pageLang() === "pl" ? g + " €" : "€" + g;
      });
    }
  }
  translateDom();

  function start() {
    var M = window.__eupfMarkets && window.__eupfMarkets.series;
    var E = window.EUPFDCA, root = document.getElementById("dca");
    if (!M || !E || !root || !window.LFK) return;

    var lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    var L = T[lang] || T.en;
    var NAMES = {
      sp500: "S&P 500", qqq: "Nasdaq-100", msciworld: "MSCI World", msciacwi: "MSCI ACWI", gold: L.names.gold, bitcoin: "Bitcoin"
    };
    var MON = L.mon;
    var $ = function (id) { return document.getElementById(id); };
    var asset = $("dca-asset"), sm = $("dca-start-m"), sy = $("dca-start-y"), em = $("dca-end-m"), ey = $("dca-end-y");

    function ccy() {
      var r = root.querySelector('input[name="dca-ccy"]:checked');
      return r ? r.value : "EUR";
    }
    // Number format from the kit (data-lfk-locale on the embed). The currency is set here, because the
    // kit's Polish format defaults to zloty: pl writes "10 182,50 €" and "10 182,50 USD", en/nl "€10,182.50", "$10.182,50".
    function cur(v, d) {
      var o = { decimals: d, el: root };
      if (lang === "pl") o.suffix = ccy() === "USD" ? " USD" : ccy() === "PLN" ? " zł" : " €";
      else o.prefix = ccy() === "USD" ? "$" : "€";
      return LFK.fmt(v, o);
    }
    function money(v) { return cur(v, 2); }
    function moneyRound(v) { return cur(v, 0); }
    function pct(v) { return (v >= 0 ? "" : "-") + LFK.fmt(Math.abs(v), { currency: false, el: root }) + "%"; }
    function label(ym) { var p = ym.split("-"); return MON[+p[1] - 1] + " " + p[0]; }

    function setOptions(sel, values, pick) {
      sel.innerHTML = values.map(function (v) { return '<option value="' + v[0] + '">' + v[1] + "</option>"; }).join("");
      if (pick != null) sel.value = String(pick);
      // The kit's dropdown redraws itself on "change"
      LFK.select(sel);
      sel.dispatchEvent(new Event("change"));
    }
    function years(r) {
      var out = [];
      for (var y = +r.end.slice(0, 4); y >= +r.start.slice(0, 4); y--) out.push([y, y]);
      return out;
    }
    var months = MON.map(function (m, i) { return [("0" + (i + 1)).slice(-2), m]; });

    // Rebuild the date lists when the asset or currency changes (keeps the user's choice when still valid)
    function refreshDates(reset) {
      var r = E.range(M, asset.value, ccy());
      var def = E.addMonths(r.end, -119);
      if (def < r.start) def = r.start;
      var s = reset ? def : (sy.value + "-" + sm.value), e = reset ? r.end : (ey.value + "-" + em.value);
      if (s < r.start || s > r.end) s = def;
      if (e > r.end || e < r.start) e = r.end;
      setOptions(sy, years(r), s.slice(0, 4));
      setOptions(sm, months, s.slice(5));
      setOptions(ey, years(r), e.slice(0, 4));
      setOptions(em, months, e.slice(5));
      $("dca-range").textContent = L.range(NAMES[asset.value], label(r.start), label(r.end));
    }
    asset.addEventListener("change", function () { refreshDates(false); });
    root.addEventListener("change", function (e) { if (e.target.name === "dca-ccy") { refreshDates(false); syncUnits(); } });
    function syncUnits() {
      root.querySelectorAll("[data-dca-unit]").forEach(function (u) { u.textContent = ccy() === "USD" ? (lang === "pl" ? "USD" : "$") : ccy() === "PLN" ? "zł" : "€"; });
    }
    refreshDates(true);
    syncUnits();

    function draw() {
      var o = {
        asset: asset.value, ccy: ccy(),
        monthly: LFK.num($("dca-monthly").value, { el: root }), initial: LFK.num($("dca-initial").value, { el: root }),
        start: sy.value + "-" + sm.value, end: ey.value + "-" + em.value
      };
      var err = $("dca-error");
      if (!(o.monthly > 0) && !(o.initial > 0)) { err.textContent = L.errAmount; err.hidden = false; return false; }
      if (o.start > o.end) { err.textContent = L.errOrder; err.hidden = false; return false; }
      var r = E.run(M, o);
      if (r.error) { err.textContent = L.errRange(label(r.range.start), label(r.range.end)); err.hidden = false; return false; }
      err.hidden = true;

      $("r-value").textContent = money(r.value);
      $("r-invested").textContent = money(r.invested);
      $("r-gain").textContent = money(r.gain) + " (" + pct(r.gainPct) + ")";
      $("r-gain").className = r.gain >= 0 ? "lfk-pos" : "lfk-neg";
      $("r-irr").textContent = r.irr == null ? "-" : pct(r.irr * 100);
      $("r-irr-real").textContent = r.irrReal == null ? "-" : pct(r.irrReal * 100);
      $("r-lump").textContent = money(r.lump);
      $("r-lump").parentElement.hidden = !(o.monthly > 0 && r.months > 1);
      var subj = L.subject[o.asset];
      var what = o.monthly > 0
        ? L.monthly(money(o.monthly), subj, o.initial > 0 ? money(o.initial) : "", label(o.start), label(o.end), r.months)
        : L.once(money(o.initial), subj, label(o.start), label(o.end));
      $("r-text").innerHTML = what + L.turned(money(r.invested), money(r.value)) +
        (r.irr == null ? "" : L.irr(pct(r.irr * 100))) +
        (r.irrReal == null ? "" : L.real(pct(r.irrReal * 100), r.cpiEnd && r.cpiEnd < o.end ? label(r.cpiEnd) : "")) +
        (o.monthly > 0 && r.months > 1 ? L.lump(money(r.invested), label(o.start), money(r.lump)) : "");

      // Chart: value vs amount invested, one point per month
      var labels = r.rows.map(function (x) { return label(x.ym); });
      LFK.line($("dca-chart"), {
        labels: labels, money: moneyRound, maxTicks: 8,
        datasets: [
          { label: L.value, data: r.rows.map(function (x) { return Math.round(x.value); }) },
          { label: L.invested, data: r.rows.map(function (x) { return Math.round(x.invested); }) }
        ]
      });
      // Table: one row per year end (December) plus the last month
      var rows = r.rows.filter(function (x, i) { return x.ym.slice(5) === "12" || i === r.rows.length - 1; });
      LFK.table($("dca-table"), {
        head: L.head, num: [false, true, true, true],
        rows: rows.map(function (x) { return [label(x.ym), money(x.invested), money(x.value), money(x.value - x.invested)]; }),
        more: L.more, less: L.less
      });
    }

    // Native ad block of the page (#dca-pub): shown under the results card, only after Calculate
    var pub = document.getElementById("dca-pub");
    if (pub) $("dca-results").insertBefore(pub, $("dca-evolution"));

    LFK.calc($("dca-calc"), { results: "#dca-results", empty: "#dca-empty", run: draw, scroll: false });
    // Scroll so the Results card sits just under the site's fixed navbar (the form card goes out of view)
    function navHeight() {
      var h = 0;
      document.querySelectorAll("body *").forEach(function (el) {
        if (el.offsetHeight > 0 && el.offsetHeight < 200) {
          var cs = getComputedStyle(el), r = el.getBoundingClientRect();
          if ((cs.position === "fixed" || cs.position === "sticky") && r.top <= 0 && r.bottom > h && r.width > window.innerWidth / 2) h = r.bottom;
        }
      });
      return h;
    }
    $("dca-calc").addEventListener("click", function () {
      setTimeout(function () {
        if ($("dca-results").hidden) return;
        var card = $("dca-results").querySelector(".lfk-card");
        var top = Math.max(0, card.getBoundingClientRect().top + window.pageYOffset - navHeight() - 16);
        if (window.lenis && typeof window.lenis.scrollTo === "function") window.lenis.scrollTo(top);
        else { try { window.scrollTo({ top: top, behavior: "smooth" }); } catch (e) { window.scrollTo(0, top); } }
      }, 50);
    });
    LFK.views($("dca-evolution"));
    if (LFK.restore && LFK.restore("#dca-form")) { refreshDates(false); syncUnits(); $("dca-calc").click(); }

    // Data note under the results
    $("dca-updated").textContent = L.updated(label(M.sp500.end));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
