import type {
  AcademicPaper,
  AcademicSource,
  PaperSection,
  PrismaSearchLogEntry,
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 15_000;

export interface RuntimeEnv {
  OPENALEX_EMAIL?: string;
  OPENALEX_API_KEY?: string;
  CROSSREF_MAILTO?: string;
  NCBI_API_KEY?: string;
  SEMANTIC_SCHOLAR_API_KEY?: string;
}

let runtimeEnv: RuntimeEnv = {};

export function configureRuntimeEnv(env: RuntimeEnv): void {
  runtimeEnv = { ...runtimeEnv, ...env };
}

function getEnv(key: keyof RuntimeEnv): string | undefined {
  const fromRuntime = runtimeEnv[key];
  if (fromRuntime && fromRuntime.trim()) return fromRuntime.trim();
  const procEnv =
    typeof process !== "undefined" && process.env ? process.env[key] : undefined;
  return procEnv && procEnv.trim() ? procEnv.trim() : undefined;
}

function getUserAgent(): string {
  const email = getEnv("OPENALEX_EMAIL") || getEnv("CROSSREF_MAILTO") || "";
  const contact = email ? ` (mailto:${email})` : "";
  return `three-pass-research-mcp/1.0.0${contact}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = new Headers(init.headers);
    if (!headers.has("User-Agent")) {
      headers.set("User-Agent", getUserAgent());
    }
    return await fetch(url, { ...init, headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function cleanDoi(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
  return trimmed.length > 0 ? trimmed.toLowerCase() : null;
}

export function cleanArxivId(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw
    .trim()
    .replace(/^https?:\/\/arxiv\.org\/(abs|pdf|html)\//i, "")
    .replace(/^arxiv:\s*/i, "")
    .replace(/\.pdf$/i, "");
  return trimmed.length > 0 ? trimmed : null;
}

export function reconstructOpenAlexAbstract(
  invertedIndex?: Record<string, number[]> | null
): string | null {
  if (!invertedIndex || typeof invertedIndex !== "object") return null;
  let maxPos = -1;
  for (const positions of Object.values(invertedIndex)) {
    for (const p of positions) {
      if (p > maxPos) maxPos = p;
    }
  }
  if (maxPos < 0) return null;
  const words = new Array<string>(maxPos + 1).fill("");
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const p of positions) {
      words[p] = word;
    }
  }
  const text = words.filter(Boolean).join(" ").trim();
  return text.length > 0 ? text : null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#([0-9]+);/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
}

function stripTags(html: string): string {
  return decodeXmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

// ---------------------------------------------------------------------------
// OpenAlex
// ---------------------------------------------------------------------------

interface OpenAlexWork {
  id?: string;
  doi?: string | null;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  type?: string | null;
  cited_by_count?: number | null;
  authorships?: Array<{ author?: { display_name?: string | null } }>;
  primary_location?: {
    landing_page_url?: string | null;
    pdf_url?: string | null;
    source?: { display_name?: string | null } | null;
  } | null;
  open_access?: { oa_url?: string | null } | null;
  ids?: {
    openalex?: string;
    doi?: string;
    pmid?: string;
  };
  abstract_inverted_index?: Record<string, number[]> | null;
  referenced_works?: string[];
}

export function normalizeOpenAlexWork(work: OpenAlexWork): AcademicPaper {
  const openalexId = work.id ? work.id.replace("https://openalex.org/", "") : null;
  const doi = cleanDoi(work.doi ?? work.ids?.doi ?? null);
  let arxivId: string | null = null;
  if (doi && doi.startsWith("10.48550/arxiv.")) {
    arxivId = doi.replace("10.48550/arxiv.", "");
  }
  const pmid = work.ids?.pmid
    ? work.ids.pmid.replace(/^https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\//i, "").replace(/\/$/, "")
    : null;
  const authors = (work.authorships ?? [])
    .map((a) => a.author?.display_name?.trim())
    .filter((n): n is string => Boolean(n));

  return {
    id: openalexId ?? doi ?? `openalex:${work.display_name ?? "unknown"}`,
    sources: ["openalex"],
    title: (work.display_name ?? work.title ?? "Untitled").trim(),
    authors,
    year: work.publication_year ?? null,
    venue: work.primary_location?.source?.display_name ?? null,
    doi,
    arxiv_id: arxivId,
    pmid,
    openalex_id: openalexId,
    url: work.primary_location?.landing_page_url ?? (doi ? `https://doi.org/${doi}` : work.id ?? null),
    open_access_url: work.open_access?.oa_url ?? work.primary_location?.pdf_url ?? null,
    citation_count: work.cited_by_count ?? null,
    publication_type: work.type ?? null,
    abstract: reconstructOpenAlexAbstract(work.abstract_inverted_index),
    referenced_openalex_ids: (work.referenced_works ?? []).map((u) =>
      u.replace("https://openalex.org/", "")
    ),
  };
}

