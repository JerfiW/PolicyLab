# Phase 6.5 design review

## Starting point at 1a1a046

A clean Edge profile opened Housing Stability Pilot in edit mode. The project menu was the only route to a new project. The same eight labels competed with nested tabs and there was no obvious route into Peers, Policy Clash or the optimizer. On a phone, the map and graph often started below 40% of the viewport. Tiny text and repeated project statistics distracted from the evidence. The register hid its connection to the current model in a thin strip. Flat, identical settings dominated both laboratories and changes in the bottom rows were easy to miss. Safety features worth keeping include explicit units, collection caveats, inspector text and backup warnings.

Reviewed all eight workspaces, internal panels and both themes through the 39 existing browser journeys and a fresh preview of project, backup and shortcut dialogs. [Original captures](screenshots/before/). Use short sentence case in controls. Keep established product names and exact source names.

## Alternatives considered before implementation

```
A  Field atlas            B  Model studio           C  Research index
[question | live globe]   [tools | model | facts]   [find by question      ]
[illustrative examples]   [compare  | assumptions]  [subject | sources     ]
```

A gives a practitioner something real to inspect straight away but a map-only front door obscures the laboratories. B keeps editing direct but drops a student into an unexplained model. C is efficient for a known query but presents an empty search problem to a newcomer. Combine A's entry, B's persistent activity rail and C's keyboard finder. Replace a proposed generic metric strip with selectable places on the actual globe and example models with individually drawn subject illustrations. Left-align prose, align measurements by column and give one analytical view visual priority at a time.

Ink #080808, signal #ffda26, paper #ffffff, fog #f4f4f0, graphite #242422, marine #255aab. DM Sans Variable for text and compact tracked display, system numerals and keys for controls. Use yellow for agency and dark type over it. Reserve category hues for analytical meaning. No sound or idle motion. Keep gesture feedback immediate, indicators close to the control and experiments reversible. Test touch and keyboard alternatives.

## Review protocol

Compare the production entry and time to a visible ranking in five independent fresh Edge contexts. Include resource counts, script bytes and the full range. Revisit any added eager analytical bundle, a persistent >100 ms delay beyond observed spread or a jump above 300 kB of encoded entry resources. Treat overlapping timings as inconclusive. Inspect every destination and exercise real saves, exports, error recovery and old projects. Include a phone with touch, tablet, laptop and desktop, both themes and motion preferences.

## Applied guidance

Reviewed the installed **frontend-design** skill for cohesive art direction, **apple-design** for hierarchy, direct manipulation and motion, **web-design-guidelines** including its local command reference for keyboard, semantic, form and contrast review, **vercel-react-best-practices** for dynamic imports and long lists, and **principle-explain-the-number** for benchmark decisions. Its suggested companion benchmark checklist was unavailable. Used project Playwright journeys and a separate local axe-core scan. No design kit, paid asset, remote font, new runtime library or outside publication service is necessary to run the app.

Chose an engraved point globe, original split P and three ink illustrations. Kept the existing readable, self-hosted variable typeface, analytical tables, labels and dense scientific controls. Avoided magnetic targets, hover-only reveals, endless globe rotation, decorative animation and full search-state URLs. Sensitive selections and search terms belong on the device.

## Critique and iteration

1. **First-time visitor**. The first pass still expected people to pick a laboratory. Added an actual editable transfer experiment, removed duplicated labels, shortened the lead and checked how the illustrations wrap.
2. **Policy analyst**. Kept workspace switching in a fixed position. Added project filtering, previous and next research records, asset context and a jump to relationships missing support.
3. **Graduate student**. Distinguish findings from publications. Matrix crosshairs connect inspection to the two dimensions. Direct links simplify the graph and the selected relationship retains a text description.
4. **Development practitioner**. Made the atlas legible on a narrow display and aligned place, year and reference pairs with the plots. Keep observations, method warnings and transfer judgments separate.
5. **Quantitative researcher**. Added reach comparisons, a consistent scale with a visible budget crossing, ties in the endpoint spread, missing-data handling in contribution labels and a clear distinction between ranking and portfolio feasibility.

These are design reviews from five perspectives. No user interviews were conducted.

### Second review and corrections

- src/interface.tsx:98 — project dialog lost keyboard focus on exit. Close during layout cleanup and restore the connected trigger. Escape also handles a populated search field.
- src/ui/system.css:875 — React Flow credit contrast was below the threshold. Kept credit visible and increased contrast.
- src/ui/system.css:986 — inconsistent bottom labels after visiting research. Removed competing navigation rules in three lazy stylesheets and gave each label enough space to scroll.
- src/ui/system.css:1082 — align the finder icon and field even before the evidence UI loads. Show a focus ring on the whole search control.
- src/ui/system.css:1116 — the smallest phones split Stakeholders. Use three columns through 360 px.
- src/main.tsx:281 — WebKit skipped the first link using Tab. Explicit tabIndex 0 restores the shared keyboard order.
- src/ui/system.css:1028 — mobile controls lost the ends of the model and saved appraisal labels. Reserve a pair of flexible columns before wrapping the action row.
- src/ui/Cover.tsx:108 — interruptible 440 ms country repositioning, immediate under reduced motion. No idle movement.
- tests/redesign.spec.ts:20 — guard focus return, browser back, opening an example and unsupported links. Additional cases exercise the transfer trial, finder, matrix, reader, direct links and narrow touch layouts.

## Paired captures

Open [compare.html](compare.html) from a local checkout for a keyboard and touch slider across all 21 pairs. This offline review file reads only the sibling screenshots. It is outside the web build.

