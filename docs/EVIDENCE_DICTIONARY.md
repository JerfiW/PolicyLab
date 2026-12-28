# Evidence dictionary · application 0.3

Read [methodology](METHODOLOGY.md) and [source log](EVIDENCE_SOURCES.md). The authoritative definitions live in [model.ts](../src/evidence/model.ts), [project.ts](../src/project.ts) and the [map engine](../src/evidence/analysis.ts). A project version and an evidence interchange version are independent.

## Record identities

Every register object has a case-sensitive id of 1–80 letters, digits, underscores or hyphens and a kind. IDs must be distinct across the packet. Relationships are explicit, never inferred from similar titles.

| Kind | Required fields beyond kind and id | Additional fields and meaning |
|---|---|---|
| Publication | title, source, verification | authors as display text, year, doi, venue, format, url, external source identifier, access, retrieved UTC timestamp, topic, rights, metadata notes and provenance array. A report, paper or data citation can exist without a study. |
| Study | title, publications, intervention, outcomes, category, verification | publications is a non-empty list of publication IDs. Category is Primary study or Systematic review. Optional question, comparator, population, country (semicolon-separated), location, period, design, sample, sampleUnit, context, implementation and limitations. Sample is a positive integer with a required unit when known. It is not automatically an analysis denominator. |
| Finding | studyId, publicationId, outcome, direction, description, locator, verification | Parent study supplies the intervention. Publication and outcome must belong to that study. Optional estimate, measure, unit, se, low, high, level, subgroup, followup and limitations. Multiple results, time points and subgroups may coexist. |
| Appraisal | title, scope, studies, reviewer, date, rationale, ratings | Individual study requires exactly one study. Evidence body requires at least one. Date is YYYY-MM-DD. The rationale names the question and context. One rating per domain. |
| Canvas reference | id, citation, url, status, notes | recordId optionally points to a pinned publication, study or finding. Each reference belongs to at most one graph element. Attachment status is specific to the proposed claim. Legacy references need no fabricated study. |
| Personal annotation | id, bookmarked, notes, decision, reason, reviewer, protocol, date | Keyed to record ID on this device across projects. Include and Exclude require a reason, reviewer and protocol. Unscreened is the default. Exclusion is a recorded decision, applied via filters rather than silently removing records. Private notes and bookmarks are outside interchange files. |

### Missingness and provenance

Numeric unknowns use JSON null, including missing years, estimates, standard errors, intervals and samples. Zero is valid when a measured value is zero. An empty text field means unrecorded. Never extrapolate a denominator or infer a sample size from the number of publications. A quantitative finding requires a measure and a unit. Intervals require ordered bounds and a confidence level strictly between 0 and 100, expressed as a percentage. SE cannot be negative. No unreported intervals are derived.

Unverified covers retrieved metadata and unchecked user input. Source checked means a reviewer has compared the entered material with the specified source. It is a recorded assertion, not independent replication. Illustrative is mandatory for fictional inputs and propagates to dependent studies and findings. Imported checks remain claims by the exporter. A checked finding needs a traceable publication. Retrieved is a display state for an unverified publication carrying retrieval provenance. Access is Unknown, Open or Restricted and says nothing about republication rights.

Each acquisition contribution records provider, identifier, retrieved UTC time and query URL. Topic is the first matching retrieval bucket and can be irrelevant. Filters preserve provider publication types unless a source-checked record has a manually assigned type. Study coding and direction summaries in the starter collection were prepared individually from cited sources. There is no automated study extraction, formal synthesis or citation-based scoring.

## Extraction and appraisal rules

Not yet extracted allows a placeholder with blank description and locator, without estimates or a source-check assertion. Beneficial, Adverse, Mixed and Inconclusive are analyst codes relative to the stated outcome and subgroup. All require description and location. An inverse sign can be beneficial for an undesirable event. Explain the preferred direction and limitations.

