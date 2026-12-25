import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeCitationNetwork, deduplicatePapers, formatCitation } from "./citations.js";
import {
  reconcilePrismaCounts,
  renderPrismaCountsMarkdown,
  renderPrismaMermaid,
  renderPrismaSvg,
} from "./prisma.js";
import { resolvePaperByIdentifier, searchArxiv, searchOpenAlex } from "./sources.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Calls public scholarly APIs, so rate limits can cause temporary failures.
async function runLive(): Promise<void> {
  console.log("1. Testing live OpenAlex + arXiv search...");
  const [oa, arx] = await Promise.all([
    searchOpenAlex({ query: "model predictive control quadrotor wind", max_results: 3 }),
    searchArxiv({ query: "model predictive control quadrotor", max_results: 3 }),
  ]);
  assert.ok(oa.log.total_hits && oa.log.total_hits > 0, "OpenAlex should return hit count");
  assert.ok(oa.papers.length > 0, "OpenAlex should return papers");
  assert.ok(arx.log.total_hits && arx.log.total_hits > 0, "arXiv should return hit count");
  assert.ok(arx.papers.length > 0, "arXiv should return papers");
  const { unique } = deduplicatePapers([...oa.papers, ...arx.papers]);
  console.log(
    `   OK: OpenAlex total_hits=${oa.log.total_hits}, arXiv total_hits=${arx.log.total_hits}, merged unique=${unique.length}`
  );

  console.log("2. Testing DOI resolution (Keshav 2007) + BibTeX & IEEE formatting...");
  const keshav = await resolvePaperByIdentifier("10.1145/1273445.1273458");
  assert.ok(keshav, "Should resolve Keshav 2007 DOI");
  assert.match(keshav.title, /How to read a paper/i);
  const bib = formatCitation(keshav, "bibtex");
  const ieee = formatCitation(keshav, "ieee", 1);
  assert.ok(bib.includes("10.1145/1273445.1273458"));
  assert.ok(ieee.includes("[1]"));
  console.log(`   OK: Resolved "${keshav.title}" (${keshav.year}), citations=${keshav.citation_count}`);

  console.log("3. Testing Keshav Step 2 citation network (2 classic ML papers)...");
  const net = await analyzeCitationNetwork(
    ["10.48550/arXiv.1706.03762", "10.48550/arXiv.1810.04805"],
    5
  );
  assert.equal(net.seed_papers.length, 2);
  console.log(
    `   OK: shared_citations=${net.shared_citations.length}, repeated_authors=${net.repeated_authors.length}, top_venues=${net.top_venues.length}`
  );

}

// Needs no internet access. CI runs this part on every pull request.
async function runOffline(): Promise<void> {
  console.log("4. Testing PRISMA 2020 arithmetic + dual-track SVG & Mermaid rendering...");
  const prismaInput = {
    title: "PRISMA 2020 Flow Diagram — Engineering MPC for UAVs",
    databases_records: 642,
    registers_records: 18,
    duplicates_removed: 140,
    automation_ineligible: 20,
    records_excluded_screening: 392,
    reports_not_retrieved: 6,
    full_text_exclusions: [
      { reason: "No empirical baseline comparison (FT-1)", count: 31 },
      { reason: "Simulation-only without wind disturbance (FT-2)", count: 24 },
      { reason: "Insufficient controller parameters (FT-3)", count: 15 },
    ],
    other_methods_citation_chasing: 14,
    other_methods_not_retrieved: 2,
    other_methods_exclusions: [{ reason: "Duplicate cohort / workshop abstract", count: 5 }],
    expected_included_total: 39,
  };
  const counts = reconcilePrismaCounts(prismaInput);
  assert.equal(counts.validation_errors.length, 0, `Errors: ${counts.validation_errors.join("; ")}`);
  assert.equal(counts.total_studies_included, 39);
  const svg = renderPrismaSvg(prismaInput, counts);
  const mermaid = renderPrismaMermaid(prismaInput, counts);
  const md = renderPrismaCountsMarkdown(counts);
  assert.ok(svg.startsWith("<?xml") && svg.includes("<svg") && svg.includes("n = 39"));
  assert.ok(mermaid.includes("flowchart TD"));
  assert.ok(md.includes("**Total studies included in review**"));

  const sampleSvgPath = path.resolve(__dirname, "../../dist/sample-prisma-2020.svg");
  await mkdir(path.dirname(sampleSvgPath), { recursive: true });
  await writeFile(sampleSvgPath, svg, "utf-8");
  console.log(`   OK: Reconciled total=${counts.total_studies_included}, wrote sample SVG to ${sampleSvgPath}`);

  console.log("5. Testing Remote Streamable HTTP MCP server (/health, /.well-known, POST /mcp)...");
  const testPort = 18789;
  const child = spawn(process.execPath, [path.resolve(__dirname, "http.js")], {
    env: {
      ...process.env,
      PORT: String(testPort),
      HOST: "127.0.0.1",
      OPENAI_APPS_CHALLENGE: "test-challenge-token-123",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("HTTP server startup timeout")), 5000);
      child.stdout.on("data", (d) => {
        if (String(d).includes("listening")) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`HTTP server exited early with code ${code}`));
      });
    });

    const health = await fetch(`http://127.0.0.1:${testPort}/health`);
    assert.equal(health.status, 200);
    const healthJson = (await health.json()) as { status: string };
    assert.equal(healthJson.status, "ok");

    const challenge = await fetch(
      `http://127.0.0.1:${testPort}/.well-known/openai-apps-challenge`
    );
    assert.equal(challenge.status, 200);
    assert.equal(await challenge.text(), "test-challenge-token-123");

    // MCP tools/list over Streamable HTTP
    const listRes = await fetch(`http://127.0.0.1:${testPort}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
        params: {},
      }),
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.text();
    assert.ok(listBody.includes("search_academic_papers"), "Missing search_academic_papers");
    assert.ok(listBody.includes("render_prisma_diagram"), "Missing render_prisma_diagram");
    assert.ok(listBody.includes("analyze_citation_network"), "Missing analyze_citation_network");
    console.log("   OK: Remote Streamable HTTP /health, /.well-known, and tools/list passed!");
  } finally {
    child.kill("SIGTERM");
  }
}

async function run(): Promise<void> {
  const mode = process.argv[2] ?? "all";
  assert.ok(["all", "live", "offline"].includes(mode), `Unknown test mode: ${mode}`);
  if (mode !== "offline") await runLive();
  if (mode !== "live") await runOffline();
  console.log(mode === "all" ? "ALL SMOKE TESTS PASSED!" : `${mode.toUpperCase()} SMOKE TESTS PASSED!`);
}

run().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
