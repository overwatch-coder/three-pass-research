# Reference: PRISMA 2020 Checklist & Engineering/Cross-Domain Appraisal

Based on Page et al., *"The PRISMA 2020 statement: an updated guideline for reporting systematic reviews,"* BMJ 2021;372:n71, adapted with engineering/CS systematic review practices (e.g., Kitchenham & Charters) so the framework applies rigorously across **Engineering, Computer Science, Health, and Social Sciences**.

---

## PRISMA 2020 27-Item Reporting Checklist

| Section | # | Item | What to Report / Verify |
|---------|---|------|-------------------------|
| **Title** | 1 | Title | Identify the report explicitly as a systematic review (or scoping review for PRISMA-ScR). |
| **Abstract** | 2 | Abstract | Structured summary covering background, objectives, eligibility criteria, sources, risk-of-bias/validity appraisal, synthesis methods, included studies, main findings, limitations, funding, and registration. |
| **Introduction** | 3 | Rationale | Explain why the review is needed in the context of existing knowledge/surveys. |
| | 4 | Objectives | State explicit research questions using PICOC (engineering/CS), PICO (health), or SPIDER (qualitative). |
| **Methods** | 5 | Eligibility criteria | Specify inclusion and exclusion criteria and how studies are grouped for synthesis. |
| | 6 | Information sources | List every database, register, website, organization, and citation-chaining source with exact last search dates. |
| | 7 | Search strategy | Present full reproducible search strings for all databases/sources, including all filters and limits. |
| | 8 | Selection process | Explain screening steps (title/abstract → full text), number of reviewers/passes, tie-breaking, and any automation tools used. |
| | 9 | Data collection process | Describe how data were extracted from reports and verified (independent extraction, contacting authors, handling missing fields). |
| | 10 | Data items | List all outcomes/metrics (10a) and all other extracted variables such as system specs, datasets, baselines, funding (10b). |
| | 11 | Study risk-of-bias / validity assessment | Specify the appraisal method/tool used to evaluate bias or methodological validity in included studies. |
| | 12 | Effect measures / performance metrics | Specify quantitative metrics used for comparison (e.g., risk ratio, mean difference, speedup, latency reduction, F1 delta, energy/op). |
| | 13 | Synthesis methods | Describe grouping, data preparation/normalization, tabulation/visualization, statistical meta-analysis or structured narrative synthesis, heterogeneity exploration, and sensitivity analyses. |
| | 14 | Reporting bias assessment | Describe how publication bias or missing-result bias (e.g., unpublished negative benchmarks) was assessed. |
| | 15 | Certainty / confidence assessment | Describe how overall confidence in the body of evidence was graded (e.g., GRADE in health; consistency/replication strength in engineering). |
| **Results** | 16 | Study selection | Present the PRISMA 2020 flow diagram (16a) with exact counts and cite studies that appeared eligible but were excluded at full text with reasons (16b). |
| | 17 | Study characteristics | Cite each included study and summarize its key characteristics in a structured table. |
| | 18 | Risk of bias / validity in studies | Present appraisal ratings for every included study. |
| | 19 | Results of individual studies | Report per-study summary metrics/estimates and uncertainty (CIs, standard deviations, error bars). |
| | 20 | Results of syntheses | Summarize study characteristics/bias per synthesis (20a), quantitative/thematic synthesis results (20b), sources of heterogeneity (20c), and sensitivity/ablation robustness (20d). |
| | 21 | Reporting biases | Report findings on missing-result or publication bias. |
| | 22 | Certainty of evidence | Present confidence/certainty assessments for each major outcome or research question. |
| **Discussion** | 23 | Discussion | Interpret findings in context (23a), discuss evidence limitations (23b), review-process limitations (23c), and implications for practice, engineering design, policy, or future research (23d). |
| **Other** | 24 | Registration and protocol | Provide registration name/ID (e.g., PROSPERO, OSF) or state not registered (24a), where the protocol can be accessed (24b), and any protocol amendments (24c). |
| | 25 | Support | Describe financial/non-financial support and sponsor role. |
| | 26 | Competing interests | Declare author conflicts of interest. |
| | 27 | Availability of data, code & materials | State which extraction tables, search logs, analysis scripts, and artifacts are publicly available and where. |

---

## PRISMA-ScR (Scoping Reviews) Quick Note

Use **PRISMA-ScR** (Tricco et al., 2018) instead of full PRISMA 2020 when the goal is mapping an emerging or heterogeneous field (very common in AI, systems, and engineering):
- Formal quantitative meta-analysis and certainty grading (Items 12, 14, 15, 21, 22) are typically **not required**.
- Critical appraisal / validity assessment (Items 11, 18) is **optional** (mark clearly if performed or omitted).
- Transparent search logs, eligibility criteria, screening flow diagram, and structured charting/taxonomy remain **mandatory**.

---

## Domain-Specific Quality & Validity Appraisal Frameworks

### Engineering, Computer Science & Empirical Systems (Pass-3 Threats-to-Validity Rubric)
Evaluate each included study across five dimensions (`Low risk / Strong`, `Moderate / Partial`, `High risk / Weak`):
1. **Internal Validity:** Are baselines fair and equally tuned? Are confounders, hardware/compiler mismatches, or train/test data leakage controlled?
2. **External Validity:** Do benchmarks, workloads, materials, or testbeds generalize beyond toy/synthetic conditions (e.g., sim-to-real gap, scale limits)?
3. **Construct Validity:** Do the reported metrics genuinely measure the claimed property (e.g., tail latency vs. mean latency, wall-clock time vs. FLOPs, real failure modes vs. proxy loss)?
4. **Conclusion Validity:** Are repeated trials, confidence intervals, error bars, or statistical tests reported? Is sample size adequate?
5. **Reproducibility & Transparency:** Are code, datasets, CAD/hardware specs, hyperparameters, and environment versions documented or released?

### Health & Biomedical Sciences
- **RCTs:** Cochrane **RoB 2**
- **Non-randomized intervention studies:** **ROBINS-I**
- **Observational cohort / case-control:** **Newcastle–Ottawa Scale (NOS)** or **JBI Checklists**
- **Diagnostic accuracy:** **QUADAS-2**

### Qualitative, HCI & Social Sciences
- **Qualitative studies:** **CASP Qualitative Checklist** or **JBI Critical Appraisal**
- **Mixed-methods studies:** **MMAT (Mixed Methods Appraisal Tool)**
