# PolicyLab roadmap

The goal is a free, open-source browser laboratory where a policy researcher can move from a question to a transparent model, evidence appraisal, option comparison, evaluation and replicable report. Serve analysts in government, research, think tanks, development organizations, NGOs and consulting as well as graduate students. A separate paid agent may eventually use the same validated interfaces. The complete website must remain independently useful.

These are delivery phases, not a schedule or permission to publish. Phases 0–6.5 are implemented with the coverage limits in the handover. Phase 7 onward is **unstarted**. Each milestone must leave a usable workflow. See [standards](METHODOLOGY.md) before design, [status](DEVELOPMENT_STATUS.md) for test evidence and [architecture](ARCHITECTURE.md) for contracts.

## Phase 0 · Foundation

- [x] Independent local Git repository, reproducible JS install, static build, type check, lint, unit and browser tests. Read-only CI workflow configured. Remote run deferred.
- [x] Research software, methods, sources, name collisions and licence constraints. Establish project instructions, product scope, design tokens, decisions, handover and scientific safeguards.
- [x] Strict v1 project parser, graph integrity checks, explicit nulls and units, typed extension records, round-trip tests and migration policy.

Acceptance requires an independent build, no credentials or paid services, reproducible local checks and a schema that rejects invalid projects.

## Phase 1 · Policy Canvas

- [x] Responsive, zoomable model, collapsible library, synchronized outline, contextual node and relationship inspector, light and dark themes, keyboard controls and local help.
- [x] Ten node types, signed and conditional directed relationships, drag-to-add, click-to-add, port connections, menu alternative, editable descriptions and labels.
- [x] Pan, zoom, fit, minimap, manual and automatic layout, linked movement groups, undo and redo, deletion with incident links.
- [x] Local project creation, renaming, purpose, duplication, deletion, reload, validated JSON import as a copy, JSON backup and full-model SVG.
- [x] Node and relationship references with user status and notes. Mark assumptions and links without recorded support. Three clearly illustrative models in housing, employment and governance.

Acceptance requires creating an original model, adding a reference, changing its classification, reloading, inspecting the saved link, exporting and reopening a valid file and rejecting bad files. Inspect phone, laptop and desktop renders. See [test record](DEVELOPMENT_STATUS.md).

## Phase 2 · Evidence register and EvidenceGap foundation

Completed locally in 0.2. The founder expanded this phase to include a bounded metadata acquisition pilot. [Source checks](EVIDENCE_SOURCES.md) and [dictionary](EVIDENCE_DICTIONARY.md) distinguish retrieved records, selected source checks and user judgments.

- [x] Define a v1→v2 fixture-tested migration. Separate bibliographic work, study, report, finding, project attachment and appraisal. Preserve attachment-specific judgments, rationale, verification, provenance and persistent identifiers.
- [x] Add a searchable local register with duplicate resolution, evidence import preview, explicit inclusion and exclusion decisions, search sources, protocol, dates and reviewer. Separate retrieved records, screened relevant studies, extracted results, appraised evidence and formal synthesis.
- [x] Code interventions, outcomes, population, geography, implementation period, design and study dates. Build a linked intervention–outcome matrix with filters and accessible table, cell drill-through, missing classifications and synchronized canvas selection.
- [x] Add evidence coverage by geography, population, method and date. Display supportive, contradictory, mixed and uncertain findings without vote counting. Export a versioned coding sheet.

- [x] Run a six-topic Crossref, OpenAlex and DataCite pilot with versioned snapshots, ignored response cache, deduplication, retry tests and request ledger. Add contextual links in all three examples.
- [x] Deliver project and catalogue matrix views, six display measures, individual and body appraisals, bookmarks, notes and portable versioned evidence files.

Migration, multi-report study counts, empty states, map drill-through, appraisal and backup tests passed. Formal synthesis remains a distinct future stage. No comprehensive review is claimed.

## Phase 3 · EvidenceGap diagnostics and Policy Explorer

