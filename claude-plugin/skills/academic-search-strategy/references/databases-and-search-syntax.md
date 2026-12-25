# Reference: Academic Databases, Query Syntax & Citation Styles

## Active Academic Databases

### General & Cross-Disciplinary
| Database | Coverage | Access | Notes |
|----------|----------|--------|-------|
| **Google Scholar** | Broadest cross-disciplinary index | Free | Strong forward citation ("Cited by"); limited complex Boolean nesting |
| **Semantic Scholar** | CS, AI, biomed, broad sciences | Free | Citation intent classification, influential citations, paper graphs |
| **OpenAlex** | 250M+ scholarly works across all fields | Free & Open | Modern open replacement for Microsoft Academic; rich concept/institution filters |
| **Crossref** | Publisher DOI metadata across disciplines | Free | Best for authoritative DOI and bibliographic verification |
| **Scopus** | Peer-reviewed journals & conferences | Subscription | Strong citation analytics and structured `TITLE-ABS-KEY()` syntax |
| **Web of Science** | High-impact curated journals | Subscription | Core Collection citation indexing and systematic review export |
| **JSTOR** | Humanities, social sciences, archival journals | Subscription / Partial Free | Deep historical coverage |

### Discipline-Specific Databases
| Field | Databases | Notes |
|-------|-----------|-------|
| **Computer Science** | DBLP, ACM Digital Library, IEEE Xplore, arXiv (cs.*) | DBLP is authoritative for CS conference proceedings and author bibliographies |
| **Medicine / Health** | PubMed / MEDLINE, Cochrane Library, Embase | PubMed supports MeSH `[MeSH Terms]` and `[tiab]` tags |
| **Physics / Math** | arXiv, INSPIRE-HEP, MathSciNet, APS | Preprints dominate fast-moving subfields |
| **Engineering** | IEEE Xplore, ScienceDirect, Compendex | Conference proceedings and standards matter heavily |
| **Psychology** | APA PsycINFO, PsycArticles | Controlled thesaurus terms |
| **Economics / Business / Law** | EconLit, SSRN, RePEc, Business Source, Westlaw, LexisNexis | Working papers (NBER, SSRN) often precede journal publication by years |

### Preprint Servers
| Server | Primary Fields |
|--------|----------------|
| **arXiv** | Computer Science, Math, Physics, Statistics, Quantitative Biology/Finance |
| **bioRxiv** | Life Sciences & Biology |
| **medRxiv** | Health & Clinical Sciences *(note: not yet peer-reviewed)* |
| **SSRN** | Social Sciences, Economics, Law, Humanities |
| **ChemRxiv** | Chemistry & Materials |
| **OSF Preprints / PsyArXiv / SocArXiv** | Open science, Psychology, Sociology |

---

## Query Syntax Quick Reference

### Core Boolean & Phrase Operators
- `AND` — Both terms must appear (`"retrieval augmented generation" AND evaluation`)
- `OR` — Either term may appear (`"large language model" OR LLM`)
- `NOT` (or `-term` in Google Scholar) — Exclude irrelevant sense (`transformer NOT electrical`)
- `"..."` — Exact phrase match
- `(...)` — Group `OR` synonyms before combining with `AND`
- `*` — Prefix truncation where supported (`optimiz*` matches optimize, optimization, optimizing — note: Google Scholar does not support `*` stem truncation)

### Platform-Specific Field Tags
- **arXiv:** `ti:"exact title"`, `abs:keyword`, `au:surname`, `cat:category`
- **PubMed:** `term[tiab]` (title/abstract), `"term"[MeSH Terms]`, `Review[pt]`
- **Scopus:** `TITLE-ABS-KEY("term1" AND "term2")`, `PUBYEAR > 2022`
- **Google Scholar:** `intitle:"phrase"`, `author:"S Keshav"`, `source:"SIGCOMM"`

### Structured Question Frameworks (Cross-Domain)

