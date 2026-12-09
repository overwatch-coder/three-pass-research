# Reference: S. Keshav's Three-Pass Method

Source: S. Keshav, *"How to Read a Paper,"* ACM SIGCOMM Computer Communication Review, Vol. 37, No. 3, July 2007, pp. 83–84.

## Core Philosophy

Do not read a research paper linearly from start to finish on first contact. Read in up to **three progressive passes**, stopping as soon as your objective is met:

| Pass | Typical Time | Primary Goal | Scope |
|------|--------------|--------------|-------|
| **Pass 1** | 5–10 minutes | Bird's-eye view and triage decision | Title, abstract, introduction, section/sub-section headings only, conclusions, quick glance at references |
| **Pass 2** | Up to 1 hour | Grasp content, argument, and evidence | Careful read of body text, close inspection of figures/graphs/tables, margin notes, marking unread references; skip heavy proofs and dense machinery |
| **Pass 3** | 1–5 hours (1 hr experienced, 4–5 hrs beginner) | Deep mastery, peer review, or direct extension | Virtual re-implementation from authors' assumptions; challenge every assumption; compare actual vs. virtual presentation and proofs; generate future work |

## Pass 1: The Five Cs

At the end of Pass 1, a reader should be able to answer:

1. **Category:** What type of paper is this? (e.g., measurement paper, analysis of an existing system, description of a research prototype, empirical study, theoretical contribution, survey.)
2. **Context:** Which other papers is it related to? Which theoretical bases were used to analyze the problem?
3. **Correctness:** Do the assumptions appear valid?
4. **Contributions:** What are the paper's main contributions?
5. **Clarity:** Is the paper well written?

### Valid Reasons to Stop After Pass 1

- The paper does not match your current research goal.
- You lack sufficient background in the area right now.
- The authors rely on invalid or unconvincing assumptions.
- The paper is outside your core specialty and only needs awareness for possible future relevance.

### Corollary for Paper Writers

Most reviewers and busy readers make **only one pass**. Therefore:
- Choose coherent, informative section and sub-section titles.
- Write concise, comprehensive abstracts.
- Ensure a reader can grasp the highlights within five minutes; otherwise a reviewer is likely to reject it and a reader is likely to skip it.

## Pass 2: Visual Scrutiny & Comprehension Failure Modes

### What Separates Rushed Work from Rigorous Work

Examine figures, diagrams, and graphs carefully:
- Are axes clearly labeled (variables, units, scales, origin)?
- Are results accompanied by error bars, variance, or statistical significance?
- Are baselines clearly identified and fairly compared?
- Do captions and text accurately reflect what the plots show?

### Why a Paper May Still Be Unclear After Pass 2

Keshav identifies four common reasons:
1. Unfamiliar subject matter, terminology, or acronyms.
2. An unfamiliar proof technique or experimental method making the bulk incomprehensible.
3. Poor writing: unsubstantiated assertions and excessive forward references.
4. Reader fatigue.

### Keshav's Three Post-Pass-2 Choices

- **(a) Set the paper aside** if you do not truly need it.
- **(b) Return later** after reading the marked background references.
- **(c) Persevere to Pass 3** if the paper is central to your work or you must review it.

## Pass 3: Virtual Re-Implementation

The defining exercise of Pass 3 is **virtual re-implementation**:
- Adopt the authors' stated assumptions and mentally (or practically) recreate the work yourself.
- Compare your virtual reconstruction against the actual paper.
- This contrast exposes:
  - **Genuine innovations** (clever mechanisms, proof tricks, or insights you would not have thought of).
  - **Hidden failings** (implicit assumptions, weak spots in proofs or experiments, omitted citations, edge cases).
  - **Presentation craft** (how you would explain an idea vs. how the authors framed it—building your own toolkit).

### Pass 3 Mastery Criteria

By the end of Pass 3, you should be able to:
- Reconstruct the entire structure of the paper from memory.
- Clearly articulate its strengths and weaknesses.
- Pinpoint implicit assumptions, missing citations to relevant work, and potential flaws in experimental or analytical techniques.
- List concrete ideas for future work.
