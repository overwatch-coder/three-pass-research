import { homepage, renderPage, setup } from "./site.js";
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
  return new Response(renderPage(title, body), {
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
      return htmlPage("Three-Pass Research", homepage);
    }

    if (url.pathname === "/docs" && request.method === "GET") {
      return htmlPage(
        "Documentation",
        `<h1>Documentation</h1>
        ${setup}
        <h2>1. MCP connection details</h2>
        <table>
          <tr><th>Endpoint</th><td><code>https://research-mcp.overwatchinc.me/mcp</code></td></tr>
          <tr><th>Transport</th><td>Streamable HTTP (stateless JSON-RPC 2.0 over <code>POST /mcp</code>)</td></tr>
          <tr><th>Authentication</th><td>None required (public read-only scholarly lookup)</td></tr>
          <tr><th>Capabilities</th><td>Read-only, idempotent tools — zero user data storage, zero mutations</td></tr>
          <tr><th>Health Check</th><td><a href="/health"><code>GET /health</code></a></td></tr>
          <tr><th>Source Code</th><td><a href="https://github.com/overwatch-coder/three-pass-research" target="_blank" rel="noopener">github.com/overwatch-coder/three-pass-research</a> (MIT License)</td></tr>
        </table>

        <h2>2. MCP tool reference</h2>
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

        <h2>3. Bundled research skills</h2>
        <ul>
          <li><strong><code>three-pass-paper-reading</code></strong> — S. Keshav’s Three-Pass Method, with the Five Cs in Pass 1 and six questions for examining evidence in Pass 2 and reconstructing the work in Pass 3.</li>
          <li><strong><code>literature-survey</code></strong> — Keshav's three-step literature survey workflow (seed Pass 1 &amp; survey shortcut, citation/author/venue triangulation, top-venue scan &amp; Pass-2 synthesis).</li>
          <li><strong><code>prisma-systematic-review</code></strong> — PRISMA 2020 and PRISMA-ScR systematic review workflow with arithmetic-reconciled flow diagrams, engineering threats-to-validity / clinical risk-of-bias appraisal rubrics, and 27-item checklist audits.</li>
          <li><strong><code>academic-search-strategy</code></strong> — Boolean, cross-domain Engineering/CS PICOC, clinical PICO, SPIDER, and PEO query construction, database selection, citation chaining, and citation formatting.</li>
        </ul>

        <h2>4. Example prompts</h2>
        <pre><code>1. Look up DOI 10.1145/1273445.1273458 with get_paper_details, run Pass 1 (Five Cs triage), and format its BibTeX and IEEE citation.
2. Search Crossref and Semantic Scholar for model predictive control for quadrotor UAVs under wind disturbances and show the PRISMA search log.
3. Run Keshav Step 2 citation network analysis across arXiv:1706.03762 and arXiv:1810.04805.
4. Render a PRISMA 2020 flow diagram for 420 database records, 90 duplicates removed, 260 excluded at screening, 5 not retrieved, and full-text exclusions of 30 wrong baseline and 15 simulation-only.</code></pre>

        <h2>5. Security, privacy and data handling</h2>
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
        <p>Search queries and paper identifiers (DOIs, arXiv IDs, PMIDs) submitted to <code>/mcp</code> are forwarded only as needed to public scholarly indexes (OpenAlex, arXiv, Crossref, PubMed, Semantic Scholar) to fulfill your request, and results are returned directly to your client. The server processes PRISMA counts without sending them to scholarly indexes.</p>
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