Delivered locally in 0.3.0 under the Phase 3 brief. See the [release log](CATALOGUE.md) and [test evidence](BENCHMARKS.md).

- [x] Cross-listed taxonomy, searchable intervention and study profiles, 10 domain collections, faceted discovery, saved searches with on-demand difference counts, private bookmarks and recent records.
- [x] Bounded acquisition, versioned compressed partitions, validation worker, virtualized results and measured alternatives. Manual identity review, traceable grouping, correction and distinct study counts.
- [x] Comparison without ranking, eight typed network relationships, filterable local neighbourhoods, network export, deep links, project pinning and attachment.
- [x] Coverage diagnostics with group denominators, geographic and time views, method and population breakdowns, implementation and cost coding and initial Research Priority Finder. Portable v3 project files and library recovery tests.

### Retained research extensions beyond the Phase 3 brief

The following original goals remain open in part. Preserve them during integration. Advanced dual review, genealogy, automatic release tracking and prioritization weights have not been implemented.

- [ ] Expand diagnostics for research, methodological, geographic, population, outcome, temporal, implementation, synthesis and cost gaps. Distinguish unsearched, unscreened, uncoded, no eligible studies and uncertain findings. Assess contextual relevance and consistency.
- [ ] Support study-level risk-of-bias and outcome-specific body-of-evidence appraisal with dual-review reconciliation. Research Priority Finder exposes need, importance, feasibility, uncertainty and user weights. Evidence Watch compares saved queries with versioned updates, showing what changed and why. Start on demand.
- [ ] Develop searchable intervention and study profiles with country, sector, population, intervention and outcome classifications, bibliographic records and source links. Import into shared projects with deduplication and verification.
- [ ] Build citation, intervention–outcome, intervention–study, research institution and authorship networks. Related intervention discovery must explain matches. Policy Genealogy distinguishes documented lineage from inferred resemblance.

Acceptance requires replayable queries, deterministic updates, denominators, drill-through provenance and counterexamples for every diagnostic. No inference of quality from citations.

## Phase 4 · Country Observatory

The single-indicator population pilot passed before expansion. See [release coverage](OBSERVATORY.md). The initial release uses WDI, WGI and two CEPII BACI concentration series via the Nexus public files.

- [x] Audit WDI, OECD, Eurostat, V-Dem, UN and ILO, compatible Supply Chain Nexus aggregates and justified additions. Maintain dated definitions, revisions, transformations, geography crosswalks, uncertainty, currency, units and denominator notes.
- [x] Build indicator maps, historical charts, country comparisons, peer selector, regional groups, scatterplots, descriptive analyses and attributed exports. Use synchronized filters, readable tables and an offline processing pipeline.
- [x] Policy Transferability Explorer compares populations, institutions and implementation contexts. Report similarity feature selection, normalization, missingness and sensitivity. Require an external-validity argument.

Gate on independent source checks including zero and missing values, valid denominators, aggregation and boundary cases. Similarity cannot prove transferability.

Remaining Observatory extensions include dataset-specific SDMX mappings and rights for OECD and Eurostat, separately licensed democracy and civil liberties measures, harmonized informality and wage series, historical boundaries, and optional time-window peer sensitivity. Do not combine inconsistent releases or suppress structural breaks.

## Required evidence enrichment before publication

- [ ] Broaden geographic, language, programme and sector coverage with reproducible multi-source searches.
- [ ] Include more systematic reviews, link overlapping study families, verify full texts where lawful and replicate extractions independently.
- [ ] Review suggested classifications, missing implementation data, measures, study periods and contextual coding.
- [ ] Expand and audit directional citation coverage, improve researcher identity disambiguation and surface unresolved matches.
- [ ] Implement and test opt-in automated evidence monitoring with version history, retraction checks and privacy safeguards.

A hosted public product launch requires this milestone and separate authorization. The founder requested a separate GitHub source preview for Phase 6.5. Keep the unfinished checks visible.

