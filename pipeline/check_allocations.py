"""Seeded synthetic V8 / SciPy comparisons. Run from the PolicyLab root."""
import collections
import contextlib
import io
import json
import random
import subprocess

from replay_decision import check_portfolio


def problem(rng, divisible):
    items = []
    for _ in range(6):
        item = dict(
            include=True, mandatory=rng.random() < 0.22,
            min=1 if divisible else rng.randint(1, 2), max=rng.randint(2, 4),
            cost=rng.randint(1 if divisible else 0, 90),
            primary=rng.randint(0, 60), second=rng.randint(0, 40),
            staff=0 if divisible else rng.randint(0, 10),
        )
        items.append(dict(fund=item, eligibility="Eligible"))
    plan = dict(
        mode="Divisible" if divisible else "Whole units",
        approved=True, justification="Synthetic independent score units",
        budget=rng.randint(0, 450), capacity=rng.randint(0, 40),
        blend=rng.choice([0, 20, 50, 100]),
    )
    rules = [] if divisible else [
        dict(a=0, b=1, kind="Exclusive"),
        dict(a=2, b=3, kind="Requires"),
        dict(a=3, b=4, kind="Requires"),
    ]
    return dict(plan=plan, options=items, rules=rules)


if __name__ == "__main__":
    rng = random.Random(9601)
    batch = [problem(rng, k >= 60) for k in range(100)]
    run = subprocess.run(
        ["node", "--input-type=module", "-e",
         "import {solve} from './src/decision/optimizer.ts';"
         "import {readFileSync} from 'node:fs';"
         "const batch=JSON.parse(readFileSync(0,'utf8'));"
         "console.log(JSON.stringify(batch.map(d=>solve(d))))"],
        input=json.dumps(batch), text=True, check=True, capture_output=True
    )
    totals = collections.Counter()
    for spec, result in zip(batch, json.loads(run.stdout), strict=True):
        if result["status"] not in ("Optimal", "Infeasible"):
            raise ValueError(result["status"])
        with contextlib.redirect_stdout(io.StringIO()):
            check_portfolio(spec, result)
        totals[spec["plan"]["mode"], result["status"]] += 1
    print("Verified against HiGHS", totals)
