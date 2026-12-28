# Design system · Phase 6.5

Design around the question a person can answer with the data on screen. Give the main analytical artifact the largest continuous area. Keep the selected object, scope, source and next reversible step in view. Reserve a separate surface for a different function such as editing, navigation or inspection. Do not subdivide a single task into decorative panels. Keep the distinction between verified material, assumptions, preferences and illustrative inputs explicit.

## Identity and hierarchy

Use the split yellow P and local DM Sans Variable for labels, headings and prose. Use a system monospace for compact keys and codes, tabular numerals for changing quantities and right alignment for comparable columns. Use 13–15 px controls, 15–18 px inspector titles and 21–30 px workspace titles. Reserve closely tracked display type for the cover. Avoid all caps in long labels, narrow multi-line columns and icon-only actions without accessible names. Use sentence case. Keep exact technical names, units and source definitions. Use the existing Lucide strokes. Never use an emoji or a colour as the only identifier.

The shared [system layer](../src/ui/system.css) owns the shell and tokens. [Base CSS](../src/styles.css) supplies form and geometry foundations. [Cover CSS](../src/ui/cover.css) belongs only to Home. Keep workspace-specific overrides behind the relevant root. A lazy chunk must never change global navigation, dialog controls or another workspace.

| Role | Light | Dark |
|---|---|---|
| Navigation / cover | #080808 | #080808 |
| Signal yellow with ink text | #ffda26 | #ffda26 |
| Reading area / surround | #ffffff / #f4f4f0 | #191918 / #101010 |
| Text / secondary | #131311 / #5c5c54 | #fafaf6 / #bebeb6 |
| Secondary action / selection tint | #674e00 / #fff2ab | #ffde43 / #463d14 |
| Rule / error | #d9d9d2 / #ab2826 | #393936 / #ff9e97 |
| Focus on reading areas | #2a5eca | #9bbfff |

Use yellow to identify an active tool or primary action. Highlight the current observation with lighter tints, labels and strong edges. Analytical colour scales have their own legend. Reserve warm warnings for a named risk. Show missing values as gaps, explicit text or a keyed missing symbol. Give every chart period, units, source access, text or table alternatives and visible assumptions.

## Layout and behavior

- Space in 4, 8, 12, 16, 24 and 32 px steps. Separate adjacent reading surfaces with a one-pixel rule or a tonal change. Use small corner radii for inputs. Elevate drawers, transient menus and drag targets sparingly.
- Use a 62 px project bar and 79 px activity rail around the main stage. Shorten the finder at 1150 px, reduce the rail to 65 px at 960 px, change to a 52 px header and scrollable bottom navigation at 720 px. Keep main scrolling independent from matrix and table scrolling. Never shrink an entire desktop table to fit a phone. Use sheets, column controls, return actions and a scrollable detail area.
- Home is an editorial spread with a real geographic selection, a question-driven worked example and three illustrative projects. Keep their sources and limitations visible. Avoid unsupported statistics, automatic motion, stock images and repeated feature lists. Use the [gallery](REDESIGN.md) as the visual baseline.
- Native controls and associated labels first. Reuse Tool, SymbolIcon and Modal. Retain hover, active, disabled and visible keyboard states in both themes. Use accessible names, explicit selection, Tab access, Escape, focus return, inline errors and status announcements. Prefer 44 px touch targets. Add equivalent taps or keys for precise gestures. Allow zoom. Aim for WCAG AA contrast including attributions and input states.
- Motion should communicate a change to selection, scale, location or parameter. Use short interruptible transforms and opacity. Honor reduced motion in CSS and script. No blocking transitions or autoplay. Use scoped loading and retry messages. Always test the library with long names, zero results and invalid files.
- Register workspace names, common search terms and route fragments in [Switcher](../src/ui/Switcher.tsx). Test navigation before and after loading every lazy module. Keep the portable project independent of UI state.

## Policy Canvas

At ordinary zoom show name, node kind and status. Under 58% zoom emphasize structure. Keep selected nodes identifiable by outline. Offer the spotlight and the next unsupported relationship action. Preserve the model outline, tap-to-add, Connect to, grouping and undo. Keep the context inspector adjacent on desktop and in a movable workflow on narrow displays. Keep React Flow credit legible.

| Category || Category | Base tone | Symbol |
|---|---|---|
| Intervention | #087d74 | Rocket |
| Activity | #2569bc | Checklist |
| Input | #60708d | Database |
| Output | #2869d1 | Package |
| Mechanism | #8050bd | Workflow |
| Outcome | #268348 | Target |
| Assumption | #b67409 | Diamond |
| Risk | #c94a43 | Warning triangle |
| Stakeholder | #b34182 | People |
| Context | #33758a | Globe |

Selected nodes use a stronger outline. Lightened tones in dark mode retain category labels and symbols. Use dashed arrows for relationships lacking an explicit supporting reference and text statuses in the inspector. Signed arrows and E, R, ~ encode proposed relationship types. Consult [methodology](METHODOLOGY.md) for exact meanings. Never turn counts into quality colors.

## Verification

