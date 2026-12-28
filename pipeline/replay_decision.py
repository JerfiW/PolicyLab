"""Offline check for trusted PolicyLab Decision Lab 1 analysis exports.

Usage: py -3.13 pipeline/replay_decision.py decision.json
Requires SciPy only for portfolio replication. No network or application code.
"""
from math import isclose, sqrt
import json
from pathlib import Path
import sys


def normalized(c, x):
    low, high = c["min"], c["max"]
    z = max(low, min(x, high))
    if c["direction"] == "Target":
        loss = max(0, (c["left"]-z)/(c["left"]-low),
                   (z-c["right"])/(high-c["right"]))
        n = 1-loss
    elif c["direction"] == "Lower":
        n = (high-z)/(high-low)
    else:
        n = (z-low)/(high-low)
    return {"Linear": n, "Root": sqrt(n), "Square": n*n}[c["curve"]]


def measurement(c, v, stance):
    lo, hi = v["lo"], v["hi"]
    if lo is None or stance == "Central":
        return v["x"]
    best = stance == "Optimistic"
    if c["direction"] == "Target":
        if best and lo <= c["left"] <= hi:
            return c["left"]
        return (max if best else min)([lo, hi], key=lambda x: normalized(c, x))
    return hi if best == (c["direction"] == "Higher") else lo


def check_close(x, y):
    if x is None or y is None:
        if x != y:
            raise ValueError((x, y))
    elif not isclose(x, y, rel_tol=1e-8, abs_tol=1e-7):
        raise ValueError((x, y))


def check_profile(d, p, rows):
    total = sum(t["weight"] for t in p["prefs"])
    for o, row in zip(d["options"], rows, strict=True):
        numerator = 0
        failed = o["eligibility"] == "Ineligible"
        unknown = o["eligibility"] == "Unknown"
        incomplete = False
        for c, v, pref in zip(d["criteria"], o["cells"], p["prefs"], strict=True):
            x = measurement(c, v, p["stance"])
            lo, hi, w = pref["floor"], pref["ceiling"], pref["weight"]
            if x is None:
                incomplete |= w > 0
                unknown |= lo is not None or hi is not None
            else:
                failed |= lo is not None and x < lo or hi is not None and x > hi
                numerator += w*normalized(c, x)
        state = "Infeasible" if failed else "Unknown" if unknown else "Feasible"
        if row["state"] != state:
            raise ValueError("Feasibility mismatch")
        check_close(None if incomplete else 100*numerator/total, row["score"])


def check_portfolio(d, result):
    import numpy as np
    from scipy.optimize import Bounds, LinearConstraint, milp
    plan = d["plan"]
    items = [o["fund"] for o in d["options"]]
    n = len(items)
    # One integer quantity and one on/off indicator per option.
    # In divisible mode, relax indicators and impose only mandatory minima.
    discrete = plan["mode"] == "Whole units"
    z = [0]*n
    unit = np.eye(2*n)
    rows, rhs = [], []

    def add(coefficients, limit):
        rows.append(coefficients)
        rhs.append(limit)

    add([i["cost"] for i in items]+z, plan["budget"])
    if discrete:
        add([i["staff"] for i in items]+z, plan["capacity"])
    for j, i in enumerate(items):
        add(unit[j]-i["max"]*unit[j+n], 0)
        if discrete or i["mandatory"]:
            add(i["min"]*unit[j+n]-unit[j], 0)
    for r in d["rules"]:
        a, b = unit[n+r["a"]], unit[n+r["b"]]
        if r["kind"] == "Exclusive":
            add(a+b, 1)
        if r["kind"] == "Requires":
            add(a-b, 0)
    share = plan["blend"]/100
    loss = [-((1-share)*i["primary"]+share*i["second"]) for i in items]+z
    lower = z+[int(i["mandatory"]) for i in items]
    upper = [i["max"] for i in items]+[int(i["include"]) for i in items]
    ref = milp(loss, integrality=int(discrete),
               bounds=Bounds(lower, upper), constraints=LinearConstraint(rows, -np.inf, rhs),
               options={"time_limit": 20, "mip_rel_gap": 0})
    if result["status"] == "Infeasible":
        if ref.status != 2:
            raise ValueError("Infeasibility not independently confirmed")
        return
    if ref.status != 0:
        raise ValueError("No independent optimum")
    answer = result["picks"][0]
    check_close(-ref.fun, answer["objective"])
    vector = np.array(answer["units"]+[int(t > 0) for t in answer["units"]])
    if (np.any(vector < lower) or np.any(vector > upper)
            or np.any(np.array(rows) @ vector > np.array(rhs)+1e-6)
            or (discrete and np.any(vector != np.round(vector)))):
        raise ValueError("Returned allocation violates constraints")
    check_close(-np.dot(loss, vector), answer["objective"])
    check_close(np.dot(rows[0], vector), answer["spent"])
    print("HiGHS objective", -ref.fun, "and feasible reported quantities verified")


def replay(path):
    data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    d, out = data["specification"], data["results"]
    if out["engine"] != "Decision Lab 1":
        raise ValueError("Unknown engine")
    for p, rows in zip(d["profiles"], out["ranking"], strict=True):
        check_profile(d, p, rows)
    print("Verified scores and feasibility for", len(d["profiles"]), "profiles")
    result = out["solver"]["base"]
    if result["status"] in ("Optimal", "Infeasible"):
        check_portfolio(d, result)
    else:
        print("No allocation to verify", result["status"])


if __name__ == "__main__":
    replay(sys.argv[1])
