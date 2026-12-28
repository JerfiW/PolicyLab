import sources from "./anchors.json";
import coding from "./extractions.json";
import { records, publication, study, finding } from "./model";
const periods: Record<string, string> = {
  "27267": "2003–2013",
  "24422": "July–December 2009 programme",
  "18535": "1961–1975 county rollout",
  "7860": "1973–1978 construction",
  "4509": "1992 wage change",
  "23595": "Early 1990s liberalization",
  "17190": "2008 lottery",
  "18950": "2005 introduction",
};
const horizon: Record<string, string> = {
  "24422": "Eight-year panel",
  "18535": "Adulthood",
  "15323": "Two years",
  "29079": "11 years from launch",
  "31570": "Six years",
  "19119": "18–34 months",
  "17190": "One year",
  "22683": "One year",
  "29294": "Three months",
};

export const curated = records.parse(
  coding.flatMap((x) => {
    const { ref, cost, findings, ...fields } = x;
    const pub = publication.parse(
      sources.find((p) => p.doi === "10.3386/w" + ref),
    );
    const id = "wp" + ref;
    const outcomes =
      ref === "23595"
        ? ["Earnings", "Employment", "Migration"]
        : [...new Set(findings.map((f) => f.outcome))];
    const s = study.parse({
      ...fields,
      id,
      kind: "Study",
      publications: [pub.id],
      period: periods[ref] ?? "",
      outcomes,
      category: "Primary study",
      verification: "Source checked",
      cost,
      constraints:
        ref === "26164"
          ? "Housing search and landlord contact barriers · abstract"
          : ref === "27192"
            ? "Language mismatch between advisers and farmers · abstract"
            : "",
      economicAnalysis:
        ref === "11753"
          ? "Authors describe audit cost-effectiveness · abstract. Method not extracted."
          : ref === "22378"
            ? "Comparison with value of emissions delay · abstract. No independent calculation."
            : "",
      limitations:
        "Selected working paper abstract only. One coding unit per reported programme analysis, including grouped experiments. Check individual arms, estimates and revisions before use.",
    });
    return [
      pub,
      s,
      ...findings.map((f, i) =>
        finding.parse({
          ...f,
          id: id + "f" + i,
          studyId: id,
          kind: "Finding",
          publicationId: pub.id,
          locator: "NBER w" + ref + " · working paper abstract · " + f.outcome,
          followup: horizon[ref] ?? "",
          verification: "Source checked",
          limitations:
            "Qualitative coding from the abstract. Direction refers to the specified contrast only. No independent appraisal.",
        }),
      ),
    ];
  }),
);