Appraisal domains are design appropriateness, risk of bias, precision, consistency, directness, contextual relevance, population relevance, outcome relevance, timing and follow-up, reporting bias, implementation relevance and cost information. Use Not assessed for work not carried out, Unknown when information is inadequate and Not applicable with reasons when outside scope. No major concern, Some concerns and Major concerns require a domain reason. A saved appraisal must address at least one domain beyond Not assessed. The form does not calculate a quality score or implement formal GRADE.

## Interchange

- **Projects** imports JSON schema 1, 2 or 3 and exports schema 3. The active project contains a validated evidence array of pinned records, including reporting dependencies. No global library, search index or annotation store travels with it. Import creates a fresh project ID. An older attachment retains its exact status and notes. Archived Project.appraisals from v1 are distinct from register Appraisal records.
- **Register** imports a UTF-8 JSON object with version 1 and records. The selected tab and filters govern export. The exporter adds required dependencies even when those records are outside the current filter. Import previews new and already-present records before saving. DOI, external provider identifier and exact web link support duplicate checks. Imported child references follow resolved publication IDs. Conflicting record IDs fail safely. Different DOIs may describe versions of one work. Such records require explicit study linkage.
- **Map** exports the selected measure, scope, timestamp, filters, axes, sparse cells, study/review, finding and appraisal IDs plus a versioned evidence packet. The register can reimport the embedded records. It does not restore screen layout or private screening decisions.
- Accepted input is limited to 24 MiB per file, up to 25,000 evidence rows in a validated set, 3,000 pinned project records, 1,000 claim references, 200 attachments per element, 250 nodes and 750 edges. Use smaller reviewed subsets for large or text-heavy exports. Use the JSON backup for replication. SVG is a visual summary.

Minimal illustrative import follows.

```json
{
  "version": 1,
  "records": [
    {"kind":"Publication","id":"fixture-paper","title":"Illustrative report","source":"Training fixture","verification":"Illustrative"},
    {"kind":"Study","id":"fixture-study","title":"Illustrative study","publications":["fixture-paper"],"category":"Primary study","intervention":"Practice activity","outcomes":["Practice outcome"],"verification":"Illustrative"}
  ]
}
```

## Matrix calculation

1. Choose All research, Catalogue, Project links, Canvas selection, Bookmarks or My records. An attached publication alone carries no study claim. A study attachment permits all its coded outcomes. A finding attachment contributes only its own outcome unless the study is also attached. For bookmarks a publication can select its explicitly coded studies. Repeated links never create extra studies.
2. Filter study records by literal text, intervention, outcome, design, population, country, source-check state, study type or stage and screening decision. Search is case-insensitive substring matching. Year means publication year. Date and publication filters must be satisfied by the same associated report. The study period is distinct. The register displays the first reporting year. The matrix restricts on study eligibility and includes the study's linked reports, including other years. A verification filter also restricts displayed findings. Search terms in free text are not controlled vocabulary.
3. Build one cell per exact intervention and outcome pair. Count distinct primary study IDs separately from systematic review IDs. A multi-report study contributes once per cell. One study can contribute to several cells. Do not sum cells for an overall study count. Measures are scoped to coded records, with evidence attached to uncoded v1 citations remaining outside the map.
4. Findings count extracted results, including repeated follow-ups. Appraisal coverage counts unique records with at least one individual appraisal carrying a substantive concern judgment. Verification counts source-checked studies and review units. Both use all eligible studies and reviews in that cell as denominator. Body judgments are listed separately. A zero numerator can coexist with unassessed records.
5. Reported directions show the unique category or Varied if categories differ. No vote count, numerical pooling, harmonization or inference about a common effect. Inspect designs, populations, measures and limitations. The dash denotes no matching cell or no extracted direction. Zero in an occupied cell denotes no units for the selected measure. Neither implies no effect or no research worldwide.
6. Bubble diameter increases with the square root of the count relative to the largest visible count, with a minimum display size for legibility. Labels are authoritative. Axes can be hidden. Beyond 10,000 intersections narrow the selection to render it. The sparse map remains exportable.

## Version 0.3 additions

