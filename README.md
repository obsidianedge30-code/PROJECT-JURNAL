# PROJECT-JURNAL

![CI](https://github.com/obsidianedge30-code/PROJECT-JURNAL/actions/workflows/ci.yml/badge.svg)
![GitHub last commit](https://img.shields.io/github/last-commit/obsidianedge30-code/PROJECT-JURNAL)
![GitHub issues](https://img.shields.io/github/issues/obsidianedge30-code/PROJECT-JURNAL)

**PROJECT-JURNAL** adalah aplikasi jurnal mengajar digital untuk membantu guru mengelola kegiatan pembelajaran, administrasi kelas, presensi, penilaian, dan materi ajar dalam satu tempat.

## Fitur utama

Berdasarkan modul yang tersedia di aplikasi, fitur utama PROJECT-JURNAL meliputi:

- Jurnal kegiatan mengajar dan catatan pembelajaran harian.
- Jadwal pelajaran serta pengelolaan kalender akademik.
- Data kelas dan siswa.
- Presensi siswa dan jurnal presensi.
- Buku nilai dan penilaian ujian.
- Analitik kelas.
- Bank kurikulum, modul ajar, dan LKPD.
- Perpustakaan buku teks serta pembaca PDF.
- Ekspor data dan dokumen ke format yang didukung aplikasi.
- Login dan penyimpanan data melalui Firebase/Firestore.
- Dukungan pemrosesan gambar HEIC/HEIF dan dokumen PDF.

## Teknologi yang digunakan

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, dan Lucide React.
- **Server lokal:** Node.js, Express, dan `tsx` melalui `server.ts`.
- **Backend dan database:** Firebase Authentication, Cloud Firestore, dan Firebase Admin SDK.
- **Pemrosesan dokumen/media:** `pdfjs-dist`, `mammoth`, `heic-convert`, `heic2any`, dan `utif`.
- **AI:** Google GenAI SDK.
- **Package manager:** Bun, dengan dependensi dikunci melalui `bun.lock`.
- **Pemeriksaan kode:** TypeScript melalui `tsc --noEmit`.
- **Continuous integration:** GitHub Actions untuk type-check dan build.

## Persyaratan

- [Bun](https://bun.sh/) versi terbaru atau versi yang kompatibel dengan proyek.
- Node.js 22 atau versi yang kompatibel untuk menjalankan toolchain frontend.
- Konfigurasi Firebase untuk fitur login dan penyimpanan data.

## Instalasi lokal

1. Clone repositori:

   ```bash
   git clone https://github.com/obsidianedge30-code/PROJECT-JURNAL.git
   cd PROJECT-JURNAL
   ```

2. Instal dependensi menggunakan lockfile proyek:

   ```bash
   bun install --frozen-lockfile
   ```

3. Salin contoh variabel lingkungan:

   ```bash
   cp .env.example .env
   ```

4. Isi nilai konfigurasi yang diperlukan di `.env` sesuai environment Firebase yang digunakan. Jangan commit file `.env` atau kredensial rahasia ke repositori.

5. Jalankan aplikasi dalam mode pengembangan:

   ```bash
   bun run dev
   ```

6. Untuk membuat build produksi:

   ```bash
   bun run build
   ```

## Perintah yang tersedia

| Perintah | Keterangan |
|---|---|
| `bun run dev` | Menjalankan server/aplikasi dalam mode pengembangan. |
| `bun run build` | Membuat build produksi dengan Vite. |
| `bun run preview` | Meninjau hasil build Vite secara lokal. |
| `bun run start` | Menjalankan server menggunakan Node.js. |
| `bun run typecheck` | Menjalankan pemeriksaan tipe TypeScript tanpa menghasilkan file. |
| `bun run lint:eslint` | Menjalankan ESLint (TypeScript, React Hooks, dan aturan Firestore). |
| `bun run lint` | Menjalankan typecheck dan ESLint sekaligus. |
| `bun run clean` | Menghapus artefak build tertentu. |

## Panduan pengujian

### Pemeriksaan otomatis

Jalankan perintah berikut setelah mengubah kode:

```bash
# Instal dependensi sesuai bun.lock
bun install --frozen-lockfile

# Pemeriksaan tipe TypeScript + ESLint
bun run lint

# Jalankan unit test murni
bun run test

# Jalankan integrasi aturan Firestore melalui Firebase Emulator
bun run test:firestore

# Build aplikasi untuk memastikan bundling berhasil
bun run build
```

`bun run test` menjalankan unit test murni di `tests/unit/` menggunakan Bun. `bun run lint` menjalankan `tsc --noEmit` dan ESLint (TypeScript, React Hooks, dan aturan Firestore). `bun run build` memeriksa apakah seluruh aplikasi dapat dibundel oleh Vite. Semua pemeriksaan tersebut dijalankan oleh GitHub Actions.

### Pengujian aturan Firestore

Repositori menyediakan file aturan di `firestore.rules` dan rancangan pengujian di `firestore.rules.test.ts`. Sebelum menjalankan pengujian aturan, siapkan Firebase Emulator Suite dan Firebase CLI sesuai environment lokal. Jangan menjalankan pengujian terhadap database produksi.

Pengujian aturan Firestore dijalankan dengan Firebase Emulator melalui `bun run test:firestore`. Perintah ini memulai emulator sementara, memuat `firestore.rules`, menjalankan audit keamanan di `tests/integration/firestore.rules.test.ts`, lalu mematikan emulator. Pengujian tidak menggunakan database produksi. Firebase CLI dan `@firebase/rules-unit-testing` disimpan sebagai dev dependency.

### Verifikasi manual

Untuk memeriksa aplikasi melalui browser:

1. Jalankan `bun run dev`.
2. Buka alamat lokal yang ditampilkan oleh server.
3. Uji login menggunakan akun Firebase khusus development.
4. Periksa modul utama: jurnal, jadwal, kelas/siswa, presensi, nilai, analitik, kurikulum, modul ajar, LKPD, dan perpustakaan buku.
5. Uji alur ekspor dan pembacaan PDF bila fitur tersebut digunakan.
6. Pastikan tidak ada error di Console browser dan tidak ada data sensitif yang tercetak di log.

### Checklist sebelum pull request

- [ ] `bun install --frozen-lockfile` berhasil.
- [ ] `bun run test` berhasil.
- [ ] `bun run test:firestore` berhasil jika ada perubahan pada aturan atau akses data.
- [ ] `bun run lint` berhasil.
- [ ] `bun run build` berhasil.
- [ ] Perubahan aturan Firestore sudah ditinjau.
- [ ] Pengujian manual pada modul yang terdampak sudah dilakukan.
- [ ] Tidak ada file `.env`, kredensial, atau data siswa yang ikut ter-commit.

## GitHub Actions

Workflow CI berada di `.github/workflows/ci.yml` dan berjalan pada:

- Push ke branch `main`.
- Pull request menuju branch `main`.

Pemeriksaan CI menggunakan `bun install --frozen-lockfile`, kemudian menjalankan unit test, `bun run lint`, integrasi aturan Firestore, dan `bun run build`. Status pemeriksaan dapat dilihat pada tab **Actions** di GitHub.

## Struktur penting

```text
.
├── src/
│   ├── components/       # Tampilan dan modul fitur aplikasi
│   ├── lib/              # Firebase, ekspor, validasi, dan utilitas
│   ├── types/            # Tipe TypeScript
│   ├── App.tsx           # Komponen aplikasi utama
│   └── main.tsx          # Entry point frontend
├── firestore.rules       # Aturan keamanan Firestore
├── .env.example          # Contoh variabel lingkungan
├── package.json          # Script dan dependensi proyek
├── bun.lock              # Lockfile dependensi Bun
├── vite.config.ts        # Konfigurasi Vite
└── server.ts             # Server lokal Express
```

## Keamanan

- Jangan commit `.env`, private key, service account, atau kredensial Firebase.
- Tinjau perubahan pada `firestore.rules` sebelum melakukan deploy.
- Gunakan environment Firebase yang terpisah untuk pengembangan dan produksi.
- Jangan menyimpan data siswa atau informasi sensitif di issue, pull request, atau log CI.

## Kontribusi

1. Buat branch baru dari `main`.
2. Lakukan perubahan dan pastikan `bun run lint` serta `bun run build` berhasil.
3. Buat pull request dengan penjelasan singkat mengenai perubahan.
4. Pastikan pemeriksaan GitHub Actions berstatus berhasil sebelum merge.