function openAlexHeaders(): Record<string, string> {
  const key = getEnv("OPENALEX_API_KEY");
  return key ? { Authorization: `Bearer ${key}` } : {};
}

export async function searchOpenAlex(params: {
  query: string;
  year_from?: number;
  year_to?: number;
  max_results: number;
  open_access_only?: boolean;
  sort?: "relevance" | "cited_by_count" | "date";
}): Promise<{ papers: AcademicPaper[]; log: PrismaSearchLogEntry }> {
  const dateRun = new Date().toISOString().slice(0, 10);
  const qs = new URLSearchParams();
  qs.set("search", params.query);
  qs.set("per-page", String(Math.min(25, Math.max(1, params.max_results))));

  const filters: string[] = [];
  if (params.year_from && params.year_to) {
    filters.push(`publication_year:${params.year_from}-${params.year_to}`);
  } else if (params.year_from) {
    filters.push(`from_publication_date:${params.year_from}-01-01`);
  } else if (params.year_to) {
    filters.push(`to_publication_date:${params.year_to}-12-31`);
  }
  if (params.open_access_only) {
    filters.push("is_oa:true");
  }
  if (filters.length > 0) {
    qs.set("filter", filters.join(","));
  }
  if (params.sort === "cited_by_count") {
    qs.set("sort", "cited_by_count:desc");
  } else if (params.sort === "date") {
    qs.set("sort", "publication_date:desc");
  }
  const oaEmail = getEnv("OPENALEX_EMAIL");
  if (oaEmail) {
    qs.set("mailto", oaEmail);
  }

  const url = `https://api.openalex.org/works?${qs.toString()}`;
  const res = await fetchWithTimeout(url, { headers: openAlexHeaders() });
  if (!res.ok) {
    throw new Error(`OpenAlex HTTP ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    meta?: { count?: number };
    results?: OpenAlexWork[];
  };
  const papers = (data.results ?? []).map(normalizeOpenAlexWork);
  return {
    papers,
    log: {
      source: "openalex",
      executed_query: params.query,
      filters: {
        year_from: params.year_from ?? null,
        year_to: params.year_to ?? null,
        open_access_only: Boolean(params.open_access_only),
        sort: params.sort ?? "relevance",
      },
      date_run: dateRun,
      total_hits: data.meta?.count ?? null,
      returned_count: papers.length,
    },
  };
}

export async function getOpenAlexWork(identifier: string): Promise<AcademicPaper | null> {
  const oaEmail = getEnv("OPENALEX_EMAIL");
  const mailto = oaEmail ? `?mailto=${encodeURIComponent(oaEmail)}` : "";
  let url: string;
  if (/^W\d+$/i.test(identifier.trim())) {
    url = `https://api.openalex.org/works/${identifier.trim().toUpperCase()}${mailto}`;
  } else if (/^https?:\/\/openalex\.org\/W\d+/i.test(identifier.trim())) {
    const id = identifier.trim().replace(/^https?:\/\/openalex\.org\//i, "");
    url = `https://api.openalex.org/works/${id}${mailto}`;
  } else {
    const doi = cleanDoi(identifier);
    if (!doi) return null;
    url = `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}${mailto}`;
  }
  const res = await fetchWithTimeout(url, { headers: openAlexHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const work = (await res.json()) as OpenAlexWork;
  return normalizeOpenAlexWork(work);
}

export async function getOpenAlexWorksByIds(ids: string[]): Promise<AcademicPaper[]> {
  if (ids.length === 0) return [];
  const results: AcademicPaper[] = [];
  const chunkSize = 50;
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    const qs = new URLSearchParams();
    qs.set("filter", `openalex:${chunk.join("|")}`);
    qs.set("per-page", String(chunk.length));
    if (process.env.OPENALEX_EMAIL) {
      qs.set("mailto", process.env.OPENALEX_EMAIL);
    }
    const res = await fetchWithTimeout(`https://api.openalex.org/works?${qs.toString()}`, {
      headers: openAlexHeaders(),
    });
    if (!res.ok) continue;
    const data = (await res.json()) as { results?: OpenAlexWork[] };
    for (const w of data.results ?? []) {
      results.push(normalizeOpenAlexWork(w));
    }
  }
  return results;
}

export async function getOpenAlexForwardCitations(
  openalexId: string,
  limit = 10
): Promise<AcademicPaper[]> {
  const qs = new URLSearchParams();
  qs.set("filter", `cites:${openalexId}`);
  qs.set("sort", "cited_by_count:desc");
  qs.set("per-page", String(Math.min(25, limit)));
  const oaEmail = getEnv("OPENALEX_EMAIL");
  if (oaEmail) {
    qs.set("mailto", oaEmail);
  }
  const res = await fetchWithTimeout(`https://api.openalex.org/works?${qs.toString()}`, {
    headers: openAlexHeaders(),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: OpenAlexWork[] };
  return (data.results ?? []).map(normalizeOpenAlexWork);
}

// ---------------------------------------------------------------------------
// arXiv
// ---------------------------------------------------------------------------

function extractXmlTag(block: string, tag: string): string | null {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1].replace(/\s+/g, " ").trim()) : null;
}

function parseArxivAtom(xml: string): { totalHits: number | null; papers: AcademicPaper[] } {
  const totalStr = extractXmlTag(xml, "opensearch:totalResults");
  const totalHits = totalStr !== null && /^\d+$/.test(totalStr) ? parseInt(totalStr, 10) : null;
  const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];

  const papers: AcademicPaper[] = [];
  for (const entry of entryMatches) {
    const idUrl = extractXmlTag(entry, "id") ?? "";
    const arxivId = cleanArxivId(idUrl);
    if (!arxivId) continue;

    const title = extractXmlTag(entry, "title") ?? "Untitled";
    const summary = extractXmlTag(entry, "summary");
    const published = extractXmlTag(entry, "published");
    const year = published && /^\d{4}/.test(published) ? parseInt(published.slice(0, 4), 10) : null;

    const authorMatches = entry.match(/<author>[\s\S]*?<\/author>/gi) ?? [];
    const authors = authorMatches
      .map((a) => extractXmlTag(a, "name"))
      .filter((n): n is string => Boolean(n));

    const doiTag = extractXmlTag(entry, "arxiv:doi");
    const doi = cleanDoi(doiTag) ?? `10.48550/arxiv.${arxivId.replace(/v\d+$/i, "")}`;
    const primaryCatMatch = entry.match(/<arxiv:primary_category[^>]*term="([^"]+)"/i);
    const category = primaryCatMatch ? `arXiv (${primaryCatMatch[1]})` : "arXiv";

    papers.push({
      id: `arxiv:${arxivId}`,
      sources: ["arxiv"],
      title,
      authors,
      year,
      venue: category,
      doi,
      arxiv_id: arxivId,
      pmid: null,
      openalex_id: null,
      url: `https://arxiv.org/abs/${arxivId}`,
      open_access_url: `https://arxiv.org/pdf/${arxivId}.pdf`,
      citation_count: null,
      publication_type: "preprint",
      abstract: summary,
    });
  }
  return { totalHits, papers };
}

