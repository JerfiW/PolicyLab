# Phase 3 verification and scaling notes

Local observations on Windows, Node 26, temporary Playwright profiles and a loopback Vite production preview. Single runs in milliseconds. Warm filesystem caches, CPU load, garbage collection, compression and browser scheduling matter. Treat these as engineering checks, not service guarantees.

## End-to-end UI

[Discovery tests](../tests/discovery.spec.ts) verified that initial Canvas navigation requests zero article blocks. Choosing Housing and urban development and opening Publications fetched one block. Choosing all domains fetched the remaining twelve, for 13,589 publication/resource records. Thirty rows mounted. These timings include test driver and UI waits. The graph interval includes navigation to a bounded connected view. The query was rent control.

| Engine | Initial Canvas | Remaining catalogue | Query | Graph |
|---|---:|---:|---:|---:|
| Edge | 249 | 838 | 40 | 92 |
| Chromium | 176 | 852 | 31 | 103 |
| Firefox | 289 | 867 | 57 | 101 |
| WebKit | 386 | 892 | 33 | 121 |

All 20 Edge journeys and the same seven Phase 3 cases repeated on each of three other engines passed. Playwright WebKit is a test engine. No Apple device or branded Safari test. Desktop and emulated phone checks cover both themes. No screen reader or external CI execution.

## Domain and network scaling

Run `npm.cmd test -- --reporter=verbose tests/performance.test.ts`. The [benchmark fixture](../tests/performance.test.ts) includes simplified synthetic publications and one illustrative study per ten publications. A single publication metadata search and year condition, sparse matrix, full byline edge construction and one bounded layout were exercised. Study identities and regions are deliberately artificial in the synthetic load. Search and index observations include different data distributions. The heap column is a point sample of the Vitest process and includes previous allocations, not peak browser memory. Reading, inflating and validating the actual expansion took 170 ms.

| Publication set | Index including setup | Filter | Matrix | Byline graph | Slice and layout | JS heap MiB |
|---|---:|---:|---:|---:|---:|---:|
| Actual 13,589 | 36.6 | 16.7 | 1.6 | 76.5 | 1.2 | 77 |
| Synthetic 1,000 | 2.9 | 0.2 | 0.2 | 1.4 | 0.2 | 84 |
| Synthetic 10,000 | 43.6 | 3.4 | 2.9 | 23.6 | 0.9 | 88 |
| Synthetic 100,000 | 268.5 | 30.1 | 60.6 | 258.0 | 2.9 | 218 |

The byline graph had 34,264 links in the actual expanded set. The synthetic byline graph has one link per publication. Only a neighbourhood is laid out. This measures graph construction and placement, not drawing 100,000 nodes. Main-thread lookup and broad author graph construction remain potential stalls. Do not extrapolate these numbers to full texts.

## Storage choices

The 13 compressed blocks use 1,677,175 bytes for 12,823,469 bytes of JSON with provenance. An isolated experiment using [DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/overview) 1.32.0 in Node compared the same 13,417 rows projected to id, year, title, author string, DOI and topic. Zstd Parquet used 926,787 bytes against 1,099,177 for gzip JSON. Initialization took 716 ms, read/conversion 1,872 ms and a title scan for housing 44 ms (557 hits). The installed EH Wasm file was 34,242,586 bytes uncompressed. This is an isolated local experiment, without HTTP range requests or browser worker startup. Reproduce optionally with `npm.cmd install --prefix private/perf --no-fund --ignore-scripts --no-audit @duckdb/duckdb-wasm@1.32.0` and `node pipeline/compare.cjs`. No runtime dependency. Reconsider selective column reads for broad numeric datasets.

With the dev server running, `node pipeline/storage.mjs` times 10,000 short synthetic records in a disposable Edge database. Whole value 198 ms, 10,000 individual keys in one transaction 356 ms, one incremental key 28 ms. Actual app synthetic 10k personal import and save 469 ms, reload and reopen 567 ms, lookup 14 ms. Use incremental writes if personal shelves grow, subject to transaction and stale-tab tests. Keep public partitions outside user storage.

