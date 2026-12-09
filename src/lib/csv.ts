const FORMULA_PREFIX = /^[\s\u0000-\u001f]*[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel/Google Sheets)
 * by prefixing potentially active leading triggers (`=`, `+`, `-`, `@`, TAB, CR)
 * with an apostrophe `'`, then wrapping in RFC 4180 quotes.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Serialize rows into a formula-safe CSV string. */
export function buildCsvString(rows: readonly (readonly unknown[])[]): string {
  return rows.map((row) => row.map(sanitizeCsvCell).join(",")).join("\n");
}