export async function searchArxiv(params: {
  query: string;
  year_from?: number;
  year_to?: number;
  max_results: number;
  sort?: "relevance" | "cited_by_count" | "date";
}): Promise<{ papers: AcademicPaper[]; log: PrismaSearchLogEntry }> {
  const dateRun = new Date().toISOString().slice(0, 10);
  const rawQuery = params.query.trim();
  const hasFieldPrefix = /\b(ti|au|abs|co|jr|cat|all):/i.test(rawQuery);
  let searchQuery = hasFieldPrefix ? rawQuery : `all:(${rawQuery})`;

  if (params.year_from || params.year_to) {
    const start = `${params.year_from ?? 1991}01010000`;
    const end = `${params.year_to ?? new Date().getUTCFullYear()}12312359`;
    searchQuery = `(${searchQuery}) AND submittedDate:[${start} TO ${end}]`;
  }

  const qs = new URLSearchParams();
  qs.set("search_query", searchQuery);
  qs.set("start", "0");
  qs.set("max_results", String(Math.min(25, Math.max(1, params.max_results))));
  qs.set("sortBy", params.sort === "date" ? "submittedDate" : "relevance");
  qs.set("sortOrder", "descending");

  const res = await fetchWithTimeout(`https://export.arxiv.org/api/query?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`arXiv HTTP ${res.status}`);
  }
  const xml = await res.text();
  const { totalHits, papers } = parseArxivAtom(xml);
  return {
    papers,
    log: {
      source: "arxiv",
      executed_query: searchQuery,
      filters: {
        year_from: params.year_from ?? null,
        year_to: params.year_to ?? null,
        sort: params.sort ?? "relevance",
      },
      date_run: dateRun,
      total_hits: totalHits,
      returned_count: papers.length,
    },
  };
}

export async function getArxivPaper(arxivId: string): Promise<AcademicPaper | null> {
  const id = cleanArxivId(arxivId);
  if (!id) return null;
  const res = await fetchWithTimeout(
    `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(id)}`
  );
  if (!res.ok) return null;
  const xml = await res.text();
  const { papers } = parseArxivAtom(xml);
  return papers[0] ?? null;
}

export async function fetchArxivHtmlSections(arxivId: string): Promise<{
  available: boolean;
  sourceUrl: string | null;
  headings: string[];
  sections: PaperSection[];
  introExcerpt: string | null;
  conclusionExcerpt: string | null;
}> {
  const cleanId = cleanArxivId(arxivId);
  if (!cleanId) {
    return {
      available: false,
      sourceUrl: null,
      headings: [],
      sections: [],
      introExcerpt: null,
      conclusionExcerpt: null,
    };
  }
  const htmlUrl = `https://arxiv.org/html/${cleanId}`;
  try {
    const res = await fetchWithTimeout(htmlUrl, {}, 12_000);
    if (!res.ok) {
      return {
        available: false,
        sourceUrl: null,
        headings: [],
        sections: [],
        introExcerpt: null,
        conclusionExcerpt: null,
      };
    }
    const html = await res.text();
    const sectionBlocks = html.match(/<section\b[^>]*>[\s\S]*?<\/section>/gi) ?? [];
    const sections: PaperSection[] = [];
    const headings: string[] = [];

    for (const block of sectionBlocks.slice(0, 35)) {
      const hMatch = block.match(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/i);
      if (!hMatch) continue;
      const level = parseInt(hMatch[1], 10);
      const heading = stripTags(hMatch[2]);
      if (!heading || heading.length > 160) continue;
      headings.push(heading);
      const bodyText = stripTags(block.replace(hMatch[0], " "));
      sections.push({
        heading,
        level,
        text_excerpt: bodyText.slice(0, 1800),
      });
    }

    const introSec = sections.find((s) => /intro/i.test(s.heading));
    const conclSec = sections.find((s) => /(conclu|summary|discussion)/i.test(s.heading));
    return {
      available: sections.length > 0,
      sourceUrl: htmlUrl,
      headings,
      sections,
      introExcerpt: introSec ? introSec.text_excerpt.slice(0, 1500) : null,
      conclusionExcerpt: conclSec ? conclSec.text_excerpt.slice(0, 1500) : null,
    };
  } catch {
    return {
      available: false,
      sourceUrl: null,
      headings: [],
      sections: [],
      introExcerpt: null,
      conclusionExcerpt: null,
    };
  }
}

