# Catalogue 3.1 · 27 December 2026

## Purpose and selection

This is a discovery index with a small, purposive coded sample. Search for sources and inspect alternative instruments. Do not estimate the global volume of research from this release. Publication years refer to metadata, including working paper issue years. A revision may be later. The reviewed studies are heavily concentrated in economics, the United States and India.

- The [Phase 2 ledger](EVIDENCE_SOURCES.md) documents 129 DOI records and a HUD report, 10 study units and 15 selected findings.
- 42 additional working papers received individual checks against public NBER abstract text or excerpts. These supply 42 primary coding units and 100 selected findings. Eight cost notes are separate from outcomes. One report on labour adjustment has no extracted direction. The checked core now contains 172 publication/resource records including 52 with source checks, 51 primary study units, one review and 115 findings. Two Phase 2 reports share a study and one report contains two studies.
- 13,417 additional unverified Crossref article records give 13,589 unique catalogue records overall. The 13,588 DOI identities are bibliographic. A version pair with different identifiers can remain in the catalogue. There are 65 original instrument descriptions, 45 with coded study links, 10 primary thematic collections and 20 explicitly named countries across the study records.
- The split by **first qualifying query domain** follows. Records can also match other phrases. Counts are before adding the core. The terms are illustrative discovery probes. The policy profiles can be cross-listed.

| Collection | Added | Phrases |
|---|---:|---|
| Governance and institutions | 719 | open contracting, electronic procurement, participatory budgeting, election monitoring, corruption audits |
| Employment and labour markets | 1474 | wage subsidies, vocational training, job search assistance, minimum wage, unemployment insurance |
| Economics and fiscal policy | 1714 | earned income tax credit, tax enforcement, income taxation, fiscal stimulus, property taxation |
| Trade and industrial policy | 1248 | trade facilitation, export promotion, industrial subsidies, import tariffs, special economic zones |
| Social protection and poverty reduction | 1156 | conditional cash transfers, unconditional cash transfers, food stamps, social pensions, public works programmes |
| Education | 1276 | remedial education, computer assisted learning, school meals, class size reduction, teacher incentives |
| Housing and urban development | 778 | housing vouchers, social housing, rent control, slum upgrading, eviction prevention |
| International development | 1881 | microcredit, foreign aid, rural electrification, agricultural extension, community driven development |
| Environment and climate policy | 1849 | carbon tax, emissions trading, renewable energy subsidies, energy efficiency standards, payments for ecosystem services |
| Public health and public services | 1322 | health insurance expansion, vaccination campaigns, water chlorination, sanitation subsidies, smoking bans |

### Retrieval protocol

[Protocol](../pipeline/protocol.json) · [Request ledger and release manifest](../public/catalogue/release.json) · [Reference edges](../src/evidence/relations.json) · [Coded anchors](../src/evidence/anchors.json) · [Extraction files](../src/evidence/extractions.json)

A bounded title search requests the first two ranked pages of 200 Crossref journal items per English phrase, from 1990 through 2025. Recorded filters, offsets, exact URLs, response times, apparent provider totals and dispositions are in the ledger. Retrieval was on 27 December 2026. With a changing provider index even adjacent pages can overlap. The run returned 19,995 rows. Normalization skipped 1,398 incomplete or invalid rows. Another 4,874 missed format, period, notice or lexical checks. 306 qualified contributions repeated a DOI. DOI keys are stripped, lowercased and folded. Retain source URLs and all qualifying page events for new articles. Only a count is kept for repeats of already pinned core entries.

Lexical gate in [release.py](../pipeline/release.py) uses English alphabetic tokens of at least three letters excluding for, and, the. Strip a terminal ies, es or s, compare the first five letters, and require two distinct shared terms or all terms if fewer. Skip selected notice and review prefixes. This trades recall for precision, but can admit irrelevant results and miss synonyms, non-English records, book chapters and grey literature. Terms, providers, years and rank caps constrain every discovery claim. There was no independent screening or correction/retraction sweep.

### Check trail

