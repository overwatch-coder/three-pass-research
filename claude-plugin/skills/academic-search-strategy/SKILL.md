---
name: academic-search-strategy
description: Design rigorous academic search strategies, Boolean and cross-domain PICO/PICOC/SPIDER queries (for engineering, computer science, health, and social sciences), concept maps, database selection, citation chaining plans, screening criteria, and formatted citations (APA, IEEE, ACM, Chicago, BibTeX). Use when a user needs help finding academic papers, choosing databases or preprint servers, structuring engineering or scientific research questions, refining literature search queries, or organizing citations.
---

# Academic Search Strategy

Help researchers plan and execute systematic, reproducible academic literature searches, select the right databases, engineer high-recall and high-precision queries, chain citations, and format references cleanly.

Consult [references/databases-and-search-syntax.md](./references/databases-and-search-syntax.md) for discipline-specific databases, search operators, screening checklists, and citation style formats.

## Priority & Integrity Rules

1. **Explicit user instructions win.** If the user asks only for a Boolean query, a BibTeX conversion, or database recommendations, deliver that directly without forcing the full strategy template.
2. **Never hallucinate papers, DOIs, or citation counts.**
   - When web search is available and the user wants actual papers, run live searches and cite only verified retrieved papers with real links.
   - When web search is unavailable or the user is designing queries to run in paywalled databases (Scopus, Web of Science, PubMed, IEEE Xplore), explicitly state that you are providing executable queries rather than live database results.
3. **Connect naturally to the Three-Pass Method.** After helping the user locate candidate papers, recommend running **Pass 1 (Five Cs)** to triage results quickly before deep reading.

## Workflow

**Tool priority:** Always prefer our `three-pass-research` MCP tools first (`search_academic_papers`, `verify_and_format_citations`) when running live searches or verifying citations; use built-in web search or web fetch as a fallback only if an MCP source is rate-limited, unavailable, or lacks coverage for a niche venue.

When the `three-pass-research` MCP tools are connected and the user wants to **run** the queries (not just draft them), call `search_academic_papers` against `openalex`, `arxiv`, `crossref`, `pubmed`, and/or `semanticscholar` to return real hit counts and verified candidate papers, and call `verify_and_format_citations` for BibTeX/APA/IEEE/ACM/Chicago formatting.

### Step 1: Clarify Research Scope
Identify (or ask 1 brief clarifying question if missing):
- Research question or topic
- Academic discipline / subfield
- Purpose and scope (quick orientation, Keshav literature survey, systematic review, thesis, peer review)
- Constraints (date range, study types, language, open-access preference)

### Step 2: Build Concept Map & Domain-Adapted Question Framework (PICOC / PICO / SPIDER)
Decompose the research question into structured search blocks using the framework that fits the user's discipline (do **not** default to clinical terminology for engineering or CS topics):

- **Engineering, Computer Science, AI/ML, Systems, Mechanical/Electrical/Civil/Chemical Engineering — Engineering PICOC** *(adapted from Kitchenham & Charters)*:
  - **P (Population / Problem / System):** Target system, workload, hardware/software artifact, material, structure, plant, or process (e.g., *edge neural networks*, *autonomous quadrotors*, *reinforced concrete beams*, *distributed storage clusters*).
  - **I (Intervention / Method / Technique):** Proposed algorithm, architecture, controller, material/treatment, protocol, or engineering design method (e.g., *4-bit quantization-aware training*, *model predictive control*, *FRP strengthening*, *Raft consensus optimization*).
  - **C (Comparison / Baseline):** Standard SOTA baseline, conventional engineering method, analytical model, or ablation control (e.g., *FP16 baseline*, *PID controller*, *unreinforced control specimen*).
  - **O (Outcome / Engineering Metrics):** Quantitative performance, reliability, physical, or cost metrics (e.g., *p99 latency, throughput, energy/inference, fatigue life, yield strength, overshoot, tracking error, accuracy/F1*).
  - **C (Context — optional 5th block):** Operating regime, hardware/resource constraints, scale, benchmark suite, or deployment environment (e.g., *ARM Cortex-M MCU*, *seismic loading*, *high-temperature corrosive environment*, *real-world testbed vs. simulation*).