// ---------------------------------------------------------------------------
// Crossref
// ---------------------------------------------------------------------------

interface CrossrefItem {
  DOI?: string;
  title?: string[];
  author?: Array<{ given?: string; family?: string; name?: string }>;
  "container-title"?: string[];
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  created?: { "date-parts"?: number[][] };
  "is-referenced-by-count"?: number;
  type?: string;
  URL?: string;
  abstract?: string;
  reference?: Array<{ DOI?: string }>;
}

function normalizeCrossrefItem(item: CrossrefItem): AcademicPaper {
  const doi = cleanDoi(item.DOI);
  const dateParts =
    item.published?.["date-parts"]?.[0] ??
    item["published-print"]?.["date-parts"]?.[0] ??
    item["published-online"]?.["date-parts"]?.[0] ??
    item.created?.["date-parts"]?.[0];
  const year = dateParts && typeof dateParts[0] === "number" ? dateParts[0] : null;
  const authors = (item.author ?? [])
    .map((a) => (a.name ? a.name : [a.given, a.family].filter(Boolean).join(" ")).trim())
    .filter(Boolean);

  return {
    id: doi ? `doi:${doi}` : `crossref:${item.title?.[0] ?? "unknown"}`,
    sources: ["crossref"],
    title: (item.title?.[0] ?? "Untitled").trim(),
    authors,
    year,
    venue: item["container-title"]?.[0] ?? null,
    doi,
    arxiv_id: doi && doi.startsWith("10.48550/arxiv.") ? doi.replace("10.48550/arxiv.", "") : null,
    pmid: null,
    openalex_id: null,
    url: item.URL ?? (doi ? `https://doi.org/${doi}` : null),
    open_access_url: null,
    citation_count: item["is-referenced-by-count"] ?? null,
    publication_type: item.type ?? null,
    abstract: item.abstract ? stripTags(item.abstract) : null,
    referenced_dois: (item.reference ?? [])
      .map((r) => cleanDoi(r.DOI))
      .filter((d): d is string => Boolean(d)),
  };
}

