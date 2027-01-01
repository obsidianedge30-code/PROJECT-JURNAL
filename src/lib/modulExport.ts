import { subjectUsesPaiElements, type ModulAjar, type TeacherProfile, type Textbook } from '../types/pai';

function escapeHtml(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultilineHtml(raw: string): string {
  const escaped = escapeHtml(raw.trim());
  if (!escaped) return '<p>-</p>';
  return escaped
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<div style="height:6px;"></div>';
      if (trimmed.startsWith('===') && trimmed.endsWith('===')) {
        return `<p style="margin:10px 0 4px 0;font-weight:bold;color:#065f46;background:#ecfdf5;padding:4px 8px;border:1px solid #a7f3d0;">${trimmed.replace(/^=+\s*|\s*=+$/g, '')}</p>`;
      }
      return `<p style="margin:2px 0;">${trimmed}</p>`;
    })
    .join('');
}

export function buildSingleModuleBodyHtml(
  modul: ModulAjar,
  profile: TeacherProfile | null,
  book?: Textbook | null
): string {
  const gradeRoman = modul.gradeLevel === '7' ? 'VII' : modul.gradeLevel === '8' ? 'VIII' : 'IX';
  const usesElement = subjectUsesPaiElements(modul.subject) && modul.elementPai !== 'Umum';
  const schoolName = escapeHtml(profile?.schoolName || 'SMP Negeri / Swasta');
  const teacherName = escapeHtml(profile?.name || 'Guru Mata Pelajaran');
  const teacherNip = profile?.nip ? `NIP. ${escapeHtml(profile.nip)}` : 'NIP. ..........................';
  const academicYear = escapeHtml(profile?.academicYear || '2026/2027');

  return `
    <div style="font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; color: #1e293b; line-height: 1.5;">
      <div style="text-align: center; border-bottom: 3px double #0f172a; padding-bottom: 10px; margin-bottom: 16px;">
        <div style="font-size: 10pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; color: #475569;">
          PERANGKAT PEMBELAJARAN KURIKULUM MERDEKA
        </div>
        <div style="font-size: 14pt; font-weight: bold; color: #0f172a; margin-top: 2px;">
          MODUL AJAR — ${escapeHtml(modul.subject.toUpperCase())}
        </div>
        <div style="font-size: 11pt; font-weight: bold; color: #065f46; margin-top: 2px;">
          ${escapeHtml(modul.moduleTitle)}
        </div>
        <div style="font-size: 9.5pt; color: #475569; margin-top: 4px;">
          ${schoolName} &middot; Tahun Ajaran ${academicYear} &middot; Semester ${escapeHtml(modul.semester)}
        </div>
      </div>

      <h3 style="font-size: 11.5pt; font-weight: bold; color: #0f172a; background: #f1f5f9; padding: 6px 10px; margin: 14px 0 8px 0; border-bottom: 1px solid #cbd5e1;">
        A. INFORMASI UMUM
      </h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5pt;">
        <tr>
          <td style="width: 28%; padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Nama Penyusun</td>
          <td style="width: 72%; padding: 5px 8px; border: 1px solid #cbd5e1;">${teacherName} (${teacherNip})</td>
        </tr>
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Institusi / Sekolah</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${schoolName}</td>
        </tr>
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Mata Pelajaran</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${escapeHtml(modul.subject)}</td>
        </tr>
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Fase / Kelas / Semester</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${escapeHtml(modul.phase)} / Kelas ${gradeRoman} / Semester ${escapeHtml(modul.semester)}</td>
        </tr>
        ${
          usesElement
            ? `<tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Elemen / Bidang</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${escapeHtml(modul.elementPai)}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Bab / Materi Pokok</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${modul.kdCode ? `${escapeHtml(modul.kdCode)} &mdash; ` : ''}${escapeHtml(modul.topicTitle)}</td>
        </tr>
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Alokasi Waktu</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${modul.allocationJp} JP (${modul.meetingCount} Pertemuan)</td>
        </tr>
        ${
          book || modul.pageRange
            ? `<tr>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold;">Rujukan Buku Ajar</td>
          <td style="padding: 5px 8px; border: 1px solid #cbd5e1;">${escapeHtml(book?.title || 'Buku Ajar Kurikulum Merdeka')}${modul.pageRange ? ` (${escapeHtml(modul.pageRange)})` : ''}</td>
        </tr>`
            : ''
        }
      </table>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5pt;">
        <tr>
          <td style="width: 28%; padding: 6px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold; vertical-align: top;">1. Kompetensi Awal</td>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1;">${formatMultilineHtml(modul.kompetensiAwal)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold; vertical-align: top;">2. Profil Pelajar Pancasila &amp; PPRA</td>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1;">${formatMultilineHtml(modul.profilPelajar)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold; vertical-align: top;">3. Sarana dan Prasarana</td>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1;">${formatMultilineHtml(modul.saranaPrasarana)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold; vertical-align: top;">4. Target Peserta Didik</td>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1;">${formatMultilineHtml(modul.targetPesertaDidik)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: bold; vertical-align: top;">5. Model Pembelajaran</td>
          <td style="padding: 6px 8px; border: 1px solid #cbd5e1;">${formatMultilineHtml(modul.modelPembelajaran)}</td>
        </tr>
      </table>

      <h3 style="font-size: 11.5pt; font-weight: bold; color: #0f172a; background: #f1f5f9; padding: 6px 10px; margin: 14px 0 8px 0; border-bottom: 1px solid #cbd5e1;">
        B. KOMPONEN INTI
      </h3>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">1. Capaian Pembelajaran (CP) / Kompetensi Dasar</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.capaianPembelajaran)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">2. Tujuan Pembelajaran</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.tujuanPembelajaran)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">3. Pemahaman Bermakna</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.pemahamanBermakna)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">4. Pertanyaan Pemantik</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.pertanyaanPemantik)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 4px 0;">5. Kegiatan Pembelajaran (${modul.meetingCount} Pertemuan)</p>
        <div style="padding: 8px 10px; border: 1px solid #cbd5e1; background: #ffffff;">${formatMultilineHtml(modul.kegiatanPembelajaran)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">6. Asesmen</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.asesmen)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">7. Pengayaan dan Remedial</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.pengayaanRemedial)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">8. Refleksi Guru dan Peserta Didik</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.refleksi)}</div>
      </div>

      <h3 style="font-size: 11.5pt; font-weight: bold; color: #0f172a; background: #f1f5f9; padding: 6px 10px; margin: 14px 0 8px 0; border-bottom: 1px solid #cbd5e1;">
        C. LAMPIRAN
      </h3>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">1. Bahan Bacaan Guru dan Peserta Didik</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.bahanBacaan)}</div>
      </div>
      <div style="margin-bottom: 10px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">2. Glosarium</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.glosarium)}</div>
      </div>
      <div style="margin-bottom: 16px;">
        <p style="font-weight: bold; margin: 6px 0 2px 0;">3. Daftar Pustaka</p>
        <div style="padding-left: 8px;">${formatMultilineHtml(modul.daftarPustaka)}</div>
      </div>

      <table style="width: 100%; margin-top: 24px; border-collapse: collapse; font-size: 10.5pt;">
        <tr>
          <td style="width: 55%; vertical-align: top;">
            Mengetahui,<br/>
            Kepala ${schoolName}<br/><br/><br/><br/>
            <strong>.................................................</strong><br/>
            NIP. ......................................
          </td>
          <td style="width: 45%; vertical-align: top;">
            Guru Mata Pelajaran<br/>
            ${escapeHtml(modul.subject)}<br/><br/><br/><br/>
            <strong>${teacherName}</strong><br/>
            ${teacherNip}
          </td>
        </tr>
      </table>
    </div>
  `;
}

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
