# Reference: Keshav's Three-Step Literature Survey Workflow

Source: S. Keshav, *"How to Read a Paper"* (Section 3: *Doing a Literature Survey*), ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007, pp. 83–84.

## Why Standard Linear Reading Fails in Surveys

Surveying a new research field often requires evaluating dozens of papers in unfamiliar territory. Reading every candidate paper end-to-end wastes massive effort on peripheral or superseded work. Keshav combines **citation-graph navigation** with the **Three-Pass Method** to converge quickly on the canonical literature.

## The Three-Step Loop

### Step 1: Seed & Related-Work Scan
- Use an academic search engine (Google Scholar, Semantic Scholar, OpenAlex, DBLP, PubMed, arXiv) with focused keywords to find **3–5 recent papers**.
- Run **Pass 1** on each paper to get the Five Cs and terminology.
- Read their **Related Work** sections for a thumbnail summary of the area.
- **Lucky shortcut:** If you uncover a pointer to a high-quality recent survey paper, read that survey first—you may already have most of the map you need.

### Step 2: Citation & Researcher Triangulation
- Inspect the bibliographies of the seed papers for **shared citations** → these are the **key/seminal papers**. Collect and set them aside.
- Look for **repeated author names** → these are the **key researchers** driving the area.
- Check recent publication lists of those key researchers to identify the **top conferences and journals** in the field (top researchers consistently publish in top venues).

### Step 3: Top-Venue Proceedings Scan & Pass-2 Iteration
- Inspect the **recent proceedings** of those top conferences/journals (typically the last 2–3 editions) to catch high-quality recent papers that may not yet have accumulated many citations.
- Combine:
  - Key foundational papers (Step 2)
  - High-quality recent venue papers (Step 3)
  → This forms **Survey Version 1**.
- Run **Pass 2** across the Survey v1 corpus.
- **Convergence check:** If multiple Survey v1 papers cite a key paper you did not catch earlier, obtain and read it, iterating until no major foundational paper is missing.
- Reserve **Pass 3** strictly for the 2–5 core papers you will directly compare against, re-implement, or build upon.

## Synthesis Heuristics

When synthesizing across the Pass-2 corpus:
- Organize by **themes, problem dimensions, or methodological paradigms**—not a flat paper-by-paper chronological summary.
- Explicitly distinguish **empirical consensus** from **conflicting results** (and check whether differences stem from datasets, baselines, or assumptions).
- Tie every claimed **research gap** directly to evidence from the surveyed papers (which approaches fail under which conditions).
