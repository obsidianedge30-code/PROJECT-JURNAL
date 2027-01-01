import type { GoogleGenAI } from '@google/genai';

export async function uploadAndWaitForGeminiPdf(
  ai: GoogleGenAI,
  filePath: string,
  displayName: string
): Promise<{ fileUri: string; remoteName: string }> {
  const uploaded = await ai.files.upload({
    file: filePath,
    config: {
      mimeType: 'application/pdf',
      displayName: displayName.slice(0, 140),
    },
  });
  if (!uploaded.uri || !uploaded.name) {
    throw new Error('Gagal mengunggah dokumen PDF ke layanan pembaca AI.');
  }

  let current = uploaded;
  const deadline = Date.now() + 30000;
  while (String(current.state || '') === 'PROCESSING' && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    current = await ai.files.get({ name: uploaded.name });
  }

  if (String(current.state || '') === 'FAILED') {
    await ai.files.delete({ name: uploaded.name }).catch(() => undefined);
    throw new Error('Dokumen PDF gagal diproses karena struktur file tidak valid atau rusak.');
  }

  return {
    fileUri: current.uri || uploaded.uri,
    remoteName: current.name || uploaded.name,
  };
}

export function mapPdfErrorToHttp(
  err: unknown,
  fallbackMsg: string
): { status: number; error: string } {
  console.error('[PDF Reader Error]', err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      error: 'Batas pemrosesan dokumen sementara tercapai. Silakan tunggu 30–60 detik lalu coba lagi.',
    };
  }
  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      error: 'Kunci API pembaca dokumen belum valid atau izin belum aktif. Periksa pengaturan Secrets.',
    };
  }
  if (lower.includes('password') || lower.includes('encrypted')) {
    return {
      status: 400,
      error: 'File PDF terkunci kata sandi. Hapus sandi PDF terlebih dahulu sebelum mengunggah.',
    };
  }
  if (err instanceof SyntaxError || lower.includes('json')) {
    return {
      status: 422,
      error:
        'Hasil pembacaan buku terlalu panjang sehingga terpotong. Coba bagi file PDF menjadi per semester atau unggah bagian daftar isi + bab utama.',
    };
  }
  if (
    lower.includes('invalid_argument') ||
    lower.includes('too many pages') ||
    lower.includes('token') ||
    lower.includes('unable to process') ||
    lower.includes('400')
  ) {
    return {
      status: 400,
      error:
        'Struktur atau jumlah halaman PDF melebihi batas pembacaan sekaligus. Coba cetak ulang ke PDF baru ("Save as PDF" / "Print to PDF") atau bagi file per semester.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return {
      status: 503,
      error: 'Layanan pembaca AI sedang sibuk sementara. Silakan coba unggah ulang beberapa saat lagi.',
    };
  }
  if (lower.includes('fetch failed') || lower.includes('econnreset') || lower.includes('enotfound')) {
    return {
      status: 502,
      error: 'Koneksi ke layanan pembaca dokumen terputus. Pastikan koneksi stabil lalu coba lagi.',
    };
  }
  if (lower.includes('timeout') || lower.includes('deadline') || lower.includes('etimedout')) {
    return {
      status: 504,
      error: 'Waktu pembacaan file PDF terlalu lama. Coba unggah ulang atau bagi file per semester.',
    };
  }
  if (rawMsg && !rawMsg.startsWith('{') && rawMsg.length < 220 && /pdf|dokumen|bab|gagal/i.test(rawMsg)) {
    return { status: 422, error: rawMsg };
  }
  return { status: 500, error: fallbackMsg };
}

