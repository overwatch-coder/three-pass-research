import type {
  ExclusionReason,
  PrismaDiagramInput,
  PrismaReconciledCounts,
} from "./types.js";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeMermaid(text: string): string {
  return text.replace(/"/g, "'").replace(/\n/g, "<br/>");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function reconcilePrismaCounts(input: PrismaDiagramInput): PrismaReconciledCounts {
  const errors: string[] = [];

  const databases = input.databases_records;
  const registers = input.registers_records ?? 0;
  const totalId = databases + registers;

  const dupes = input.duplicates_removed;
  const autoIneligible = input.automation_ineligible ?? 0;
  const otherRemoved = input.other_pre_screen_removed ?? 0;
  const totalRemovedPre = dupes + autoIneligible + otherRemoved;

  const screened = totalId - totalRemovedPre;
  if (screened < 0) {
    errors.push(
      `Removed before screening (${totalRemovedPre}) exceeds identified records (${totalId}).`
    );
  }

  const excludedScreen = input.records_excluded_screening;
  const sought = screened - excludedScreen;
  if (sought < 0) {
    errors.push(
      `Records excluded at screening (${excludedScreen}) exceeds records screened (${screened}).`
    );
  }

  const notRetrieved = input.reports_not_retrieved ?? 0;
  const assessed = sought - notRetrieved;
  if (assessed < 0) {
    errors.push(
      `Reports not retrieved (${notRetrieved}) exceeds reports sought (${sought}).`
    );
  }

  const ftExclTotal = input.full_text_exclusions.reduce((sum, e) => sum + e.count, 0);
  const includedDbReg = assessed - ftExclTotal;
  if (includedDbReg < 0) {
    errors.push(
      `Full-text exclusions (${ftExclTotal}) exceed full-text reports assessed (${assessed}).`
    );
  }

  const omWeb = input.other_methods_websites ?? 0;
  const omOrg = input.other_methods_organizations ?? 0;
  const omCite = input.other_methods_citation_chasing ?? 0;
  const omTotal = omWeb + omOrg + omCite;
  const hasOther = omTotal > 0;
  const omNotRetr = input.other_methods_not_retrieved ?? 0;
  const omAssessed = Math.max(0, omTotal - omNotRetr);
  if (hasOther && omNotRetr > omTotal) {
    errors.push(
      `Other-methods reports not retrieved (${omNotRetr}) exceed other-methods identified (${omTotal}).`
    );
  }
  const omExclTotal = (input.other_methods_exclusions ?? []).reduce(
    (sum, e) => sum + e.count,
    0
  );
  const includedOther = hasOther ? omAssessed - omExclTotal : 0;
  if (hasOther && includedOther < 0) {
    errors.push(
      `Other-methods exclusions (${omExclTotal}) exceed other-methods assessed (${omAssessed}).`
    );
  }

  const totalIncluded = Math.max(0, includedDbReg) + Math.max(0, includedOther);
  if (
    typeof input.expected_included_total === "number" &&
    input.expected_included_total !== totalIncluded
  ) {
    errors.push(
      `Expected included total (${input.expected_included_total}) does not match computed included total (${totalIncluded}).`
    );
  }

  return {
    databases_records: databases,
    registers_records: registers,
    total_identified_db_reg: totalId,
    duplicates_removed: dupes,
    automation_ineligible: autoIneligible,
    other_pre_screen_removed: otherRemoved,
    total_removed_before_screening: totalRemovedPre,
    records_screened: screened,
    records_excluded_screening: excludedScreen,
    reports_sought_db_reg: sought,
    reports_not_retrieved_db_reg: notRetrieved,
    reports_assessed_db_reg: assessed,
    full_text_excluded_total_db_reg: ftExclTotal,
    included_from_db_reg: includedDbReg,
    has_other_methods: hasOther,
    other_methods_total_identified: omTotal,
    other_methods_not_retrieved: omNotRetr,
    other_methods_assessed: omAssessed,
    other_methods_excluded_total: omExclTotal,
    included_from_other_methods: includedOther,
    total_studies_included: totalIncluded,
    validation_errors: errors,
  };
}

function formatExclusionsLines(reasons: ExclusionReason[], maxChars: number): string[] {
  if (reasons.length === 0) return ["• None (n = 0)"];
  const out: string[] = [];
  for (const r of reasons) {
    const wrapped = wrapText(`• ${r.reason} (n = ${r.count.toLocaleString()})`, maxChars);
    out.push(...wrapped);
  }
  return out;
}

interface BoxSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  lines: string[];
  fill?: string;
  stroke?: string;
}

