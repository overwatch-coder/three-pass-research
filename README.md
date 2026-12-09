# Three-Pass Research Plugin (ChatGPT, Codex & Claude + Dual-Mode MCP)

A portable AI research plugin built around **S. Keshav's Three-Pass Method** (*How to Read a Paper*, ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007), paired with **PRISMA 2020 systematic reviews**, **cross-domain Engineering PICOC/PICO/SPIDER search strategies**, and a **dual-transport MCP server** (local `stdio` + remote `streamable-http`) backed by **OpenAlex, arXiv, Crossref, and PubMed**—plus a built-in **PRISMA 2020 SVG & Mermaid diagram renderer**.

Works across **ChatGPT Plugins**, **Codex**, **Claude Code**, and **Claude Desktop** from a single shared codebase.

---

## Included Skills (`skills/`)

| Skill | Trigger / Use Case | Key Artifacts |
|---|---|---|
| **`three-pass-paper-reading`** | Triage, read, audit visuals, critique, or peer-review a paper using Pass 1 (Five Cs), Pass 2 (content & visual audit), and Pass 3 (virtual re-implementation) | `references/keshav-three-pass-guide.md`, `assets/three-pass-notes-template.md` |
| **`literature-survey`** | Run Keshav's 3-step literature survey loop (seed Pass 1 & survey shortcut → shared citations/key authors/top venues → recent proceedings & Pass-2 synthesis) | `references/keshav-literature-survey.md`, `assets/literature-survey-template.md` |
| **`prisma-systematic-review`** | Run formal **PRISMA 2020** (or PRISMA-ScR) systematic reviews integrated with Three-Pass screening, publication-grade PRISMA SVG + Mermaid diagrams, threats-to-validity/RoB appraisal, and 27-item checklist audits | `references/prisma-2020-checklist.md`, `assets/prisma-flow-and-log-template.md` |
| **`academic-search-strategy`** | Build Boolean and cross-domain **Engineering PICOC**, Clinical PICO, SPIDER, and PEO search queries; query live databases; chain citations; format references | `references/databases-and-search-syntax.md` |

---

## Included MCP Tools (`mcp-server/`)

All 5 tools work out-of-the-box with **zero API keys required** (using free scholarly APIs):

| Tool | What It Does | Data Sources |
|---|---|---|
| **`search_academic_papers`** | Runs queries and returns exact per-database **PRISMA hit counts (`n`)**, deduplicated papers, abstracts, DOIs, and OA links | OpenAlex, arXiv, Crossref, PubMed, Semantic Scholar |
| **`get_paper_details`** | Resolves DOI/arXiv/OpenAlex/PMID; extracts **Pass-1 structure** (headings, intro, conclusion, refs) or full section excerpts for arXiv HTML papers | OpenAlex, arXiv HTML, Crossref, PubMed |
| **`analyze_citation_network`** | Automates **Keshav Step 2**: computes shared citations, repeated authors, top venues, top forward citations, and candidate survey papers across 1–10 seeds | OpenAlex, Crossref |
| **`verify_and_format_citations`** | Verifies DOIs/arXiv IDs/titles and outputs clean **BibTeX, APA 7, IEEE, ACM, or Chicago** citations | OpenAlex, Crossref, arXiv |
| **`render_prisma_diagram`** | Validates PRISMA 2020 arithmetic and renders a **publication-grade vector SVG**, **Mermaid flowchart**, and **reconciled counts Markdown table** | Built-in deterministic SVG/Mermaid engine |

### Optional Environment Variables (see `mcp-server/.env.example`)
Copy `mcp-server/.env.example` to `mcp-server/.env` and set any keys you want:
- `OPENALEX_EMAIL` / `CROSSREF_MAILTO` — Enters OpenAlex & Crossref "polite pools" for higher rate limits (free, just your email).
- `OPENALEX_API_KEY` — Recommended on Cloudflare Workers / shared cloud IPs for a free dedicated OpenAlex daily budget.
- `SEMANTIC_SCHOLAR_API_KEY` — Dedicated rate limit for Semantic Scholar Graph API searches.
- `NCBI_API_KEY` — Raises PubMed rate limit from 3 req/s to 10 req/s (free from NCBI).
- `OPENAI_APPS_CHALLENGE` — Plain-text token served at `GET /.well-known/openai-apps-challenge` when verifying your domain for the public ChatGPT Plugin Directory.

