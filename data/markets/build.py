"""
Monthly market data for the EU Personal Finance calculators (DCA calculator and the
S&P 500 calculator presets). Runs on GitHub Actions once a month and writes
data/markets/markets.js (window.__eupfMarkets) and markets.json.

Every series is a month-end value. Sources (all public, no key):
  S&P 500 total return (gross)   Yahoo Finance ^SP500TR   (index by S&P Dow Jones Indices)
  Nasdaq-100                     Invesco QQQ adjusted close (dividends reinvested), Yahoo Finance
  MSCI World / ACWI net return   MSCI end-of-month levels (USD, NETR)
  Gold                           Yahoo Finance GC=F (COMEX front-month future, USD/oz)
  Bitcoin                        Yahoo Finance BTC-USD
  EUR/USD, EUR/PLN, EUR/GBP      ECB euro foreign exchange reference rates (USD, PLN and GBP per EUR)
  Inflation (price indexes)      Euro area HICP and Poland HICP (ECB, ICP dataset), US CPI-U (BLS, via FRED CPIAUCNS)
A series that fails to download keeps its previous values, and the failure is listed
in "errors" so the page never breaks.
"""
import json, os, sys, time, urllib.request, datetime as dt

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "Mozilla/5.0 (compatible; eupf-data/1.0)"}


def get(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8")
        except Exception as e:  # noqa
            last = e
            time.sleep(3 * (i + 1))
    raise last


def ym(d):
    return f"{d.year:04d}-{d.month:02d}"


def yahoo(symbol, adjusted=False):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(symbol)}?interval=1d&period1=0&period2=9999999999&events=div,split"
    raw = get(url)
    j = json.loads(raw)
    if not j["chart"]["result"]:
        raise ValueError("empty: " + raw[:200])
    res = j["chart"]["result"][0]
    ts = res.get("timestamp") or []
    if not ts:
        raise ValueError("no timestamps: " + raw[:200])
    # adjclose = close with dividends reinvested (total return of the ETF)
    q = res["indicators"]["adjclose"][0]["adjclose"] if adjusted else res["indicators"]["quote"][0]["close"]
    out = {}
    for t, c in zip(ts, q):
        if c is None:
            continue
        d = dt.datetime.utcfromtimestamp(t)
        out[ym(d)] = round(float(c), 6)  # later days overwrite earlier: month-end close
    return out


def msci(code):
    end = dt.date.today().strftime("%Y%m%d")
    url = ("https://app2.msci.com/products/service/index/indexmaster/getLevelDataForGraph"
           f"?currency_symbol=USD&index_variant=NETR&start_date=19970101&end_date={end}"
           f"&data_frequency=END_OF_MONTH&index_codes={code}")
    raw = get(url)
    try:
        j = json.loads(raw)
        levels = j["indexes"]["INDEX_LEVELS"]
    except Exception:
        raise ValueError("unexpected MSCI response: " + raw[:300])
    out = {}
    for row in levels:
        d = str(row["calc_date"])
        out[f"{d[:4]}-{d[4:6]}"] = round(float(row["level_eod"]), 6)
    return out


def ecb_eurusd():
    return ecb_rate("USD")


def ecb_rate(ccy):
    url = "https://data-api.ecb.europa.eu/service/data/EXR/D." + ccy + ".EUR.SP00.A?format=csvdata"
    txt = get(url).splitlines()
    head = txt[0].split(",")
    i_t, i_v = head.index("TIME_PERIOD"), head.index("OBS_VALUE")
    out = {}
    for line in txt[1:]:
        p = line.split(",")
        if len(p) <= max(i_t, i_v) or not p[i_v]:
            continue
        out[p[i_t][:7]] = round(float(p[i_v]), 6)  # last business day of the month wins
    return out


def ecb_hicp(area):
    # Monthly HICP index, all items, not seasonally adjusted, from Eurostat via the ECB. Since February 2026
    # the ECB publishes it in the new HICP dataset (2025 = 100); the old ICP dataset stopped in December 2025.
    # Only ratios between months are used, so the base year does not matter.
    url = "https://data-api.ecb.europa.eu/service/data/HICP/M." + area + ".N.000000.4D0.INX?format=csvdata"
    txt = get(url).splitlines()
    head = txt[0].split(",")
    i_t, i_v = head.index("TIME_PERIOD"), head.index("OBS_VALUE")
    out = {}
    for line in txt[1:]:
        p = line.split(",")
        if len(p) <= max(i_t, i_v) or not p[i_v]:
            continue
        out[p[i_t][:7]] = round(float(p[i_v]), 3)
    return out


