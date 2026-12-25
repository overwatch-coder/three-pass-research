# Three-Pass Research

[![CI](https://github.com/overwatch-coder/three-pass-research/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/overwatch-coder/three-pass-research/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

A research plugin for ChatGPT, Claude and Codex. [Open in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b1948ab2028819190db9c5405c3e7c8) · [Get it for Claude](https://research-mcp.overwatchinc.me/docs#claude) · [See a worked example](https://research-mcp.overwatchinc.me/#walkthrough) · [Documentation](https://research-mcp.overwatchinc.me/docs)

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

## Included Skills (`skills/`)

| Skill | Trigger / Use Case | Key Artifacts |
|---|---|---|
| **`three-pass-paper-reading`** | Apply the Three-Pass Method, with a six-part walkthrough in Passes 2 and 3 | `references/keshav-three-pass-guide.md`, `assets/three-pass-notes-template.md` |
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
This repo includes `.claude-plugin/plugin.json`, and its `.mcp.json` connects to the hosted server at `https://research-mcp.overwatchinc.me/mcp`:
- **Claude Code:** Point Claude Code at your cloned `three-pass-research` directory as a local plugin.
- **Your own local server:** Build `mcp-server/`, then register `node /path/to/three-pass-research/mcp-server/dist/stdio.js` as a `stdio` server in Claude Code or Claude Desktop.

---

## Deploy Remote MCP Server on Cloudflare Workers & Publish to ChatGPT + Claude Web

### 1. Deploy `mcp-server/` to Cloudflare Workers (`research-mcp.overwatchinc.me`)
Cloudflare Workers config lives in `mcp-server/cloudflare.config.ts` and `mcp-server/src/worker.ts` (using `@modelcontextprotocol/sdk`'s native `WebStandardStreamableHTTPServerTransport`).

```bash
cd mcp-server
npm install
cf deploy --secrets-file .env
```

The Worker renders the website from `mcp-server/src/site.ts` and serves its styles, scripts, icons and fonts from `mcp-server/public/`. The deployment includes these routes at `https://research-mcp.overwatchinc.me`.
- `POST https://research-mcp.overwatchinc.me/mcp` — Streamable HTTP MCP endpoint
- `GET https://research-mcp.overwatchinc.me/health` — JSON health & key-config check
- `GET https://research-mcp.overwatchinc.me/.well-known/openai-apps-challenge` — OpenAI domain verification endpoint
- `/`, `/docs`, `/support`, `/privacy`, `/terms` — Public listing URLs referenced in `plugin.json`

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

## Contributing

Bug reports, ideas and pull requests are welcome. [Open an issue](https://github.com/overwatch-coder/three-pass-research/issues) to report a problem or discuss a larger change before you build it. [CONTRIBUTING.md](./CONTRIBUTING.md) covers setup, checks and how to submit a pull request. Everyone taking part is expected to follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

Found a security problem? Report it privately by following the [security policy](./SECURITY.md).

By submitting a contribution, you agree to license it under this project's [MIT License](./LICENSE). You keep the copyright to your work, and there is no separate agreement to sign.

---

## License

The code, skills and documentation in this repository are released under the [MIT License](./LICENSE). You can use, change and redistribute them, including commercially, as long as you keep the copyright and license notice. The software comes with no warranty.

Some bundled website files have their own terms:

- **Fonts** in `mcp-server/public/fonts/` (Caveat, DM Sans, Newsreader) use the SIL Open Font License 1.1. Each license sits next to its font.
- **Brand icons** in `mcp-server/public/icons/` are CC0-1.0 artwork from [gilbarbara/logos](https://github.com/gilbarbara/logos). The Claude, GitHub and OpenAI names and logos remain trademarks of their owners.

The methods are based on S. Keshav's *How to Read a Paper* (ACM SIGCOMM CCR, Vol. 37, No. 3, July 2007) and the PRISMA 2020 Statement (Page et al., BMJ 2021;372:n71).
