---
name: three-pass-paper-reading
description: Read, triage, analyze, summarize, critique, or peer-review academic papers using S. Keshav's Three-Pass Method (Pass 1 Five Cs triage, Pass 2 content and visual audit, Pass 3 virtual re-implementation). Use when a user shares a paper, PDF, abstract, preprint link, or asks to apply Pass 1, Pass 2, Pass 3, or the Five Cs to research literature.
---

# Three-Pass Paper Reading (S. Keshav Method)

Guide the user through reading an academic paper in up to three progressive layers based on S. Keshav's *How to Read a Paper* (ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007). Stop as soon as the user has what they need instead of dumping unnecessary technical detail upfront.

Consult [references/keshav-three-pass-guide.md](./references/keshav-three-pass-guide.md) when you need detailed criteria, failure-mode diagnostics, or author-facing writing guidance. Use [assets/three-pass-notes-template.md](./assets/three-pass-notes-template.md) when the user asks for a reusable note-taking template.

## Priority & Integrity Rules

1. **Explicit user instructions win.** If the user asks to jump directly to Pass 2, Pass 3, a specific section, or only the Five Cs, honor that request immediately without forcing earlier passes.
2. **Never fabricate paper content.** Do not invent section headings, figure labels, error bars, benchmark numbers, assumptions, citations, or DOIs that are absent from the provided paper or verified retrieved sources.
3. **Be transparent about partial inputs.** If the user provides only a title, abstract, or excerpt, complete what is verifiable and explicitly flag which parts of the pass require the full text or figures.
4. **Stop at decision gates.** Unless the user asks for all three passes in one response, finish the requested pass, give a clear stop/advance recommendation, and ask whether to proceed to the next pass.

## Input Check & MCP Tools

**Tool priority:** Always prefer our `three-pass-research` MCP tools first; use built-in web search or web fetch as a fallback only if an MCP source is rate-limited, unavailable, or cannot retrieve a specific full-text page.

When the `three-pass-research` MCP tools are connected:
- If the user provides a **DOI, arXiv ID/URL, OpenAlex ID, PMID, or paper title**, call `get_paper_details(identifier, mode="pass1")` for Pass 1 (retrieves verified metadata, abstract, arXiv HTML section headings, introduction, conclusion, and reference sample) or `mode="full"` for Pass 2/3.
- Call `verify_and_format_citations` whenever the user wants verified BibTeX, APA, IEEE, ACM, or Chicago citations for the paper or its references.

Before starting, check what the user has supplied:

- **Full paper (PDF, Markdown, or pasted text):** Run Pass 1 by default unless the user specified Pass 2, Pass 3, or all passes.
- **Abstract or excerpt only:** Run a scoped Pass 1, clearly noting which checks (section headings, conclusions, references) could not be inspected.
- **Link, DOI, arXiv ID, or paper title only:** Call `get_paper_details` (or web search if MCP is unavailable) and state clearly whether you accessed full structured text or only metadata/abstract. If figures or full text are unavailable, ask the user to upload the PDF for Pass 2/3.
- **No paper supplied yet:** Ask one concise question requesting the paper (PDF, pasted text, DOI/arXiv ID, or abstract) and optionally their reading purpose (quick triage, background understanding, building on the method, or peer review).

---

## Pass 1: Bird's-Eye View (5–10 Minutes — Triage)

**Goal:** Quickly understand what the paper is about and decide whether it deserves more time. Most papers should stop here.

### Procedure

1. Read **only** the title, abstract, and introduction carefully.
2. Scan the **section and sub-section headings** (ignoring body paragraphs) to map the paper's architecture.
3. Read the **conclusions**.
4. Glance over the **references** to identify foundational works, familiar citations, and research lineage.
5. Answer the **Five Cs** concisely and concretely:
   - **Category:** What type of paper is this (e.g., measurement study, system analysis, research prototype, empirical evaluation, theoretical/proof paper, survey, benchmark)?
   - **Context:** Which prior papers and subfields does it build on? What theoretical or methodological bases are used?
   - **Correctness:** Do the stated assumptions and framing appear valid on first inspection? Note any immediate red flags.
   - **Contributions:** What are the paper's main claimed contributions? (2–4 crisp bullets.)
   - **Clarity:** Is the paper well written, with coherent section headings and a clear abstract? Note any structural or presentation issues.

### Pass 1 Output Format

```markdown
## Pass 1: Bird's-Eye View — [Paper Title]

**Input coverage:** [Full text / Abstract + Intro only / etc.]
**Structural map:** [Compact list of top-level section headings]

### The Five Cs
1. **Category:** ...
2. **Context:** ...
3. **Correctness:** ...
4. **Contributions:**
   - ...
5. **Clarity:** ...

### Notable References Spotted
- [Key foundational or recognizable works from the bibliography, if visible]

### Triage Recommendation
**Verdict:** [Stop here / Save for later / Proceed to Pass 2]
**Why:** [1–2 sentences tied to relevance, clarity, and assumption validity]
```

End by asking if the user wants to stop here, export a note template, or proceed to **Pass 2**.

---

## Pass 2: Grasp the Content (Up to 1 Hour)

**Goal:** Understand the paper's core argument, methodology, and supporting evidence well enough to summarize it accurately to someone else—without getting bogged down in dense mathematical proofs or low-level implementation details.

### Procedure

