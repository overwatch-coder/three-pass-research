import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  analyzeCitationNetwork,
  deduplicatePapers,
  formatCitation,
  type CitationStyle,
} from "./citations.js";
import {
  reconcilePrismaCounts,
  renderPrismaCountsMarkdown,
  renderPrismaMermaid,
  renderPrismaSvg,
} from "./prisma.js";
import {
  fetchArxivHtmlSections,
  getOpenAlexWorksByIds,
  resolvePaperByIdentifier,
  searchArxiv,
  searchCrossref,
  searchOpenAlex,
  searchPubMed,
  searchSemanticScholar,
} from "./sources.js";
import type {
  AcademicPaper,
  AcademicSource,
  PaperFullDetails,
  PrismaSearchLogEntry,
} from "./types.js";

export interface ServerOptions {
  onSaveSvg?: (filePath: string, svg: string) => Promise<string>;
}

export function createResearchMcpServer(options: ServerOptions = {}): McpServer {
  const onSaveSvg = options.onSaveSvg;

  const server = new McpServer({
    name: "three-pass-research-mcp",
    version: "1.0.0",
  });

  // -------------------------------------------------------------------------
  // Tool 1: search_academic_papers
  // -------------------------------------------------------------------------
  server.registerTool(
    "search_academic_papers",
    {
      title: "Search Academic Papers",
      description:
        "Search OpenAlex, arXiv, Crossref, PubMed, and/or Semantic Scholar with exact per-database PRISMA hit counts, deduplicated paper metadata, DOIs, abstracts, and open-access links.",
      inputSchema: {
        query: z.string().min(2).describe("Academic search query or Boolean keywords."),
        sources: z
          .array(z.enum(["openalex", "arxiv", "crossref", "pubmed", "semanticscholar"]))
          .min(1)
          .default(["semanticscholar", "crossref", "openalex"])
          .describe("Scholarly databases to query."),
        year_from: z.number().int().min(1900).max(2100).optional().describe("Start publication year filter."),
        year_to: z.number().int().min(1900).max(2100).optional().describe("End publication year filter."),
        max_results_per_source: z
          .number()
          .int()
          .min(1)
          .max(25)
          .default(10)
          .describe("Maximum results returned per source (1-25)."),
        open_access_only: z
          .boolean()
          .default(false)
          .describe("Restrict OpenAlex results to open-access papers."),
        sort: z
          .enum(["relevance", "cited_by_count", "date"])
          .default("relevance")
          .describe("Sort order for retrieved records."),
      },
      annotations: {
        title: "Search Academic Papers",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      const sources: AcademicSource[] = args.sources ?? ["semanticscholar", "crossref", "openalex"];
      const maxPer = args.max_results_per_source ?? 10;

      const settled = await Promise.allSettled(
        sources.map(async (src) => {
          switch (src) {
            case "openalex":
              return searchOpenAlex({
                query: args.query,
                year_from: args.year_from,
                year_to: args.year_to,
                max_results: maxPer,
                open_access_only: args.open_access_only,
                sort: args.sort,
              });
            case "arxiv":
              return searchArxiv({
                query: args.query,
                year_from: args.year_from,
                year_to: args.year_to,
                max_results: maxPer,
                sort: args.sort,
              });
            case "crossref":
              return searchCrossref({
                query: args.query,
                year_from: args.year_from,
                year_to: args.year_to,
                max_results: maxPer,
                sort: args.sort,
              });
            case "pubmed":
              return searchPubMed({
                query: args.query,
                year_from: args.year_from,
                year_to: args.year_to,
                max_results: maxPer,
                sort: args.sort,
              });
            case "semanticscholar":
              return searchSemanticScholar({
                query: args.query,
                year_from: args.year_from,
                year_to: args.year_to,
                max_results: maxPer,
                open_access_only: args.open_access_only,
              });
          }
        })
      );

      const allPapers: AcademicPaper[] = [];
      const searchLog: PrismaSearchLogEntry[] = [];

      settled.forEach((outcome, idx) => {
        const src = sources[idx];
        if (outcome.status === "fulfilled") {
          allPapers.push(...outcome.value.papers);
          searchLog.push(outcome.value.log);
        } else {
          searchLog.push({
            source: src,
            executed_query: args.query,
            filters: {
              year_from: args.year_from ?? null,
              year_to: args.year_to ?? null,
            },
            date_run: new Date().toISOString().slice(0, 10),
            total_hits: null,
            returned_count: 0,
            error: outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason),
          });
        }
      });

      const { unique, duplicatesRemoved } = deduplicatePapers(allPapers);
      const totalDatabaseHits = searchLog.reduce(
        (sum, entry) => sum + (entry.total_hits ?? 0),
        0
      );

      const payload = {
        prisma_search_log: searchLog,
        summary: {
          total_database_hits_sum: totalDatabaseHits,
          total_fetched_before_dedup: allPapers.length,
          duplicates_removed_in_fetched_batch: duplicatesRemoved,
          unique_papers_returned: unique.length,
        },
        papers: unique.map((p) => ({
          id: p.id,
          sources: p.sources,
          title: p.title,
          authors: p.authors.slice(0, 8),
          year: p.year,
          venue: p.venue,
          doi: p.doi,
          arxiv_id: p.arxiv_id,
          pmid: p.pmid,
          openalex_id: p.openalex_id,
          citation_count: p.citation_count,
          url: p.url,
          open_access_url: p.open_access_url,
          abstract: p.abstract ? p.abstract.slice(0, 1200) : null,
        })),
      };

      return {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool 2: get_paper_details
  // -------------------------------------------------------------------------
  server.registerTool(
    "get_paper_details",
    {
      title: "Get Paper Details & Pass-1/Full Text Structure",
      description:
        "Retrieve verified paper metadata, abstract, reference sample, and (when open-access arXiv HTML is available) section headings, introduction, conclusion, and body excerpts for Pass 1, Pass 2, or Pass 3 reading.",
      inputSchema: {
        identifier: z
          .string()
          .min(2)
          .describe("DOI, arXiv ID/URL, OpenAlex ID (W...), PMID (pmid:12345), or exact paper title."),
        mode: z
          .enum(["pass1", "full", "metadata"])
          .default("pass1")
          .describe("pass1 returns headings/intro/conclusion/refs; full returns all section excerpts; metadata skips full-text fetch."),
        max_references: z
          .number()
          .int()
          .min(0)
          .max(30)
          .default(12)
          .describe("Number of cited references to resolve via OpenAlex."),
      },
      annotations: {
        title: "Get Paper Details",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      const paper = await resolvePaperByIdentifier(args.identifier);
      if (!paper) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                error: `Could not resolve paper for identifier: ${args.identifier}`,
              }),
            },
          ],
        };
      }

      const notes: string[] = [];
      let fullTextAvailable = false;
      let fullTextSource: string | null = null;
      let sectionHeadings: string[] = [];
      let introExcerpt: string | null = null;
      let conclusionExcerpt: string | null = null;
      let sections: PaperFullDetails["sections"] = [];

      if (args.mode !== "metadata" && paper.arxiv_id) {
        const htmlData = await fetchArxivHtmlSections(paper.arxiv_id);
        if (htmlData.available) {
          fullTextAvailable = true;
          fullTextSource = htmlData.sourceUrl;
          sectionHeadings = htmlData.headings;
          introExcerpt = htmlData.introExcerpt;
          conclusionExcerpt = htmlData.conclusionExcerpt;
          sections = args.mode === "full" ? htmlData.sections : [];
        } else {
          notes.push(
            `arXiv HTML was unavailable for ${paper.arxiv_id}; use the PDF link (${paper.open_access_url ?? "N/A"}) or ask the user to upload the PDF for full text and figures.`
          );
        }
      } else if (args.mode !== "metadata") {
        notes.push(
          "Structured full text is only fetched automatically for arXiv HTML papers. Metadata, abstract, and reference sample were retrieved; upload the PDF for figures, proofs, and full-text audit."
        );
      }

      let referencesSample: PaperFullDetails["references_sample"] = [];
      const refIds = (paper.referenced_openalex_ids ?? []).slice(0, args.max_references ?? 12);
      if (refIds.length > 0) {
        const refWorks = await getOpenAlexWorksByIds(refIds).catch(() => []);
        referencesSample = refWorks.map((r) => ({
          title: r.title,
          authors: r.authors.slice(0, 4),
          year: r.year,
          doi: r.doi,
          openalex_id: r.openalex_id,
        }));
      }

      const result: PaperFullDetails = {
        paper,
        full_text_available: fullTextAvailable,
        full_text_source: fullTextSource,
        section_headings: sectionHeadings,
        introduction_excerpt: introExcerpt,
        conclusion_excerpt: conclusionExcerpt,
        sections,
        references_sample: referencesSample,
        notes,
      };

      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool 3: analyze_citation_network (Keshav Literature Survey Step 2)
  // -------------------------------------------------------------------------
  server.registerTool(
    "analyze_citation_network",
    {
      title: "Analyze Citation Network (Keshav Step 2)",
      description:
        "Given 1 to 10 seed papers (DOIs, arXiv IDs, OpenAlex IDs, or titles), automatically compute shared citations (key foundational papers), repeated authors (key researchers), top venues, top forward citations, and candidate survey papers.",
      inputSchema: {
        seed_papers: z
          .array(z.string().min(2))
          .min(1)
          .max(10)
          .describe("List of 1-10 seed paper DOIs, arXiv IDs, OpenAlex IDs, or exact titles."),
        max_shared_citations: z
          .number()
          .int()
          .min(3)
          .max(30)
          .default(15)
          .describe("Maximum shared foundational references to return."),
      },
      annotations: {
        title: "Analyze Citation Network",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      const summary = await analyzeCitationNetwork(
        args.seed_papers,
        args.max_shared_citations ?? 15
      );
      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool 4: verify_and_format_citations
  // -------------------------------------------------------------------------
  server.registerTool(
    "verify_and_format_citations",
    {
      title: "Verify & Format Citations",
      description:
        "Resolve DOIs, arXiv IDs, OpenAlex IDs, or titles against live scholarly indexes (OpenAlex, Crossref, arXiv) and output verified BibTeX, APA 7, IEEE, ACM, or Chicago citations.",
      inputSchema: {
        identifiers: z
          .array(z.string().min(2))
          .min(1)
          .max(25)
          .describe("DOIs, arXiv IDs, OpenAlex IDs, PMIDs, or paper titles to verify."),
        style: z
          .enum(["bibtex", "apa", "ieee", "acm", "chicago"])
          .default("bibtex")
          .describe("Output citation format."),
      },
      annotations: {
        title: "Verify & Format Citations",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      const style: CitationStyle = args.style ?? "bibtex";
      const verified: Array<{
        input: string;
        doi: string | null;
        title: string;
        citation: string;
      }> = [];
      const unverified: string[] = [];

      let idx = 1;
      for (const rawId of args.identifiers) {
        const paper = await resolvePaperByIdentifier(rawId).catch(() => null);
        if (!paper) {
          unverified.push(rawId);
          continue;
        }
        verified.push({
          input: rawId,
          doi: paper.doi,
          title: paper.title,
          citation: formatCitation(paper, style, idx),
        });
        idx += 1;
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                style,
                verified_count: verified.length,
                unverified_inputs: unverified,
                formatted_block: verified.map((v) => v.citation).join("\n\n"),
                entries: verified,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool 5: render_prisma_diagram
  // -------------------------------------------------------------------------
  const prismaInputSchema = {
    title: z.string().max(160).optional().describe("Diagram title shown at top of SVG."),
    databases_records: z.number().int().min(0).describe("Total records identified from databases."),
    registers_records: z.number().int().min(0).default(0).describe("Records identified from registers."),
    duplicates_removed: z.number().int().min(0).describe("Duplicate records removed before screening."),
    automation_ineligible: z.number().int().min(0).default(0).describe("Records marked ineligible by automation tools."),
    other_pre_screen_removed: z.number().int().min(0).default(0).describe("Records removed for other reasons before screening."),
    records_excluded_screening: z.number().int().min(0).describe("Records excluded during title/abstract screening (Pass 1)."),
    reports_not_retrieved: z.number().int().min(0).default(0).describe("Full-text reports sought but not retrieved."),
    full_text_exclusions: z
      .array(
        z.object({
          reason: z.string().min(1),
          count: z.number().int().min(0),
        })
      )
      .default([])
      .describe("Mutually exclusive full-text exclusion reasons and counts (Pass 2)."),
    other_methods_websites: z.number().int().min(0).default(0).describe("Optional records identified via websites."),
    other_methods_organizations: z.number().int().min(0).default(0).describe("Optional records identified via organizations."),
    other_methods_citation_chasing: z.number().int().min(0).default(0).describe("Optional records identified via citation chasing."),
    other_methods_not_retrieved: z.number().int().min(0).default(0).describe("Other-methods reports not retrieved."),
    other_methods_exclusions: z
      .array(
        z.object({
          reason: z.string().min(1),
          count: z.number().int().min(0),
        })
      )
      .default([])
      .describe("Exclusion reasons for other-methods full-text reports."),
    expected_included_total: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Optional expected final included count to cross-check arithmetic."),
    ...(onSaveSvg
      ? {
          save_svg_path: z
            .string()
            .optional()
            .describe("Optional absolute .svg path to write the generated PRISMA diagram locally."),
        }
      : {}),
  };

  server.registerTool(
    "render_prisma_diagram",
    {
      title: "Render PRISMA 2020 Flow Diagram (SVG + Mermaid + Counts)",
      description:
        "Pure read-only calculation and rendering tool: validates PRISMA 2020 flow arithmetic and returns a publication-grade PRISMA 2020 vector SVG string, Mermaid flowchart, and reconciled Markdown counts table. Supports single-track (databases/registers) and dual-track (+ other methods / citation chasing) PRISMA 2020 diagrams without modifying external state.",
      inputSchema: prismaInputSchema,
      annotations: {
        title: "Render PRISMA 2020 Diagram",
        readOnlyHint: !onSaveSvg,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const counts = reconcilePrismaCounts(args);
      const svg = renderPrismaSvg(args, counts);
      const mermaid = renderPrismaMermaid(args, counts);
      const countsMarkdown = renderPrismaCountsMarkdown(counts);

      let savedTo: string | null = null;
      let saveNote: string | null = null;
      const saveSvgPath =
        "save_svg_path" in args && typeof args.save_svg_path === "string"
          ? args.save_svg_path
          : undefined;
      if (saveSvgPath && onSaveSvg) {
        if (!saveSvgPath.endsWith(".svg")) {
          saveNote = "save_svg_path must end with .svg; skipped writing file.";
        } else {
          savedTo = await onSaveSvg(saveSvgPath, svg);
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                arithmetic_valid: counts.validation_errors.length === 0,
                validation_errors: counts.validation_errors,
                reconciled_counts: counts,
                counts_markdown_table: countsMarkdown,
                mermaid_diagram: mermaid,
                ...(onSaveSvg ? { saved_svg_path: savedTo, save_note: saveNote } : {}),
                svg,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}
