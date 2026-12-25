---
name: three-pass-paper-reading
description: Read, triage or critique academic papers using S. Keshav's Three-Pass Method. Use the Five Cs in Pass 1 and a six-part analysis in Passes 2 and 3. Use for papers, PDFs, abstracts, preprints, peer review or requests for a specific reading pass.
---

# Three-Pass Paper Reading (S. Keshav Method)

Guide the user through reading an academic paper in up to three progressive layers based on S. Keshav's *How to Read a Paper* (ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007). Stop as soon as the user has what they need instead of dumping unnecessary technical detail upfront.

Consult [references/keshav-three-pass-guide.md](./references/keshav-three-pass-guide.md) when you need detailed criteria, failure-mode diagnostics, or author-facing writing guidance. Use [assets/three-pass-notes-template.md](./assets/three-pass-notes-template.md) when the user asks for a reusable note-taking template.

## Priority & Integrity Rules

1. **Explicit user instructions win.** If the user asks to jump directly to Pass 2, Pass 3, a specific section, or only the Five Cs, honor that request immediately without forcing earlier passes.
2. **Never fabricate paper content.** Do not invent section headings, figure labels, error bars, benchmark numbers, assumptions, citations, or DOIs that are absent from the provided paper or verified retrieved sources.
3. **Be transparent about partial inputs.** If the user provides only a title, abstract, or excerpt, complete what is verifiable and explicitly flag which parts of the pass require the full text or figures.
4. **Stop at the requested depth.** For an explicit pass, finish that pass and use its decision gate where applicable. For general understanding, use Pass 1 for orientation and give the Pass 2 explanation in one response. Defer Pass 3 unless requested or needed for critique. Keep Pass 1 limited to triage. If the user asks for a six-part explanation without specifying a pass, use the Pass 2 walkthrough.

## Input Check & MCP Tools

**Tool priority:** Use the supplied paper as the primary source. When retrieval is needed, prefer the `three-pass-research` MCP tools first. Use built-in web search or web fetch as a fallback when an MCP source is rate-limited, unavailable, or cannot retrieve the needed text.

When the `three-pass-research` MCP tools are connected:
- If the user provides a **DOI, arXiv ID/URL, OpenAlex ID, PMID, or paper title**, call `get_paper_details(identifier, mode="pass1")` for Pass 1 (retrieves verified metadata, abstract, arXiv HTML section headings, introduction, conclusion, and reference sample) or `mode="full"` for Pass 2/3.
- Call `verify_and_format_citations` whenever the user wants verified BibTeX, APA, IEEE, ACM, or Chicago citations for the paper or its references.

Before starting, check what the user has supplied:

- **Full paper (PDF, Markdown, or pasted text):** Use Pass 1 to orient and Pass 2 to explain the methods and evidence through the six questions below. Follow any requested pass or narrower scope.
- **Abstract or excerpt only:** Use the same structure for a general explanation, marking what the material cannot establish. For explicit triage, run a scoped Pass 1.
- **Link, DOI, arXiv ID, or paper title only:** Call `get_paper_details` (or web search if MCP is unavailable). Default to Pass 1 for a bare lookup. For a request to understand the paper, use `mode="full"` and the Pass 2 walkthrough. For an explicit Pass 3 request, use the reconstruction format. State what was accessible and ask for the PDF if missing text or figures prevent the requested analysis.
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

> ## Pass 1: Bird's-Eye View — [Paper Title]
>
> **Input coverage:** [Full text / Abstract + Intro only / etc.]
> **Structural map:** [Compact list of top-level section headings]
>
> ### The Five Cs
> 1. **Category:** ...
> 2. **Context:** ...
> 3. **Correctness:** ...
> 4. **Contributions:**
>    - ...
> 5. **Clarity:** ...
>
> ### Notable References Spotted
> - [Key foundational or recognizable works from the bibliography, if visible]
>
> ### Triage Recommendation
> **Verdict:** [Stop here / Save for later / Proceed to Pass 2]
> **Why:** [1–2 sentences tied to relevance, clarity, and assumption validity]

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
   - Link each claimed contribution to its method and supporting evidence. Explain the intuition for consequential method choices and label inferred rationales.
   - Open questions, unclear leaps, forward-reference problems, or unfamiliar terminology/acronyms.
4. **Mark unread background references:** List the 3–6 most important cited works that explain the paper's prerequisites, baselines, or theoretical foundations.
5. **Write the Colleague Summary:** A tight 1-paragraph summary of the main thrust and supporting evidence.

### Six questions for Passes 2 and 3

In Pass 2, use these six sections to explain the paper. In Pass 3, revisit the same questions through reconstruction and critique. Keep contribution numbers consistent across passes. If prior notes are available, focus on what the reconstruction adds or changes. Point to sections, equations, figures, or tables that the reader can inspect when available. State which material you reviewed and flag any section that the available material cannot support.