## Phase 5 · Scenario Laboratory

Implemented locally in 0.5.0. The [replication guide](SCENARIOS.md) records the cash gate, analytical assumptions, scope restrictions and numerical checks. Preserve the following specification when extending this phase.

Begin with a deterministic annual cash-transfer budget model only. Specify eligible households, uptake, benefit per payment, number of payments, payment duration, variable and fixed administration, currency, price year and available budget. Require explicit mapping of any frozen baseline to the right population and units. Compare no programme and two alternatives. Show participants, benefit outlays, administrative costs, total fiscal cost, remaining budget, break-even benefit and one-way sensitivity. Export equations, source versions and inputs. Gate expansion on independent spreadsheet replication, boundary tests, missing-value and denominator checks and migration tests. Do not infer poverty or employment effects from a budget identity.

- [x] Specify and benchmark distinct models in sequence for cash transfers, housing assistance, wage subsidies, education interventions, infrastructure appraisal, trade facilitation and carbon taxation. A later configurable intervention model must have constrained equations, unit checking and defined applicability. No universal predictor.
- [x] Compare baseline and multiple alternatives. Counterfactual Builder records assumptions and justification. Include time profiles, NPV, cost–benefit and cost-effectiveness, break-even and switching values where meaningful.
- [x] Add deterministic sensitivity, tornado charts, seeded Monte Carlo with justified distributions and dependence, Assumption Stress Test, Equity Lens for subgroup incidence and Unintended Consequences Mapper linked to risks.

Every model independently requires explicit equations, scope, assumptions, validation dataset, hand checks, limiting cases, conservation checks where applicable, reproducible traces and external comparison. Keep simulated and observed effects distinct.

Delivered scope includes partial resource appraisal for travel and storage only, one fixed-dose configurable service, household equity for cash and housing, two transparent sampling dependence choices and an analyst-led pathway register. The independent comparisons are spreadsheet checks on synthetic examples.

- [ ] Before consequential use, commission independent domain review and jurisdiction-specific comparisons against published programme budgets. Validate behavioural responses, microdata incidence and implementation constraints separately before expanding the claims. Future extensions include variable annual paths, uncertainty calibration, correlated inputs beyond the two current modes and research on more general unit-checked service equations.

## Phase 6 · Decision Lab

Delivered locally in 0.6.0. Read the [decision guide](DECISIONS.md) and [numerical checks](BENCHMARKS.md). Simulation inputs use the validated version 1 engine and explicit compatibility checks.

- [x] Implement multi-criteria decision analysis with stakeholder-specific preferences, alternative definitions, score functions, weights, explicit units, mandatory thresholds, constraints and budgets. Mark elicited scores separately from data.
- [x] Show missing data and uncertainty warnings, ranking and weight sensitivity, dominated options and Pareto frontiers.
- [x] Policy Budget Optimizer reports feasibility, objective, algorithm limits and ties. Policy Clash flags competing objectives or conflicting mechanisms with a user-reviewable rationale.

Gate on reference problems, infeasible cases, dominated alternatives, ties, missing weights and reproducible stakeholder-specific results.

The delivered scope uses direct swing weights, anchored additive values, deterministic uncertainty cases, pairwise Pareto analysis, exhaustive bounded packages and one-budget divisible allocation. Policy Clash separates explicit rules and concerns. Further work could include validated AHP consistency diagnostics if needed, independently calibrated probabilistic sensitivity, larger mixed-integer problems, multi-period budgets, richer portfolio interactions and multi-dimensional frontiers. Preserve the pre-publication evidence enrichment milestone.

## Future analytical enrichment

- [ ] Support time-varying investment and operating flows, staged uptake, richer distributional groups and validated real resource-benefit appraisal.
- [ ] Calibrate empirical parameters from lawfully reusable evidence with uncertainty propagation, supported dependence structures and external programme comparisons.
- [ ] Broaden independently sourced socioeconomic and institutional indicators, including V-Dem, OECD, Eurostat, UN and ILO series only after edition-specific rights and methodology checks. Keep source definitions and revisions distinct.

