function escapeCell(cell: string | number): string {
  const str = String(cell ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds the full CSV document (with UTF-8 BOM and CRLF line endings)
 * without touching the DOM, so it can be unit-tested directly.
 */
export function buildCsvContent(headers: string[], rows: (string | number)[][]): string {
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  // Include UTF-8 BOM so Microsoft Excel on Windows opens Indonesian text properly
  return '\uFEFF' + csvLines.join('\r\n');
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const blob = new Blob([buildCsvContent(headers, rows)], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