Project JSON is now v3. The reader accepts v1, v2 and v3. Evidence packets remain v1 with additive study fields. Older builds may reject new exports. The four record kinds and missing-value conventions remain unchanged. See [architecture](ARCHITECTURE.md).

- Study.cost, constraints and economicAnalysis are optional text fields. Keep price basis, unit, source and time with any amounts and label unknowns. These fields default to an empty string.
- Priorities carry ID, date, intervention title, exact target outcome, proposed question, context, applicability rationale, importance and a textual coverage trace including filters, release, threshold and selected IDs. They travel with the project. A trace alone does not pin supporting papers. Attach records separately.
- Decisions preserve both pinned member IDs, reviewer, reason, action and time. Latest action per unordered pair wins. Same study unites study units, Report family groups publications, Separate retracts the pair. A remaining transitive connection must be removed before enforcing separation. Reviews cannot merge with primary studies. Individual-appraisal and verification numerators count a grouped identity when at least one eligible member qualifies. Underlying source row counts may exceed identity counts.
- An exact normalized DOI or source ID is a publication duplicate signal. A title fingerprint (first 48 alphanumerics, case and accents normalized) and optional author agreement only suggest review. Candidate presentation is bounded. Check identifier, intervention, population, timing, follow-up, endpoints and sample overlap. Working-paper and journal versions may represent the same study. A publication family is insufficient to merge studies. Multiple studies can share one publication.
- Local saved searches store query, view, name, release and matched IDs, up to 100 searches. Reopening runs the stored criteria on the installed index and compares membership. Local history retains up to 15 recent register openings through discovery. Neither private list is included in portable projects.

### Vocabulary and provenance

[Profiles](../src/evidence/profiles.json) contain stable IDs, names, aliases, subdomain, domain indices, proposed mechanism, intended objective, audience and delivery requirement. Domain indices refer to the immutable order in [protocol](../pipeline/protocol.json). Cross-listings are allowed. Outcomes belong to an explicit family or the fallback other group and can occur across several domains. Related instruments share a domain. Definitions are editorial descriptions for navigation, with empirical links supplied separately through study records.

[Classification rules](../src/evidence/discovery.ts) use taxonomy 3.1. The trail identifies field, method, taxonomy and input verification. Source formats are provider labels or manually corrected for anchors. Retrieval domains are query buckets. A phrase or alias in a title yields an unverified suggestion only. Checked study coding is a recorded reviewer assertion. Deterministic audience, setting, horizon, geography, design and outcome-family mappings are derived labels even when input fields were checked. A first match can hide multiple population attributes. Use the original record. No abstract mining, calibrated probabilities or automatic verification.

### Network dictionary

| Relation | Interpretation |
|---|---|
| Coded study | Intervention to a checked study or review by exact intervention label |
| Measured outcome | Intervention to a coded outcome through eligible studies. Multiple source IDs may support one edge |
| Reported in | Intervention to a reporting publication through the study record |
| Extracted result | Study to a checked finding with a reporting source |
| Cites | Citing OpenAlex work to a resolved referenced work in the sample |
| Author name | Publication to the exact displayed name. Homonyms and variants remain unresolved |
| Affiliation | Publication to an OpenAlex institution in an authorship, independent of study location |
| Study location | Intervention to a coded country from checked studies only |
| Report family and Same study | Project member to its current component representative. Arrow direction is bookkeeping |

Edges deduplicate equal source–target–type triples. Degree counts incident filtered edges, including those outside the displayed neighbourhood. Legend totals count visible nodes by type. Expansion follows either endpoint while retaining arrow direction. Network export contains the displayed nodes, edges, source pointers, centre, filters and expansion state. It is not a complete project backup.

## Version 0.4 joins

The [Observatory dictionary](INDICATORS.md) and [geography rules](OBSERVATORY.md) document context observations. A source-checked study's implementation field supplies candidate locations. Reject an unspecified multi-country value or missing label. Do not infer country from a DOI, institution, author or publication. Context snapshots link study IDs and their dependency closure. Judgment and questions are user notes, separate from appraisals and outcomes. Restore from project v4 JSON. The context download is an inspection extract, not the project interchange format.
