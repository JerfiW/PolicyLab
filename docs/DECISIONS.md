# Decision Lab · engine 1

Local release 0.6.0. This laboratory records an explicit value judgment conditional on evidence and assumptions. It cannot establish the objectively best policy. All five example appraisals use synthetic numbers and hypothetical stakeholders. They share inputs where this makes comparisons easier. They do not describe the actual cost, reach or preferences of a government or population.

## Work through an appraisal

1. Select a personal project or start with a fresh project. Decision Lab needs no Canvas or data import. Choose **New or example → Blank appraisal** or select an example. Open **Problem & context**, record the decision maker, objective, policy scope, comparison horizon, affected population and counterfactual.
2. **Matrix** starts with at least two options. Select a row to edit eligibility, status quo, provenance and references. Each cell has an editable measurement or rubric and a source button. Use the inspector for provenance, lower and upper bounds and your rationale. Direct entry resets the previous source and bounds. Clear a frozen value explicitly before entering a replacement. No automatic conversion of evidence certainty into an effect.
3. Use **Add criterion** in Matrix. In **Criteria**, define the unit, meaning, direction, anchors, curve, evidence and rationale. Use slash-separated groups such as Distribution / Access. Intermediate groups roll up leaf swing points without adding a second weight. New criteria start at zero weight. Set hard floors and ceilings in raw units for each perspective. Blank limits are inactive. Zero is a valid limit.
4. Under **Ranking**, move the sliders or type swing points. Select an option to see raw measurements, normalized values and weighted contributions. **Stakeholders** copies the active profile including its limits. Name the copy and document whose judgment it represents. Select two alternatives to compare the criterion-level causes of disagreement. No profile is treated as consensus.
5. Test assumptions in **Sensitivity**, then use **Pareto** to examine the trade-off between two chosen dimensions. A ranking conditional on these anchors, weights and alternatives is one input into wider public appraisal. Review distribution, rights, implementation and evidence limitations alongside these numbers.
6. Create a separate allocation model in **Budget**. Review relationships in **Policy Clash**. This is a joint selection problem. A high standalone score does not imply that a programme belongs in a portfolio.
7. Choose **Save appraisal**. Changes require **Update appraisal** or **Save copy** under Problem & context. Drafts survive switching workspace in the same tab. Reloading discards unsaved edits. Back up the entire project with **Export → Project JSON**. Opening a backup creates a copy. Retain the matching version of the software.

## Evidence and measurements

Canvas entries and Policy Explorer profiles import names and mechanism or description snapshots. Existing project records, including findings and appraisals, attach as identifying text with citation, relevant source location or rationale and verification where available. Long extracts are bounded. Use the full register record for critical review. Selecting a reference supplies context only. Use a separate criterion for certainty if appropriate and check that overlapping concerns are not counted twice.

Saved Observatory cells require a matching unit, a reported number and an explicit choice. The analyst must confirm comparability of definition, geography, period and price basis. Provider, release, source and captured attribution travel with the measurement. The editor does not fill missing observations. Special attention is needed with current prices, purchasing power, aggregates and changing territorial coverage.

Scenario import automatically fills only the matching **Fiscal cost** measurement with unit such as **2025 USD** and the exact definition **First-year net fiscal cost at constant 2025 prices.** Other cells remain blank. Scope, quantity, model and first-year results are visible before import. Use the inspector to replace a cost with a compatible simulation. A linked cell retains a frozen revision of run, option, inputs, price basis, horizon and source assumptions. Changes or removal trigger a warning. A definition mismatch at import produces an unlinked description only. Recheck definitions, costs and rankings after edits. No price conversion or automatic addition of alternative scenarios. Cost copy to Budget requires an explicit confirmation that one complete programme is the correct funding unit. The resulting copy is independent. Refresh it manually after changing costs.

## Value model

Use this compensatory model when the criteria are separable in preference, the relative value of swings does not depend materially on other performance levels and trade-offs can be defended. Reconsider double counting, correlated criteria and comparable scale meanings. Non-negotiable requirements belong in hard constraints. A veto cannot be offset by another criterion's contribution.

For fixed lower and upper anchors L < H, the intermediate value z is clipped to [0,1].

