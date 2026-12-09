import {
  getOpenAlexForwardCitations,
  getOpenAlexWorksByIds,
  resolvePaperByIdentifier,
} from "./sources.js";
import type {
  AcademicPaper,
  AcademicSource,
  CitationNetworkSummary,
} from "./types.js";

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function deduplicatePapers(papers: AcademicPaper[]): {
  unique: AcademicPaper[];
  duplicatesRemoved: number;
} {
  const byKey = new Map<string, AcademicPaper>();
  let duplicatesRemoved = 0;

  for (const paper of papers) {
    const doiKey = paper.doi ? `doi:${paper.doi}` : null;
    const arxivKey = paper.arxiv_id
      ? `arxiv:${paper.arxiv_id.replace(/v\d+$/i, "").toLowerCase()}`
      : null;
    const titleKey = `title:${normalizeTitleKey(paper.title)}::${paper.year ?? ""}`;

    const existing =
      (doiKey ? byKey.get(doiKey) : undefined) ??
      (arxivKey ? byKey.get(arxivKey) : undefined) ??
      byKey.get(titleKey);

    if (existing) {
      duplicatesRemoved += 1;
      existing.sources = Array.from(
        new Set<AcademicSource>([...existing.sources, ...paper.sources])
      );
      if (!existing.doi && paper.doi) existing.doi = paper.doi;
      if (!existing.arxiv_id && paper.arxiv_id) existing.arxiv_id = paper.arxiv_id;
      if (!existing.pmid && paper.pmid) existing.pmid = paper.pmid;
      if (!existing.openalex_id && paper.openalex_id) existing.openalex_id = paper.openalex_id;
      if (!existing.abstract && paper.abstract) existing.abstract = paper.abstract;
      if (!existing.open_access_url && paper.open_access_url) {
        existing.open_access_url = paper.open_access_url;
      }
      if (!existing.venue && paper.venue) existing.venue = paper.venue;
      if (
        paper.citation_count !== null &&
        (existing.citation_count === null || paper.citation_count > existing.citation_count)
      ) {
        existing.citation_count = paper.citation_count;
      }
      if (doiKey) byKey.set(doiKey, existing);
      if (arxivKey) byKey.set(arxivKey, existing);
      byKey.set(titleKey, existing);
    } else {
      if (doiKey) byKey.set(doiKey, paper);
      if (arxivKey) byKey.set(arxivKey, paper);
      byKey.set(titleKey, paper);
    }
  }

  const unique = Array.from(new Set(byKey.values()));
  return { unique, duplicatesRemoved };
}

