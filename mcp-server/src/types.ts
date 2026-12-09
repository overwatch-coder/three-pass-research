export type AcademicSource = "openalex" | "arxiv" | "crossref" | "pubmed" | "semanticscholar";

export interface AcademicPaper {
  id: string;
  sources: AcademicSource[];
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  arxiv_id: string | null;
  pmid: string | null;
  openalex_id: string | null;
  url: string | null;
  open_access_url: string | null;
  citation_count: number | null;
  publication_type: string | null;
  abstract: string | null;
  referenced_openalex_ids?: string[];
  referenced_dois?: string[];
}

export interface PrismaSearchLogEntry {
  source: AcademicSource;
  executed_query: string;
  filters: Record<string, string | number | boolean | null>;
  date_run: string;
  total_hits: number | null;
  returned_count: number;
  error?: string;
}

export interface PaperSection {
  heading: string;
  level: number;
  text_excerpt: string;
}

export interface PaperFullDetails {
  paper: AcademicPaper;
  full_text_available: boolean;
  full_text_source: string | null;
  section_headings: string[];
  introduction_excerpt: string | null;
  conclusion_excerpt: string | null;
  sections: PaperSection[];
  references_sample: Array<{
    title: string | null;
    authors: string[];
    year: number | null;
    doi: string | null;
    openalex_id: string | null;
  }>;
  notes: string[];
}

export interface CitationNetworkSummary {
  seed_papers: Array<{
    input_id: string;
    title: string;
    year: number | null;
    doi: string | null;
    openalex_id: string | null;
    venue: string | null;
    citation_count: number | null;
    references_found: number;
  }>;
  unresolved_inputs: string[];
  shared_citations: Array<{
    title: string;
    authors: string[];
    year: number | null;
    venue: string | null;
    doi: string | null;
    openalex_id: string | null;
    citation_count: number | null;
    cited_by_seed_count: number;
    cited_by_seeds: string[];
  }>;
  top_forward_citations: Array<{
    title: string;
    authors: string[];
    year: number | null;
    venue: string | null;
    doi: string | null;
    citation_count: number | null;
  }>;
  repeated_authors: Array<{
    author: string;
    appearances: number;
  }>;
  top_venues: Array<{
    venue: string;
    paper_count: number;
  }>;
  candidate_surveys: Array<{
    title: string;
    year: number | null;
    venue: string | null;
    doi: string | null;
    citation_count: number | null;
  }>;
}

export interface ExclusionReason {
  reason: string;
  count: number;
}

export interface PrismaDiagramInput {
  title?: string;
  databases_records: number;
  registers_records?: number;
  duplicates_removed: number;
  automation_ineligible?: number;
  other_pre_screen_removed?: number;
  records_excluded_screening: number;
  reports_not_retrieved?: number;
  full_text_exclusions: ExclusionReason[];
  other_methods_websites?: number;
  other_methods_organizations?: number;
  other_methods_citation_chasing?: number;
  other_methods_not_retrieved?: number;
  other_methods_exclusions?: ExclusionReason[];
  expected_included_total?: number;
}

export interface PrismaReconciledCounts {
  databases_records: number;
  registers_records: number;
  total_identified_db_reg: number;
  duplicates_removed: number;
  automation_ineligible: number;
  other_pre_screen_removed: number;
  total_removed_before_screening: number;
  records_screened: number;
  records_excluded_screening: number;
  reports_sought_db_reg: number;
  reports_not_retrieved_db_reg: number;
  reports_assessed_db_reg: number;
  full_text_excluded_total_db_reg: number;
  included_from_db_reg: number;
  has_other_methods: boolean;
  other_methods_total_identified: number;
  other_methods_not_retrieved: number;
  other_methods_assessed: number;
  other_methods_excluded_total: number;
  included_from_other_methods: number;
  total_studies_included: number;
  validation_errors: string[];
}
