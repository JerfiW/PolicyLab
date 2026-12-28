# PolicyLab

A free, local-first public policy workbench. Explore research, compare economies, draw a theory of change, simulate budgets and appraise options. All calculations and project saves run in the browser. The software is a research preview. Source coverage is selective. Illustrative projects and preference scores cannot establish policy effects.

![PolicyLab entry with an interactive population globe](docs/screenshots/home.png)

**First visit** · Step through eight countries on the globe and select a place to open its profile. **Try a simulation** lets you explore take-up in an illustrative transfer programme. Open the result as a separate project to inspect its calculations. Select any illustrated example to start from an editable model.

**Find a tool** · Press Ctrl+K or ⌘K, type a task such as `budget`, `peer` or `study`, then use the arrows and Enter. Escape closes a dialog. Use the left rail or swipe the bottom row on a phone. Select the PolicyLab mark for Home and recent work. The project name opens your library. Explicitly save experiments and appraisals before switching workspaces. See the [visual tour and before/after comparisons](docs/REDESIGN.md). Open [compare.html](docs/compare.html) locally for an interactive slider.

## Run locally

Open PowerShell at the repository root with Node 26 installed. On a fresh checkout run `npm.cmd ci --ignore-scripts` once. Start PolicyLab with the following command.

```powershell
npm.cmd run dev
```