Each added unit below uses a public working-paper abstract or a search-indexed excerpt from the corresponding original source. The assistant matched the DOI and source title, recorded selected qualitative findings in original words and left unreported numbers blank. No full-text verification of these additions, double extraction, author validation or independent appraisal. Some reports combine arms, settings, populations or several related experiments. The coding unit is the named programme analysis, not a claim of statistically independent samples. Inspect the specific contrast in each description. Do not extrapolate an arm to all variants. Results of policy withdrawal, subgroup results, descriptive access rates and a model-based welfare estimate require particular care. Compare journal versions before reuse.

| Working paper | Analysis | Coded setting | Findings | Additional coding |
|---|---|---|---:|---|
| [w11753](https://www.nber.org/papers/w11753) | Village road oversight | Indonesia | 3 | Cost context |
| [w14937](https://www.nber.org/papers/w14937) | Mayoral incentives in Brazil | Brazil | 1 | |
| [w14123](https://www.nber.org/papers/w14123) | Village project selection | Indonesia | 3 | |
| [w24422](https://www.nber.org/papers/w24422) | Nevada employment services | United States | 4 | |
| [w27267](https://www.nber.org/papers/w27267) | Longer benefit entitlement in Upper Austria | Austria | 3 | |
| [w21340](https://www.nber.org/papers/w21340) | Tax credits and single mothers | United States | 2 | |
| [w15769](https://www.nber.org/papers/w15769) | Audits and compliance in Denmark | Denmark | 2 | |
| [w20007](https://www.nber.org/papers/w20007) | Behavioural tax collection trials | United Kingdom | 2 | Cost context |
| [w28758](https://www.nber.org/papers/w28758) | Trade announcements and markets | United States | 2 | |
| [w33527](https://www.nber.org/papers/w33527) | Withdrawal of Prospera | Mexico | 2 | |
| [w18535](https://www.nber.org/papers/w18535) | Childhood access to food assistance | United States | 2 | |
| [w8061](https://www.nber.org/papers/w8061) | Pension recipients and child growth | South Africa | 3 | |
| [w22499](https://www.nber.org/papers/w22499) | Rural employment and crime | India | 2 | |
| [w32338](https://www.nber.org/papers/w32338) | Reanalysis of Tennessee STAR | United States | 1 | |
| [w15323](https://www.nber.org/papers/w15323) | Performance bonuses in Andhra Pradesh | India | 3 | Cost context |
| [w20308](https://www.nber.org/papers/w20308) | Free breakfast delivery | United States | 3 | |
| [w24181](https://www.nber.org/papers/w24181) | Rent control expansion in San Francisco | United States | 3 | |
| [w32289](https://www.nber.org/papers/w32289) | Tenant screening during eviction restrictions | United States | 2 | |
| [w19322](https://www.nber.org/papers/w19322) | TECHO dwelling improvements | El Salvador; Mexico; Uruguay | 4 | |
| [w18950](https://www.nber.org/papers/w18950) | Spandana expansion in Hyderabad | India | 4 | |
| [w20327](https://www.nber.org/papers/w20327) | Connection rates in western Kenya | Kenya | 1 | |
| [w27192](https://www.nber.org/papers/w27192) | Language access to farm advice | India | 2 | |
| [w29079](https://www.nber.org/papers/w29079) | Decentralized aid in Sierra Leone | Sierra Leone | 3 | |
| [w21331](https://www.nber.org/papers/w21331) | Residential energy retrofit evaluation | Unknown | 2 | Cost context |
| [w34111](https://www.nber.org/papers/w34111) | Two US air pollution markets | United States | 2 | |
| [w22378](https://www.nber.org/papers/w22378) | Forest conservation contracts | Uganda | 2 | Cost context |
| [w14790](https://www.nber.org/papers/w14790) | Workplace restrictions and health | United States | 2 | |
| [w32899](https://www.nber.org/papers/w32899) | Guaranteed and lottery rewards | Unknown | 3 | Cost context |
| [w29294](https://www.nber.org/papers/w29294) | Community rewards and pledges | Bangladesh | 2 | |
| [w19441](https://www.nber.org/papers/w19441) | Andhra Pradesh choice lottery | India | 4 | Cost context |
| [w31570](https://www.nber.org/papers/w31570) | Training and interviews in Uganda | Uganda | 2 | |
| [w7860](https://www.nber.org/papers/w7860) | Primary school expansion | Indonesia | 2 | |
| [w32263](https://www.nber.org/papers/w32263) | Cash and agricultural input fairs | Malawi | 3 | |
| [w19119](https://www.nber.org/papers/w19119) | Group credit expansion in Mexico | Mexico | 1 | |
| [w16850](https://www.nber.org/papers/w16850) | School bonuses in New York City | United States | 3 | |
| [w17190](https://www.nber.org/papers/w17190) | Oregon Medicaid lottery | United States | 4 | |
| [w4509](https://www.nber.org/papers/w4509) | Fast food employment across state borders | United States | 1 | |
| [w26164](https://www.nber.org/papers/w26164) | Creating Moves to Opportunity | United States | 2 | |
| [w22683](https://www.nber.org/papers/w22683) | Occupational options in Ethiopia | Ethiopia | 3 | Cost context |
| [w23595](https://www.nber.org/papers/w23595) | Regional labour adjustment in Brazil | Brazil | 0 | |
| [w11832](https://www.nber.org/papers/w11832) | Quebec childcare reform | Canada | 3 | |
| [w19259](https://www.nber.org/papers/w19259) | Auditor incentives in Gujarat | India | 2 | |

### Rebuild

Run from the repository root with Python 3.13. No provider requests are needed to use the app or run tests. Replay from this machine's ignored cache follows.

```powershell
py -3.13 -m pipeline.expand --offline
py -3.13 -m pipeline.sources --offline
py -3.13 -m pipeline.release --incremental
py -3.13 -m unittest pipeline.test_acquire pipeline.test_release
npm.cmd test
```

For a future authorized update, use a separate working copy, check provider policies and update the protocol version. Omit --offline on expand and sources to request only missing pages. Use --refresh on expand only for an intentional refresh. On interruption rerun without --refresh to resume cached successes. Recheck anchor coding before replacing sources. A shared request lock, minimum 1.1 s pause, bounded retries and Retry-After handling protect the public pool. If a process is killed, confirm no job is running before clearing a stale raw/metadata/acquisition.lock. An incomplete page set blocks the manifest writer. Retained records form a union with prior unmatched DOIs, not a change feed. Review removed or corrected records manually. Compare the staged file list to manifest paths and keep previous snapshots in Git. The optional geography module regenerates simplified local vector paths from the pinned upstream release. No live source calls from tests or the app.
The OpenAlex graph uses the six cached release 1 searches. Filter referenced_works to identifiers with a second resolved endpoint in the core. Join affiliation IDs from authorships, retaining the originating work URL. On clean checkout without that historical cache keep the checked edge file. Rebuilding the old acquisition from live ranking can change endpoints. Re-run all integrity checks before adoption.

### Future automation, inactive

After explicit authorization for external automation and a check on cost limits, a read-only monthly job (first Sunday at 04:00 UTC) could build a candidate change set in an isolated checkout. Pin toolchains, set concurrency one, timeout 40 minutes, maximum 100 article pages, no paid retry path. Cache reviewed checkpoints within the approved environment only. Do not upload raw pages or credentials. Compare digests, refusal rates, version drift, exclusions and linked identifiers. Require manual rights and extraction review before promoting any candidate. The current CI has no scheduled data job, publishing or write permissions.

## Observatory joins in 0.4

This evidence release is unchanged. The [separate international data release](OBSERVATORY.md) resolves all explicitly named checked study sites in this edition. Its 217 economies and 48 aggregates do not expand the evidence search or establish that research covers those locations.

## Source preview in 0.6.5

Release 3.1 still describes the same search, retrieved rows, DOI identities, topics, rankings and study coverage. Five unverified Crossref publication records contained 11 email addresses within their author strings. The public export replaces just these address substrings with [contact omitted]. Keep the original provenance, including provider and query dates. Do not use incidental contacts as author IDs. The bundled manifest carries authorContactPolicy = omit-email-v1. Four content-addressed files now have new names, byte lengths and compressed and decoded SHA-256 checksums. All other row fields compared equal. No change to analyst-owned records, appraisals, archived projects, reviewed studies or source observations.

The acquisition normalizer now applies public_authors to provider name fields and incremental release processing applies it to retained rows. Keep superseded files out of the public directory and source history. Recheck the decompressed payloads, query strings and links separately when refreshing. Do not treat pattern matching as complete de-identification.
