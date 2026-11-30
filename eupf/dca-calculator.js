/*
  DCA calculator page (EU Personal Finance, /dca-calculator). Built with the LF kit.
  Needs, in this order: lf-kit.js, data/markets/markets.js, eupf/dca-engine.js, this file.
  Markup: the embed with id="dca" on the page (form ids below).
*/
(function () {
  function start() {
    var M = window.__eupfMarkets && window.__eupfMarkets.series;
    var E = window.EUPFDCA, root = document.getElementById("dca");
    if (!M || !E || !root || !window.LFK) return;

    var NAMES = {
      sp500: "S&P 500", qqq: "Nasdaq-100", msciworld: "MSCI World", msciacwi: "MSCI ACWI", gold: "Gold", bitcoin: "Bitcoin"
    };
    var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var $ = function (id) { return document.getElementById(id); };
    var asset = $("dca-asset"), sm = $("dca-start-m"), sy = $("dca-start-y"), em = $("dca-end-m"), ey = $("dca-end-y");

    function ccy() {
      var r = root.querySelector('input[name="dca-ccy"]:checked');
      return r ? r.value : "EUR";
    }
    function money(v) { return ccy() === "USD" ? LFK.fmt(v, { prefix: "$" }) : LFK.fmt(v); }
    function moneyRound(v) { return ccy() === "USD" ? LFK.fmt(v, { prefix: "$", decimals: 0 }) : LFK.fmt(v, { decimals: 0 }); }
    function pct(v) { return (v >= 0 ? "" : "-") + LFK.fmt(Math.abs(v), { currency: false }) + "%"; }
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
      $("dca-range").textContent = NAMES[asset.value] + " data available from " + label(r.start) + " to " + label(r.end) + ".";
    }
    asset.addEventListener("change", function () { refreshDates(false); });
    root.addEventListener("change", function (e) { if (e.target.name === "dca-ccy") { refreshDates(false); syncUnits(); } });
    function syncUnits() {
      root.querySelectorAll("[data-dca-unit]").forEach(function (u) { u.textContent = ccy() === "USD" ? "$" : "€"; });
    }
    refreshDates(true);
    syncUnits();

    var shown = false;
    function draw() {
      var o = {
        asset: asset.value, ccy: ccy(),
        monthly: LFK.num($("dca-monthly").value), initial: LFK.num($("dca-initial").value),
        start: sy.value + "-" + sm.value, end: ey.value + "-" + em.value
      };
      var err = $("dca-error");
      if (!(o.monthly > 0) && !(o.initial > 0)) { err.textContent = "Enter a monthly amount or a starting amount."; err.hidden = false; return false; }
      if (o.start > o.end) { err.textContent = "The end date must be after the start date."; err.hidden = false; return false; }
      var r = E.run(M, o);
      if (r.error) { err.textContent = "Choose dates between " + label(r.range.start) + " and " + label(r.range.end) + "."; err.hidden = false; return false; }
      err.hidden = true;

      var name = NAMES[o.asset];
      $("r-value").textContent = money(r.value);
      $("r-invested").textContent = money(r.invested);
      $("r-gain").textContent = money(r.gain) + " (" + pct(r.gainPct) + ")";
      $("r-gain").className = r.gain >= 0 ? "lfk-pos" : "lfk-neg";
      $("r-irr").textContent = r.irr == null ? "-" : pct(r.irr * 100);
      $("r-lump").textContent = money(r.lump);
      $("r-lump").parentElement.hidden = !(o.monthly > 0 && r.months > 1);
      var yrs = Math.floor((r.months - 1) / 12), mo = (r.months - 1) % 12;
      var span = (yrs ? yrs + (yrs === 1 ? " year" : " years") : "") + (yrs && mo ? " and " : "") + (mo ? mo + (mo === 1 ? " month" : " months") : "");
      var subject = (o.asset === "gold" || o.asset === "bitcoin") ? name : "the " + name;
      var what = o.monthly > 0
        ? "Investing <b>" + money(o.monthly) + "</b> a month in " + subject + (o.initial > 0 ? ", plus <b>" + money(o.initial) + "</b> at the start," : "") +
          " from " + label(o.start) + " to " + label(o.end) + " (" + r.months + (r.months === 1 ? " purchase" : " purchases") + (span ? " over " + span : "") + ")"
        : "Investing <b>" + money(o.initial) + "</b> in " + subject + " in " + label(o.start) + " and holding it to " + label(o.end);
      $("r-text").innerHTML = what +
        " would have turned <b>" + money(r.invested) + "</b> into <b>" + money(r.value) + "</b>." +
        (r.irr == null ? "" : " That is an annual return of <b>" + pct(r.irr * 100) + "</b> on the money you put in.") +
        (o.monthly > 0 && r.months > 1 ? " Investing the same " + money(r.invested) + " all at once in " + label(o.start) + " would have given " + money(r.lump) + "." : "");

      // Chart: value vs amount invested, one point per month
      var labels = r.rows.map(function (x) { return label(x.ym); });
      LFK.line($("dca-chart"), {
        labels: labels, money: moneyRound, maxTicks: 8,
        datasets: [
          { label: "Portfolio value", data: r.rows.map(function (x) { return Math.round(x.value); }) },
          { label: "Amount invested", data: r.rows.map(function (x) { return Math.round(x.invested); }) }
        ]
      });
      // Table: one row per year end (December) plus the last month
      var rows = r.rows.filter(function (x, i) { return x.ym.slice(5) === "12" || i === r.rows.length - 1; });
      LFK.table($("dca-table"), {
        head: ["Date", "Invested", "Value", "Gain"], num: [false, true, true, true],
        rows: rows.map(function (x) { return [label(x.ym), money(x.invested), money(x.value), money(x.value - x.invested)]; }),
        more: "Show more", less: "Show less"
      });
      shown = true;
    }

    // Native ad block of the page (#dca-pub): shown under the results card, only after Calculate
    var pub = document.getElementById("dca-pub");
    if (pub) $("dca-results").insertBefore(pub, $("dca-evolution"));

    LFK.calc($("dca-calc"), { results: "#dca-results", empty: "#dca-empty", run: draw });
    LFK.views($("dca-evolution"));
    if (LFK.restore && LFK.restore("#dca-form")) { refreshDates(false); syncUnits(); $("dca-calc").click(); }

    // Data note under the results
    var s = M.sp500;
    $("dca-updated").textContent = "Data up to " + label(s.end) + ", updated every month.";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