## Phase 6.5 · Analytical workbench redesign

- [x] Inspect the previous build, compare three information architectures and document the selected direction with [paired screenshots](REDESIGN.md).
- [x] Interactive geographic entry, editable examples, one-control transfer experiment, project search, keyboard finder and workspace history.
- [x] Transform the canvas, four evidence workspaces, atlas and its comparisons, both laboratories, budget and conflict tools. Preserve all source editions, engine semantics, portable records and migration paths.
- [x] Establish light and dark tokens, compact input and keyboard alternatives, motion preferences and local visual regression checks. See [design rules](DESIGN_SYSTEM.md) and [verification](BENCHMARKS.md).
- [ ] Before a hosted launch, run physical phone, assistive technology and moderated first-use sessions. Retain the evidence enrichment milestone and review source terms, naming and release scope again.

## Phase 7 · Evaluation Studio

Start with a portable evaluability and monitoring framework for one selected intervention. Import objective, pathway, affected groups, limits and linked evidence with source provenance. Require a question, explicit denominator, baseline and time, target, data source, frequency, disaggregation and responsible owner. Build the remaining tools after testing one full export and restoration workflow. Keep causal estimation in Phase 8.

- [ ] Build evaluability assessment, question development, OECD DAC lenses, logical framework matrices, stakeholder analysis, risks, baselines, targets and monitoring indicators with denominators, disaggregation and owners.
- [ ] Link data collection plans, privacy safeguards, fieldwork schedules and timelines. Include research design guidance and well-scoped sample size and power tools with attrition, clustering and design assumptions where supported.
- [ ] Add Policy Autopsy for documented programme failures, competing explanations and evidence gaps. Export frameworks and reports.

Gate on a complete question-to-indicator trace and independent validation of each power formula. Document non-identifiability and avoid retrospective causal certainty.

## Phase 8 · Impact Evaluation Laboratory

Depends on documented datasets, study design checks and reproducible specifications. Begin with descriptive analysis of local user data and compatible public datasets.

- [ ] Validate import, data dictionary, missing-data policy, units, privacy controls, treatment timing, sample restrictions and design diagnostics.
- [ ] Validate OLS, then panel and fixed-effects models, difference-in-differences and event studies with appropriate staggered adoption handling, interrupted time series, synthetic control, regression discontinuity, supported matching methods and meta-analysis. Release each separately.
- [ ] Provide method explanations, identification assumptions, uncertainty estimates, statistical diagnostics, robustness checks, reproducible model specifications, independent replication scripts and output tables.

Gate each method on independent implementations and known-answer datasets including failure cases. Refuse unsupported causal readings. Never treat passing diagnostics as identification.

## Phase 9 · Integrated projects and advanced Canvas

Integration starts in v1. Complete and audit incrementally as each module lands.

- [ ] Add explicit theory of change, logic model, systems map, stakeholder and formal causal diagram modes. Distinguish feedback from a valid DAG. Add nesting, named groups, further levels beyond the Phase 6.5 overview zoom, advanced layout, unsupported assumption review and synchronized analytical views.
- [ ] Reproducibility Inspector traces each result to source, dataset version, calculation steps, parameter, transformations, code version, seed and judgment. Add portable bundles, professional research and scenario exports, accessible report templates and independent replication instructions.
- [ ] Provide a versioned agent-compatible analytical interface with validated requests, audit logs, consent and data minimization. Keep any commercial agent separate. No required inference service.
- [ ] Review performance, keyboard and assistive technology access, multilingual and mobile layouts, source rights, name choice, security, accessibility, safe update workflows and recovery. Add optional tested GitHub Actions snapshot refreshes only after permission.

Acceptance requires full replay from an exported project in a clean environment, independently comparable results and a complete free workflow. Public release, any remote repository change and any costs require separate founder approval.