Check [desktop](screenshots/desktop.png), [dark](screenshots/dark.png), [laptop](screenshots/laptop.png), [phone](screenshots/mobile.png) and [phone editing](screenshots/inspect.png) after visual changes. Inspect toolbar and panel spacing, connections, selected node visibility, long labels and scrolling. Test keyboard and pointer paths. Automated emulation does not establish device or accessibility conformance.

## Research workspaces

Use the shared project bar, typography and selection treatment. The activity rail switches views. The inactive canvas remains mounted so its viewport survives research work. The selection strip shows the return path. Counts mark attached links. Amber with an exclamation prompts review.

Use a paginated column layout, optional cards, text labels, searchable toolbar, mobile type selector, active filters and a closeable contextual inspector. A narrow screen inspector uses available width. Never style verification as a quality rating.

Keep previous and next record actions close to the reader. The matrix has a highlighted row and column, arrow-key traversal and sticky headings, keyboard-operable buttons with row, column and value in their accessible names, and internal scrolling. Bubbles have explicit labels. Directions use words. Keep denominators and collection caveats visible. See [register](screenshots/register.png), [matrix](screenshots/matrix.png), [directions](screenshots/matrix-dark.png) and [phone](screenshots/matrix-phone.png).

## Phase 3 research navigation

Use the research destinations in the shared rail. Explorer places cross-listed domains on the left, search and windowed results centrally, and source context on the right. Use checkboxes for comparison. On narrow screens use a domains drawer and a full-width inspector with an explicit return. Keep title ellipses in compact rows only and provide full names on inspection.

For networks, use the [node and edge dictionary](EVIDENCE_DICTIONARY.md). Letter glyphs and labelled keys distinguish entity kinds. Use a halo and higher contrast for selected links. Offer search, keyboard focus, adjacency navigation and zoom controls. Dense views cap visible nodes at 25 or 7 on small screens. Encourage refocusing. Full labels are available through titles, focus and the inspector. Keep animation optional under reduced motion.

Use a single sequential scale with labels and denominators for coverage. The area selector and count list complement the generalized map. The categorical year chart keeps observed years explicit. Grey is unmapped. Provide reasons and assessment status in text. Never use graph size or colour to recommend a policy. See [Explorer](screenshots/explorer.png), [comparison](screenshots/compare.png), [network](screenshots/network-dark.png) and [geography](screenshots/geography.png).

## Observatory

Use the [workspace styles](../src/observatory/observatory.css), compact source disclosure, persistent economy and year controls, split analytical surface and contextual panel. On phones use the bottom workspace strip, horizontally scrollable internal tabs, one-column panels and independently scrolling data tables. Maintain readable focus states and alternatives to pointer selection via selector or table. Country codes identify highlighted traces. Blue outlines the map selection. Seven pale gold to dark plum classes indicate magnitude. Hatching denotes missing data. Display the scale, period, units and count. Keep keys fixed during playback. No autoplay. Reduced-motion preference removes CSS transitions. Plot lines break across missing years. Use the map, history and scatter SVG actions alongside CSV for exact replication. Maintain attribution, text alternatives and adequate contrast in both themes. Test a shape, keyboard selector, note disclosure, zoom and small screen before release.

## Scenario Laboratory

Use a compact assumptions column beside a shared budget scale, with an input jump on small screens. Show the change in reach beside the budget. Sliders complement exact numerical inputs. Gold indicates direct spending, orange administration, blue initial investment and a dashed line the envelope. Show exact entries in a parallel table with the selected alternative highlighted. Gross bars, net totals and available funds must have distinct labels. Include tax receipts explicitly. Tornado bars use two vertical positions with endpoint deltas and the histogram is accompanied by numerical quantiles. Provide keyboard alternatives through the option picker. The mobile layout stacks results and inputs with focus jumps in both directions. Use the existing theme variables, numerical tabular figures and scoped .sim styles. See [light](screenshots/scenario.png), [dark](screenshots/scenario-stress.png) and [phone](screenshots/scenario-phone.png) views.

## Decision Lab

Eight workspaces share the navigation bar. Compact screens switch to four columns and three at 360 px or less. The appraisal view uses a continuous comparison surface, option contribution bands, raw numbers, an adjacent swing editor and a matrix inspector. Profile names describe illustrative or analyst-defined perspectives. Separate text labels mark status quo, eligibility, feasibility, missing data and point contributions. Show ties under current preferences and point contributions. Keep criterion colours stable across plots. Highlight the selected pair in Policy Clash and the allocated share with units in Budget. Always pair colour with a number, label or accessible tabular alternative. Price and time information accompany budget views. Keep a stable result area while the allocation worker updates so inputs do not shift during interaction.

See [ranking](screenshots/decision.png), [matrix](screenshots/decision-matrix.png), [sensitivity](screenshots/decision-sensitivity.png), [frontier](screenshots/decision-pareto.png), [budget](screenshots/decision-budget.png), [clash](screenshots/decision-clash.png), [mobile](screenshots/decision-phone.png) and [mobile dark](screenshots/decision-phone-dark.png).