## Phase 4 · ce3bfcc2e5936bc1

Windows local production preview on 4186. One measured journey per engine with test-driver waits included. Milliseconds from navigation to first Canvas card, workspace click to first map (manifest, lazy components, first compressed series), Canada shape click to country heading, Explore click to first plotted bubble. The initial Canvas downloaded zero indicator blocks. First map loaded one 75,733-byte population block. All 278 gzip blocks total 16,868,827 bytes. Manifest 723,637 bytes. No requirement to load all blocks. Browser caches, CPU and driver overhead vary.

| Engine | Canvas | Map opening | Map selection | Scatter |
|---|---:|---:|---:|---:|
| Edge | 293 | 913 | 85 | 389 |
| Chromium | 211 | 915 | 94 | 367 |
| Firefox | 457 | 939 | 174 | 462 |
| WebKit | 516 | 974 | 135 | 471 |

The separate development-server smoke used a temporary Edge profile with precise heap reporting enabled. JavaScript heap after Canvas, map, profile, peers and scatter measured approximately 26.8, 32.3, 41.3, 62.3 and 51.6 MiB. Requests counted by browser response observation rose from zero to one for the map, 15 for Profile and 17 after Compare and a new Nexus series. Selecting an uncached market-concentration series from search to new map took 234 ms. Heap snapshots exclude separate workers and native graphics allocations. These are point readings, not peak resident memory.

[Real and synthetic benchmark](../tests/observatory.test.ts) via npm.cmd test -- --reporter=verbose tests/observatory.test.ts. Offline Node/Vitest loaded, decompressed and validated the entire release in 928 ms. On 217 economies five indicator filter/sorts took 0.91 ms, 1,000 five-dimension country-year comparisons 1.35 ms and a peer ranking 18.28 ms. Heap sample 113.5 MiB. A deliberately synthetic fivefold panel cloned observation arrays to 1,085 pseudo-economies and retained shared metadata. Cloning took 322 ms, filters 8.95 ms, 1,000 comparisons 0.95 ms, peers 26.20 ms and heap 263.3 MiB. Single-run timing includes JIT and garbage collection effects. No extrapolation to independent data, full browser loads or device limits. Revisit the linear percentile lookup and worker payloads before scaling much beyond economy-level data.

**Execution record.** 22 offline Python tests, 41 Vitest checks, 27 Edge browser tests plus seven Observatory journeys on each of Chromium, Firefox and WebKit. Browser coverage includes migration and untouched prior library, saved events and peer groups, record navigation, mobile controls, source-specific CSV, stale/corrupt block recovery by retry and restored project JSON. The test for contextual navigation initially selected both EvidenceGap buttons. Scope now targets the study action and verifies the intervention filter. Actual compact/desktop screenshots in both themes were inspected. No physical device, screen reader, branded Safari or remote CI run.

## Scenario Laboratory · 0.5.0

The production build reports a lazy Laboratory JavaScript chunk of 27.02 kB (9.33 kB gzip) and CSS of 6.42 kB (2.04 kB gzip). This excludes shared dependencies and the versioned validation catalogue. One fresh Edge development-profile click to visible 2,000-draw histogram measured 81 ms, including Playwright overhead. The same profile saved, refreshed and restored the default 11.4 million cost and 600,000 balance. These are illustrative values and single timing observations.

The 32-test Edge regression suite took about one minute. Four laboratory tests took 8.9 s in Chromium, 12.2 s in Firefox and 11.5 s in WebKit. All passed in disposable loopback preview profiles. Journeys covered blank inputs, cash ceiling and balances, clone and switch, stress settings, JSON trace, CSV, library save, project export/import, reload, all models and horizon changes, population conversion, equity constraints, risk node and connection creation, existing-programme baseline, citation pin, copy and deletion. See [numerical replication](SCENARIOS.md).

## Decision Lab · 0.6.0

