# Rights and licensing decisions

## Application

Original website code is offered under the [MIT licence](../LICENSE), a permissive choice for the open-source website and optional reuse in a separately developed commercial agent. Preserve notices. The Phase 6.5 release target is a source repository. The static application does not require a hosted deployment. The package is marked private to prevent accidental npm publication. The licence does not authorize publishing on the founder's behalf.

The locked production package metadata and installed notices were inspected on 27 December 2026. React, React DOM, React Flow, Dagre and Zod use MIT. idb-keyval uses Apache-2.0. Lucide uses ISC with inherited Feather MIT notices. D3 dependencies include ISC and BSD-3-Clause. DM Sans is bundled under SIL OFL 1.1. Other runtime libraries in the lockfile use MIT. Retain original attribution, copyright, permission, disclaimer and relevant NOTICE text. Keep React Flow attribution visible. Vite emits the dependency inventory with available notices in dist/.vite/license.md. Include notices and font terms in any future release, even if a static host omits dot directories. Recheck the full dependency tree and distribution before shipping.

Design research is documented in [RESEARCH.md](RESEARCH.md). No AGPL or GPL application code has been incorporated. Do not assume a repository's licence covers its datasets, images, hosted service, models, logos or documentation. For any copyleft or unusual dependency, examine the exact version, linkage, distribution and network provisions and obtain approval before adoption. Do not rely on service boundaries to evade obligations.

## Content

The [source register](DATA_SOURCES.md) is a screening record. Review four layers separately.

1. Application and dependency rights govern the software.
2. Database rights, provider contracts and selection or arrangement rights can limit extraction, caching, redistribution and commercial use.
3. Factual identifiers and bibliographic metadata require field-specific review. Abstracts, taxonomies, annotations and evaluation summaries may be protected separately.
4. Publication text, charts, figures, media, PDFs and supplemental data need explicit compatible permission. An open URL, DOI or free login is insufficient.

Project files are user-controlled research. They are outside the application licence. Do not assume permission to distribute a user's notes or sources. Phase 2 bundles limited bibliographic facts, original source coding and links. The MIT licence on the code does not relicense third-party publications, databases or user material. No PDF, abstract, proprietary taxonomy, original figure, or external research microdata is shipped. Review the source-specific terms in [Data sources](DATA_SOURCES.md). The three APIs added no client library. Python uses the standard library. Require source-specific review before future imports or public release. This is an engineering record, not legal clearance.

## Phase 3

No added production package. The local worker uses browser APIs and the map and network are original SVG implementations. Natural Earth public-domain country vectors are simplified with credit. The local DuckDB-Wasm benchmark installation is isolated under ignored private/perf and absent from the website. [Data access](DATA_SOURCES.md) and the [catalogue protocol](CATALOGUE.md) specify retained factual Crossref fields, OpenAlex metadata edges, DataCite records and original coding. No third-party abstract text, full text, paywalled material or institutional logo is distributed. Re-evaluate rights before publication or commercial reuse.

## Phase 4 · retain notices with data

No runtime packages added. Original PolicyLab code remains MIT. The licence on code never transfers to the statistical content. Keep the [source register](DATA_SOURCES.md), per-series credits and transformation description with data exports. No logo or endorsement is authorized.

**World Bank, World Development Indicators (16 December 2026) and Worldwide Governance Indicators (2026 edition)**. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) subject to the [Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets), including mandated attribution, notices, third-party conditions and dispute provisions. See [default terms](https://data.worldbank.org/summary-terms-of-use) and [licence catalogue](https://datacatalog.worldbank.org/public-licenses). PolicyLab selected, harmonized codes, pivoted and compressed annual data. Subsequent users must retain provider attribution and applicable terms, state changes and avoid implying endorsement. Indicators with conflicting terms are out of scope. WGI values are research estimates. They do not constitute official ratings. Check source licences again before any public distribution or separate commercial use.

**CEPII BACI HS22 V202601**. Gaulier, G. and Zignago, S. (2010), BACI, CEPII Working Paper 2010-23. Updated 30 January 2026. [Etalab Open Licence 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0). Supply Chain Nexus aggregated merchandise values into partner totals and concentration measures. PolicyLab verified shares, matched territories and filtered years. Preserve CEPII, source, dates, licence and provisional status. Keep original provider terms alongside any derived chart, ranking or portable extract. An exported file alone may omit source details, particularly SVG or derived peer results. Supply the relevant dictionary and notices when sharing.

No V-Dem data, externally hosted database, proprietary API, subscription, or commercial map tiles. This is an engineering reuse record. Public release requires separate review.

## Phase 5

No additional browser or production package. The optional independent checks use [xlsx-calc](https://github.com/fabiooshiro/xlsx-calc) 0.9.2, inspected as MIT in the package metadata, installed under ignored private/replica. The source and installed dependencies are excluded from distribution. The scripts supply original in-memory calendar and example formulas. No Excel subscription or external workbook service. Existing Observatory attribution, citation rights and confidentiality obligations carry into scenario traces. No new republication rights are assumed.

## Phase 6

Original score and allocation implementations use the project's MIT terms. No additional website dependency, server, telemetry or paid service. Offline validation used locally installed SciPy 1.18.1 and NumPy 2.5.5 under private/verify6. SciPy provides the independent HiGHS interface. The validation packages and their bundled libraries are excluded from the release. Observe upstream notices before any future redistribution. No code from reference dashboards, guidance or solver repositories was incorporated. Exported appraisals retain source-specific obligations and may include private judgments.

## Phase 6.5 · Source preview

The split mark, interface, example illustrations and globe renderer were drawn for PolicyLab. The navigation mask adapts existing [Natural Earth public-domain vectors](https://www.naturalearthdata.com/about/terms-of-use/). Eight population labels select 2023 observations from World Bank WDI [SP.POP.TOTL](https://data.worldbank.org/indicator/SP.POP.TOTL), edition 2026-12-16, processed as described above. Preserve the source, date and [licence](https://datacatalog.worldbank.org/public-licenses). The dots carry no population weight.

Retain the existing data notices and field restrictions for the bundled snapshots. [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-metadata-license-information), [DataCite](https://support.datacite.org/docs/datacite-public-data-file) and [OpenAlex](https://openalex.org/) metadata rights do not extend to the works they identify. No addition to the bibliographic corpus or indicator archive. The public snapshot omits embedded email contacts from author strings as recorded in the [catalogue notes](CATALOGUE.md). Only attributed extracts appear in the new cover. Keep the app licence and third-party data terms separate. A source preview gives no assurance about the suitability of any data for a new use or coverage of the evidence. No change in application dependencies. The optional axe-core test installation, original downloads, private exports, local paths, browser profiles and build directory are outside the source snapshot.