export async function searchCrossref(params: {
  query: string;
  year_from?: number;
  year_to?: number;
  max_results: number;
  sort?: "relevance" | "cited_by_count" | "date";
}): Promise<{ papers: AcademicPaper[]; log: PrismaSearchLogEntry }> {
  const dateRun = new Date().toISOString().slice(0, 10);
  const qs = new URLSearchParams();
  qs.set("query", params.query);
  qs.set("rows", String(Math.min(25, Math.max(1, params.max_results))));
  const filters: string[] = [];
  if (params.year_from) filters.push(`from-pub-date:${params.year_from}-01-01`);
  if (params.year_to) filters.push(`until-pub-date:${params.year_to}-12-31`);
  if (filters.length > 0) qs.set("filter", filters.join(","));
  if (params.sort === "cited_by_count") qs.set("sort", "is-referenced-by-count");
  else if (params.sort === "date") qs.set("sort", "published");

  const res = await fetchWithTimeout(`https://api.crossref.org/works?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`Crossref HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    message?: { "total-results"?: number; items?: CrossrefItem[] };
  };
  const papers = (data.message?.items ?? []).map(normalizeCrossrefItem);
  return {
    papers,
    log: {
      source: "crossref",
      executed_query: params.query,
      filters: {
        year_from: params.year_from ?? null,
        year_to: params.year_to ?? null,
        sort: params.sort ?? "relevance",
      },
      date_run: dateRun,
      total_hits: data.message?.["total-results"] ?? null,
      returned_count: papers.length,
    },
  };
}

