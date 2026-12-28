import seeds from "./seeds.json";
import {
  records,
  index,
  publication,
  study,
  finding,
  type Study,
  type Finding,
  type Entry,
} from "./model";
const checked = "Source checked";
const sources = seeds.map((p) =>
  publication.parse({
    ...p,
    verification: checked,
    url: p.doi.startsWith("10.3386/")
      ? "https://www.nber.org/papers/" + p.doi.split("/")[1]
      : p.doi === "10.4073/csr.2013.9"
        ? "https://www.campbellcollaboration.org/review/technical-vocational-education-training-interventions/"
        : p.url,
    format: p.doi.startsWith("10.3386/")
      ? "Working paper"
      : p.doi === "10.4073/csr.2013.9"
        ? "Systematic review"
        : "Journal article",
  }),
);
sources.push(
  publication.parse({
    kind: "Publication",
    id: "hud-2016",
    source: "HUD",
    external: "Family Options Study 2016",
    title:
      "Family Options Study: 3-Year Impacts of Housing and Services Interventions for Homeless Families",
    authors:
      "Daniel Gubits; Marybeth Shinn; Michelle Wood; Stephen Bell; Samuel Dastrup; Claudia D. Solari; Scott R. Brown; Debi McInnis; Tom McCall; Utsav Kattel",
    year: 2016,
    venue: "US Department of Housing and Urban Development",
    format: "Report",
    topic: "Housing & urban policy",
    url: "https://www.huduser.gov/portal/sites/default/files/pdf/family-options-study-full-report.pdf",
    verification: checked,
    access: "Open",
    rights: "Citation and original summary only",
    metadata: "Reviewed 2026-12-27 · Executive summary",
  }),
);
const rows: Entry[] = [...sources];
function code(
  id: string,
  papers: string[],
  title: string,
  intervention: string,
  outcomes: string[],
  country: string,
  population: string,
  design: string,
  fields: Partial<Study> = {},
) {
  const s = study.parse({
    kind: "Study",
    id,
    title,
    publications: papers.map(
      (d) => sources.find((p) => p.id === d || p.doi.endsWith("/" + d))!.id,
    ),
    category: "Primary study",
    verification: checked,
    intervention,
    outcomes,
    country,
    population,
    design,
    ...fields,
  });
  rows.push(s);
  return (
    suffix: string,
    outcome: string,
    direction: Finding["direction"],
    description: string,
    fields: Partial<Finding> = {},
  ) => {
    rows.push(
      finding.parse({
        kind: "Finding",
        id: id + "-" + suffix,
        studyId: id,
        publicationId: s.publications[0],
        verification: checked,
        outcome,
        direction,
        description,
        locator: "Working paper abstract",
        ...fields,
      }),
    );
  };
}
const housing = code(
  "family",
  ["hud-2016"],
  "Family Options Study",
  "Housing subsidies",
  ["Housing stability", "Employment"],
  "United States",
  "Families in emergency shelters",
  "Randomized trial",
  {
    sample: 2282,
    sampleUnit: "families randomized across all arms",
    comparator: "Usual care",
    period: "Enrolment 2010–2012",
    location: "12 communities",
    implementation: "Priority access to a permanent subsidy",
    limitations:
      "Selected comparison in a four-arm trial. Results address families already in shelters.",
  },
);
housing(
  "stability",
  "Housing stability",
  "Beneficial",
  "Families offered priority access were more likely to live in their own place than those assigned usual care.",
  {
    estimate: 15,
    unit: "percentage points",
    measure: "Reported difference in proportions (rounded)",
    followup: "20 and 37 months after assignment",
    locator:
      "Executive summary p. xxvii, SUB versus UC, first paragraph (PDF p. 28)",
    limitations:
      "This does not identify the isolated effect of lowering rent burden or preventing eviction.",
  },
);
const chicago = code(
  "chicago",
  ["w14570"],
  "Chicago voucher lottery",
  "Housing subsidies",
  ["Labour supply", "Earnings"],
  "United States",
  "Working-age adults without disabilities",
  "Randomized lottery",
  {
    location: "Chicago",
    limitations: "Estimates concern voucher use among compliers.",
  },
);
chicago(
  "labor",
  "Labour supply",
  "Adverse",
  "Voucher use reduced quarterly labour force participation for the group analysed.",
  {
    estimate: -4,
    measure: "Participation rate difference",
    unit: "percentage points",
    limitations:
      "Labour force participation and employment are different indicators. Direction assumes higher participation is preferred.",
  },
);
chicago(
  "pay",
  "Earnings",
  "Adverse",
  "Quarterly earnings were lower with voucher use.",
  {
    estimate: -285,
    measure: "Quarterly earnings difference",
    unit: "US dollars per quarter",
    limitations:
      "Price basis not extracted. Do not compare amounts across years.",
  },
);
const mto = code(
  "mto",
  ["w21156", "aer.20150572"],
  "Moving to Opportunity · childhood exposure",
  "Housing subsidies",
  ["Earnings", "Education"],
  "United States",
  "Children in high-poverty housing projects",
  "Randomized trial",
  {
    implementation: "Voucher to move to a lower-poverty neighbourhood",
    limitations:
      "Results vary with age at relocation. The two publications describe one experiment.",
  },
);
mto(
  "earn",
  "Earnings",
  "Beneficial",
  "Children moving before age 13 earned more in early adulthood.",
  { subgroup: "Younger than 13 at move", followup: "Mid-twenties" },
);
mto(
  "college",
  "Education",
  "Beneficial",
  "The authors report higher college attendance among children who moved young.",
  { subgroup: "Younger than 13 at move" },
);
const youth = code(
  "colombia",
  ["w13931"],
  "Training offers for disadvantaged youth",
  "Vocational training",
  ["Employment", "Earnings"],
  "Colombia",
  "Disadvantaged youth",
  "Randomized trial",
  {
    period: "Programme introduced in 2005",
    comparator: "No offer",
    limitations:
      "Results here follow the 2008 working paper. Check later revisions before use.",
  },
);
youth(
  "jobs",
  "Employment",
  "Beneficial",
  "The working paper reports higher employment among trainees offered training.",
  {
    limitations:
      "This is not an estimate of sustained employment from an apprenticeship grant.",
  },
);
youth(
  "pay",
  "Earnings",
  "Beneficial",
  "Women who received an offer earned approximately 18% more than women without one.",
  {
    subgroup: "Women",
    estimate: 18,
    unit: "percent",
    measure: "Approximate relative earnings difference",
  },
);
const review = code(
  "tvet",
  ["csr.2013.9"],
  "Technical and vocational education for young people",
  "Vocational training",
  ["Employment"],
  "Multiple countries",
  "Young people in low- and middle-income countries",
  "Systematic review",
  {
    category: "Systematic review",
    limitations:
      "Review and primary evaluations may overlap. No constituent-study count added.",
  },
);
review(
  "jobs",
  "Employment",
  "Beneficial",
  "The review summary describes a small improvement in employment outcomes.",
  {
    locator: "Campbell plain-language summary, opening section",
    limitations:
      "Review-level conclusion only. No pooled estimate independently reproduced.",
  },
);
const procurement = code(
  "procurement",
  ["w20344"],
  "Digital procurement of public works",
  "E-procurement",
  ["Market access", "Costs", "Quality"],
  "India; Indonesia",
  "Public works contractors",
  "Observational comparison",
  {
    implementation: "Regional and time variation in adoption",
    limitations:
      "Associations can reflect other changes. Winning contracts differs from submitting bids.",
  },
);
procurement(
  "access",
  "Market access",
  "Beneficial",
  "More winning contractors came from outside the project region where e-procurement was used.",
  {
    locator:
      "Working paper PDF p. 2, abstract, bidding data (https://www.nber.org/system/files/working_papers/w20344/w20344.pdf)",
    limitations:
      "Broader geographic participation among winners is the preferred direction here. The mechanism is uncertain.",
  },
);
procurement(
  "prices",
  "Costs",
  "Inconclusive",
  "The authors did not detect a reduction in procurement prices. An effect cannot be ruled out.",
);
const cash = code(
  "kenya",
  ["w26600"],
  "Village cash transfers in Kenya",
  "Cash transfers",
  ["Consumption"],
  "Kenya",
  "Low-income rural households",
  "Randomized trial",
  {
    implementation: "One-time transfers to eligible households",
    context: "653 randomized villages",
    limitations:
      "Spillovers matter. See the author disclosure on the working paper page.",
  },
);
cash(
  "spend",
  "Consumption",
  "Beneficial",
  "Recipients increased consumption in the experiment.",
  {
    locator:
      "Working paper abstract and J-PAL, Impacts on transfer recipients, https://www.povertyactionlab.org/evaluation/unconditional-cash-transfers-increase-general-welfare-and-local-public-finance-kenya",
    limitations: "Selected household outcome only. Do not infer total welfare.",
  },
);
const tutor = code(
  "tutor",
  ["w11904"],
  "Remedial instruction in urban schools",
  "Remedial teaching",
  ["Education"],
  "India",
  "Primary school pupils",
  "Randomized trial",
  {
    location: "Mumbai and Vadodara study programme",
    comparator: "Comparison schools",
    implementation: "Basic literacy and numeracy support",
  },
);
for (const [i, n] of [0.14, 0.28].entries())
  tutor(
    "year" + (i + 1),
    "Education",
    "Beneficial",
    "The intervention increased mean test scores across pupils in treatment schools.",
    {
      followup: "Year " + (i + 1),
      estimate: n,
      unit: "standard deviations",
      measure: "Standardized test score difference",
      locator: "Working paper abstract, remedial programme",
    },
  );
code(
  "computer",
  ["w11904"],
  "Computer-assisted mathematics learning",
  "Computer learning",
  ["Education"],
  "India",
  "Fourth-grade pupils",
  "Randomized trial",
  {
    implementation: "Two hours of shared computer time per week",
    limitations:
      "Second experiment in the same paper. No finding extracted in this collection.",
  },
);
const trade = code(
  "egypt",
  ["w20690"],
  "Export opportunities for rug producers",
  "Export access",
  ["Firm profits", "Quality"],
  "Egypt",
  "Rug producers",
  "Randomized trial",
  {
    limitations: "Results concern rug producers with access to foreign orders.",
  },
);
trade(
  "profits",
  "Firm profits",
  "Beneficial",
  "Producers offered export access reported higher profits. The authors report a range across measures.",
  {
    locator: "Revised working paper abstract (July 2016)",
    limitations: "No single estimate selected from the reported range.",
  },
);
trade(
  "quality",
  "Quality",
  "Beneficial",
  "Producers in the export treatment made higher-quality rugs in the standardized task.",
  {
    locator: "Revised working paper abstract, identical domestic rug exercise",
  },
);
export const starter = records.parse(rows);
export const starterIndex = index(starter);