1. **Objective of the paper.** State the question the authors set out to answer and why it matters.
2. **Existing work stated in the paper.** Explain the approaches or findings the authors cite and how they frame the problem. Attribute that framing to the paper.
3. **Research gap identified.** Describe the specific limitation or unanswered question the authors claim. Assess whether the prior work they discuss supports that claim and flag what would require checking the wider literature.
4. **Contributions.** List the authors' claimed contributions and number them so the reader can follow each one through the methods and results.
5. **How they did each contribution.** For each numbered contribution, explain what the authors actually did and why the method might work in plain language. Distinguish the authors' stated rationale from your own inference. Highlight assumptions, trade-offs, or plausible alternatives that affect the interpretation.
6. **Results interpreted.** Connect each contribution to the evidence that evaluates it. For empirical work, explain what the metrics mean, how large any gains are relative to relevant baselines, and what uncertainty or failure cases were reported. For theoretical work, explain what the proof establishes under its assumptions. Distinguish the authors' interpretation from your assessment of what the evidence supports and where it may fail to generalize.

Apply critical thinking and explain method intuition throughout. Tie each criticism to a claim, assumption, or source of evidence and explain why it matters. Avoid repeating the same point across sections.

### Pass 2 Output Format

For general understanding, label the response as Pass 2 and give the six-part explanation with relevant figure checks and uncertainties woven into it. For an explicit full Pass 2, include the remaining notes and decision below as well. Avoid repeating evidence.

> ## Pass 2: Content & Evidence Grasp — [Paper Title]
>
> ### Six-part explanation
> [Use the six sections above in order. Connect each numbered contribution to its method, intuition and evidence.]
>
> ### Colleague Summary (Main Thrust + Evidence)
> [One clear paragraph explaining the problem, approach, and key empirical/analytical evidence.]
>
> ### Visuals, Figures & Tables Audit
> | Visual | What It Shows | Rigor Check (Axes, Units, Baselines, Error Bars / Significance) | Concerns |
> |--------|---------------|-----------------------------------------------------------------|----------|
> | ...    | ...           | ...                                                             | ...      |
>
> ### Margin Notes & Key Points
> - **[Section]:** [Key point / claim / question]
> - **Unfamiliar terms or acronyms to verify:** [List, if any]
> - **Deferred technical machinery (for Pass 3):** [Proofs, derivations, or implementation details skipped here]
>
> ### Key Background References to Read Next
> 1. [Citation from paper] — *Why read it:* [Background role]
>
> ### Decision Gate (Keshav's Three Options)
> - **Recommendation:** [(a) Set aside / (b) Return after reading background material / (c) Proceed to Pass 3]
> - **Rationale:** [Why, considering comprehension blockers or whether the user is reviewing or building directly on this work]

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

Use the six questions to structure the comparison itself. Start from the supplied paper if the user jumps directly to Pass 3. Label any proposed experiments or predicted outcomes as hypothetical. Never imply that a virtual reconstruction reproduced the reported results.

> ## Pass 3: Virtual Re-Implementation & Deep Critique — [Paper Title]
>
> ### Reconstruct the paper in six parts
> | Component | How We Would Design It (Given Authors' Assumptions) | What the Authors Actually Did | Insight (True Innovation vs. Hidden Gap) |
> |-----------|-----------------------------------------------------|-------------------------------|------------------------------------------|
> | 1. Objective | Define a testable question and success criterion. | ... | ... |
> | 2. Prior work | Choose the closest relevant baseline or prior argument. | ... | ... |
> | 3. Research gap | Identify what prior work would have to leave unresolved. | ... | ... |
> | 4. Contributions | Isolate what is new in each numbered claim. | ... | ... |
> | 5. Methods | Rebuild each contribution and explain its design choices and assumptions. | ... | ... |
> | 6. Results | Predict what evidence would confirm or weaken each claim. | ... | ... |
>
> ### Assumption & Claim Interrogation
> | Claim / Statement (Location) | Explicit or Implicit Assumption | Challenge / Failure Mode | Severity (High / Med / Low) |
> |------------------------------|---------------------------------|--------------------------|-----------------------------|
> | ... | ... | ... | ... |
>
> ### Technical & Methodological Audit
> - **Analytical / Proof soundness:** ...
> - **Experimental / Empirical rigor & threats to validity:** ...
> - **Missing citations or unaddressed prior work:** ... *(only cite real, verified works or describe conceptual gaps)*
>
> ### Reusable Techniques to Add to Your Repertoire
> - [Proof technique, ablation pattern, visual encoding, or presentation move]
>
> ### Final Assessment & Future Work
> - **Core Strengths:**
>   - ...
> - **Core Weaknesses:**
>   - ...
> - **Concrete Future Work Ideas:**
>   - ...

## Optional Extra Modes

- **Note-taking template:** If the user asks for a template to read a paper themselves, output [assets/three-pass-notes-template.md](./assets/three-pass-notes-template.md) adapted to their paper or field.
- **Author self-check (Pass-1 survivability):** Remember Keshav's corollary—most reviewers and readers make only one pass. If a user shares their *own* draft paper, offer a **Pass-1 Reviewer Stress Test** evaluating whether the title, abstract, introduction, section headings, and conclusion survive a 5-minute scan.