Images come from the running application with disposable example data. The prior version started on the canvas and had no separate homepage. The two examples in a comparison can differ in selection or year. Select any image to inspect it at full size.

| Surface | Before · 0.6.0 | After · 0.6.5 |
|---|---|---|
| First visit | [![Earlier First visit](screenshots/before/desktop.png)](screenshots/before/desktop.png) | [![Current First visit](screenshots/home.png)](screenshots/home.png) |
| Project library | [![Earlier Project library](screenshots/before/projects.png)](screenshots/before/projects.png) | [![Current Project library](screenshots/projects.png)](screenshots/projects.png) |
| Exports | [![Earlier Exports](screenshots/before/export.png)](screenshots/before/export.png) | [![Current Exports](screenshots/export.png)](screenshots/export.png) |
| Keyboard guide | [![Earlier Keyboard guide](screenshots/before/help.png)](screenshots/before/help.png) | [![Current Keyboard guide](screenshots/help.png)](screenshots/help.png) |
| Policy Canvas | [![Earlier Policy Canvas](screenshots/before/desktop.png)](screenshots/before/desktop.png) | [![Current Policy Canvas](screenshots/desktop.png)](screenshots/desktop.png) |
| Mobile canvas | [![Earlier Mobile canvas](screenshots/before/mobile.png)](screenshots/before/mobile.png) | [![Current Mobile canvas](screenshots/mobile.png)](screenshots/mobile.png) |
| Inspector | [![Earlier Inspector](screenshots/before/inspect.png)](screenshots/before/inspect.png) | [![Current Inspector](screenshots/inspect.png)](screenshots/inspect.png) |
| Policy Explorer | [![Earlier Policy Explorer](screenshots/before/explorer.png)](screenshots/before/explorer.png) | [![Current Policy Explorer](screenshots/explorer.png)](screenshots/explorer.png) |
| Evidence Register | [![Earlier Evidence Register](screenshots/before/register.png)](screenshots/before/register.png) | [![Current Evidence Register](screenshots/register.png)](screenshots/register.png) |
| EvidenceGap | [![Earlier EvidenceGap](screenshots/before/matrix.png)](screenshots/before/matrix.png) | [![Current EvidenceGap](screenshots/matrix.png)](screenshots/matrix.png) |
| Evidence Network | [![Earlier Evidence Network](screenshots/before/network.png)](screenshots/before/network.png) | [![Current Evidence Network](screenshots/network.png)](screenshots/network.png) |
| Country Observatory | [![Earlier Country Observatory](screenshots/before/observatory.png)](screenshots/before/observatory.png) | [![Current Country Observatory](screenshots/observatory.png)](screenshots/observatory.png) |
| International comparison | [![Earlier International comparison](screenshots/before/country-compare.png)](screenshots/before/country-compare.png) | [![Current International comparison](screenshots/country-compare.png)](screenshots/country-compare.png) |
| Peer Finder | [![Earlier Peer Finder](screenshots/before/peers-dark.png)](screenshots/before/peers-dark.png) | [![Current Peer Finder](screenshots/peers-dark.png)](screenshots/peers-dark.png) |
| Transferability | [![Earlier Transferability](screenshots/before/transferability.png)](screenshots/before/transferability.png) | [![Current Transferability](screenshots/transferability.png)](screenshots/transferability.png) |
| Scenario Laboratory | [![Earlier Scenario Laboratory](screenshots/before/scenario.png)](screenshots/before/scenario.png) | [![Current Scenario Laboratory](screenshots/scenario.png)](screenshots/scenario.png) |
| Mobile simulation | [![Earlier Mobile simulation](screenshots/before/scenario-phone.png)](screenshots/before/scenario-phone.png) | [![Current Mobile simulation](screenshots/scenario-phone.png)](screenshots/scenario-phone.png) |
| Decision Lab | [![Earlier Decision Lab](screenshots/before/decision.png)](screenshots/before/decision.png) | [![Current Decision Lab](screenshots/decision.png)](screenshots/decision.png) |
| Budget optimizer | [![Earlier Budget optimizer](screenshots/before/decision-budget.png)](screenshots/before/decision-budget.png) | [![Current Budget optimizer](screenshots/decision-budget.png)](screenshots/decision-budget.png) |
| Policy Clash | [![Earlier Policy Clash](screenshots/before/decision-clash.png)](screenshots/before/decision-clash.png) | [![Current Policy Clash](screenshots/decision-clash.png)](screenshots/decision-clash.png) |
| Mobile appraisal | [![Earlier Mobile appraisal](screenshots/before/decision-phone.png)](screenshots/before/decision-phone.png) | [![Current Mobile appraisal](screenshots/decision-phone.png)](screenshots/decision-phone.png) |

### Additional states

[Illustrative simulation](screenshots/trial.png) · [Keyboard finder](screenshots/finder.png) · [Small phone](screenshots/home-small.png) · [Phone](screenshots/home-phone.png) · [Dark phone](screenshots/home-phone-dark.png) · [Tablet](screenshots/home-tablet.png) · [Tablet search](screenshots/explorer-tablet.png) · [Laptop](screenshots/home-laptop.png) · [Small atlas](screenshots/atlas-small.png) · [Stress test](screenshots/scenario-stress.png) · [Matrix](screenshots/decision-matrix.png) · [Frontier](screenshots/decision-pareto.png) · [Sensitivity](screenshots/decision-sensitivity.png)

For reproducible decisions see [benchmarks](BENCHMARKS.md), [implementation boundaries](ARCHITECTURE.md) and [design rules](DESIGN_SYSTEM.md).
