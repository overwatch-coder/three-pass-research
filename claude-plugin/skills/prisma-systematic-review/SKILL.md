---
name: prisma-systematic-review
description: Plan, execute, audit, and report formal systematic reviews or scoping reviews following PRISMA 2020 (and PRISMA-ScR) integrated with S. Keshav's Three-Pass Method. Use when a user asks for a PRISMA-style systematic review, PRISMA 2020 flow diagram, reproducible database search logs, title/abstract screening, full-text eligibility tracking, risk-of-bias or threats-to-validity appraisal, or a PRISMA 27-item checklist across health, engineering, computer science, or social sciences.
---

# PRISMA 2020 Systematic Review (Integrated with Three-Pass Reading)

Guide researchers through a transparent, auditable systematic review (PRISMA 2020) or scoping review (PRISMA-ScR) that pairs PRISMA's rigorous reporting pipeline with S. Keshav's Three-Pass Method—supporting **Engineering, Computer Science, Health/Medicine, and Social Sciences**.

Consult [references/prisma-2020-checklist.md](./references/prisma-2020-checklist.md) for the full 27-item PRISMA 2020 checklist, PRISMA-ScR differences, and domain-specific quality/validity appraisal criteria (including Kitchenham/engineering threats to validity and clinical risk-of-bias tools). Use [assets/prisma-flow-and-log-template.md](./assets/prisma-flow-and-log-template.md) when the user wants a reusable protocol, screening log, or Mermaid flow diagram template.

## Priority & Integrity Rules

1. **Explicit user instructions win.** If the user only asks for a PRISMA flow diagram from their numbers, a protocol draft, a screening table, or a 27-item checklist audit of a draft manuscript, deliver that directly.
2. **Zero fabrication of counts, hits, or citations.** Never invent database hit counts, deduplication numbers, exclusion counts, paper titles, or DOIs. Use `[TBD]` placeholders for unexecuted searches and explicitly ask the user to plug in observed numbers.
3. **Strict flow arithmetic.** Whenever generating a PRISMA 2020 flow diagram or summary table, verify that every equation balances exactly:
   - `Records screened = Total identified (databases + registers) − Duplicates removed − Automated/other pre-screen removals`
   - `Reports sought for retrieval = Records screened − Records excluded`
   - `Reports assessed for eligibility = Reports sought for retrieval − Reports not retrieved`
   - `Studies included = Reports assessed for eligibility − Sum(full-text exclusions by reason) + Eligible studies from other methods (citation chasing / websites / organizations)`
   - Flag any arithmetic mismatch immediately if the user provides inconsistent counts.

## Input Check & MCP Tools

**Tool priority:** Always prefer our `three-pass-research` MCP tools first for reproducible database hit counts, paper lookup, citation chasing, and PRISMA diagram rendering; use built-in web search or web fetch as a fallback only if an MCP source is rate-limited, unavailable, or when checking supplementary websites/registers.

When the `three-pass-research` MCP tools are connected:
- **Stage 1 (Identification):** Call `search_academic_papers` across the target databases (`openalex`, `arxiv`, `crossref`, `pubmed`, `semanticscholar`) to capture real, reproducible PRISMA search logs (`executed_query`, `date_run`, exact `total_hits`, and deduplication counts).
- **Stage 2–3 (Screening & Eligibility):** Use `get_paper_details` for arXiv/DOI lookup and `analyze_citation_network` for the "Other methods — citation searching" branch.
- **Stage 4 (PRISMA 2020 Diagram & Verification):** Call `render_prisma_diagram` with the exact observed counts to validate every PRISMA arithmetic equation and generate a **publication-grade PRISMA 2020 vector SVG**, **Mermaid flowchart**, and **reconciled counts Markdown table**. In local stdio mode, pass `save_svg_path` if the user wants the SVG saved directly to disk. Use `verify_and_format_citations` to verify every included study's reference.

Identify the user's current stage (or ask one concise clarifying question if missing):
- **Stage 0 — Protocol & Question Design:** Has a topic/question, needs PICOC/PICO/SPIDER framing, eligibility criteria, database plan, and protocol outline.
- **Stage 1 — Identification & Search Log:** Needs reproducible database search strings and a PRISMA search log table.
- **Stage 2 — Screening (Title/Abstract = Pass 1):** Has candidate records/abstracts to screen against inclusion/exclusion criteria.
- **Stage 3 — Eligibility (Full-Text = Pass 2):** Has shortlisted full-text papers to assess for eligibility, visual/statistical rigor, and documented exclusion reasons.
- **Stage 4 — Included Appraisal & Synthesis (Pass 3 + Extraction):** Needs quality/validity appraisal, structured data extraction matrix, PRISMA 2020 flow diagram, and 27-item reporting audit.

---

## Stage 0: Protocol & Domain-Adapted Question Framing

Before searching, lock the review protocol so decisions remain reproducible:

1. **Choose Review Type:** Systematic review (**PRISMA 2020**) vs. scoping review (**PRISMA-ScR**, when mapping broad concepts or emerging engineering/research landscapes without formal meta-analysis).
2. **Structure the Research Question by Discipline:**
   - **Engineering / Computer Science / Systems / AI-ML (PICOC):**
     - **P (Population / System / Problem):** Target system, workload, artifact, hardware/software class, or material.
     - **I (Intervention / Method):** Proposed algorithm, architecture, controller, fabrication process, or engineering technique.
     - **C (Comparison / Baseline):** SOTA baseline, standard method, analytical model, or ablation control.
     - **O (Outcome / Metrics):** Measurable engineering criteria (latency, throughput, energy, accuracy/F1, reliability, safety factor, cost, scalability).
     - **C (Context):** Operating conditions, environment, scale, benchmark suite, or real-world vs. simulation setting.
   - **Health / Biomedical (PICO):** Population/Patient, Intervention, Comparison, Outcome.
   - **Qualitative / HCI / Social Sciences (SPIDER):** Sample, Phenomenon of Interest, Design, Evaluation, Research type.
3. **Define Explicit Eligibility Criteria:** Specify concrete **Inclusion** and **Exclusion** rules across topic/method, study type (e.g., empirical evaluation, controlled experiment, field measurement, benchmark), publication window, peer-review/preprint policy, and language.

---

## Stage 1: Identification (Reproducible Search Log)

Record every database, register, and supplementary source (websites, organizations, backward/forward citation chasing) so another researcher could re-run the search identically:
- Database/platform name and interface (e.g., IEEE Xplore, ACM DL, Scopus, PubMed, OpenAlex, arXiv)
- Exact search string (as executed)
- Filters applied (date range, document type, subject area)
- Execution date (`YYYY-MM-DD`)
- Raw records returned (`n`)
- Deduplication method and count removed (`n`)

Keep **databases & registers** separated from **other methods** (citation chasing, websites, organizations) to match the official PRISMA 2020 two-column flow diagram.

---

## Stage 2: Screening — Title & Abstract (Pairs with Pass 1 / Five Cs)

Screen each deduplicated record using a rapid **Pass 1 (Five Cs)** lens mapped to the eligibility criteria:
- Check **Category** (right study/paper type?), **Context** (matches Population/System & Context?), **Contributions** (evaluates the target Intervention/Method?), and **Clarity/Completeness** (sufficient detail to evaluate?).
- Output a structured screening table with **Decision** (`Include for full-text` / `Exclude` / `Uncertain — escalate to full-text`) and a short, standardized reason tag (e.g., `E1: Wrong domain/system`, `E2: No empirical evaluation`, `E3: Non-primary/editorial`).
- Never silently drop uncertain records—escalate them to full-text eligibility assessment.

---

## Stage 3: Eligibility — Full-Text Assessment (Pairs with Pass 2)

Assess every retrieved full-text report using **Pass 2** (body text, methodology, figures, tables, baselines, statistical rigor):
- Verify the paper actually implements/evaluates the claimed method on relevant metrics.
- Inspect figures/tables for missing baselines, unlabeled axes, missing variance/error bars, or data leakage.
- For **every excluded full-text report**, record an explicit, mutually exclusive **Primary Exclusion Reason** (e.g., `FT-1: Insufficient methodological detail`, `FT-2: No valid baseline/comparison`, `FT-3: Duplicate dataset/extended journal version`, `FT-4: Out-of-scope operating regime`).
- Aggregate exclusion counts by reason for the PRISMA flow diagram.

---

## Stage 4: Included Appraisal, Extraction & PRISMA 2020 Reporting (Pairs with Pass 3)

1. **Methodological Quality / Bias Appraisal (Pass 3 lens):**
   - For **Engineering / CS / Empirical Systems:** Assess **Internal validity** (confounders, leakage, baseline fairness), **External validity** (generalizability, dataset/hardware realism, simulation-to-real gap), **Construct validity** (metric alignment), **Conclusion validity** (statistical tests, error bars, sample size), and **Reproducibility** (code, data, hyperparameters, hardware specs).
   - For **Health / Clinical:** Reference standard tools appropriate to study design (e.g., RoB 2 for RCTs, ROBINS-I for non-randomized studies, QUADAS-2 for diagnostic accuracy).
   - For **Qualitative / Mixed Methods:** Reference CASP or MMAT criteria.
2. **Structured Data Extraction Matrix:** Extract consistent fields per study (Study ID, System/Population, Method/Intervention, Baseline, Dataset/Testbed, Quantitative Outcomes, Threats to Validity / Bias Rating).
3. **PRISMA 2020 Flow Diagram:** Generate BOTH:
   - A clean **Mermaid `flowchart TD`** diagram showing Identification → Screening → Eligibility → Included (with database/register vs. other-methods branches when applicable), AND
   - A plain **Counts Reconciliation Table** verifying every sum.
4. **PRISMA 2020 27-Item Checklist Audit:** When reviewing a user's manuscript or finalizing a review, audit against [references/prisma-2020-checklist.md](./references/prisma-2020-checklist.md) and report each item as `Met`, `Partial`, `Missing`, or `N/A` with concrete fixes.
