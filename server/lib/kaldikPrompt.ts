import { Type } from '@google/genai';
import { KALDIK_CATEGORIES } from '../config.ts';

export function buildKaldikPrompt(academicYearHint: string): string {
  return `Anda adalah asisten administrasi pendidikan Indonesia yang sangat teliti dan cermat dalam membaca dokumen Kalender Pendidikan (Kaldik) resmi sekolah / dinas pendidikan (format grid kalender 12 bulan, tabel, presentasi slide, gambar/scan, maupun daftar teks).

Tugas Anda:
Ekstrak SELURUH tanggal penting, agenda sekolah, hari libur, ujian/asesmen, pembagian rapor, libur semester, dan penanda hari efektif dari dokumen yang diunggah tanpa melewatkan satu bulan pun.
Tahun ajaran acuan saat ini: "${academicYearHint}" (gunakan tahun ajaran yang tertulis pada dokumen apabila disebutkan secara eksplisit).

Aturan ekstraksi wajib:
1. Format tanggal HARUS YYYY-MM-DD (contoh: 2026-07-13). Periksa bulan dan tahun setiap kolom/tabel agar tidak tertukar antara Semester Ganjil (Jul–Des) dan Genap (Jan–Jun).
2. Jika suatu kegiatan berlangsung beberapa hari (rentang tanggal, misal 14-16 Juli atau 21 Des s.d. 2 Jan), isi startDate dan endDate sesuai awal dan akhir rentang. Jika hanya 1 hari, startDate dan endDate sama.
3. Jika dokumen berbentuk grid kotak kalender bulanan (angka tanggal yang diberi warna/simbol/kode seperti MPLS, PTS/STS, PAS/SAS, LHB/Rapor, Libur, dsb.), baca keterangan legenda/catatan kaki dengan cermat dan hubungkan warna/kode tersebut dengan tanggal tepatnya pada bulan dan tahun terkait!
4. Pilih category secara akurat dari tepat 6 nilai berikut:
 - "Hari Efektif" (awal masuk sekolah, hari efektif belajar, akhir semester)
 - "Hari Libur" (libur nasional, cuti bersama, libur keagamaan seperti Idul Fitri / Idul Adha / Maulid / Awal Ramadhan)
 - "Ujian / Asesmen" (STS/PTS, SAS/PAS/PAT, ANBK, TKA, Asesmen Sumatif/Akhir Jenjang)
 - "Kegiatan Sekolah" (MPLS, pesantren kilat/pondok Ramadhan, classmeeting, upacara/peringatan hari besar, proyek P5/kokurikuler)
 - "Pembagian Rapor" (penerimaan/pembagian rapor/LHB semester ganjil/genap)
 - "Libur Semester" (libur jeda semester ganjil / genap / libur akhir tahun pelajaran)
5. Pilih semester: "Ganjil" (Juli-Desember) atau "Genap" (Januari-Juni).
6. Tulis title singkat, jelas, dan informatif dalam Bahasa Indonesia. Tambahkan rincian penting (seperti nama kelas/kode legenda) ke kolom notes jika ada.
7. Jangan mengarang tanggal yang tidak terdapat atau tidak tersirat jelas dalam dokumen.`;
}

  export const KALDIK_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      academicYear: {
        type: Type.STRING,
        description: 'Tahun ajaran kalender pendidikan, misalnya 2026/2027',
      },
      sourceTitle: {
        type: Type.STRING,
        description: 'Judul dokumen atau dinas/sekolah penerbit kalender pendidikan',
      },
      summary: {
        type: Type.STRING,
        description: 'Ringkasan singkat isi kalender pendidikan yang terbaca',
      },
      events: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            startDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
            endDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
            category: {
              type: Type.STRING,
              enum: [...KALDIK_CATEGORIES],
            },
            semester: {
              type: Type.STRING,
              enum: ['Ganjil', 'Genap'],
            },
            notes: { type: Type.STRING },
          },
          required: ['title', 'startDate', 'endDate', 'category', 'semester'],
        },
      },
    },
    required: ['academicYear', 'sourceTitle', 'events'],
  };
