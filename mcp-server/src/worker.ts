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
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 760px; margin: 48px auto; padding: 0 20px; line-height: 1.6; color: #0f172a; }
    h1 { color: #1d4ed8; margin-bottom: 0.4rem; }
    h2 { margin-top: 2rem; font-size: 1.15rem; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.92em; }
    nav { margin-top: 2.5rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; display: flex; gap: 16px; font-size: 0.92rem; }
    a { color: #1d4ed8; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  ${body}
  <nav>
    <a href="/">Home</a>
    <a href="/support">Support</a>
    <a href="/privacy">Privacy Policy</a>
    <a href="/terms">Terms of Service</a>
    <a href="/health">Health</a>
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