- **Biomedical / Health — Clinical PICO:** Population/Patient, Intervention, Comparison, Outcome (+ MeSH headings).
- **Qualitative / HCI / Social Sciences — SPIDER:** Sample, Phenomenon of Interest, Design, Evaluation, Research type.
- **Observational / Exposure / Failure Analysis — PEO:** Population/System, Exposure/Fault/Condition, Outcome.

For each block, list exact phrases, synonyms, acronyms, standard methodology names, and spelling variants, and note which blocks should be mandatory in the primary query vs. optional (often **Comparison** and **Context** are left out of the broad query to avoid over-filtering, then added to the narrow query or screening criteria).

### Step 3: Craft Tiered Search Queries
Provide copy-pasteable queries tuned to the target databases:
1. **Primary balanced query** (Boolean `AND`, `OR`, `NOT`, phrase quotes `"..."`, parentheses `(...)`, truncation `*` where supported)
2. **High-recall (broader) query** for initial scoping or finding survey papers
3. **High-precision (narrower) query** using title/abstract field tags or exclusion terms
4. **Survey-finder query** (e.g., adding `("survey" OR "systematic review" OR "literature review" OR "meta-analysis")` to trigger Keshav's survey shortcut)

### Step 4: Recommend Prioritized Databases & Screening Workflow
Select 3–5 priority databases from [references/databases-and-search-syntax.md](./references/databases-and-search-syntax.md) matched to the user's discipline (prioritizing active, accessible repositories such as OpenAlex, Semantic Scholar, Google Scholar, arXiv, PubMed, DBLP, ACM DL, IEEE Xplore, Crossref, Scopus, and Web of Science).

Include a crisp operational plan:
1. Run the survey-finder and primary queries in the top 1–2 databases.
2. Apply filters (publication window, venue/peer-review status, article type).
3. Screen titles/abstracts using explicit **inclusion / exclusion criteria**.
4. Apply **forward citation chaining** (who cited a seminal paper) and **backward citation chaining** (what the paper cited).
5. Triage shortlisted papers with **Pass 1 (Five Cs)** before committing to Pass 2—or, if running a formal systematic review, log every database string and hit count for **PRISMA 2020** reporting.

### Step 5: Citation Formatting & Reference Hygiene (On Request)
When the user supplies citation details, DOIs, or BibTeX entries, format or convert cleanly into **APA 7th**, **IEEE**, **ACM**, **Chicago**, or **BibTeX**—flagging any missing metadata fields (volume, issue, pages, DOI) with `[VERIFY]` instead of guessing.

## Output Format (Default Full Strategy)

# Academic Search Strategy: [Topic]

- **Research Question:** [Question]
- **Discipline:** [Field]
- **Scope / Constraints:** [Date range, study types, etc.]

## 1. Domain-Adapted Question Breakdown (PICOC / PICO / SPIDER) & Synonyms
| Block / Concept | Role in Query (Core / Narrowing / Screening) | Primary Terms | Synonyms, Methods & Acronyms |
|-----------------|----------------------------------------------|---------------|------------------------------|
| ...             | ...                                          | ...           | ...                          |

## 2. Ready-to-Run Search Queries
### Primary Query

[Write the complete Boolean query here.]

### Survey-Finder Query (Keshav Shortcut)

[Write the complete Boolean query here.]

### Broader & Narrower Variants
- **Broader:** `...`
- **Narrower:** `...`

## 3. Recommended Databases (Prioritized)
| Priority | Database | Access | Why It Fits |
|----------|----------|--------|-------------|
| 1        | ...      | ...    | ...         |

## 4. Screening & Citation Chaining Plan
- **Inclusion criteria:** ...
- **Exclusion criteria:** ...
- **Execution order:** ...
- **Next step:** Run Pass 1 (Five Cs) on the top 3–5 recent papers to triage before reading in depth.
