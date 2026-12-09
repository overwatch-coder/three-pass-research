# Three-Pass Research for Claude

Structured academic paper reading, literature surveys, PRISMA 2020 systematic reviews, and cross-domain academic search built around **S. Keshav's Three-Pass Method** (*How to Read a Paper*, ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007).

## Skills Included

- **`three-pass-paper-reading`** — Pass 1 (Five Cs triage), Pass 2 (content & visual/statistical rigor audit with margin notes), and Pass 3 (virtual re-implementation & assumption interrogation).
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
