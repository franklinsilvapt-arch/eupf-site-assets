/*
  DCA calculator engine (EU Personal Finance). Pure functions, no DOM: used by the page
  script (dca-calculator.js) and by the QA tests in Node.

  Data: window.__eupfMarkets (data/markets/markets.js), month-end values in USD:
  sp500 (total return), qqq (Nasdaq-100 via QQQ, dividends reinvested), msciworld and
  msciacwi (net return), gold, bitcoin, and eurusd (USD per EUR, ECB).

  Method: one purchase at the close of every month from the start month to the end month
  (both included). The optional starting amount is invested at the close of the start
  month. Value at the close of the end month. EUR prices = USD price / EUR-USD rate of the
  same month. No fees, spreads or taxes.
*/
(function (root) {
  function ymIndex(start, ym) {
    var a = start.split("-").map(Number), b = ym.split("-").map(Number);
    return (b[0] - a[0]) * 12 + (b[1] - a[1]);
  }
  function addMonths(ym, n) {
    var p = ym.split("-").map(Number), t = p[0] * 12 + (p[1] - 1) + n;
    return Math.floor(t / 12) + "-" + ("0" + ((t % 12) + 1)).slice(-2);
  }
  function price(M, asset, ym, ccy) {
    var s = M[asset];
    var i = ymIndex(s.start, ym);
    if (i < 0 || i >= s.values.length) return null;
    var p = s.values[i];
    if (ccy === "EUR" || ccy === "PLN") {
      var fx = M.eurusd, j = ymIndex(fx.start, ym);
      if (j < 0 || j >= fx.values.length) return null;
      p = p / fx.values[j];
    }
    if (ccy === "PLN") {
      // USD -> EUR -> PLN with the two ECB reference rates of the same month
      var pl = M.eurpln, k = pl ? ymIndex(pl.start, ym) : -1;
      if (k < 0 || k >= pl.values.length) return null;
      p = p * pl.values[k];
    }
    return p;
  }
  // First and last month available for an asset in a currency
  function range(M, asset, ccy) {
    var s = M[asset], start = s.start, end = s.end;
    var fxs = ccy === "EUR" ? [M.eurusd] : ccy === "PLN" ? [M.eurusd, M.eurpln] : [];
    fxs.forEach(function (fx) {
      if (!fx) { end = ""; return; }
      if (fx.start > start) start = fx.start;
      if (fx.end < end) end = fx.end;
    });
    return { start: start, end: end };
  }
  // Money-weighted annual return (IRR) of monthly cash flows; flows[0] at month 0 ... last = final value (positive)
  function irrAnnual(flows) {
    function npv(r) {
      var v = 0;
      for (var t = 0; t < flows.length; t++) v += flows[t] / Math.pow(1 + r, t);
      return v;
    }
    var lo = -0.2, hi = 0.5, flo = npv(lo), fhi = npv(hi);
    if (flo * fhi > 0) return null;
    for (var k = 0; k < 200; k++) {
      var mid = (lo + hi) / 2, f = npv(mid);
      if (Math.abs(f) < 1e-9) break;
      if ((f > 0) === (flo > 0)) { lo = mid; flo = f; } else { hi = mid; }
    }
    return Math.pow(1 + (lo + hi) / 2, 12) - 1;
  }

  /* opts: {asset, ccy: "EUR"|"USD", monthly, initial, start: "YYYY-MM", end: "YYYY-MM"} */
  function run(M, o) {
    var r = range(M, o.asset, o.ccy);
    if (o.start < r.start || o.end > r.end || o.start > o.end) return { error: "range", range: r };
    var n = ymIndex(o.start, o.end) + 1;
    var units = 0, invested = 0, rows = [], flows = [];
    for (var k = 0; k < n; k++) {
      var ym = addMonths(o.start, k);
      var p = price(M, o.asset, ym, o.ccy);
      var buy = o.monthly + (k === 0 ? o.initial : 0);
      units += buy / p;
      invested += buy;
      flows.push(-buy);
      rows.push({ ym: ym, invested: invested, value: units * p, price: p });
    }
    var last = rows[rows.length - 1];
    flows[flows.length - 1] += last.value;
    // Lump sum: the same total invested all at once at the start month close
    var p0 = price(M, o.asset, o.start, o.ccy), pN = last.price;
    var lump = invested * (pN / p0);
    var years = (n - 1) / 12;
    return {
      months: n,
      invested: invested,
      value: last.value,
      gain: last.value - invested,
      gainPct: invested ? (last.value / invested - 1) * 100 : 0,
      irr: n > 1 ? irrAnnual(flows) : null,
      lump: lump,
      lumpAnnual: years > 0 ? Math.pow(pN / p0, 1 / years) - 1 : null,
      avgCost: invested / units,
      lastPrice: pN,
      rows: rows
    };
  }

  root.EUPFDCA = { run: run, range: range, price: price, addMonths: addMonths, ymIndex: ymIndex, irrAnnual: irrAnnual };
  if (typeof module !== "undefined") module.exports = root.EUPFDCA;
})(typeof window !== "undefined" ? window : globalThis);