- Higher is better uses (x − L)/(H − L).
- Lower is better uses (H − x)/(H − L).
- For a preferred band [a,b] strictly inside the anchors, use 1 inside the band, (x − L)/(a − L) below and (H − x)/(H − b) above. A single target is allowed.
- Choose v = 100z, 100z² or 100√z. Square rewards gains near full performance. Root places greater value on initial gains. Outside-anchor observations retain raw values for feasibility and Pareto comparisons.
- The five-level qualitative rubric uses labels chosen by the analyst and integer codes 0…4. The curve imposes cardinal spacing on these levels. Justify it or avoid weighting ordinal information. Fixed anchors prevent an irrelevant new option from rescaling existing scores. A constant observed column with distinct anchors remains defined. Equal anchors are invalid.

Elicit swing points by imagining every criterion at its least preferred anchor. Assign 100 to the most valuable improvement to the preferred anchor or target, then rate other complete improvements relative to that swing. Each weight w is in [0,100] and their sum W must be positive. This is a direct SMART-style elicitation, without pairwise AHP. For alternative i, contribution cᵢⱼ = vⱼ(xᵢⱼ) wⱼ / W. Score Sᵢ = Σ cᵢⱼ. Weight zero removes the contribution. A missing positive-weight measurement blocks a score. Weights are never renormalized around an option's missing measurements.

An explicit eligibility failure or a breached inclusive limit makes a row infeasible, with shortfall or excess in raw units. Otherwise a missing required threshold input or unresolved eligibility makes feasibility unknown. Only complete feasible rows rank. Each position is one plus the number of eligible scored alternatives ahead by more than 10⁻⁹ points. Exact ties share rank with competition gaps. An infeasible diagnostic score never ranks. No pair rules are needed when comparing single alternatives. Joint conditions are enforced in the whole-unit allocation model.

## Sensitivity and frontier

The X weight share sweeps 0–100% in 5-point increments, preserving the other proportions. If their original total was zero the residual is divided equally. For a complete feasible pair, the score difference D(t) = (1−t)D(0) + tD(1). The strict crossing is t = D(0)/(D(0)−D(1)) when endpoint signs differ. A pair reversal can occur below the leader. The two-way matrix uses two raw point weights from 0 to 100 in steps of 20 and holds all others fixed. Click to apply. Tied leaders share a cell. A dash means no rankable winner, including the all-zero case. Leave-one-out tests remove the weight but keep hard constraints. Global curve substitutions test all criteria together.

Intervals are analyst inputs, not automatically confidence intervals. Central uses the entered measurement. Optimistic and pessimistic evaluate the preferred and adverse endpoints respectively, including a reachable target for a band. For target ties use the first input in lower endpoint, upper endpoint and clipped lower target order for optimistic, last for pessimistic. Hard limits are checked again at those raw values. These joint scenarios may be unattainable when variables depend on each other. They are deterministic. No probabilities, probability of being best or random seeds are implied.

Pareto uses two selected raw measures transformed to x, −x or negative distance outside the target band. An option dominates another when at least as good on both and strictly better on one. Raw distances can differ from normalized value on asymmetric target scales. Identical coordinates do not dominate each other. Missing axes exclude the point. Feasible-only mode filters the comparison set before computing dominance. Other options with measured coordinates remain visible for context. Threshold lines are drawn only inside the plotted range. A point may be non-dominated with missing data elsewhere or infeasible when the filter is off. This is a finite set comparison without interpolation between discrete options.

## Policy Budget Optimizer

Enter one common fiscal period and price basis, nonnegative whole costs, staff or another additional resource per package, primary contribution, optional second contribution and capacity limits. Cost is a charge to the defined fiscal envelope. Separate resource opportunity costs, social benefits, receipts and transfers. Do not enter negative revenue as a spending package. There is no implicit discounting or comparison of incompatible currencies. Count only incremental, mutually consistent contributions. The model requires explicit justification and confirmation of additivity, population overlap and comparability. It cannot discover duplicate beneficiaries. For material unknown interactions do not approve addition. Use exclusions or construct a justified joint package. Eligibility must be confirmed for all included options. Standalone preference thresholds are separate from programme and portfolio constraints.

For programme i choose quantity qᵢ. For secondary percentage p, maximize Σ qᵢ [(100−p)uᵢ + p vᵢ]/100. Only mix common utility units with a documented conversion. This supports a stated linear trade-off, without claiming to discover every efficient portfolio. Scores from the decision table do not automatically become benefits. Subject to:

- Σ costᵢ qᵢ ≤ budget and, for whole units, Σ resourceᵢ qᵢ ≤ capacity.
- Excluded programmes have quantity zero. Optional programmes use zero or integers from the selected minimum to maximum inclusive. Required programmes cannot take zero. Monetary bounds equal quantity bounds times price. Binary choice uses min = max = 1.
- Exclusive forbids both quantities being positive. A requires B implies qA > 0 only if qB > 0. A disabled prerequisite blocks its dependants. Required cycles and exclusions can make the model infeasible.
The worker enumerates the full bounded product for up to 150,000 combinations. Variables are finite with 1–100 unit caps and inputs up to 10⁹. Scaled integer objectives retain exact comparison within the supported ranges. Exhaustion proves optimality within this model or establishes infeasibility. It reports the number of tied optima and up to four highest objective allocations, preferring lower expenditure for display. A limit, interrupted calculation or failed safeguard supplies no recommendation. There is no heuristic fallback or unbounded case.

Divisible mode supports one budget and positive unit costs. Remove logical constraints and set additional resource use to zero. Mandatory quantities start at their minima. Optional quantities start at zero with the Min control set to 1 as a placeholder. Allocate remaining funds in descending marginal utility per currency unit until each cap, ignoring zero utility. Cross-products compare ratios exactly. This is optimal for linear independent divisible units because any amount spent at a lower marginal return can instead buy a higher return until its cap. Fractional quantities use floating point. One solution is shown without counting continuous ties.

The sensitivity rows solve again for budgets 10% lower (floor) and higher (nearest whole unit), then for a 20% lower primary contribution for the chosen programme at original budget. No shadow prices or extrapolated marginal returns for discrete packages. Inspect expenditure, remaining resources and quantities alongside the objective.

## Policy Clash

The matrix distinguishes pairwise minimum funding or resource excess, profile reversals, explicit exclusions, directed dependencies, possible tensions, evidence concerns, open questions and complementarities. Choose the ordered pair before creating a directed relation. Evidence concerns require source text. A citation does not automatically verify a concern. Record eligibility, conflicting objectives, affected populations, time horizons, delivery, distributional and environmental risks and possible mitigations. No inference from terminology. Pair checks do not exhaust higher-order conflicts. In divisible mode only mandatory pairs have positive required minima. Only the two explicit logical rule types constrain whole-unit optimization.

## Replication and limits

[Reference problems](../pipeline/check_decision.py) use rational arithmetic and SciPy HiGHS. [Offline replay](../pipeline/replay_decision.py) independently checks profiles, the base portfolio objective and returned feasibility for a trusted Analysis JSON. Run from the repository root. The temporary dependency is optional for website use.

```powershell
py -3.13 -m pip install --target private/verify6 --only-binary=:all: scipy==1.18.1
$env:PYTHONPATH=(Resolve-Path private/verify6).Path
py -3.13 pipeline/check_decision.py
py -3.13 pipeline/check_allocations.py
py -3.13 pipeline/replay_decision.py private/demos/portfolio.json
npm.cmd test
```

The [seeded allocation check](../pipeline/check_allocations.py) runs 100 cases through the actual TypeScript solver in Node 26 and compares with SciPy HiGHS. Replace private/demos/portfolio.json with your exported analysis. Matrix CSV includes raw values, case inputs, sources and contributions. Report downloads a readable profile comparison. The two charts export as SVG with underlying CSV. Allocation CSV reports the retained solutions. Analysis JSON includes the configuration, numerical results, controls, sensitivity and conflict checks. Project JSON preserves editable appraisals and serialized result snapshots. Reopening recomputes from inputs and never trusts a stored ranking. An export can contain confidential source notes.

Limits are 20 appraisals per project, 2–24 options, 2–16 criteria, eight profiles, 150 pair entries and a 24 MiB project import ceiling. Keep original supporting documents. See [validation evidence](BENCHMARKS.md) and [method research](RESEARCH.md). Independent numerical agreement establishes implementation behaviour for tested cases. Real decisions require review of evidence quality, external validity, input calibration, opportunity costs, value elicitation, feasibility and governance.