def us_cpi():
    # US CPI-U, all items, not seasonally adjusted (BLS CUUR0000SA0), FRED copy CPIAUCNS
    txt = get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS").splitlines()
    out = {}
    for line in txt[1:]:
        p = line.split(",")
        if len(p) == 2 and p[1] not in ("", "."):
            out[p[0][:7]] = round(float(p[1]), 3)
    return out


SERIES = {
    "sp500":     ("S&P 500 (total return)", "S&P Dow Jones Indices, via Yahoo Finance ^SP500TR", lambda: yahoo("^SP500TR")),
    "qqq":       ("Nasdaq-100 via Invesco QQQ (dividends reinvested)", "Invesco QQQ adjusted close, via Yahoo Finance", lambda: yahoo("QQQ", adjusted=True)),
    "msciworld": ("MSCI World (net return)", "MSCI end-of-month index levels, USD, net", lambda: msci("990100")),
    "msciacwi":  ("MSCI ACWI (net return)", "MSCI end-of-month index levels, USD, net", lambda: msci("892400")),
    "gold":      ("Gold", "COMEX gold front-month future (GC=F), via Yahoo Finance", lambda: yahoo("GC=F")),
    "bitcoin":   ("Bitcoin", "BTC-USD, via Yahoo Finance", lambda: yahoo("BTC-USD")),
    "eurusd":    ("EUR/USD", "ECB euro foreign exchange reference rate (USD per EUR)", ecb_eurusd),
    "eurpln":    ("EUR/PLN", "ECB euro foreign exchange reference rate (PLN per EUR)", lambda: ecb_rate("PLN")),
    "eurgbp":    ("EUR/GBP", "ECB euro foreign exchange reference rate (GBP per EUR)", lambda: ecb_rate("GBP")),
    "cpi_eur":   ("Euro area HICP", "Eurostat HICP all items, euro area (changing composition), via ECB (HICP.M.U2.N.000000.4D0.INX)", lambda: ecb_hicp("U2")),
    "cpi_pln":   ("Poland HICP", "Eurostat HICP all items, Poland, via ECB (HICP.M.PL.N.000000.4D0.INX)", lambda: ecb_hicp("PL")),
    "cpi_usd":   ("US CPI-U", "BLS CPI-U all items, not seasonally adjusted (FRED CPIAUCNS)", us_cpi),
}


def main():
    path = os.path.join(OUT_DIR, "markets.json")
    old = json.load(open(path)) if os.path.exists(path) else {"series": {}}
    data = {"updated": dt.date.today().isoformat(), "series": {}, "errors": []}
    this_month = ym(dt.date.today())
    for key, (name, source, fn) in SERIES.items():
        try:
            vals = fn()
            # Drop the month still in progress: only complete months
            vals = {k: v for k, v in vals.items() if k < this_month}
            if len(vals) < 24:
                raise ValueError(f"only {len(vals)} months")
            months = sorted(vals)
            data["series"][key] = {"name": name, "source": source, "start": months[0], "end": months[-1],
                                   "values": [vals[m] for m in months], "months": months}
            print(f"OK {key}: {months[0]} -> {months[-1]} ({len(months)})")
        except Exception as e:  # noqa
            data["errors"].append(f"{key}: {e}")
            if key in old.get("series", {}):
                data["series"][key] = old["series"][key]
            print(f"FAIL {key}: {e}", file=sys.stderr)
    # Compact: months are contiguous, keep start + values only
    for s in data["series"].values():
        ms = s.pop("months", None)
        if ms:
            # fill any gap (e.g. a missing month) with the previous value so arrays stay contiguous
            y, m = map(int, s["start"].split("-"))
            full, src, i = [], dict(zip(ms, s["values"])), 0
            last = None
            while True:
                k = f"{y:04d}-{m:02d}"
                if k > s["end"]:
                    break
                last = src.get(k, last)
                full.append(last)
                m += 1
                if m == 13:
                    y, m = y + 1, 1
            s["values"] = full
    json.dump(data, open(path, "w"), separators=(",", ":"))
    with open(os.path.join(OUT_DIR, "markets.js"), "w") as f:
        f.write("/* Auto-generated by data/markets/build.py (GitHub Actions, monthly). Do not edit. */\n")
        f.write("window.__eupfMarkets = " + json.dumps(data, separators=(",", ":")) + ";\n")
    if not data["series"]:
        sys.exit(1)


if __name__ == "__main__":
    import urllib.parse  # noqa
    main()
