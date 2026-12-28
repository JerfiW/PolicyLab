# Initial review · 27 December 2026

Scope was a short desk review of primary project descriptions, documentation and repository licences before implementation, with follow-up checks during testing. These are design observations, not hands-on comparisons or independent validations. No competitor code, assets, records or study text were imported. See [data access](DATA_SOURCES.md), [method gates](METHODOLOGY.md) and [rights](LICENSING.md).

## From discovery to judgments

| Reference | Useful pattern and resulting decision |
|---|---|
| [Nesta Policy Atlas](https://github.com/nestauk/discovery_policy_atlas) | AI-assisted policy discovery suggests a useful first step, but retrieval requires a separate judgment trail. Record search provenance and human decisions. AGPL repository excluded. |
| [3ie Development Evidence Portal](https://developmentevidence.3ieimpact.org/) | Hierarchical intervention and outcome filtering informs a future versioned classification registry. Never interpret missing indexed records as no effect. |
| [EPPI-Mapper](https://eppi.ioe.ac.uk/cms/er4/eppi-mapper) | Review data can drive an interactive HTML map. Generate cells from coded studies and allow drill-through to source decisions. |
| [ASReview](https://github.com/asreview/asreview) | Active learning can prioritize screening. Preserve ordering, labels, exclusions and stopping rules. No automated inclusion in the browser. Apache-2.0 project, not installed. |
| [IDEAL](https://ideal-consortium.github.io/) | Structured extraction and quality control matter for aggregating impact estimates. Plan distinct paper, study, outcome and estimate identifiers and a second reviewer. Do not assume a public bulk dataset. |

## Designing and testing a model

| Reference | Useful pattern and resulting decision |
|---|---|
| [Theorymaker overview](https://www.betterevaluation.org/tools-resources/theorymaker) | Rapid diagram construction motivates click-to-add, editable text and automatic layout. Separate logic models and formal causal semantics. |
| [PRSM](https://prsm.uk/) | Participatory system maps suggest recording whose perspective a link reflects. Start with portable files. Concurrent collaboration would require a separate privacy and conflict design. |
| [DAGitty](https://dagitty.net/) | Causal analysis needs a graph with variable roles and formal restrictions. Permit feedback on the ordinary canvas, require acyclicity and validation in a future DAG mode. No GPL code imported. |
| [Insight Maker](https://insightmaker.com/) | System dynamics and agent models require executable rules. A signed arrow in PolicyLab carries no coefficient or time step. |
| [PolicyEngine](https://github.com/PolicyEngine) and [core](https://github.com/PolicyEngine/policyengine-core) | Separate microsimulation rules from jurisdiction, policy version and population inputs. Each scenario needs its own applicability envelope. No engine dependency. |
| [Foreplot](https://github.com/medhiwidjaja/foreplot) | Multi-criteria hierarchies suggest showing preferences, scoring and alternatives independently. Require sensitivity analysis. AGPL reference only. |
| [CausalPy](https://github.com/pymc-labs/CausalPy) | Quasi-experimental designs have distinct model assumptions and uncertainty. Benchmark one design at a time. Apache-2.0 project, no Python runtime bundled. |
| [metafor](https://github.com/wviechtb/metafor) | Reference for future R comparisons of effect sizes, variance estimators and heterogeneity. Run independent checks outside the product if approved. No GPL code linked. |
| [World Bank DIME](https://dimewiki.worldbank.org/Experimental_Methods) and [DIME handbook](https://documents.worldbank.org/curated/en/176451623903242202/pdf/Development-Research-in-Practice-The-DIME-Analytics-Data-Handbook.pdf) | Preserve assignments, units, cleaning decisions, versions and reproducible scripts before displaying effects. |

## Technical choice

[React Flow](https://github.com/xyflow/xyflow) provides graph interaction and custom nodes under MIT. Its [persistence example](https://reactflow.dev/examples/interaction/save-and-restore) shows a viable snapshot approach. PolicyLab persists domain records instead so renderer internals can change. [Dagre](https://github.com/dagrejs/dagre) supplies an MIT directed layout routine. No Pro services required.

[DuckDB-Wasm](https://github.com/duckdb/duckdb-wasm) could enable [selective Parquet reads](https://duckdb.org/2021/10/29/duckdb-wasm). Defer until a representative dataset warrants a worker, browser memory benchmarks and verified HTTP range support. Plain typed records are enough for the current graph.

Read-only inspection of Supply Chain Nexus informed the Windows command choices, local Edge tests, separation of method decisions and handover, and checking releases against provider definitions. The reusable local product launch skill concerned a later release stage. No launch workflow, other repository code, analytics or data was transferred.

## Working title

[Children’s Hospital of Philadelphia already runs PolicyLab](https://policylab.chop.edu/about-us/mission-and-process) in a related research field. Distinctiveness is weak. Keep the internal title for now. Before any public release, shortlist alternatives and check jurisdictions, trademark registers, domains and package names with appropriate advice. This was a preliminary name screen, not clearance.

## Phase 3 choice of renderer

Considered [Cytoscape.js](https://js.cytoscape.org/), [Sigma](https://www.sigmajs.org/) and [D3 force layouts](https://d3js.org/d3-force). At 7–25 visible nodes, custom SVG permits keyboard operation and deterministic layouts without GPU setup, floating physics or a new graph runtime. Revisit WebGL only after profiling a larger visible view. A static country count layer needs no hosted tile source or zoom-dependent geometry. Revisit MapLibre for a later geographic application. See [measured storage comparisons](BENCHMARKS.md).

## Phase 4 technical review

Consulted the independent Nexus public WDI validation and API pipeline, annual output, economy table, geographic projection routines, partner flows, data rights and candidate-only refresh workflow. A fresh World Bank bulk download matched its input digest. The Observatory needs all years for one measure, plus provider aggregates, so the Nexus year partitions were unsuitable. Reused the reviewed BACI partner summaries with an independent recomputation and the existing PolicyLab SVG geography. See the [territory and data audit](OBSERVATORY.md).

Reviewed common-scale transformations in the [JRC normalisation guidance](https://knowledge4policy.ec.europa.eu/sites/default/files/COIN_2023_Step%204.%20Normalisation.pdf). Considered raw Euclidean distances, standard deviation scaling, range scaling and midranks. Ranges and standard deviations can be dominated by the very largest economies. Percentiles are transparent, robust to extreme magnitudes and invariant under common monotone transformations. They obscure how economically large gaps are. Keep raw values, explicit weights and scale-sensitive warnings beside results. Covariance-based distances need stable common samples and defensible estimation, often lacking for narrowly reported institutional indicators. The exploratory rank distance is a local specification without validation as a predictor of treatment response.

## Phase 5 · appraisal

Consulted HM Treasury's [Green Book 2026, chapter 6](https://assets.publishing.service.gov.uk/media/6ae0ba897b7111c482d80a3b/The_Green_Book_2026.pdf) on economic transfers and the distinction between sensitivity tests and switching values. The laboratory separates cash flows from assumed resource benefits. It reports an affordability ceiling for transfers and a zero-NPV annual incremental benefit for the two partial resource models. The 3% real rate, five-year horizon and simulation bounds are PolicyLab examples. Choose inputs using applicable guidance. No official rates or empirical estimates are embedded.

## Phase 6 · options and allocation

- Reviewed the UK [multi-criteria analysis manual](https://assets.publishing.service.gov.uk/media/5a790545e5274a2acd18b975/1132618.pdf), particularly direct ratings, SMART, SMARTS and Appendix 5 on AHP. The baseline multiple-attribute value model uses leaf-level swings and additive contributions with an explicit separability assumption. Fixed reference anchors make alternative sets comparable. Pairwise AHP and consistency ratios are deferred. They require an additional elicitation protocol, reference cases and consistency handling. No AHP label appears in the application.
- The [Green Book supplementary MCDA guide](https://assets.publishing.service.gov.uk/media/663cf4f8bd01f5ed32793896/use-mcda-options-appraisal-supplementary-green-book-guidance.pdf) informed swing elicitation. The [Green Book 2026](https://assets.publishing.service.gov.uk/media/6ae0ba897b7111c482d80a3b/The_Green_Book_2026.pdf), [Local Government Association workbook](https://www.local.gov.uk/sites/default/files/documents/pas-options-appraisal-wor-7f5.pdf) and [OECD criteria](https://www.oecd.org/en/topics/sub-issues/development-co-operation-evaluation-and-effectiveness/evaluation-criteria.html) informed scope, complementary qualitative context and the separation of eligibility, value judgements and appraisal. The ranking is exploratory and does not substitute for mandated appraisal, welfare economics, statutory checks or consultation.
- Reviewed [Foreplot](https://github.com/medhiwidjaja/foreplot) for decision workflows and [USGS ezMCDA](https://www.usgs.gov/software/ezmcda-interactive-dashboard-multi-criteria-decision-analysis) for nonlinear value and uncertainty concepts. Used independent implementation and project-specific layouts. No competitor code or visual assets imported. The [RAND discussion of robustness under uncertainty](https://www.rand.org/content/dam/rand/pubs/research_reports/RRA2700/RRA2719-1/RAND_RRA2719-1.pdf) supports testing assumptions across cases. The implemented deterministic checks do not amount to a full robust decision-making process or stochastic multicriteria acceptability analysis.
- Considered [OR-Tools knapsack](https://developers.google.com/optimization/pack/knapsack), [HiGHS](https://github.com/ERGO-Code/HiGHS) and [SciPy milp](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.milp.html). The small whole-unit problem allows transparent exact enumeration, including ties and alternative solutions. A fractional exchange argument suffices for the single-resource linear case. Pareto comparisons test pairwise dominance directly, including identical vectors. The independent solver check uses activation binaries and linear inequalities in SciPy. Avoid a runtime WebAssembly solver payload and packaging risks until larger problems justify the cost. See the [decision guide](DECISIONS.md).