export async function getCrossrefWork(doiInput: string): Promise<AcademicPaper | null> {
  const doi = cleanDoi(doiInput);
  if (!doi) return null;
  const res = await fetchWithTimeout(
    `https://api.crossref.org/works/${encodeURIComponent(doi)}`
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { message?: CrossrefItem };
  return data.message ? normalizeCrossrefItem(data.message) : null;
}

// ---------------------------------------------------------------------------
// PubMed (NCBI E-utilities)
// ---------------------------------------------------------------------------

export async function searchPubMed(params: {
  query: string;
  year_from?: number;
  year_to?: number;
  max_results: number;
  sort?: "relevance" | "cited_by_count" | "date";
}): Promise<{ papers: AcademicPaper[]; log: PrismaSearchLogEntry }> {
  const dateRun = new Date().toISOString().slice(0, 10);
  let term = params.query.trim();
  if (params.year_from || params.year_to) {
    const start = params.year_from ?? 1900;
    const end = params.year_to ?? new Date().getUTCFullYear();
    term = `(${term}) AND (${start}:${end}[dp])`;
  }

  const esearchQs = new URLSearchParams({
    db: "pubmed",
    term,
    retmode: "json",
    retmax: String(Math.min(25, Math.max(1, params.max_results))),
    sort: params.sort === "date" ? "pub_date" : "relevance",
  });
    const ncbiKey = getEnv("NCBI_API_KEY");
  if (ncbiKey) {
    esearchQs.set("api_key", ncbiKey);
  }

  const searchRes = await fetchWithTimeout(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${esearchQs.toString()}`
  );
  if (!searchRes.ok) {
    throw new Error(`PubMed esearch HTTP ${searchRes.status}`);
  }
  const searchData = (await searchRes.json()) as {
    esearchresult?: { count?: string; idlist?: string[] };
  };
  const totalHits = searchData.esearchresult?.count
    ? parseInt(searchData.esearchresult.count, 10)
    : null;
  const idList = searchData.esearchresult?.idlist ?? [];
  if (idList.length === 0) {
    return {
      papers: [],
      log: {
        source: "pubmed",
        executed_query: term,
        filters: { year_from: params.year_from ?? null, year_to: params.year_to ?? null },
        date_run: dateRun,
        total_hits: totalHits,
        returned_count: 0,
      },
    };
  }

  const papers = await fetchPubMedArticles(idList);
  return {
    papers,
    log: {
      source: "pubmed",
      executed_query: term,
      filters: { year_from: params.year_from ?? null, year_to: params.year_to ?? null },
      date_run: dateRun,
      total_hits: totalHits,
      returned_count: papers.length,
    },
  };
}

export async function fetchPubMedArticles(pmids: string[]): Promise<AcademicPaper[]> {
  if (pmids.length === 0) return [];
  const qs = new URLSearchParams({
    db: "pubmed",
    id: pmids.join(","),
    retmode: "xml",
  });
  const ncbiKey = getEnv("NCBI_API_KEY");
  if (ncbiKey) {
    qs.set("api_key", ncbiKey);
  }
  const res = await fetchWithTimeout(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${qs.toString()}`
  );
  if (!res.ok) return [];
  const xml = await res.text();
  const articleBlocks = xml.match(/<PubmedArticle>[\s\S]*?<\/PubmedArticle>/gi) ?? [];

  const papers: AcademicPaper[] = [];
  for (const block of articleBlocks) {
    const pmid = extractXmlTag(block, "PMID");
    if (!pmid) continue;
    const title = stripTags(extractXmlTag(block, "ArticleTitle") ?? "Untitled");
    const journal = extractXmlTag(block, "Title") ?? extractXmlTag(block, "ISOAbbreviation");
    const yearStr =
      block.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/i)?.[1] ??
      block.match(/<MedlineDate>(\d{4})/i)?.[1] ??
      null;
    const year = yearStr ? parseInt(yearStr, 10) : null;

    const doiMatch = block.match(/<ArticleId\s+IdType="doi">([^<]+)<\/ArticleId>/i);
    const doi = cleanDoi(doiMatch ? doiMatch[1] : null);

    const authorBlocks = block.match(/<Author\b[^>]*>[\s\S]*?<\/Author>/gi) ?? [];
    const authors = authorBlocks
      .map((a) => {
        const fore = extractXmlTag(a, "ForeName");
        const last = extractXmlTag(a, "LastName");
        const collective = extractXmlTag(a, "CollectiveName");
        return collective || [fore, last].filter(Boolean).join(" ").trim();
      })
      .filter(Boolean);

    const abstractParts = (block.match(/<AbstractText\b[^>]*>[\s\S]*?<\/AbstractText>/gi) ?? [])
      .map((part) => stripTags(part))
      .filter(Boolean);

    papers.push({
      id: `pmid:${pmid}`,
      sources: ["pubmed"],
      title,
      authors,
      year,
      venue: journal,
      doi,
      arxiv_id: null,
      pmid,
      openalex_id: null,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      open_access_url: null,
      citation_count: null,
      publication_type: "journal-article",
      abstract: abstractParts.length > 0 ? abstractParts.join(" ") : null,
    });
  }
  return papers;
}