export async function analyzeCitationNetwork(
  seedIdentifiers: string[],
  maxShared = 15,
  maxForwardPerSeed = 6
): Promise<CitationNetworkSummary> {
  const resolvedSeeds: Array<{ input: string; paper: AcademicPaper }> = [];
  const unresolved: string[] = [];

  for (const id of seedIdentifiers) {
    const paper = await resolvePaperByIdentifier(id).catch(() => null);
    if (paper) {
      resolvedSeeds.push({ input: id, paper });
    } else {
      unresolved.push(id);
    }
  }

  // Count how many seed papers cite each OpenAlex referenced work
  const refToSeeds = new Map<string, Set<string>>();
  for (const { paper } of resolvedSeeds) {
    for (const refId of paper.referenced_openalex_ids ?? []) {
      if (!refToSeeds.has(refId)) refToSeeds.set(refId, new Set());
      refToSeeds.get(refId)!.add(paper.title);
    }
  }

  const rankedRefEntries = Array.from(refToSeeds.entries()).sort((a, b) => b[1].size - a[1].size);
  const sharedIds = rankedRefEntries
    .filter(([, seeds]) => seeds.size >= (resolvedSeeds.length > 1 ? 2 : 1))
    .slice(0, Math.max(maxShared, 25))
    .map(([id]) => id);

  const sharedWorks = await getOpenAlexWorksByIds(sharedIds);
  const sharedWorkMap = new Map(
    sharedWorks
      .filter((w) => w.openalex_id)
      .map((w) => [w.openalex_id!, w])
  );

  const sharedCitations = sharedIds
    .map((id) => {
      const work = sharedWorkMap.get(id);
      const seeds = Array.from(refToSeeds.get(id) ?? []);
      if (!work) return null;
      return {
        title: work.title,
        authors: work.authors.slice(0, 6),
        year: work.year,
        venue: work.venue,
        doi: work.doi,
        openalex_id: work.openalex_id,
        citation_count: work.citation_count,
        cited_by_seed_count: seeds.length,
        cited_by_seeds: seeds,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort(
      (a, b) =>
        b.cited_by_seed_count - a.cited_by_seed_count ||
        (b.citation_count ?? 0) - (a.citation_count ?? 0)
    )
    .slice(0, maxShared);

  // Pull top forward citations for seeds that have an OpenAlex ID
  const forwardRaw: AcademicPaper[] = [];
  for (const { paper } of resolvedSeeds.slice(0, 5)) {
    if (paper.openalex_id) {
      const citing = await getOpenAlexForwardCitations(
        paper.openalex_id,
        maxForwardPerSeed
      ).catch(() => []);
      forwardRaw.push(...citing);
    }
  }
  const { unique: uniqueForward } = deduplicatePapers(forwardRaw);
  const topForward = uniqueForward
    .sort((a, b) => (b.citation_count ?? 0) - (a.citation_count ?? 0))
    .slice(0, 12)
    .map((p) => ({
      title: p.title,
      authors: p.authors.slice(0, 5),
      year: p.year,
      venue: p.venue,
      doi: p.doi,
      citation_count: p.citation_count,
    }));

  // Aggregate repeated authors & top venues across seeds + shared citations + top forward citations
  const corpus: AcademicPaper[] = [
    ...resolvedSeeds.map((s) => s.paper),
    ...sharedWorks,
    ...uniqueForward,
  ];
  const authorCounts = new Map<string, number>();
  const venueCounts = new Map<string, number>();

  for (const p of corpus) {
    for (const author of p.authors) {
      authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    }
    if (p.venue && !/^arxiv/i.test(p.venue)) {
      venueCounts.set(p.venue, (venueCounts.get(p.venue) ?? 0) + 1);
    }
  }

  const repeatedAuthors = Array.from(authorCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([author, appearances]) => ({ author, appearances }));

  const topVenues = Array.from(venueCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([venue, paper_count]) => ({ venue, paper_count }));

  // Survey shortcut detection (Keshav Step 1)
  const surveyPattern = /\b(survey|systematic review|literature review|scoping review|meta-analysis|state of the art|taxonomy)\b/i;
  const candidateSurveys = deduplicatePapers(corpus)
    .unique.filter((p) => surveyPattern.test(p.title))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.citation_count ?? 0) - (a.citation_count ?? 0))
    .slice(0, 8)
    .map((p) => ({
      title: p.title,
      year: p.year,
      venue: p.venue,
      doi: p.doi,
      citation_count: p.citation_count,
    }));

  return {
    seed_papers: resolvedSeeds.map(({ input, paper }) => ({
      input_id: input,
      title: paper.title,
      year: paper.year,
      doi: paper.doi,
      openalex_id: paper.openalex_id,
      venue: paper.venue,
      citation_count: paper.citation_count,
      references_found: paper.referenced_openalex_ids?.length ?? 0,
    })),
    unresolved_inputs: unresolved,
    shared_citations: sharedCitations,
    top_forward_citations: topForward,
    repeated_authors: repeatedAuthors,
    top_venues: topVenues,
    candidate_surveys: candidateSurveys,
  };
}

export type CitationStyle = "bibtex" | "apa" | "ieee" | "acm" | "chicago";

function makeCiteKey(paper: AcademicPaper): string {
  const firstAuthor = paper.authors[0] ?? "unknown";
  const surname = firstAuthor.split(/\s+/).slice(-1)[0].toLowerCase().replace(/[^a-z]/g, "") || "paper";
  const year = paper.year ?? "nd";
  const firstWord =
    paper.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .find((w) => w.length > 3 && !["with", "from", "that", "this", "using"].includes(w)) ??
    "work";
  return `${surname}${year}${firstWord}`;
}

function formatAuthorApa(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => `${p[0]?.toUpperCase() ?? ""}.`)
    .join(" ");
  return `${last}, ${initials}`;
}

