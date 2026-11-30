#!/usr/bin/env python3
"""Builds data/sec.json from SEC EDGAR's free XBRL and submissions APIs for AGCO (CIK 0000880266).

Run by .github/workflows/refresh-data.yml every day. SEC asks automated clients to send a
User-Agent that identifies them and to stay under 10 requests per second; this script makes 2.
Usage: python3 scripts/build_sec_data.py            (fetch live)
       python3 scripts/build_sec_data.py facts.json subs.json   (build from saved files)
"""
import json, sys, urllib.request, datetime, pathlib

CIK = "0000880266"
UA = "TableTwo-Consulting student project (github.com/DilanDimel)"
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "sec.json"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def annual(facts, concept, unit="USD"):
    """Latest reported value per fiscal year from 10-K filings (full-year duration)."""
    pts = facts["facts"]["us-gaap"].get(concept, {}).get("units", {}).get(unit, [])
    by_year = {}
    for p in pts:
        if p.get("form") != "10-K":
            continue
        if "start" in p:  # flow item: keep full-year periods only
            days = (datetime.date.fromisoformat(p["end"]) - datetime.date.fromisoformat(p["start"])).days
            if days < 350:
                continue
        elif not p["end"].endswith("-12-31"):  # balance item: year-end only
            continue
        y = int(p["end"][:4])
        if y in by_year and by_year[y]["filed"] > p["filed"]:
            continue  # keep the latest filing's figure for that year
        by_year[y] = {"year": y, "value": p["val"], "filed": p["filed"], "accn": p["accn"]}
    return [by_year[y] for y in sorted(by_year)][-7:]


def quarterly(facts, concept, unit="USD"):
    pts = facts["facts"]["us-gaap"].get(concept, {}).get("units", {}).get(unit, [])
    q = {}
    for p in pts:
        f = p.get("frame", "")
        if len(f) == 8 and f.startswith("CY") and f[6] == "Q":  # e.g. CY2026Q3 (duration, not instant)
            q[f] = {"period": f[2:], "end": p["end"], "value": p["val"], "form": p["form"], "filed": p["filed"]}
    # Q4 is not filed on a 10-Q: derive it as full year minus Q1-Q3 when all are present.
    for a in annual(facts, concept, unit):
        y = a["year"]; parts = [q.get(f"CY{y}Q{i}") for i in (1, 2, 3)]
        if all(parts) and f"CY{y}Q4" not in q:
            q[f"CY{y}Q4"] = {"period": f"{y}Q4", "end": f"{y}-12-31", "value": a["value"] - sum(x["value"] for x in parts),
                             "form": "derived from 10-K", "filed": a["filed"]}
    return [q[k] for k in sorted(q)][-8:]


def main():
    if len(sys.argv) == 3:
        facts = json.load(open(sys.argv[1]))
        subs = json.load(open(sys.argv[2]))
        mode = "snapshot"
    else:
        facts = get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{CIK}.json")
        subs = get(f"https://data.sec.gov/submissions/CIK{CIK}.json")
        mode = "live"

    rev = "RevenueFromContractWithCustomerExcludingAssessedTax"
    r = subs["filings"]["recent"]
    filings = []
    for i in range(len(r["form"])):
        if r["form"][i] in ("10-K", "10-Q", "8-K", "DEF 14A", "ARS"):
            acc = r["accessionNumber"][i].replace("-", "")
            filings.append({
                "form": r["form"][i], "filed": r["filingDate"][i], "period": r["reportDate"][i],
                "items": r.get("items", [""] * len(r["form"]))[i],
                "url": f"https://www.sec.gov/Archives/edgar/data/{int(CIK)}/{acc}/{r['primaryDocument'][i]}",
            })
        if len(filings) >= 10:
            break

    data = {
        "source": "SEC EDGAR XBRL API (data.sec.gov), AGCO Corporation, CIK 0000880266",
        "fetchedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "mode": mode,
        "annual": {
            "netSales": annual(facts, rev),
            "grossProfit": annual(facts, "GrossProfit"),
            "operatingIncome": annual(facts, "OperatingIncomeLoss"),
            "netIncome": annual(facts, "NetIncomeLoss"),
            "rnd": annual(facts, "ResearchAndDevelopmentExpense"),
            "inventory": annual(facts, "InventoryNet"),
        },
        "quarterlyNetSales": quarterly(facts, rev),
        "filings": filings,
    }
    assert data["annual"]["netSales"], "no net sales found"
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, indent=1))
    print(f"wrote {OUT} ({mode}); latest FY net sales:", data["annual"]["netSales"][-1])


if __name__ == "__main__":
    main()