Windows, Node 26, Vitest, Edge and disposable Playwright profiles. Single local observations with warm caches. [Fixture suite](../tests/decision.test.ts) measured 0.074 ms per 24 × 16 rank (100 runs), 3.47 ms per full sensitivity sweep (10 runs), and 28.42 ms for 131,072 whole-unit combinations in a synthetic 17-programme binary test. A cold development-profile click to the first ranking took about 738 ms and opening sensitivity took 154 ms including Playwright overhead. No timing guarantees. The final dedicated lazy JavaScript chunk was 55.47 kB (17.72 kB gzip), CSS 7.10 kB (2.17 kB gzip) and solver worker 2.68 kB before compression. This excludes shared discovery, schema, chart and application code.

### Numerical checks

- Fraction arithmetic independently gave 55.625 points for values 75, 40 and 25 with weights 4, 3 and 1. The youth model used lower fiscal cost, greater reach, higher access and shorter lead time. For vocational training the four contributions were 5, 40.5, 25 and 3.3333. Service delivery placed it first with 73.8333. Finance placed current provision first with 75, just above matching at 74.8542. The equity profile gave training 83.8333. Training and subsidies switch relative order at a 40.5941% normalized cost share when the remaining ratios are fixed. This is a pairwise crossing. A price sweep independently placed the synthetic 500,000 cost / 700 reach point behind the 400,000 / 800 alternative.
- The 850,000 synthetic allocation uses four included programmes, mandatory outreach, a training versus subsidy exclusion, matching conditional on outreach, nine staff years and 18 bounded assignments. HiGHS solved a distinct integer formulation. Both methods returned 118 service points with one subsidy, two matching units and one outreach package. Spending was 800,000 with eight staff years. At 765,000, two different optima each spend 700,000 for 108 points. Two training units plus outreach use eight staff years. One training unit plus two matching units and outreach use nine. A 90,000 budget was infeasible. The fractional benchmark maximizes 5x + 9y given 3x + 4y ≤ 9 and bounds 0…3, 0…1. Independent LP and allocation engine gave x = 5/3 and y = 1, objective 52/3.
- [Seeded numerical cross-check](../pipeline/check_allocations.py) compared 100 six-programme synthetic problems against SciPy 1.18.1 HiGHS using seed 9601. Whole-unit cases included 29 optima and 31 infeasible problems. Divisible cases included 38 optima and two infeasible problems. Every status agreed, and all 67 solutions matched objective and feasibility checks. The Python replay also checked five actual local exports covering three-profile youth scores, standard and reduced budgets, infeasibility and a fractional allocation. The separate workshop export restored all five saved analyses on fresh import.
- Gates also cover equal and missing inputs, sign and direction, target intervals, changed assumptions, weight zero, fixed-anchor independence, ties, threshold breaches, out-of-range inputs, portfolio count limits, eligibility and overlap guards and migration from the prior library. No external practitioner endorsement or empirical validation is implied.

### Browser checks

The complete Edge suite includes all earlier workspaces and six new Decision Lab journeys. These cover criterion and limit changes, stakeholder rankings, sensitivity, chart exports, allocation, conflict logic, portfolio feasibility and divisibility, evidence, simulation changes, Observatory transfer and portable backup. Inspected desktop and simulated phone layouts in both themes. An initial Firefox interaction exposed vertical movement in the allocation form while a worker recalculated. A stable result area and immediate handling of blocked problems corrected it. The affected Firefox journey then passed four consecutive runs. The final 39-test Edge suite passed in about 1.4 minutes. All six Decision Lab journeys also passed in Chromium (13.0 s), Firefox (17.8 s) and WebKit (18.1 s).

## Phase 6.5 · Workbench baseline

Five independent browser contexts per build on this Windows machine, Edge, 1440 × 900, reduced motion and local production preview. Wait for a visible first canvas node on 0.6.0 or Home heading on 0.6.5, then document.fonts.ready. Sum resource timing encodedBodySize for completed subresources at that point. From Canvas, time a click in workspace navigation to the first visible .dlBar. Use a new profile per observation. This measures entry content and user navigation on loopback. The new Home is a different workload. It is not a measurement of complete globe paint, animation costs or remote network performance.