function formatAuthorIeee(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => `${p[0]?.toUpperCase() ?? ""}.`)
    .join(" ");
  return `${initials} ${last}`;
}

export function formatCitation(paper: AcademicPaper, style: CitationStyle, index = 1): string {
  const year = paper.year ?? "n.d.";
  const venue = paper.venue ?? (paper.arxiv_id ? `arXiv:${paper.arxiv_id}` : "[Venue unavailable]");
  const doiUrl = paper.doi ? `https://doi.org/${paper.doi}` : paper.url ?? "";

  switch (style) {
    case "bibtex": {
      const entryType =
        paper.publication_type === "proceedings-article"
          ? "inproceedings"
          : paper.arxiv_id && (!paper.venue || /^arxiv/i.test(paper.venue))
            ? "misc"
            : "article";
      const key = makeCiteKey(paper);
      const authorField = paper.authors.join(" and ") || "Unknown";
      const lines = [
        `@${entryType}{${key},`,
        `  title     = {${paper.title}},`,
        `  author    = {${authorField}},`,
        `  year      = {${year}},`,
      ];
      if (entryType === "inproceedings") {
        lines.push(`  booktitle = {${venue}},`);
      } else if (entryType === "article") {
        lines.push(`  journal   = {${venue}},`);
      } else if (paper.arxiv_id) {
        lines.push(`  eprint    = {${paper.arxiv_id}},`);
        lines.push(`  archivePrefix = {arXiv},`);
      }
      if (paper.doi) lines.push(`  doi       = {${paper.doi}},`);
      if (paper.url) lines.push(`  url       = {${paper.url}},`);
      lines.push("}");
      return lines.join("\n");
    }

    case "apa": {
      const formatted = paper.authors.map(formatAuthorApa);
      const authorStr =
        formatted.length === 0
          ? "Unknown."
          : formatted.length === 1
            ? formatted[0]
            : formatted.length <= 20
              ? `${formatted.slice(0, -1).join(", ")}, & ${formatted[formatted.length - 1]}`
              : `${formatted.slice(0, 19).join(", ")}, ... ${formatted[formatted.length - 1]}`;
      return `${authorStr} (${year}). ${paper.title}. *${venue}*. ${doiUrl}`.trim();
    }

    case "ieee": {
      const formatted = paper.authors.map(formatAuthorIeee);
      const authorStr =
        formatted.length === 0
          ? "Unknown"
          : formatted.length > 6
            ? `${formatted[0]} et al.`
            : formatted.length === 1
              ? formatted[0]
              : `${formatted.slice(0, -1).join(", ")}, and ${formatted[formatted.length - 1]}`;
      const doiPart = paper.doi ? `, doi: ${paper.doi}.` : ".";
      return `[${index}] ${authorStr}, "${paper.title}," *${venue}*, ${year}${doiPart}`;
    }

    case "acm": {
      const authorStr =
        paper.authors.length === 0
          ? "Unknown"
          : paper.authors.length === 1
            ? paper.authors[0]
            : `${paper.authors.slice(0, -1).join(", ")}, and ${paper.authors[paper.authors.length - 1]}`;
      return `${authorStr}. ${year}. ${paper.title}. *${venue}*. ${doiUrl}`.trim();
    }

    case "chicago": {
      const authorStr = paper.authors.join(", ") || "Unknown";
      return `${authorStr}. "${paper.title}." *${venue}* (${year}). ${doiUrl}`.trim();
    }
  }
}