function renderBox(box: BoxSpec): string {
  const fill = box.fill ?? "#FFFFFF";
  const stroke = box.stroke ?? "#334155";
  const padX = 16;
  const lineH = 19;
  const parts: string[] = [];
  parts.push(
    `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="8" ry="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />`
  );
  let cursorY = box.y + 24;
  if (box.title) {
    parts.push(
      `<text x="${box.x + padX}" y="${cursorY}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0F172A">${escapeXml(box.title)}</text>`
    );
    cursorY += 22;
  }
  for (const line of box.lines) {
    parts.push(
      `<text x="${box.x + padX}" y="${cursorY}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12.5" fill="#1E293B">${escapeXml(line)}</text>`
    );
    cursorY += lineH;
  }
  return parts.join("\n  ");
}

function arrow(x1: number, y1: number, x2: number, y2: number): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#475569" stroke-width="1.6" marker-end="url(#prisma-arrow)" />`;
}

function polylineArrow(points: Array<[number, number]>): string {
  const pts = points.map(([x, y]) => `${x},${y}`).join(" ");
  return `<polyline points="${pts}" fill="none" stroke="#475569" stroke-width="1.6" marker-end="url(#prisma-arrow)" />`;
}

export function renderPrismaSvg(
  input: PrismaDiagramInput,
  c: PrismaReconciledCounts
): string {
  const hasOther = c.has_other_methods;
  const marginX = 24;
  const phaseBarW = 44;
  const colGap = 44;
  const colW = hasOther ? 310 : 395;

  const col1X = marginX + phaseBarW + 18;
  const col2X = col1X + colW + colGap;
  const col3X = col2X + colW + colGap + 18;
  const col4X = col3X + colW + colGap;
  const width = (hasOther ? col4X + colW : col2X + colW) + marginX;

  const titleText = input.title?.trim() || "PRISMA 2020 Flow Diagram";
  const topHeaderY = 64;
  const row1Y = 122; // Identification

  const idLeftLines = [
    `Databases (n = ${c.databases_records.toLocaleString()})`,
    ...(c.registers_records > 0
      ? [`Registers (n = ${c.registers_records.toLocaleString()})`]
      : []),
    `Total identified (n = ${c.total_identified_db_reg.toLocaleString()})`,
  ];

  const idRightLines = [
    `Duplicate records removed (n = ${c.duplicates_removed.toLocaleString()})`,
    ...(c.automation_ineligible > 0
      ? [`Marked ineligible by automation (n = ${c.automation_ineligible.toLocaleString()})`]
      : []),
    ...(c.other_pre_screen_removed > 0
      ? [`Removed for other reasons (n = ${c.other_pre_screen_removed.toLocaleString()})`]
      : []),
  ];

  const omIdLines = [
    ...(input.other_methods_websites
      ? [`Websites (n = ${input.other_methods_websites.toLocaleString()})`]
      : []),
    ...(input.other_methods_organizations
      ? [`Organizations (n = ${input.other_methods_organizations.toLocaleString()})`]
      : []),
    ...(input.other_methods_citation_chasing
      ? [`Citation searching (n = ${input.other_methods_citation_chasing.toLocaleString()})`]
      : []),
    `Total identified (n = ${c.other_methods_total_identified.toLocaleString()})`,
  ];

  const row1H = Math.max(
    114,
    56 + Math.max(idLeftLines.length, idRightLines.length, hasOther ? omIdLines.length : 0) * 19
  );

  const row2Y = row1Y + row1H + 40; // Screening (Pass 1)
  const row2H = 92;

  const row3Y = row2Y + row2H + 36; // Reports sought / not retrieved
  const row3H = 88;

  const row4Y = row3Y + row3H + 36; // Eligibility (Pass 2) + Exclusions
  const exclMaxChars = hasOther ? 37 : 48;
  const ftExclLines = [
    `Total excluded (n = ${c.full_text_excluded_total_db_reg.toLocaleString()}):`,
    ...formatExclusionsLines(input.full_text_exclusions, exclMaxChars),
  ];
  const omExclLines = hasOther
    ? [
        `Total excluded (n = ${c.other_methods_excluded_total.toLocaleString()}):`,
        ...formatExclusionsLines(input.other_methods_exclusions ?? [], exclMaxChars),
      ]
    : [];
  const row4H = Math.max(
    126,
    56 + Math.max(ftExclLines.length, omExclLines.length, 2) * 19
  );

  const row5Y = row4Y + row4H + 44; // Included (Pass 3)
  const includedLines = [
    `Studies included in review (n = ${c.total_studies_included.toLocaleString()})`,
    ...(hasOther
      ? [
          `From databases & registers (n = ${c.included_from_db_reg.toLocaleString()})`,
          `From other methods (n = ${c.included_from_other_methods.toLocaleString()})`,
        ]
      : []),
  ];
  const row5H = Math.max(96, 56 + includedLines.length * 20);

  const height = row5Y + row5H + 36;

  const elements: string[] = [];

  // Title
  elements.push(
    `<text x="${width / 2}" y="38" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19" font-weight="700" fill="#0F172A">${escapeXml(titleText)}</text>`
  );

  // Top section headers (PRISMA 2020 amber headers)
  const dbHeaderW = colW * 2 + colGap;
  elements.push(
    `<rect x="${col1X}" y="${topHeaderY}" width="${dbHeaderW}" height="38" rx="8" ry="8" fill="#FEF3C7" stroke="#D97706" stroke-width="1.4" />`,
    `<text x="${col1X + dbHeaderW / 2}" y="${topHeaderY + 24}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#92400E">Identification of studies via databases and registers</text>`
  );

  if (hasOther) {
    const omHeaderW = colW * 2 + colGap;
    elements.push(
      `<rect x="${col3X}" y="${topHeaderY}" width="${omHeaderW}" height="38" rx="8" ry="8" fill="#E0E7FF" stroke="#4F46E5" stroke-width="1.4" />`,
      `<text x="${col3X + omHeaderW / 2}" y="${topHeaderY + 24}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#3730A3">Identification of studies via other methods</text>`
    );
  }

  // Left vertical phase bars
  const phaseBars: Array<{ label: string; y: number; h: number }> = [
    { label: "Identification", y: row1Y, h: row1H },
    { label: "Screening", y: row2Y, h: row4Y + row4H - row2Y },
    { label: "Included", y: row5Y, h: row5H },
  ];
  for (const bar of phaseBars) {
    const cx = marginX + phaseBarW / 2;
    const cy = bar.y + bar.h / 2;
    elements.push(
      `<rect x="${marginX}" y="${bar.y}" width="${phaseBarW}" height="${bar.h}" rx="8" ry="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="1.4" />`,
      `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${cx} ${cy})" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#1E3A8A">${escapeXml(bar.label)}</text>`
    );
  }

  // Row 1 boxes (Identification)
  elements.push(
    renderBox({
      x: col1X,
      y: row1Y,
      w: colW,
      h: row1H,
      title: "Records identified from:",
      lines: idLeftLines,
    }),
    renderBox({
      x: col2X,
      y: row1Y,
      w: colW,
      h: row1H,
      title: "Records removed before screening:",
      lines: idRightLines,
      fill: "#F8FAFC",
    }),
    arrow(col1X + colW, row1Y + row1H / 2, col2X - 2, row1Y + row1H / 2)
  );

  // Row 2 boxes (Screening / Pass 1)
  elements.push(
    renderBox({
      x: col1X,
      y: row2Y,
      w: colW,
      h: row2H,
      title: "Records screened (Pass 1 — Five Cs)",
      lines: [`(n = ${c.records_screened.toLocaleString()})`],
    }),
    renderBox({
      x: col2X,
      y: row2Y,
      w: colW,
      h: row2H,
      title: "Records excluded",
      lines: [`(n = ${c.records_excluded_screening.toLocaleString()})`],
      fill: "#F8FAFC",
    }),
    arrow(col1X + colW / 2, row1Y + row1H, col1X + colW / 2, row2Y - 2),
    arrow(col1X + colW, row2Y + row2H / 2, col2X - 2, row2Y + row2H / 2)
  );

  // Row 3 boxes (Reports sought / not retrieved)
  elements.push(
    renderBox({
      x: col1X,
      y: row3Y,
      w: colW,
      h: row3H,
      title: "Reports sought for retrieval",
      lines: [`(n = ${c.reports_sought_db_reg.toLocaleString()})`],
    }),
    renderBox({
      x: col2X,
      y: row3Y,
      w: colW,
      h: row3H,
      title: "Reports not retrieved",
      lines: [`(n = ${c.reports_not_retrieved_db_reg.toLocaleString()})`],
      fill: "#F8FAFC",
    }),
    arrow(col1X + colW / 2, row2Y + row2H, col1X + colW / 2, row3Y - 2),
    arrow(col1X + colW, row3Y + row3H / 2, col2X - 2, row3Y + row3H / 2)
  );

  // Row 4 boxes (Eligibility / Pass 2)
  elements.push(
    renderBox({
      x: col1X,
      y: row4Y,
      w: colW,
      h: row4H,
      title: "Reports assessed for eligibility (Pass 2)",
      lines: [`(n = ${c.reports_assessed_db_reg.toLocaleString()})`],
    }),
    renderBox({
      x: col2X,
      y: row4Y,
      w: colW,
      h: row4H,
      title: "Reports excluded with reasons:",
      lines: ftExclLines,
      fill: "#FEF2F2",
      stroke: "#DC2626",
    }),
    arrow(col1X + colW / 2, row3Y + row3H, col1X + colW / 2, row4Y - 2),
    arrow(col1X + colW, row4Y + row4H / 2, col2X - 2, row4Y + row4H / 2)
  );

  // Row 5 box (Included / Pass 3)
  elements.push(
    renderBox({
      x: col1X,
      y: row5Y,
      w: colW,
      h: row5H,
      title: "Included Studies (Pass 3 Appraisal)",
      lines: includedLines,
      fill: "#ECFDF5",
      stroke: "#059669",
    }),
    arrow(col1X + colW / 2, row4Y + row4H, col1X + colW / 2, row5Y - 2)
  );

  // Other methods branch (columns 3 & 4)
  if (hasOther) {
    elements.push(
      renderBox({
        x: col3X,
        y: row1Y,
        w: colW,
        h: row1H,
        title: "Records identified from:",
        lines: omIdLines,
      }),
      renderBox({
        x: col3X,
        y: row3Y,
        w: colW,
        h: row3H,
        title: "Reports sought for retrieval",
        lines: [`(n = ${c.other_methods_total_identified.toLocaleString()})`],
      }),
      renderBox({
        x: col4X,
        y: row3Y,
        w: colW,
        h: row3H,
        title: "Reports not retrieved",
        lines: [`(n = ${c.other_methods_not_retrieved.toLocaleString()})`],
        fill: "#F8FAFC",
      }),
      renderBox({
        x: col3X,
        y: row4Y,
        w: colW,
        h: row4H,
        title: "Reports assessed for eligibility",
        lines: [`(n = ${c.other_methods_assessed.toLocaleString()})`],
      }),
      renderBox({
        x: col4X,
        y: row4Y,
        w: colW,
        h: row4H,
        title: "Reports excluded with reasons:",
        lines: omExclLines,
        fill: "#FEF2F2",
        stroke: "#DC2626",
      }),
      arrow(col3X + colW / 2, row1Y + row1H, col3X + colW / 2, row3Y - 2),
      arrow(col3X + colW, row3Y + row3H / 2, col4X - 2, row3Y + row3H / 2),
      arrow(col3X + colW / 2, row3Y + row3H, col3X + colW / 2, row4Y - 2),
      arrow(col3X + colW, row4Y + row4H / 2, col4X - 2, row4Y + row4H / 2),
      // Route other-methods assessed down and left into Included box
      polylineArrow([
        [col3X + colW / 2, row4Y + row4H],
        [col3X + colW / 2, row5Y + row5H / 2],
        [col1X + colW + 2, row5Y + row5H / 2],
      ])
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <marker id="prisma-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
    </marker>
  </defs>
  <rect width="100%" height="100%" fill="#FFFFFF" />
  ${elements.join("\n  ")}
</svg>`;
}

export function renderPrismaMermaid(
  input: PrismaDiagramInput,
  c: PrismaReconciledCounts
): string {
  const ftReasons =
    input.full_text_exclusions.length > 0
      ? input.full_text_exclusions
          .map((e) => `${escapeMermaid(e.reason)} (n=${e.count})`)
          .join("<br/>")
      : "None (n=0)";

  const lines = [
    "flowchart TD",
    `    A["Identification: Databases (n=${c.databases_records})${c.registers_records > 0 ? `, Registers (n=${c.registers_records})` : ""}<br/>Total identified (n=${c.total_identified_db_reg})"]`,
    `    B["Removed before screening (n=${c.total_removed_before_screening}):<br/>Duplicates (n=${c.duplicates_removed})${c.automation_ineligible > 0 ? `, Automation (n=${c.automation_ineligible})` : ""}${c.other_pre_screen_removed > 0 ? `, Other (n=${c.other_pre_screen_removed})` : ""}"]`,
    `    C["Screening (Pass 1): Records screened (n=${c.records_screened})"]`,
    `    D["Records excluded (n=${c.records_excluded_screening})"]`,
    `    E["Reports sought for retrieval (n=${c.reports_sought_db_reg})"]`,
    `    F["Reports not retrieved (n=${c.reports_not_retrieved_db_reg})"]`,
    `    G["Eligibility (Pass 2): Full-text assessed (n=${c.reports_assessed_db_reg})"]`,
    `    H["Full-text excluded (n=${c.full_text_excluded_total_db_reg}):<br/>${ftReasons}"]`,
    `    I["Included (Pass 3): Total studies included (n=${c.total_studies_included})"]`,
    "    A --> B",
    "    A --> C",
    "    C --> D",
    "    C --> E",
    "    E --> F",
    "    E --> G",
    "    G --> H",
    "    G --> I",
  ];

  if (c.has_other_methods) {
    const omReasons =
      (input.other_methods_exclusions ?? []).length > 0
        ? (input.other_methods_exclusions ?? [])
            .map((e) => `${escapeMermaid(e.reason)} (n=${e.count})`)
            .join("<br/>")
        : "None (n=0)";
    lines.push(
      `    O1["Other Methods Identified (n=${c.other_methods_total_identified})"]`,
      `    O2["Other Reports Not Retrieved (n=${c.other_methods_not_retrieved})"]`,
      `    O3["Other Reports Assessed (n=${c.other_methods_assessed})"]`,
      `    O4["Other Reports Excluded (n=${c.other_methods_excluded_total}):<br/>${omReasons}"]`,
      "    O1 --> O2",
      "    O1 --> O3",
      "    O3 --> O4",
      "    O3 --> I"
    );
  }

  return lines.join("\n");
}

export function renderPrismaCountsMarkdown(c: PrismaReconciledCounts): string {
  const rows: Array<[string, string, number]> = [
    ["Identification", "Records identified from databases", c.databases_records],
    ["Identification", "Records identified from registers", c.registers_records],
    ["Identification", "Removed before screening (duplicates / automation / other)", c.total_removed_before_screening],
    ["Screening (Pass 1)", "Records screened (title & abstract)", c.records_screened],
    ["Screening (Pass 1)", "Records excluded at screening", c.records_excluded_screening],
    ["Eligibility (Pass 2)", "Reports sought for retrieval", c.reports_sought_db_reg],
    ["Eligibility (Pass 2)", "Reports not retrieved", c.reports_not_retrieved_db_reg],
    ["Eligibility (Pass 2)", "Reports assessed for full-text eligibility", c.reports_assessed_db_reg],
    ["Eligibility (Pass 2)", "Reports excluded at full text", c.full_text_excluded_total_db_reg],
  ];
  if (c.has_other_methods) {
    rows.push(
      ["Other Methods", "Records identified via websites / orgs / citation chasing", c.other_methods_total_identified],
      ["Other Methods", "Reports not retrieved (other methods)", c.other_methods_not_retrieved],
      ["Other Methods", "Reports assessed (other methods)", c.other_methods_assessed],
      ["Other Methods", "Reports excluded (other methods)", c.other_methods_excluded_total]
    );
  }
  rows.push(["Included (Pass 3)", "**Total studies included in review**", c.total_studies_included]);

  const lines = [
    "| Stage | Metric | Count (n) |",
    "|-------|--------|-----------|",
    ...rows.map(([stage, metric, n]) => `| ${stage} | ${metric} | ${n.toLocaleString()} |`),
  ];
  return lines.join("\n");
}