| Measure | 0.6.0 | 0.6.5 |
|---|---|---|
| First visible entry and fonts, ms | 341, 277, 301, 276, 294 | 312, 173, 172, 165, 172 |
| Median and range | 294 (276–341) | 172 (165–312) |
| Encoded subresources at entry, decimal kB | about 249 | about 267 |
| JavaScript resource count at entry | 4 | 7 |
| Canvas to visible ranking, ms | 387, 363, 385, 373, 377 | 526, 349, 353, 346, 351 |
| Median and range | 377 (363–387) | 351 (346–526) |

The ranges overlap, so no reliable speedup is claimed. The first redesigned ranking visit warrants continued monitoring. There were no failed responses or browser errors in the benchmark. Entry grew by approximately 18 kB within the 300 kB review budget. Vite gzip estimates for the previous main JS and CSS were 76.64 and 7.18 kB. The redesigned main script, shared models, cover and main and cover CSS were approximately 45.2, 35.6, 8.3, 11.0 and 2.1 kB respectively. The graph and React chunks remained 61.96 and 64.56 kB gzip. The benchmark preceded final keyboard tab ordering and release metadata cleanup. Browser timing sizes and Vite gzip estimates have different denominators.

The initial Edge baseline passed 39 tests including CRUD, restoration, scenario stress, portfolio constraints, conflicts, evidence, data loading and migration. The expanded suite adds five journeys. The timing tests check that the canvas fetches zero Observatory partitions and the initial map fetches one. A fresh Chromium run measured 904 ms to the atlas, 47 ms for selection and 158 ms to the scatterplot. A clearly synthetic 10,000-record import, reload/open and search took 389, 214 and 12 ms in that run. Single observations are diagnostic only.

An isolated local axe-core 4.10.3 check at 1366 × 840 with WCAG 2.0 and 2.1 A and AA tags covered Home and eight workspace entry views in two themes. The first pass flagged the Canvas attribution. The second reported zero violations across 18 checks. Separate manual review and keyboard, file, touch, invalid-data and layout tests cover further states, including 320 × 700, 390 × 844, 768 × 1024, 1280 × 720 and 1512 × 944. These checks do not certify WCAG compliance. See the [visual review](REDESIGN.md).

### Browser regression outcome

The redesigned production preview passed all 44 journeys in Edge, Chromium and Firefox. The first full WebKit run passed 43. In the failing journey, Tab focused Projects instead of the skip link. A standalone reproduction confirmed WebKit reached the anchor with an explicit tabIndex of 0. The application was corrected without relaxing the test.

On the rebuilt candidate, the catalogue worker and all five new interaction journeys passed in WebKit, Chromium and Firefox (six per engine). This included the previously failing focus check, Escape returning focus, Arrow keys, reduced-motion defaults, standard-motion tablet, history, live cash trial, phone touch, opening the portfolio and peer searches, matrix crosshairs and reader navigation. Those focused runs used a second loopback static server because Vite locks concurrent previews in the same project. A final phone refinement reserves half the row for each laboratory selector. Inspected both selectors at 320 px and Decision Lab at 390 px.

Windows Playwright WebKit is an engine check. It does not substitute for Safari or a physical iPhone. Some local runs overlapped other verification tasks and showed substantial timing variance. Do not use suite duration as a product benchmark. CI runs separately if connected.

The offline integrity gate checks all 13 compressed catalogue blocks and 278 Observatory partitions against the compressed and decoded digests. Eight cover readings, economy names, licence, release and edition matched the approved manifest. Address filtering changed five unverified records and preserved the rest of each record. Python passed 23 tests. Vitest passed 77 tests across nine files. TypeScript, ESLint and the Vite production build succeeded. No calculation engine changed and the optional independent spreadsheet and HiGHS replication exercises from earlier phases were not rerun.