// ---------------------------------------------------------------------------
// Semantic Scholar Graph API (supports optional SEMANTIC_SCHOLAR_API_KEY)
// ---------------------------------------------------------------------------

interface SemanticScholarPaper {
  paperId?: string;
  title?: string | null;
  abstract?: string | null;
  year?: number | null;
  venue?: string | null;
  citationCount?: number | null;
  url?: string | null;
  openAccessPdf?: { url?: string | null } | null;
  externalIds?: {
    DOI?: string;
    ArXiv?: string;
    PubMed?: string;
  } | null;
  publicationTypes?: string[] | null;
  authors?: Array<{ name?: string | null }>;
}

function normalizeSemanticScholarPaper(item: SemanticScholarPaper): AcademicPaper {
  const doi = cleanDoi(item.externalIds?.DOI ?? null);
  const arxivId = cleanArxivId(item.externalIds?.ArXiv ?? null);
  const pmid = item.externalIds?.PubMed ?? null;
  const authors = (item.authors ?? [])
    .map((a) => a.name?.trim())
    .filter((n): n is string => Boolean(n));

  return {
    id: item.paperId ? `s2:${item.paperId}` : doi ? `doi:${doi}` : `s2:${item.title ?? "unknown"}`,
    sources: ["semanticscholar"],
    title: (item.title ?? "Untitled").trim(),
    authors,
    year: item.year ?? null,
    venue: item.venue || null,
    doi,
    arxiv_id: arxivId,
    pmid,
    openalex_id: null,
    url: item.url ?? (doi ? `https://doi.org/${doi}` : null),
    open_access_url: item.openAccessPdf?.url ?? null,
    citation_count: item.citationCount ?? null,
    publication_type: item.publicationTypes?.[0] ?? null,
    abstract: item.abstract ?? null,
  };
}