#### 1. Engineering & Computer Science PICOC (Kitchenham & Charters Adaptation)
Use **PICOC** across Software Engineering, AI/ML, Systems, Robotics/Controls, Electrical, Mechanical, Civil, Materials, and Chemical Engineering so queries capture the right technical methods, baselines, and metrics:

| Element | Engineering / CS Meaning | Example A (AI / Systems) | Example B (Control / Robotics) | Example C (Civil / Materials) |
|---------|--------------------------|--------------------------|--------------------------------|-------------------------------|
| **P** — Population / System / Problem | Target system, artifact, workload, material, or physical domain | Edge LLM inference on mobile GPUs | Quadrotor UAV trajectory tracking | Reinforced concrete bridge columns |
| **I** — Intervention / Method | Algorithm, architecture, controller, process, or treatment | 4-bit post-training quantization (`AWQ`, `GPTQ`) | Model predictive control (`MPC`) | Carbon fiber-reinforced polymer (`CFRP`) jacketing |
| **C** — Comparison / Baseline | SOTA baseline, conventional method, or ablation *(often used in narrowing/screening rather than broad queries)* | FP16 / 8-bit quantization baselines | Classic PID / LQR controllers | Unconfined / steel-jacketed columns |
| **O** — Outcome / Metrics | Quantitative technical, physical, or economic metrics | Tokens/sec, p99 latency, memory footprint, perplexity/accuracy | Tracking error (RMSE), settling time, compute time | Shear capacity, ductility, drift ratio, fatigue life |
| **C** — Context *(optional)* | Operating regime, hardware constraints, testbed, or scale | On-device mobile SoCs, batch size 1 | Wind disturbances, real-world flight test | Cyclic seismic loading, lab vs. field |

**Engineering Query Construction Tip:** Combine **P AND I** (and optionally **O**) for the primary high-recall query; avoid putting **C (Comparison)** into the initial Boolean string because many valid papers compare against different baselines or omit baseline names in titles/abstracts. Apply **Comparison** and **Context** in the narrow query or title/abstract screening criteria.

#### 2. Clinical / Biomedical PICO
- **P** (Population/Patient), **I** (Intervention), **C** (Comparison), **O** (Outcome) — pair with controlled vocabularies such as **MeSH** (`[MeSH Terms]`) in PubMed or **Emtree** in Embase.

#### 3. Qualitative / HCI / Social Sciences SPIDER
- **S** (Sample), **PI** (Phenomenon of Interest), **D** (Design), **E** (Evaluation), **R** (Research type).

#### 4. Observational / Failure / Exposure Studies PEO
- **P** (Population / System), **E** (Exposure / Fault / Stress Condition), **O** (Outcome / Failure Mode).

---

## Citation Style Quick Reference

### APA 7th Edition

> Author, A. A., & Author, B. B. (Year). Title of article in sentence case. Journal Name, Volume(Issue), pages. [verified DOI link]

### IEEE

> [1] A. Author and B. Author, "Title of article," Abbrev. Journal Name, vol. X, no. Y, pp. XX–YY, Month Year, doi: xxxxx.

### ACM

> First Author and Second Author. Year. Title of Paper. In Proceedings of Venue (ACRONYM 'YY), pages. [verified DOI link]

### Chicago (Notes & Bibliography)

> Author Last, First. "Title of Article." Journal Name Volume, no. Issue (Year): pages. [verified DOI link].

### BibTeX
For a journal article, use the article entry type and supply a citation key, author, title, journal, volume, issue number, page range, year and DOI. Keep the author's surname first.

| Field | Example |
| --- | --- |
| Citation key | keshav2007read |
| Author | Keshav, S. |
| Title | How to Read a Paper |
| Journal | ACM SIGCOMM Computer Communication Review |
| Volume and issue | 37 (3) |
| Pages | 83–84 |
| Year | 2007 |
| DOI | 10.1145/1273445.1273458 |
