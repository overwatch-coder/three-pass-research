import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createResearchMcpServer } from "./server.js";
import { configureRuntimeEnv } from "./sources.js";

export interface WorkerEnv {
  OPENALEX_EMAIL?: string;
  OPENALEX_API_KEY?: string;
  CROSSREF_MAILTO?: string;
  SEMANTIC_SCHOLAR_API_KEY?: string;
  NCBI_API_KEY?: string;
  OPENAI_APPS_CHALLENGE?: string;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function htmlPage(title: string, body: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Three-Pass Research</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 820px; margin: 48px auto; padding: 0 20px; line-height: 1.65; color: #0f172a; }
    h1 { color: #1d4ed8; margin-bottom: 0.4rem; }
    h2 { margin-top: 2rem; font-size: 1.2rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3rem; }
    h3 { margin-top: 1.4rem; font-size: 1rem; color: #1e3a8a; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 8px; overflow-x: auto; font-size: 0.88em; }
    pre code { background: transparent; color: inherit; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.92rem; }
    th, td { text-align: left; padding: 8px 10px; border: 1px solid #e2e8f0; vertical-align: top; }
    th { background: #f8fafc; font-weight: 600; }
    nav { margin-top: 2.5rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; gap: 16px; font-size: 0.92rem; }
    a { color: #1d4ed8; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  ${body}
  <nav>
    <a href="/">Home</a>
    <a href="/docs">Documentation</a>
    <a href="/support">Support</a>
    <a href="/privacy">Privacy Policy</a>
    <a href="/terms">Terms of Service</a>
    <a href="/health">Health</a>
    <a href="https://github.com/overwatch-coder/three-pass-research">GitHub</a>
  </nav>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", ...CORS_HEADERS },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    configureRuntimeEnv({
      OPENALEX_EMAIL: env.OPENALEX_EMAIL,
      OPENALEX_API_KEY: env.OPENALEX_API_KEY,
      CROSSREF_MAILTO: env.CROSSREF_MAILTO,
      SEMANTIC_SCHOLAR_API_KEY: env.SEMANTIC_SCHOLAR_API_KEY,
      NCBI_API_KEY: env.NCBI_API_KEY,
    });

    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return new Response(
        JSON.stringify({
          status: "ok",
          server: "three-pass-research-mcp",
          version: "1.0.0",
          runtime: "cloudflare-workers",
          transport: "streamable-http",
          configured: {
            openalex_polite_pool: Boolean(env.OPENALEX_EMAIL),
            openalex_api_key: Boolean(env.OPENALEX_API_KEY),
            crossref_polite_pool: Boolean(env.CROSSREF_MAILTO),
            semantic_scholar_key: Boolean(env.SEMANTIC_SCHOLAR_API_KEY),
            ncbi_api_key: Boolean(env.NCBI_API_KEY),
            openai_domain_challenge: Boolean(env.OPENAI_APPS_CHALLENGE),
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...CORS_HEADERS },
        }
      );
    }

    if (url.pathname === "/.well-known/openai-apps-challenge" && request.method === "GET") {
      const token = env.OPENAI_APPS_CHALLENGE?.trim();
      if (!token) {
        return new Response("Not configured", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      return new Response(token, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    if (url.pathname === "/mcp") {
      if (request.method !== "POST") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            error: { code: -32000, message: "Method not allowed. Use POST /mcp." },
            id: null,
          }),
          {
            status: 405,
            headers: { "Content-Type": "application/json", ...CORS_HEADERS },
          }
        );
      }

      const server = createResearchMcpServer();
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });

      try {
        await server.connect(transport);
        const response = await transport.handleRequest(request);
        return withCors(response);
      } catch (err) {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            error: {
              code: -32603,
              message: err instanceof Error ? err.message : "Internal MCP server error",
            },
            id: null,
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...CORS_HEADERS },
          }
        );
      }
    }

    if (url.pathname === "/" && request.method === "GET") {
      return htmlPage(
        "Three-Pass Research MCP",
        `<h1>Three-Pass Research</h1>
        <p>Remote Model Context Protocol (MCP) server for structured academic paper reading (S. Keshav's Three-Pass Method), Keshav literature surveys, PRISMA 2020 systematic reviews, and cross-domain Engineering PICOC/PICO/SPIDER academic search.</p>
        <h2>MCP Endpoint</h2>
        <p><code>POST https://research-mcp.overwatchinc.me/mcp</code> (Streamable HTTP, no authentication required)</p>
        <h2>Available Tools</h2>
        <ul>
          <li><code>search_academic_papers</code> — OpenAlex, arXiv, Crossref, PubMed, and Semantic Scholar search with PRISMA hit counts</li>
          <li><code>get_paper_details</code> — Verified metadata, arXiv HTML Pass-1 structure, and reference samples</li>
          <li><code>analyze_citation_network</code> — Shared citations, repeated researchers, top venues, and candidate surveys</li>
          <li><code>verify_and_format_citations</code> — Verified BibTeX, APA 7, IEEE, ACM, and Chicago citations</li>
          <li><code>render_prisma_diagram</code> — PRISMA 2020 arithmetic audit, vector SVG, and Mermaid flowchart</li>
        </ul>`
      );
    }

    if (url.pathname === "/docs" && request.method === "GET") {
      return htmlPage(
        "Documentation",
        `<h1>Three-Pass Research Documentation</h1>
        <p>Complete reference for the <strong>Three-Pass Research</strong> Model Context Protocol (MCP) server and bundled research skills for Claude, ChatGPT, and Codex.</p>

        <h2>1. Connection Details</h2>
        <table>
          <tr><th>Endpoint</th><td><code>https://research-mcp.overwatchinc.me/mcp</code></td></tr>
          <tr><th>Transport</th><td>Streamable HTTP (stateless JSON-RPC 2.0 over <code>POST /mcp</code>)</td></tr>
          <tr><th>Authentication</th><td>None required (public read-only scholarly lookup)</td></tr>
          <tr><th>Capabilities</th><td>Read-only, idempotent tools — zero user data storage, zero mutations</td></tr>
          <tr><th>Health Check</th><td><a href="/health"><code>GET /health</code></a></td></tr>
          <tr><th>Source Code</th><td><a href="https://github.com/overwatch-coder/three-pass-research">github.com/overwatch-coder/three-pass-research</a> (MIT License)</td></tr>
        </table>

        <h2>2. MCP Tools Reference (5 Read-Only Tools)</h2>
        <table>
          <thead>
            <tr><th>Tool</th><th>Key Parameters</th><th>Purpose &amp; Upstream Sources</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>search_academic_papers</code></td>
              <td><code>query</code>, <code>sources</code> (<code>openalex</code>, <code>arxiv</code>, <code>crossref</code>, <code>pubmed</code>, <code>semanticscholar</code>), <code>year_from</code>, <code>year_to</code>, <code>max_results_per_source</code>, <code>open_access_only</code>, <code>sort</code></td>
              <td>Executes multi-database searches and returns exact per-database PRISMA hit counts, deduplicated paper metadata, DOIs, abstracts, and open-access links.</td>
            </tr>
            <tr>
              <td><code>get_paper_details</code></td>
              <td><code>identifier</code> (DOI, arXiv ID, OpenAlex ID, PMID, or title), <code>mode</code> (<code>pass1</code>, <code>full</code>, <code>metadata</code>), <code>max_references</code></td>
              <td>Resolves verified paper metadata, reference samples, and (for open-access arXiv HTML papers) section headings, introduction, conclusion, and section excerpts.</td>
            </tr>
            <tr>
              <td><code>analyze_citation_network</code></td>
              <td><code>seed_papers</code> (1–10 DOIs/arXiv/OpenAlex IDs), <code>max_shared_citations</code></td>
              <td>Automates S. Keshav's Literature Survey Step 2: computes shared foundational citations, repeated key researchers, top venues, forward citations, and candidate surveys.</td>
            </tr>
            <tr>
              <td><code>verify_and_format_citations</code></td>
              <td><code>identifiers</code> (1–25 DOIs/arXiv/PMIDs/titles), <code>style</code> (<code>bibtex</code>, <code>apa</code>, <code>ieee</code>, <code>acm</code>, <code>chicago</code>)</td>
              <td>Resolves identifiers against live scholarly indexes and outputs verified formatted citations, flagging any unresolved entries explicitly.</td>
            </tr>
            <tr>
              <td><code>render_prisma_diagram</code></td>
              <td><code>databases_records</code>, <code>duplicates_removed</code>, <code>records_excluded_screening</code>, <code>full_text_exclusions</code>, optional <code>registers_records</code> &amp; other-methods counts</td>
              <td>Pure read-only calculation and rendering: validates PRISMA 2020 flow arithmetic and returns a vector SVG string, Mermaid flowchart, and reconciled Markdown counts table.</td>
            </tr>
          </tbody>
        </table>

        <h2>3. Bundled Research Skills</h2>
        <ul>
          <li><strong><code>three-pass-paper-reading</code></strong> — Pass 1 (Five Cs triage), Pass 2 (content &amp; visual/statistical rigor audit with margin notes), and Pass 3 (virtual re-implementation &amp; assumption interrogation) from S. Keshav's <em>How to Read a Paper</em> (ACM SIGCOMM CCR, 2007).</li>
          <li><strong><code>literature-survey</code></strong> — Keshav's three-step literature survey workflow (seed Pass 1 &amp; survey shortcut, citation/author/venue triangulation, top-venue scan &amp; Pass-2 synthesis).</li>
          <li><strong><code>prisma-systematic-review</code></strong> — PRISMA 2020 and PRISMA-ScR systematic review workflow with arithmetic-reconciled flow diagrams, engineering threats-to-validity / clinical risk-of-bias appraisal rubrics, and 27-item checklist audits.</li>
          <li><strong><code>academic-search-strategy</code></strong> — Boolean, cross-domain Engineering/CS PICOC, clinical PICO, SPIDER, and PEO query construction, database selection, citation chaining, and citation formatting.</li>
        </ul>

        <h2>4. Example Prompts</h2>
        <pre><code>1. Look up DOI 10.1145/1273445.1273458 with get_paper_details, run Pass 1 (Five Cs triage), and format its BibTeX and IEEE citation.
2. Search Crossref and Semantic Scholar for model predictive control for quadrotor UAVs under wind disturbances and show the PRISMA search log.
3. Run Keshav Step 2 citation network analysis across arXiv:1706.03762 and arXiv:1810.04805.
4. Render a PRISMA 2020 flow diagram for 420 database records, 90 duplicates removed, 260 excluded at screening, 5 not retrieved, and full-text exclusions of 30 wrong baseline and 15 simulation-only.</code></pre>

        <h2>5. Connecting to Claude &amp; ChatGPT</h2>
        <ul>
          <li><strong>Claude Web / Desktop:</strong> Go to <strong>Plugins → Add → Add custom connector</strong> and enter <code>https://research-mcp.overwatchinc.me/mcp</code> (no authentication required), or install the full 4-skill bundle from the Claude Plugin Directory / GitHub Releases.</li>
          <li><strong>ChatGPT / Codex:</strong> Install <strong>Three-Pass Research</strong> from the ChatGPT Plugins Directory or add <code>https://research-mcp.overwatchinc.me/mcp</code> under <strong>Plugins → Add custom MCP server</strong>.</li>
        </ul>

        <h2>6. Security, Privacy &amp; Data Handling</h2>
        <p>This service is stateless, runs on Cloudflare Workers, requires no user credentials, sets no cookies, and retains zero user prompts or conversation history. Only the query strings or paper identifiers you explicitly submit are forwarded to public scholarly APIs (OpenAlex, arXiv, Crossref, PubMed, Semantic Scholar). Full details are in our <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Service</a>.</p>`
      );
    }

    if (url.pathname === "/privacy" && request.method === "GET") {
      return htmlPage(
        "Privacy Policy",
        `<h1>Privacy Policy</h1>
        <p><strong>Effective date:</strong> December 2026</p>
        <p>Three-Pass Research MCP is a stateless research utility. It does not require user accounts, does not set cookies, and does not store personal data or chat transcripts.</p>
        <h2>Data Handling</h2>
        <p>Search queries, paper identifiers (DOIs, arXiv IDs, PMIDs), and PRISMA flow counts submitted to <code>/mcp</code> are forwarded only as needed to public scholarly indexes (OpenAlex, arXiv, Crossref, PubMed, Semantic Scholar) to fulfill your request, and results are returned directly to your client.</p>
        <h2>Contact</h2>
        <p>Questions about privacy: <a href="mailto:overwatchcoder@gmail.com">overwatchcoder@gmail.com</a>.</p>`
      );
    }

    if (url.pathname === "/terms" && request.method === "GET") {
      return htmlPage(
        "Terms of Service",
        `<h1>Terms of Service</h1>
        <p>Three-Pass Research MCP is provided "as is" under the MIT License for academic, engineering, and educational research workflows.</p>
        <h2>Acceptable Use</h2>
        <p>Users agree not to abuse upstream scholarly APIs or submit automated bulk scraping workloads through this endpoint. Bibliographic records remain subject to the respective licenses and terms of OpenAlex, arXiv, Crossref, PubMed/NCBI, and Semantic Scholar.</p>
        <h2>Contact</h2>
        <p>Support and inquiries: <a href="mailto:overwatchcoder@gmail.com">overwatchcoder@gmail.com</a>.</p>`
      );
    }

    if (url.pathname === "/support" && request.method === "GET") {
      return htmlPage(
        "Support",
        `<h1>Support</h1>
        <p>Need help connecting Three-Pass Research to ChatGPT, Codex, or Claude, or reporting an issue with scholarly lookup or PRISMA diagram rendering?</p>
        <p>Email: <a href="mailto:overwatchcoder@gmail.com">overwatchcoder@gmail.com</a></p>
        <p>Service health check: <a href="/health">/health</a></p>`
      );
    }

    return new Response(
      JSON.stringify({ error: "Not found. Use POST /mcp or GET /health." }),
      {
        status: 404,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
      }
    );
  },
};
