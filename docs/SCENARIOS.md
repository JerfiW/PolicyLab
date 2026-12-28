# Scenario Laboratory · engine 1

Available in the local 0.5.0 build. All initial values are synthetic. This is a set of accounting and appraisal exercises. No empirical treatment effects, adoption forecasts or government recommendations are supplied.

## First run

1. Open Scenario Laboratory in a personal project. The initial cash comparison uses 2025 USD and a 12 million envelope. The model selector starts a fresh illustrative draft. To compare designs within one model, select a bar or Edit option, clone an option and give it a distinct name. One baseline and up to five alternatives share units and timing.
2. Expand Price basis & counterfactual. Keep No programme for no additional resource use or select Existing programme and enter its full inputs. State why it represents the world without the proposed change. Review the baseline every time you switch its mode. The price year is a valuation basis. Currency uses a three-letter label. Changing either does no conversion.
3. Record assumptions, units and key sources for each option under Sources & context. Select a pinned project reference to include its identifying text, verification and publication citation. Record the supported parameter and rationale yourself. A cited publication does not establish a parameter value. The reference is a frozen text extract, not a live link. Check each finding and any subsequent corrections in the register.
4. Optional household mapping requires a saved Observatory SP.POP.TOTL observation measured in people. Inspect the geography (including any aggregates), date, definition and edition. Supply mean people per household and the share of households meeting eligibility rules. Confirm floor(people / size × share / 100). This assumes the population and household frames align. Check institutional populations, household heterogeneity and mismatched periods. A blank or nonpositive population cannot be mapped. The confirmation copies the cell, source credit, release, URL, note and assumptions. Editing eligibility replaces this derivation with a manual input. Recheck imported snapshots against the provider.
5. Review **Compare**, **Stress test**, **Appraisal**, **Equity lens** where supported and **Risks**. On a phone use Edit inputs and Results to jump between sections. All outputs are conditional. Blank required numerical fields block calculation or the relevant view. A dash means unavailable, undefined or outside scope.
6. **Save run** writes the settings and assumptions to the current project. Use **Update run** or **Save copy** to preserve a revision separately. A draft can survive switching workspaces in the tab. It is lost on reload. Saved locally in the global header refers to saved project content only. Keep a Project JSON backup. CSV is the annual comparison and Trace JSON includes the engine, model terms, assumptions and derived schedules and distributions. Only full Project JSON can restore an editable run. Keep the matching software release. Do not distribute private notes or restricted sources.

## Definitions and coverage

All currency inputs use constant prices of one year. Rates in equations are fractions after division by 100. Expected participation N = eligible count × take-up. Fractional expected counts are retained. Each model covers one annual programme repeated without growth. Direct spending D and fixed administration F are annual. Unless specified, initial investment I, revenue R and variable administration are zero. Net recurring cost C = D + administration − R. First-year net cost = I + C. Budget left = envelope − I − C. Negative values indicate a shortfall. Bars show gross spending. The carbon comparison subtracts receipts in the table and headline. Never sum scenarios or interpret fiscal transfers as net social gains.

| Model | Equation and boundary | Central check in illustrative USD |
| --- | --- | ---: |
| Cash | D = N × benefit per household per payment × months × payments per month. Administration = F + D × variable rate. All participants receive the same schedule, with 1–12 months and 1–4 payments per month. | 11,400,000 |
| Housing | D = N × months × min(cap, max(rent − contribution, 0)). Participation may include a zero subsidy. Constant rent and contribution. | 16,260,000 |
| Wage | D = N × months × min(cap, monthly eligible wage × reimbursement rate). No displacement or new-job inference. | 13,560,000 |
| Tutoring | D = ceiling(N / capacity) × hours per class × hourly tutor fee + N × materials. Expected demand determines integer class capacity. No effect on learning is inferred. | 1,374,300 |
| Travel time | Start with I. D = annual operating resources. Annual benefit = trips × minutes saved × hourly value / 60. Same trips and time saving each year. | 3,180,000 |
| Trade | Start with I. D = annual operating resources. Annual benefit = shipments × days avoided × avoidable storage resources per shipment-day. Exclude pure fees, taxes and markups. | 3,180,000 |
| Carbon | R = covered tonnes CO₂e × (1 − exemption rate) × tax rate per tonne × collection rate. D = R × recycling rate. No behavioural or climate response. | −5,070,000 |
| Custom service | D = N × annual units per recipient × unit price. Define a single homogeneous service in the notes. No capacity or scale adjustments. | 7,935,000 |

The model catalogue in [models.ts](../src/scenario/models.ts) defines machine-readable units, bounds, whole-count requirements, defaults and exclusions. The bounds prevent technical errors. They do not establish policy plausibility. Use moderate magnitudes. Double precision entails rounding and extreme monetary inputs may lose precision. No payment ledger or statutory rounding rules are implemented.

### Cash replication

In the core case 12,000 × 75% = 9,000 expected households, with ten payments of 120 each. Outlays are 10.8 million. Administration is 60,000 + 540,000. Budget left is 600,000. At 90% take-up the same schedule costs 13,668,000. The funding gap is 1,668,000.

