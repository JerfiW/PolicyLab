# Country Observatory · release ce3bfcc2e5936bc1

PolicyLab 0.4.0 · 27 December 2026 · [Dictionary](INDICATORS.md) · [Manifest](../public/observatory/manifest.json) · [Implementation](../src/observatory) · [Benchmarks](BENCHMARKS.md)

### Find a policy context

1. Open **Country Observatory**. Use **Choose indicator**, enter a code or phrase and choose a domain. Start with SP.POP.TOTL. Select a map shape, use the economy selector or open the economy table below the map. Use the year selector or arrow keys on the slider. The default 2023 offers broader coverage than many newer series. No automatic fallback to a nearby year.
2. **Profile** shows 15 common series in the same year and linked research. **Compare** lets you add economies or a provider benchmark, inspect reported levels, mark a dated policy event and change the display baseline. **Explore** offers the timed scatterplot, trails, correlation table and parallel coordinates. Click a correlation to set the plot axes. Use Map CSV, Raw panel CSV or Underlying CSV for raw values. The upper Export CSV contains the focus and comparison series across years.
3. **Peer Finder** ranks observable differences and discloses contributions. Save a group to the current project. **Transferability** supports separate source and target years. For an example inspect Housing subsidies, Family Options Study, United States, and a target economy. Check the period, add relevant variables, review the linked findings and enter unresolved questions before saving. This is a worked navigation example, with no recommendation to adopt housing subsidies.
4. **Save baseline** stores an attributed observation. **Use observation on Canvas** adds a sourced Context or Assumption card and its snapshot. It makes no evidence-support judgment. **Project data** shows frozen comparisons, saved groups and contextual questions, and exports individual context files. The project JSON in the application header is the restore format. Save decisions before switching tools. Unsaved controls and drafts are view-local.

## Data contract

| Source and edition | Series | Nonmissing values | Coverage |
|---|---:|---:|---|
| World Development Indicators, 16 December 2026 | 270 | 2,178,136 | 1960–2025 with gaps |
| Worldwide Governance Indicators 2026 | 6 | 32,608 | 1996–2025 with gaps |
| CEPII BACI HS22 V202601 via Nexus | 2 | 1,248 | 2022–2024, 2024 provisional |
| Total | 278 | 2,211,992 | Annual |

A value is one series × geographic code × year. The 265 × 66 × 278 rectangular grid includes out-of-scope years. Exactly 21,321 reported zeros remain distinct from blank cells. No estimates created by PolicyLab, conversion, interpolation, carry-forward, rebasing or seasonal adjustment in storage. JSON null means no observation in this release, including unavailable years. CSV uses an empty value field. The bulk source does not universally distinguish suppression, absence, estimation or revision. Preserve applicable area-series, year-series and cell notes in each partition. Display these in the selected observation, table notes and CSV. Some estimates are identified at series level. Never infer finality from an absent flag.

The manifest records source archives, checksums, release, retrieval dates, series definitions, upstream credits, licence, units, domain, topic, basis, method, exceptions, first and last reported years and coverage by year. The WDI ID is the source code. WGI ID is the uppercase dimension plus .EST for the workbook estimate. The two NEXUS IDs preserve the source summary fields. A partition stores a series ID, code-indexed row arrays aligned to the manifest years, and notes keyed by code:year with * for either general dimension. Each record inherits release, edition and source. Separate snapshots and the revision comparison preserve changes. No provider revision sequence per cell is inferred.

Current dollars, constant 2015 US dollars, current international dollars and constant 2021 PPP dollars remain separate. The name specifies per-person versus total and denominator. No currency conversions. Differences between percentages are percentage points, including differences of growth rates. The Gini is expressed on the 0–100 index scale. Use the named high-tech exports denominator, manufactured exports, rather than the inconsistent generic unit field. Gross school enrolment can exceed 100%. No blanket percentage bounds. National poverty lines and national labour estimates can differ by survey and country. Do not equate these with harmonized poverty thresholds or modelled ILO estimates.

## Geography

| Analytical category | Count | Values |
|---|---:|---:|
| Country | 193 | 1,691,700 |
| Territory / separately reported area | 21 | 90,295 |
| Other provider economy | 3 | 12,894 |
| Reported aggregate | 48 | 417,103 |

[Crosswalk](../pipeline/places.py) uses WDICountry table names, region, income, WB codes and the reviewed list of individual economies. The geography split is operational for analysis and makes no sovereignty claim. Hong Kong and Macao are included in separately reported areas. Keep CHI (combined Channel Islands), PSE (West Bank and Gaza) and XKX (Kosovo) distinct as other economies. CHI and XKX have no asserted ISO identifiers. The extra INX “Not classified” observation row has no country table entry and is explicitly excluded. Entries without a provider region in the reviewed table are aggregates. No aggregate enters the economy distributions, pairwise statistics, peer list, means or maps. A provider group is selectable as a separate reported benchmark. Its membership or denominator can differ from a current region filter.

