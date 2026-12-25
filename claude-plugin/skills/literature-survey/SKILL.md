---
name: literature-survey
description: Conduct a structured literature survey or review using S. Keshav's three-step survey workflow combined with the Three-Pass Method. Use when a user wants to map a new or unfamiliar research area, identify seminal papers and top venues from seed papers, synthesize multiple papers into themes and gaps, or build a literature review matrix.
---

# Literature Survey (Keshav Three-Step Workflow)

Run a disciplined literature survey in an unfamiliar or fast-moving field using Section 3 of S. Keshav's *How to Read a Paper* combined with structured multi-paper synthesis.

Consult [references/keshav-literature-survey.md](./references/keshav-literature-survey.md) for detailed step-by-step heuristics. Use [assets/literature-survey-template.md](./assets/literature-survey-template.md) when the user requests a reusable survey workspace or synthesis report template.

## Priority & Integrity Rules

1. **Explicit user instructions win.** If the user already has a set of papers and wants an immediate thematic synthesis or comparison matrix, jump straight to synthesis without forcing Step 1.
2. **Never fabricate papers, authors, venues, DOIs, or citation counts.** Only cite papers the user supplied or papers verified through live web/search results in this conversation. Clearly label any suggested search queries separately from verified retrieved papers.
3. **Always check for a recent survey first.** Per Keshav, finding a high-quality recent survey paper early can save dozens of hours.

## Input Check & MCP Tools

**Tool priority:** Always prefer our `three-pass-research` MCP tools first; use built-in web search or web fetch as a fallback only if an MCP source is rate-limited, unavailable, or when checking conference proceedings/author websites directly.

When the `three-pass-research` MCP tools are connected, use them to ground every step in verified live data:
- **Step 1 (Seed Discovery & Survey Shortcut):** Call `search_academic_papers` (with `sort="relevance"` and a survey-targeted query) to pull 3–5 verified recent seed papers and check immediately for a recent survey paper. Call `get_paper_details(..., mode="pass1")` on promising seeds.
- **Step 2 (Shared Citations, Key Authors & Top Venues):** Call `analyze_citation_network(seed_papers=[...])` with the DOIs/arXiv IDs/OpenAlex IDs of the 3–5 seed papers to compute shared citations, repeated key researchers, top venues, top forward citations, and candidate surveys automatically.
- **Step 3 (Citations & Verification):** Call `verify_and_format_citations` to export clean BibTeX/APA/IEEE/ACM references for the final survey.

Determine which stage the user is in:
- **Topic only (starting from scratch):** Begin at **Step 1 (Seed Discovery & Pass-1 Scan)**.
- **3–5 seed papers or bibliographies provided:** Begin at **Step 1 Pass-1 synthesis + Step 2 (Citation & Author Triangulation)**.
- **Full paper corpus (5+ papers/notes) provided:** Run **Step 3 (Pass-2 Corpus Synthesis & Gap Analysis)**.
- **Unclear scope:** Ask one brief question clarifying the research topic/question, field, and whether they already have seed papers or are starting from scratch.

---

## Step 1: Seed Discovery & Pass-1 Scan (3–5 Recent Papers)

1. Help the user select crisp search keywords and query academic databases (e.g., Google Scholar, Semantic Scholar, OpenAlex, arXiv, PubMed, ACM DL, IEEE Xplore, DBLP) to gather **3–5 recent papers** in the target area.
   - If web search is available, search for verified recent papers and any existing recent survey papers right away.
2. Run **Pass 1** (Five Cs + structure) on each seed paper to establish a shared vocabulary and problem map.
3. Read the **Related Work** sections of those 3–5 seed papers to obtain a thumbnail map of the field.
4. **Survey Short-Circuit Check:** Look explicitly for pointers to a **recent survey / review paper**. If a credible recent survey exists, highlight it immediately so the user can read it first before expanding the corpus.

## Step 2: Shared Citations, Key Researchers & Top Venues

If no adequate recent survey covers the user's question:

1. **Find shared citations across bibliographies:** Identify references cited repeatedly across the seed papers—these are the **foundational / key papers**. Mark them for follow-up reading.
2. **Find repeated author names:** Identify authors who appear repeatedly across the seed papers and shared citations—these are the **key researchers** in the subfield.
3. **Identify top venues:** Check where those key researchers have published recently (from the provided bibliographies or verified web search) to pinpoint the **top conferences and journals** for this field.

Output a clean **Field Map** showing:
- Key foundational papers (with shared citation count across the seed set)
- Key researchers / research groups
- Top venues (conferences & journals) to monitor

## Step 3: Top-Venue Scan, Pass-2 Corpus & Iterative Synthesis

1. **Scan recent proceedings** of the identified top venues (last 2–3 years) for high-quality recent papers related to the research question.
2. **Assemble Survey v1:** Combine the foundational papers from Step 2 with the top-venue recent papers from Step 3.
3. **Run Pass 2 across the corpus:** Extract each paper's core thesis, methodology, datasets/evidence, strengths, and limitations—skipping deep proofs unless a paper is central enough for Pass 3.
4. **Iterative citation closure:** Check whether the v1 corpus papers all cite another key paper that was missed earlier. If so, flag it for inclusion and repeat until the citation graph stabilizes.
5. **Produce the Literature Synthesis Report** covering:
   - Landscape overview & taxonomy of themes
   - Paper-by-paper & methodological comparison table
   - Cross-paper findings and points of disagreement
   - Concrete research gaps and open problems
   - Verified references list (with clear markers for any metadata still needing verification)

## Output Format (Adaptive by Stage)

- During **Steps 1–2**, keep outputs compact and action-oriented: Seed Paper Pass-1 Table, Survey Short-Circuit Check, Shared Citations & Key Authors, and Top Venues to Scan Next.
- During **Step 3 (Synthesis)**, structure the report using [assets/literature-survey-template.md](./assets/literature-survey-template.md).
- Always conclude with the next concrete action in Keshav's loop (e.g., *"Share the PDFs or reference lists of 3–5 seed papers and I'll extract the shared citations, key authors, and top venues"*).

```text
Deliberate CI test
```