---

## Quick Start: Build MCP Server & Validate Plugin

```bash
cd mcp-server
npm install
npm run build
cd ..
python3 scripts/validate_and_pack.py
```

---

## Install & Run Locally (ChatGPT Desktop, Codex, Claude Code & Claude Desktop)

### 1. ChatGPT Desktop / Codex (Personal Local Marketplace)
1. Copy or symlink this folder to `~/.codex/plugins/three-pass-research` (after running `npm install && npm run build` inside `mcp-server/`).
2. Add an entry to `~/.agents/plugins/marketplace.json`:
   ```json
   {
     "name": "three-pass-research",
     "source": {
       "source": "local",
       "path": "./.codex/plugins/three-pass-research"
     },
     "policy": {
       "installation": "AVAILABLE",
       "authentication": "ON_INSTALL"
     },
     "category": "Productivity"
   }
   ```
3. Restart ChatGPT Desktop and install **Three-Pass Research** from your local marketplace.

### 2. Claude Code / Claude Desktop (Local Plugin)
This repo includes `.claude-plugin/plugin.json` and `.mcp.json` pointing to `mcp-server/dist/stdio.js`:
- **Claude Code:** Point Claude Code at your cloned `three-pass-research` directory as a local plugin (or register the `stdio` server in Claude Desktop config pointing to `node /path/to/three-pass-research/mcp-server/dist/stdio.js`).

---

## Deploy Remote MCP Server on Cloudflare Workers & Publish to ChatGPT + Claude Web

### 1. Deploy `mcp-server/` to Cloudflare Workers (`research-mcp.overwatchinc.me`)
Cloudflare Workers config lives in `mcp-server/cloudflare.config.ts` and `mcp-server/src/worker.ts` (using `@modelcontextprotocol/sdk`'s native `WebStandardStreamableHTTPServerTransport`).

```bash
cd mcp-server
npm install
cf deploy --secrets-file .env
```

This deploys the Worker to `https://research-mcp.overwatchinc.me` with:
- `POST https://research-mcp.overwatchinc.me/mcp` — Streamable HTTP MCP endpoint
- `GET https://research-mcp.overwatchinc.me/health` — JSON health & key-config check
- `GET https://research-mcp.overwatchinc.me/.well-known/openai-apps-challenge` — OpenAI domain verification endpoint
- `/`, `/support`, `/privacy`, `/terms` — Public listing URLs referenced in `plugin.json`

*(Alternative Node/Docker hosting is also included via `mcp-server/Dockerfile` and `mcp-server/render.yaml`.)*

### 2. Package the ChatGPT Submission ZIP (with Remote MCP)
```bash
python3 scripts/validate_and_pack.py \
  --mode remote \
  --mcp-url https://research-mcp.overwatchinc.me/mcp
```
This outputs `dist/three-pass-research-chatgpt-remote.zip` containing `plugin.json`, `mcp.json` (`streamable-http` + `"auth": { "type": "none" }`), `assets/`, and all 4 `skills/`.

Upload it at [platform.openai.com/plugins](https://platform.openai.com/plugins). When the portal gives you the domain verification challenge token, update `OPENAI_APPS_CHALLENGE` in `mcp-server/cloudflare.config.ts` (or set it as a secret) and run `cf deploy`.

### 3. Connect Remote MCP in Claude Web / Claude Desktop
Add `https://research-mcp.overwatchinc.me/mcp` as a Custom Connector / Remote MCP server in Claude Settings (no auth required), and pair it with this repo's `skills/`.

---

## License

Released under the [MIT License](./LICENSE). Based on S. Keshav's *How to Read a Paper* (ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007) and the PRISMA 2020 Statement (Page et al., BMJ 2021;372:n71).