[Provider codes](../public/observatory/manifest.json) include ISO alpha-2/3 where applicable, WB-2 and a partial Eurostat/OECD member code crosswalk with EL and UK exceptions. Check SDMX codelists per future dataset. Missing mappings are left blank. Subregions are an editorial geographic classification. Income and region labels describe the release, not historical memberships. Names such as Swaziland are lookup aliases, never a basis for joining successor states. Modern simplified Natural Earth boundaries remain fixed over time. Historical provider series may reflect reconstruction or changed boundaries. Inspect footnotes before comparing. Small islands and places outside the table may have no polygon. Selection by code/name remains available.

Only source-checked study implementation countries are linked. Semicolon-separated sites map independently by exact names or codes and reviewed aliases. All named starter sites resolve. A checked label on local data is the importer's assertion. No matching by affiliation, publisher location, capital proximity or fuzzy name. Existing EvidenceGap continent bins continue to use Natural Earth, distinct from World Bank regional filters. Multiple locations can refer to one study family. Country profiles count resolved study identities and present component records for inspection.

## Replay and updates

Production use requires only static files. The standard-library pipeline uses Python 3.13. Read [rights](LICENSING.md) and [source choices](DATA_SOURCES.md). Use the reviewed [series list](../pipeline/indicators.json). No live provider fetch during normal tests.

```powershell
py -3.13 -m unittest pipeline.test_acquire pipeline.test_release pipeline.test_observatory
py -3.13 -m pipeline.observatory --out raw/observatory/replay
py -3.13 -m pipeline.check_observations
```

The last two commands use ignored local archives and API responses. For a new acquisition use an isolated working copy and run the following. Keep the last accepted snapshot in Git.

```powershell
py -3.13 -m pipeline.observatory --refresh
py -3.13 -m pipeline.check_observations --fetch
py -3.13 -m pipeline.dictionary
py -3.13 -m unittest pipeline.test_observatory
```

The WDI API source record identifies the edition. Download once per new edition, validate ZIP structure, check the edition again, then checkpoint. WGI workbook bytes are pinned to 2026. A new edition requires manual field, definition and licence review. Supply Chain Nexus is unnecessary for replay. To verify or regenerate only the approved concentration input on this machine run `py -3.13 -m pipeline.trade_context ../Supply-Chain-Nexus/frontend/public/data` after reviewing the release. It reads hashes and flows without changing Nexus. Only normalized statistics and attribution survive in [the bridge input](../pipeline/concentration.json). Do not distribute raw provider responses.

The nine accepted name differences are recorded in [labels](../pipeline/labels.json). Review new differences. Unexpected units, edition changes, country changes, new rights, disappearing series, rollbacks or a coverage change warrant review. Hash checks, unique headers and rows, finite numbers, annual coverage and large-loss gates catch structural failures. A successful extraction writes immutable verified blocks and atomically replaces the manifest last. Unreferenced blocks cannot enter the view. The comparison report is raw/observatory/revision.json. The prior manifest is cached by release. Review added, withdrawn and revised observations, metadata and updated historical baselines. The pipeline reprocesses the full bulk file and reuses identical blocks. It does not require hundreds of API calls per release.

The [manual candidate workflow](../.github/workflows/observatory-review.yml) runs in a disposable checkout with read-only repository permission. No schedule, push, artifact upload or deployment. The quality workflow runs offline snapshot tests. A failed check never promotes a candidate. A future update needs new release-specific test references and a fresh API cache for the same edition. A local replay of a past release requires the archived inputs. The public URL may serve a newer vintage.

## Validation record

Population passed independently before adding any other series. The raw API and bulk file agree exactly for all 264 cells across BRA, IND, USA, WLD from 1960 through 2025. Examples include USA 1960 at 180,671,000, India 2020 at 1,402,617,695, Brazil 2025 at 212,812,405 and World 1960 at 3,021,512,598 people. Browser checks included selecting an economy and aggregate, 132 trend points, provenance, CSV and missing values.

[Cross-check script](../pipeline/check_observations.py) compared nine more series for Kenya, UK, Germany, China, Mexico and European Union, 1995–2025. These covered nominal, real and PPP per-person GDP, unemployment, Gini, life expectancy, primary completion, GHG per person and trade. Overall 1,938 matching cells, 1,757 numeric and 181 missing. Relative tolerance 1e-10 or absolute 1e-8 for published rounding. This tests extraction against a second provider delivery channel, not independent national measurement quality.
Verified all six WGI workbook dimensions and interval ordering. Brazil GE 2023 was −0.2500394 with SE 0.2225028 and reported 90% interval [−0.614944, 0.1148652] rounded here. India GE 2000 was −0.5612684. Store the released estimate, standard error, interval and source count. Do not confuse these with the separate 0–100 governance score. Exclude workbook entities outside the WDI crosswalk. No raw governance components mirrored. Both BACI series were independently recomputed for 208 matched economies × three years using partner flows, with 1e-12 absolute tolerance. USA 2024 market HHI is 0.061939470301625, provisional. These tests do not verify every source definition or every collection decision in the original provider surveys.

## Use in Scenario Laboratory

Save a population baseline to the same project. Under Sources & context in a cash or housing option, select the exact economy and date. Review any aggregate explicitly. Confirm household size and the eligible percentage. Only positive SP.POP.TOTL observations measured in people qualify. The [calculation](SCENARIOS.md) freezes the provider cell, copies attribution and records both assumptions. Subsequent data releases do not alter saved runs.