export async function searchSemanticScholar(params: {
  query: string;
  year_from?: number;
  year_to?: number;
  max_results: number;
  open_access_only?: boolean;
}): Promise<{ papers: AcademicPaper[]; log: PrismaSearchLogEntry }> {
  const dateRun = new Date().toISOString().slice(0, 10);
  const qs = new URLSearchParams({
    query: params.query,
    limit: String(Math.min(25, Math.max(1, params.max_results))),
    fields:
      "paperId,title,abstract,year,venue,citationCount,url,openAccessPdf,externalIds,publicationTypes,authors",
  });
  if (params.year_from || params.year_to) {
    qs.set("year", `${params.year_from ?? ""}-${params.year_to ?? ""}`);
  }
  if (params.open_access_only) {
    qs.set("openAccessPdf", "");
  }

  const headers: Record<string, string> = {};
  const s2Key = getEnv("SEMANTIC_SCHOLAR_API_KEY");
  if (s2Key) {
    headers["x-api-key"] = s2Key;
  }

  const res = await fetchWithTimeout(
    `https://api.semanticscholar.org/graph/v1/paper/search?${qs.toString()}`,
    { headers }
  );
  if (!res.ok) {
    throw new Error(`Semantic Scholar HTTP ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    total?: number;
    data?: SemanticScholarPaper[];
  };
  const papers = (data.data ?? []).map(normalizeSemanticScholarPaper);
  return {
    papers,
    log: {
      source: "semanticscholar",
      executed_query: params.query,
      filters: {
        year_from: params.year_from ?? null,
        year_to: params.year_to ?? null,
        open_access_only: Boolean(params.open_access_only),
      },
      date_run: dateRun,
      total_hits: typeof data.total === "number" ? data.total : null,
      returned_count: papers.length,
    },
  };
}

export async function getSemanticScholarPaper(
  identifier: string
): Promise<AcademicPaper | null> {
  const headers: Record<string, string> = {};
  const s2Key = getEnv("SEMANTIC_SCHOLAR_API_KEY");
  if (s2Key) {
    headers["x-api-key"] = s2Key;
  }
  const fields =
    "paperId,title,abstract,year,venue,citationCount,url,openAccessPdf,externalIds,publicationTypes,authors";
  const res = await fetchWithTimeout(
    `https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(identifier)}?fields=${fields}`,
    { headers }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as SemanticScholarPaper;
  return data.title ? normalizeSemanticScholarPaper(data) : null;
}

export async function resolvePaperByIdentifier(input: string): Promise<AcademicPaper | null> {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Explicit OpenAlex ID
  if (/^W\d+$/i.test(trimmed) || /^https?:\/\/openalex\.org\/W\d+/i.test(trimmed)) {
    return getOpenAlexWork(trimmed);
  }

  // Explicit PMID
  if (/^pmid:\s*\d+$/i.test(trimmed)) {
    const pmid = trimmed.replace(/^pmid:\s*/i, "");
    const list = await fetchPubMedArticles([pmid]);
    return list[0] ?? null;
  }

  // arXiv ID pattern (e.g. 2301.12345, arXiv:2301.12345v2, https://arxiv.org/abs/...)
  if (
    /^https?:\/\/arxiv\.org\//i.test(trimmed) ||
    /^arxiv:/i.test(trimmed) ||
    /^\d{4}\.\d{4,5}(v\d+)?$/i.test(trimmed)
  ) {
    const arxivId = cleanArxivId(trimmed);
    if (arxivId) {
      const baseId = arxivId.replace(/v\d+$/i, "");
      const [oa, arx] = await Promise.all([
        getOpenAlexWork(`10.48550/arXiv.${baseId}`).catch(() => null),
        getArxivPaper(arxivId).catch(() => null),
      ]);
      if (oa && arx) {
        return {
          ...oa,
          sources: Array.from(new Set<AcademicSource>([...oa.sources, "arxiv"])),
          arxiv_id: arx.arxiv_id,
          abstract: oa.abstract ?? arx.abstract,
          open_access_url: arx.open_access_url ?? oa.open_access_url,
          url: arx.url ?? oa.url,
        };
      }
      return arx ?? oa;
    }
  }

  // DOI pattern
  const doi = cleanDoi(trimmed);
  if (doi && doi.startsWith("10.")) {
    const oa = await getOpenAlexWork(doi).catch(() => null);
    if (oa) return oa;
    return getCrossrefWork(doi).catch(() => null);
  }

  // Fallback title search in OpenAlex
  const { papers } = await searchOpenAlex({ query: trimmed, max_results: 1 });
  return papers[0] ?? null;
}
