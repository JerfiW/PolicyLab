import { starterIndex } from "./evidence/starter";
import { attach, blank, card, link, type Card } from "./project";
const layout: [Card["kind"], number, number][] = [
  ["Intervention", 0, 238],
  ["Assumption", 0, 42],
  ["Output", 302, 0],
  ["Mechanism", 302, 190],
  ["Risk", 302, 380],
  ["Outcome", 604, 78],
  ["Outcome", 604, 302],
];
const examples = [
  [
    "Housing Stability Pilot",
    "Rental assistance",
    "Landlords accept vouchers",
    "Rent payments issued",
    "Lower housing cost burden",
    "Landlords raise rents",
    "Fewer evictions",
    "More stable housing",
    "Offer monthly rental assistance to households at risk of eviction. Payments would go directly to participating landlords.",
  ],
  [
    "Youth Employment Pathway",
    "Apprenticeship grants",
    "Employers offer places",
    "Placements funded",
    "Workplace skills grow",
    "Existing hires displaced",
    "More job offers",
    "Sustained employment",
    "Fund placements for young people entering the labour market.",
  ],
  [
    "Open Contracting Initiative",
    "Open tender portal",
    "Agencies disclose bids",
    "Tenders published",
    "Easier supplier access",
    "Digital exclusion",
    "More competitive bids",
    "Wider participation",
    "Publish invitations to tender in a searchable public register.",
  ],
];
export function templates(enrich = true) {
  return examples.map(([name, ...labels], i) => {
    const nodes = layout.map(([kind, x, y], i) => card(kind, x, y, labels[i]));
    nodes[0].description = labels[7];
    nodes[1].description =
      "A condition to investigate before relying on this pathway.";
    const [a, b, c, d, e, f, g] = nodes.map((n) => n.id);
    const p = {
      ...blank(name),
      illustrative: true,
      nodes,
      edges: [
        link(b, c, "Enables"),
        link(a, c),
        link(a, d),
        link(a, e),
        link(c, f),
        link(d, f),
        link(d, g),
        link(e, g, "Negative"),
      ],
    };
    if (!enrich) return p;
    p.priorities.push({
      id: crypto.randomUUID(),
      title: ["Housing subsidies", "Vocational training", "E-procurement"][i],
      question: [
        "Do rent subsidies prevent displacement where landlord participation is limited?",
        "Do placements lead to sustained jobs for young people?",
        "Can small firms access digital tenders in low-connectivity districts?",
      ][i],
      outcomes: labels[6],
      context: labels[1],
      importance: "Exploratory",
      rationale: "Illustrative question for testing the proposed pathway.",
      coverage: "Example only · review current research in EvidenceGap",
      date: "2026-12-27",
    });
    const row = starterIndex.get(
      ["family-stability", "colombia-jobs", "procurement-access"][i],
    )!;
    return attach(
      p,
      starterIndex,
      p.edges[6],
      row,
      "Relevant",
      [
        "Context only. A permanent subsidy offer to families already in shelters differs from this prevention pilot. The cost-burden pathway was not isolated.",
        "Related training offer in Colombia. Sustained employment and this grant mechanism require separate evidence.",
        "Geographic breadth of winners differs from total bidder participation. The design is observational.",
      ][i],
    );
  });
}
