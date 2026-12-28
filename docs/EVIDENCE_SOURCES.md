# Evidence source log · 27 December 2026

## Acquisition release 1

A convenience sample for testing a research workflow. No exhaustive search, dual screening, publication-bias assessment, correction sweep or systematic review was conducted. [Query configuration](../pipeline/topics.json), [request ledger](../public/catalogue/manifest.json), [snapshot](../public/catalogue/publications.json), [acquisition code](../pipeline/acquire.py) and [starter coding](../src/evidence/starter.ts) are versioned together.

For each of six English topic phrases we requested a first ranked page of up to 12 Crossref journal items using a title query, up to 12 OpenAlex article records using a title search and up to 4 DataCite title-phrase matches. Nine targeted DOI lookups supplied anchors for individual source review. Provider indexing and relevance order differ. A title query is a discovery label, never a verified study characteristic.

27 cached requests returned 173 candidates. The pipeline skipped 18 incomplete or invalid records and folded 26 repeated DOI contributions into existing records. **129 unique DOI records** remain. Primary metadata came from Crossref for 78, OpenAlex for 31 and DataCite for 20. Including overlaps, 57 OpenAlex contributions were retained. The retrieved years span 1926–2026. Topic counts reflect first assignment only.

| Retrieval phrase | Topic | Unique records |
|---|---|---:|
| housing vouchers | Housing and urban policy | 23 |
| vocational training employment | Employment and development | 22 |
| electronic procurement | Governance and institutions | 21 |
| unconditional cash transfers | Social protection | 23 |
| remedial education | Education | 20 |
| export promotion firms | Trade and industry | 20 |

Raw provider types were 71 journal-article, 31 article, 9 JournalArticle, 7 report, 3 Other, 3 Book, 2 BookChapter, 2 Dataset and 1 Text. These are resource descriptions. Similar titles, deposit versions, incidental matches and multiple reports remain possible. No automatic study, direction or effectiveness classification follows from a publication.

A separately entered HUD report brings the register to 130 publication or resource records. Nine retrieved anchors and the HUD report were inspected for the starter set. The other 120 remain retrieved metadata. Some checked fields use an original working paper rather than a later journal version. Verify editions before reuse.

## Individually checked starter set

Nine primary studies and one systematic review, with fifteen selected findings. The checks were performed by the assistant against the linked original sources, publisher abstracts, report text and authoritative summaries. They are single-pass source checks. There has been no independent human verification or formal critical appraisal. Every finding references a specific publication and source section. Blank uncertainty fields mean not extracted.

| Study and primary source | Coded findings and qualifications |
|---|---|
| [HUD Family Options Study, 2016](https://www.huduser.gov/portal/sites/default/files/pdf/family-options-study-full-report.pdf#page=28) | Executive summary pp. xxvii–xxviii, subsidy offer versus usual care. The share in one's own home rose by about 15 percentage points at 20 and 37 months. One finding spans two reported time points. The full trial randomized 2,282 families, not all in that pairwise comparison. The example pilot concerns eviction prevention, so the mechanism remains unverified. |
| [Jacob and Ludwig, NBER 14570](https://www.nber.org/papers/w14570) | Working paper abstract. Two labour outcomes among working-age adults in Chicago. Voucher use corresponds to estimated changes of −4 percentage points in participation and −285 US dollars in quarterly earnings. Code relative to those outcomes alone. |
| [Chetty, Hendren and Katz, NBER 21156](https://www.nber.org/papers/w21156) and [AER publication](https://pubs.aeaweb.org/doi/10.1257/aer.20150572) | Two reports of Moving to Opportunity linked to one study. Working paper abstract records adult earnings and college attendance for moves before age 13. Do not extrapolate to older children or all voucher programmes. |
| [Attanasio, Kugler and Meghir, NBER 13931](https://www.nber.org/papers/w13931) | Employment and women's earnings from the 2008 working paper abstract. The approximate 18 percent earnings contrast relates to an offer of training. Programme and follow-up differ from the illustrative apprenticeship policy. |
| [Tripney and colleagues, Campbell review](https://www.campbellcollaboration.org/review/technical-vocational-education-training-interventions/) and [DOI](https://doi.org/10.4073/csr.2013.9) | One review-level summary for employment. Individual studies within the review were not enumerated. Some could also appear as primary studies. |
| [Lewis-Faupel and colleagues, NBER 20344](https://www.nber.org/papers/w20344) and [paper abstract p. 2](https://www.nber.org/system/files/working_papers/w20344/w20344.pdf#page=2) | Two findings. Geographic reach among winning suppliers and an inconclusive price result. Regional adoption comparisons warrant caution. A wider set of winners does not establish greater bidding participation. |
| [Egger and colleagues, NBER 26600](https://www.nber.org/papers/w26600) and [J-PAL evaluation summary](https://www.povertyactionlab.org/evaluation/unconditional-cash-transfers-increase-general-welfare-and-local-public-finance-kenya) | One recipient consumption finding. Direction cross-checked against the recipient spending discussion. Read spillover and disclosure notes before interpretation. |
| [Banerjee and colleagues, NBER 11904](https://www.nber.org/papers/w11904) | One report describes two school experiments. The remedial programme abstract reports standardized differences of 0.14 and 0.28 in years one and two. Two findings in one study. The separate computer-learning study is coded without extracted results. |
| [Atkin, Khandelwal and Osman, NBER 20690](https://www.nber.org/papers/w20690) | Two findings from the revised abstract. Profit differences are summarized qualitatively because the authors give a range. The quality result concerns a standardized production task. |

## Reproduction and update

Run from the PolicyLab root in PowerShell with Python 3.13. No external package, account or credential was used.

```powershell
py -3.13 -m unittest pipeline.test_acquire
py -3.13 pipeline/acquire.py --offline
npm.cmd test
```

The stored normalized release is sufficient for application tests and use. Exact offline replay of API normalization also needs the original ignored raw/metadata cache on this machine. With a fresh checkout the command without --offline acquires missing responses and reuses cached ones. Live rankings may differ. Use --refresh --incremental for a bounded refresh that keeps earlier unmatched DOI rows. This is a union update, not an exhaustive provider change feed. It cannot detect withdrawals reliably. A custom topics file or provider subset writes under private/preview. Review changes before adopting a release.

Only bibliographic fields, stable identifiers, access signals and provenance are normalized. Raw responses may contain protected content and stay outside Git and the browser. Serial requests have a 1.1 second minimum pause, bounded responses, timeouts and up to four attempts for transient failures. Long Retry-After instructions halt that request. Incomplete runs leave the previous release unchanged. Recheck topic selection, licence changes, linked sources and classifications before refreshing. The manifest stores the exact snapshot SHA-256 digest. No scheduled requests, paid fallback or frontend connector exists.

## Release 3.1

The preceding totals refer to the historical pilot. For expanded counts, selections, individual working paper links and update instructions see [Catalogue 3.1](CATALOGUE.md).

## Phase 4 source use

Study location links can open country profiles. The [context catalogue](OBSERVATORY.md) supplies reference values only. User-selected country-year observations do not modify source findings, date verification, appraisals or relationship judgments. No publications added during Phase 4.
