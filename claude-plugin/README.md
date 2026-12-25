# Three-Pass Research for Claude

Read a paper using **S. Keshav’s Three-Pass Method**. Start with a quick decision about relevance, then go as deep as your goal requires. You can stop after any pass.

## Choose a reading pass

| Pass | What you do | Example request |
| --- | --- | --- |
| **1. Triage** | Scan the paper and assess the Five Cs — category, context, correctness, contributions and clarity. | “Is this paper relevant to my research question?” |
| **2. Understand the evidence** | Connect each claim to its method, read figures and tables, and identify what the results support. | “Walk me through the paper and explain why the authors chose each method.” |
| **3. Reconstruct and critique** | Rebuild the argument or experiment on paper, challenge assumptions and identify what you would need to reproduce it. | “Run Pass 3 and show me where a replication could fail.” |

Attach a paper and ask **“Help me understand this paper.”** The plugin uses Pass 1 for orientation and Pass 2 for the explanation. Ask for Pass 3 when you want a deeper critique.

## Six questions for Passes 2 and 3

Pass 2 answers these questions using the paper’s evidence. Pass 3 revisits them to test the authors’ choices against your own reconstruction.

| Part | What you learn |
| --- | --- |
| **1. Objective** | What question do the authors ask, and why does it matter? |
| **2. Prior work** | Which approaches and findings do the authors build on? |
| **3. Research gap** | What do they say is missing? How well do the cited studies support that claim? |
| **4. Contributions** | What does the paper claim to add? Each contribution gets a number so you can follow it through the analysis. |
| **5. Methods** | How did the authors achieve each contribution? Why might the method work, and what assumptions does it depend on? |
| **6. Results** | What does the evidence support? How large are the gains, and where might the conclusions break down? |

The walkthrough explains the intuition behind the methods, distinguishes the authors’ reasoning from the reader’s inferences, and points to evidence in the paper. With only an abstract or excerpt, it flags what still needs the full text.

## Skills Included

- **`three-pass-paper-reading`** — Apply the Three-Pass Method, with a six-part walkthrough in Passes 2 and 3.
- **`literature-survey`** — Keshav's three-step survey workflow (seed Pass 1 & survey shortcut, shared citations/key authors/top venues, recent proceedings & Pass-2 synthesis).
- **`prisma-systematic-review`** — PRISMA 2020 and PRISMA-ScR systematic review workflow with arithmetic-verified SVG and Mermaid flow diagrams, threats-to-validity/risk-of-bias rubrics, and 27-item checklist audits.
- **`academic-search-strategy`** — Boolean, Engineering/CS PICOC, clinical PICO, SPIDER, and PEO query design, database selection, citation chaining, and citation formatting.

## Remote MCP Tools (`https://research-mcp.overwatchinc.me/mcp`)

Read-only scholarly research tools (no authentication required):
- `search_academic_papers` — Live search across OpenAlex, arXiv, Crossref, PubMed, and Semantic Scholar with PRISMA hit counts.
- `get_paper_details` — DOI / arXiv / OpenAlex / PMID lookup and arXiv HTML Pass-1 structure extraction.
- `analyze_citation_network` — Shared citations, repeated researchers, top venues, and candidate surveys across seed papers.
- `verify_and_format_citations` — Verified BibTeX, APA 7, IEEE, ACM, and Chicago citations.
- `render_prisma_diagram` — Reconciled PRISMA 2020 counts table, vector SVG, and Mermaid flowchart.

## Data Handling & Privacy

This plugin is stateless and requires no user accounts or credentials. Queries and paper identifiers sent to the remote MCP server are forwarded only to public scholarly indexes to fulfill your request. See our [Privacy Policy](https://research-mcp.overwatchinc.me/privacy) and [Terms of Service](https://research-mcp.overwatchinc.me/terms).

## License

MIT License — see [LICENSE](./LICENSE).
