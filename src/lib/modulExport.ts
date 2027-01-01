import { buildSingleModuleBodyHtml, escapeHtml } from './modulHtml';
export { buildSingleModuleBodyHtml, escapeHtml };
import { type ModulAjar, type TeacherProfile, type Textbook } from '../types/pai';

function triggerWordDownload(filename: string, innerHtml: string): void {
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(filename)}</title>
        <style>
          @page { size: A4; margin: 2cm; }
          body { font-family: Calibri, Arial, sans-serif; color: #1e293b; }
        </style>
      </head>
      <body>${innerHtml}</body>
    </html>
  `;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFileSlug(text: string): string {
  return (text || 'modul-ajar')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

export function downloadSingleModulAsWord(
  modul: ModulAjar,
  profile: TeacherProfile | null,
  book?: Textbook | null
): void {
  const html = buildSingleModuleBodyHtml(modul, profile, book);
  const slug = sanitizeFileSlug(`${modul.kdCode || 'Modul'}_${modul.topicTitle}_Kls${modul.gradeLevel}`);
  triggerWordDownload(`${slug}.doc`, html);
}

export function downloadBulkModulsAsWord(
  moduls: ModulAjar[],
  bundleTitle: string,
  profile: TeacherProfile | null,
  bookById: Map<string, Textbook>
): void {
  if (moduls.length === 0) return;
  const pages = moduls
    .map((m, idx) => {
      const body = buildSingleModuleBodyHtml(m, profile, m.bookId ? bookById.get(m.bookId) : null);
      if (idx === 0) return body;
      return `<br clear="all" style="page-break-before:always" />${body}`;
    })
    .join('\n');
  const slug = sanitizeFileSlug(`Modul_Ajar_Lengkap_${bundleTitle}`);
  triggerWordDownload(`${slug}.doc`, pages);
}