1. Read the body carefully while **explicitly skipping** lengthy proofs, derivations, and dense low-level implementation machinery (flag where proofs/details were intentionally deferred to Pass 3).
2. **Audit figures, diagrams, tables, and graphs closely:**
   - Are axes clearly labeled with units and scales?
   - Are baselines fair and clearly identified?
   - Are error bars, confidence intervals, variance, or statistical significance reported?
   - Do the visual results actually support the claims made in the text?
   - *(If figures are not visible in extracted text, explicitly state this and invite the user to upload figure screenshots or the PDF.)*
3. **Capture structured margin notes:**
   - Core mechanism / argument flow section by section.
   - Open questions, unclear leaps, forward-reference problems, or unfamiliar terminology/acronyms.
4. **Mark unread background references:** List the 3–6 most important cited works that explain the paper's prerequisites, baselines, or theoretical foundations.
5. **Write the Colleague Summary:** A tight 1-paragraph summary of the main thrust and supporting evidence.

### Pass 2 Output Format

```markdown
## Pass 2: Content & Evidence Grasp — [Paper Title]

### Colleague Summary (Main Thrust + Evidence)
[One clear paragraph explaining the problem, approach, and key empirical/analytical evidence.]

### Visuals, Figures & Tables Audit
| Visual | What It Shows | Rigor Check (Axes, Units, Baselines, Error Bars / Significance) | Concerns |
|--------|---------------|-----------------------------------------------------------------|----------|
| ...    | ...           | ...                                                             | ...      |

### Margin Notes & Key Points
- **[Section]:** [Key point / claim / question]
- **Unfamiliar terms or acronyms to verify:** [List, if any]
- **Deferred technical machinery (for Pass 3):** [Proofs, derivations, or implementation details skipped here]

### Key Background References to Read Next
1. [Citation from paper] — *Why read it:* [Background role]

### Decision Gate (Keshav's Three Options)
- **Recommendation:** [(a) Set aside / (b) Return after reading background material / (c) Proceed to Pass 3]
- **Rationale:** [Why, considering comprehension blockers or whether the user is reviewing or building directly on this work]
```

End by asking if the user wants to stop here, inspect a specific figure/reference, or proceed to **Pass 3**.

---

## Pass 3: Virtual Re-Implementation (1–5 Hours — Deep Dive / Peer Review)

**Goal:** Achieve mastery of the paper—reconstruct its logic from first principles, expose hidden assumptions and methodological weaknesses, extract reusable techniques, and generate future work ideas. Essential for peer review or building directly on the paper.

### Procedure

1. **Virtually re-implement the work:** Starting from the authors' problem statement and stated assumptions, outline how *you* would design the solution, prove the claims, design the experiments, and present the data.
2. **Compare virtual vs. actual:** Contrast your reconstruction against what the authors actually did to isolate:
   - **True innovations:** Where the authors' design or insight outperforms the straightforward approach.
   - **Hidden failings or shortcuts:** Where the authors cut corners, glossed over edge cases, or chose weak evaluations.
3. **Challenge every assumption in every major statement:** Identify both explicit and implicit assumptions, test whether they hold in practice, and check for missing baselines, threats to validity, analytical errors, or missing citations.
4. **Evaluate presentation & proof techniques:** Highlight clever framing, proofs, or experimental designs worth keeping in the reader's own research repertoire.
5. **Synthesize critique and future work:** Produce a balanced strengths/weaknesses breakdown and concrete follow-up research directions.

### Pass 3 Output Format

```markdown
## Pass 3: Virtual Re-Implementation & Deep Critique — [Paper Title]

### 1. Virtual Re-Implementation vs. Actual Paper
| Component | How We Would Design It (Given Authors' Assumptions) | What the Authors Actually Did | Insight (True Innovation vs. Hidden Gap) |
|-----------|-----------------------------------------------------|-------------------------------|------------------------------------------|
| Problem framing | ... | ... | ... |
| Method / Architecture / Proof | ... | ... | ... |
| Evaluation / Data presentation | ... | ... | ... |

### 2. Assumption & Claim Interrogation
| Claim / Statement (Location) | Explicit or Implicit Assumption | Challenge / Failure Mode | Severity (High / Med / Low) |
|------------------------------|---------------------------------|--------------------------|-----------------------------|
| ... | ... | ... | ... |

### 3. Technical & Methodological Audit
- **Analytical / Proof soundness:** ...
- **Experimental / Empirical rigor & threats to validity:** ...
- **Missing citations or unaddressed prior work:** ... *(only cite real, verified works or describe conceptual gaps)*

### 4. Reusable Techniques to Add to Your Repertoire
- [Proof technique, ablation pattern, visual encoding, or presentation move]

### 5. Final Assessment & Future Work
- **Core Strengths:**
  - ...
- **Core Weaknesses:**
  - ...
- **Concrete Future Work Ideas:**
  - ...
```

## Optional Extra Modes

- **Note-taking template:** If the user asks for a template to read a paper themselves, output [assets/three-pass-notes-template.md](./assets/three-pass-notes-template.md) adapted to their paper or field.
- **Author self-check (Pass-1 survivability):** Remember Keshav's corollary—most reviewers and readers make only one pass. If a user shares their *own* draft paper, offer a **Pass-1 Reviewer Stress Test** evaluating whether the title, abstract, introduction, section headings, and conclusion survive a 5-minute scan.