Open [PolicyLab on this computer](http://127.0.0.1:5186/). Keep the terminal running. Ctrl+C stops a foreground server. If the port is already in use by PolicyLab, use the existing address. Always return to the same address and browser profile.

## Appraise options and allocate a budget

Choose **Decision Lab**. The illustrative youth comparison starts on **Ranking**. Change **Perspective** from Service delivery to Finance team, open **Stakeholders** and inspect the differences. In **Criteria**, set a maximum cost or minimum acceptable coverage. The **Matrix** can add a saved simulation, Canvas entry or Explorer profile and attach project evidence.

Choose **New or example → Programme portfolio → Budget**. The synthetic package model maximizes a common point objective with spending, staffing, mandatory, exclusion and dependency rules. Try 765000 for the budget. Inspect the two tied optima and use **Policy Clash** to review the logic. Use **Save appraisal** before reloading and **Export → Project JSON** for an editable backup.

[Decision Lab guide and offline replay](docs/DECISIONS.md) · [Validation](docs/BENCHMARKS.md) · [Methods](docs/METHODOLOGY.md)

![Conditional policy ranking](docs/screenshots/decision.png)

## Compare policy scenarios

Open **Scenario Laboratory** and start with the illustrative cash-transfer budget. Select **Wider reach** to see how higher take-up affects funding. **Clone** makes an alternative. Adjust the payment or duration, then check **Stress test** for the largest sources of budget variation. Use **Appraisal** for discounted flows, **Equity lens** for household incidence and **Risks** to map possible unintended consequences.

Use **Save run** before refreshing, then **Export → Project JSON** to make an editable backup. The standalone CSV and **Trace JSON** document a calculation. Keep local research and notes private. See the [guide and replication protocol](docs/SCENARIOS.md) for all eight models and the limits of each calculation. No programme-specific outcomes have been estimated.

![Annual policy budget](docs/screenshots/scenario.png)

## Explore an economy

Open **Country Observatory** directly. No project setup is needed. Choose an indicator, region and year, then select a country. Use **Compare** to add a provider aggregate or peers. **Explore** shows relationships over time. **Peer Finder** displays a configurable distance. **Transferability** links source-checked study settings to contextual comparisons and analyst questions.

**Save baseline** and the other save actions add records to the active project, including an example if selected. Create a personal project for original work. **Project data** shows saved observations and allows inspection exports. Back up the full project JSON to restore the analysis. Version 6 reads earlier exports and writes a separate browser library.

[Observatory guide](docs/OBSERVATORY.md) · [278 indicators](docs/INDICATORS.md) · [Methods](docs/METHODOLOGY.md) · [Sources and licence terms](docs/DATA_SOURCES.md)

![World map](docs/screenshots/observatory.png)

## Try a model

1. Select **Projects** on Home or click the project name from a workspace. Choose **New project**, give it a name and click **Create project**. The Examples tab makes fresh illustrative copies.
2. Choose **Add intervention** and name it in the inspector. Add an outcome from the library. Drag the output port to the target input or select the first node and use **Connect to**. Choose the proposed relationship.
3. Select a card or a relationship symbol, click **Attach reference** and enter the actual citation, a classification and any caveats. The Evidence tab lets you edit or detach it.
4. Wait for **Saved locally** on desktop. Reload to resume. On smaller screens routine save messages may be hidden. Errors remain visible. Use **Export → Project JSON** to keep an independent copy. Import it from Projects. **Diagram SVG** makes an image for reports.
5. For linked movement, hold Shift and click several nodes, then choose Group. Use Ungroup in the inspector. Press ? for shortcuts while focused outside a field. The outline offers keyboard access to every item.

The default housing, youth employment and public procurement projects are illustrative. A dashed arrow has no supporting reference recorded. A solid arrow reflects a user classification. Neither establishes an effect. See [methods](docs/METHODOLOGY.md).

## Explore the catalogue in version 0.3

[Policy Explorer](docs/screenshots/explorer.png) works without creating a project. Choose a domain or search instruments, then tick two to four profiles to compare. Select Publications to fetch the selected domain's index. All domains opens all partitions. Scope shows the search boundary. Saved searches rerun against the installed release on demand. The register sees the core plus loaded partitions and local records.

1. Open Housing subsidies. Select Network, click Family Options Study, then Inspect record. Open the housing stability finding to see the comparison and limitations. The inspector can attach it to a selected canvas element.
2. For a new model, choose Add to canvas from a profile. It inserts a proposed intervention with an objective and delivery requirement. Discover the source again and attach it, with your own judgment, to that node or a relationship.
3. Use EvidenceGap → Diagnostics. Select India on the map or use the area selector, view its matching studies, then choose Matrix. Switch to Methods, Follow-up or Implementation & cost for other dimensions. Select Research priorities to record a question and your own importance. Save a project JSON backup.
4. Use Identity review in Explorer to record a report family or study match with reasons. Revisit the log to separate an incorrect match. A decision pins its source rows to the current project. Check which project is selected before editing.

The [release guide](docs/CATALOGUE.md) records 13,589 publication/resource records, 51 primary units, one review, 115 findings, 65 intervention profiles and ten thematic collections. Most metadata is unverified. These are selected records with an economics emphasis, not a systematic review. Check the [network](docs/screenshots/network-dark.png), [coverage map](docs/screenshots/geography.png) and [benchmark notes](docs/BENCHMARKS.md).

## Evidence Register and Canvas

[Evidence Register](docs/screenshots/register.png) and [EvidenceGap](docs/screenshots/matrix.png) are available in the navigation bar. The original release included 129 retrieved metadata records and one manually entered report. Its selected study records remain available. See [the selection and source log](docs/EVIDENCE_SOURCES.md).

### Try a complete research workflow

1. Open **Housing Stability Pilot**. If upgrading an older library, open Projects → Examples and select a fresh copy. Existing work is preserved. The link from Lower housing cost burden to More stable housing has a contextual finding in the new template.
2. Select another relationship such as Rental assistance → Lower housing cost burden. Choose **Search register**. Search for Family Options. Select the study and open its linked housing stability finding. Read the source location and limitations.
3. Choose **Attach finding**. Record a status and reason. Relevant can flag the subsidy comparison while acknowledging that the study did not isolate the proposed mechanism.
4. Open the Evidence tab and choose **Inspect register record → Appraise study**. Give the assessment a question, reviewer and rationale. Explain contextual concerns about extending a shelter-based programme to households facing possible eviction. Record other domains only as justified. Save.
5. Open **EvidenceGap** and select **Project links**. Inspect Housing subsidies × Housing stability and switch to Appraisal coverage. Two references to this study still count once. Use Map this selection in the canvas inspector for one pathway.
6. Export the map for coded records and filter settings. For an editable backup use **Export → Project JSON**. Use Projects → Import JSON to restore a copy with its attached evidence.

Use New record for manual entry. The register's Import accepts evidence JSON or evidence inside map exports. Export records includes the filtered tab plus reporting dependencies. Project exports include pinned evidence only. Bookmarks and screening notes stay on this device. Review the [dictionary and example JSON](docs/EVIDENCE_DICTIONARY.md). No credentials are needed.

## Privacy and recovery

Browser storage is local to the address, port and profile. Clearing site data, using private browsing, changing address or losing the device can remove access. This is not encrypted storage or a cloud backup. Avoid sensitive personal information. Export JSON before major changes. Use one editing tab. If a conflicting save is flagged, export that tab's work, reload and import the backup as a separate project for manual reconciliation. Deleting a project is permanent within the library. Project files may contain sensitive notes.

## Verification

From the project root with Node 26 and local Microsoft Edge installed run the following in order.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run e2e
npm.cmd audit
```

The browser suite starts and stops a preview of dist on port 4186, uses temporary browser profiles and refreshes docs/screenshots. Build first. In CI the workflow installs Playwright Chromium. The static build has no publishing step. The website needs no Python installation. For pipeline tests run `py -3.13 -m unittest pipeline.test_acquire pipeline.test_release pipeline.test_observatory`. See the [acquisition guide](docs/EVIDENCE_SOURCES.md) before refreshing public metadata.

## Continue

[Status](docs/DEVELOPMENT_STATUS.md) · [Roadmap](docs/ROADMAP.md) · [Architecture](docs/ARCHITECTURE.md) · [Design](docs/DESIGN_SYSTEM.md) · [Research review](docs/RESEARCH.md) · [Candidate sources](docs/DATA_SOURCES.md) · [Licensing](docs/LICENSING.md) · [MIT](LICENSE)

The working title requires review before a hosted product launch. This repository contains software and attributed data for local use. Check the individual [source terms](docs/LICENSING.md) before reuse. A separately developed agent is a possible future product. No agent or future analytical module is required to use this workspace.