The continuous benefit ceiling is (budget − F) / [N × months × frequency × (1 + variable rate)]. It is undefined for zero payments or a fixed cost above the envelope. It is an algebraic threshold that may exceed the input limit. Display rounds down to two places to avoid exceeding the budget. The raw trace preserves the unrounded threshold. The core case yields 126.349206… per payment, or 126.34 at that display precision.

### Appraisal and counterfactual

For each alternative subtract the common baseline. No programme suppresses every flow including fixed cost. The stored option-zero parameters are inactive in that mode. Existing programme values apply under the same model, including any new time-zero investment. Exclude sunk costs. Annual incremental flows begin at the end of year one. For horizon H (1–60 years), real annual rate r (0–100%) and A = sum of (1 + r) raised to −t over t = 1…H, present cost = ΔI + A × ΔC. Three percent is illustrative. Choose a justified rate. Time zero is undiscounted. Constant annual replacement cohorts are implicit for recurring programmes.

Travel and trade alone use real resource proxies. PV benefit = A × Δannual benefit. NPV = PV benefit − present cost. The ratio requires positive present cost and nonnegative PV benefit. Break-even annual incremental benefit = present cost / A. These are narrow partial appraisals, omitting construction lags, interactions, residual value and distributional weights. In the other models only fiscal PV is reported. Separately, first-year cost per incremental outcome divides the net cost difference including investment by a strictly positive, user-specified outcome difference. Specify the same outcome unit and time for both options. No programme has zero additional outcomes by definition. Unknown effects remain missing. Do not compare ratios across incompatible outcomes.

### Sensitivity and distribution

The one-way chart varies each checked input by the stated relative percentage, rounded for integer counts and clipped to its allowed range. It shows changes in first-year net cost sorted by endpoint span. Caps and class steps can make this response asymmetric. Zero cannot vary under this rule. Alter the central input directly to test a positive value. Stress tests vary the selected option. A mapped count can be deliberately perturbed without altering the underlying observation.

The 2,000-draw experiment uses triangular distributions with those bounds and the central input as mode. This is an elicitation convention for an assumed range with a most plausible point. Enter the rationale. No data fit is implied. Park–Miller advances state by multiplication by 16,807 modulo 2,147,483,647. Divide the new state by the modulus for u. Each draw consumes one common u. In independent mode use a further u per variable in chart order. In shared mode use the common u for all, an extreme positive rank-dependence test. No arbitrary correlation structure. For a ≤ b ≤ c, take a + √[u(c−a)(b−a)] below (b−a)/(c−a), and c − √[(1−u)(c−a)(c−b)] otherwise. Return a for equal bounds. Round sampled integer controls to nearest after inversion.

Percentiles use nearest ranks. Bars count 24 equal-width bins over observed simulated costs, with constant draws in the first bin. The exceedance fraction counts strictly over-budget draws. Neither the range nor the fraction is an empirical confidence interval or a forecast. Results omit model uncertainty outside the chosen equations. Test other seeds, assumptions and dependence structures.

Equity splits eligible households into two disjoint groups. Priority reach = eligible × group share × group take-up. Residual reach = total reach − priority reach. Reject impossible residuals. Direct benefits follow reached shares under equal treatment. Empty group rates are undefined. No household microdata, welfare changes or poverty estimates. Risk pathways are qualitative hypotheses with a monitoring response. Adding a risk to Canvas creates an independent snapshot with a Related edge if its source still exists. Removing the written pathway does not delete graph content.

## Replication protocol

The independent check is computational. A separate in-memory spreadsheet engine evaluated an explicit twelve-row payment calendar and separate central-case worksheet formulas. Neither script imports TypeScript. The cash check precedes the broader model release. The checked synthetic vectors are shared by the Vitest suite. Repeat from the repository root with the following commands.

```powershell
npm.cmd install --prefix private/replica --ignore-scripts --no-save xlsx-calc@0.9.2
node pipeline/check_cash.cjs
node pipeline/check_models.cjs
npm.cmd test
```

[Cash fixtures](../tests/cash.json) include two take-up levels, a fractional cohort with multiple monthly payments, zero reach and insufficient fixed funding. Six outputs per case match within 0.0000001 absolute tolerance, using a negative sentinel only inside the reference sheet. [Model fixtures](../tests/benchmarks.json) independently list the arithmetic for volumes, net cost and applicable resource benefits. Annual benefits are 2,000,000 and 1,350,000 respectively. [Tests](../tests/simulation.test.ts) cover caps, class thresholds, bounds, reconciliation, missing values, equal-flow baselines, discounting, ratios, uncertainty and subgroup feasibility. External practitioner review, programme calibration, administrative data validation and evaluation of causal outcomes remain open.
Method reference for economic transfers, sensitivity and switching values is HM Treasury's [Green Book 2026, chapter 6](https://assets.publishing.service.gov.uk/media/6ae0ba897b7111c482d80a3b/The_Green_Book_2026.pdf). The equations are PolicyLab's limited illustrations. No compliance with an official appraisal process is claimed.
