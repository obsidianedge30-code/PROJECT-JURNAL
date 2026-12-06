import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, GraduationCap } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export function LoginView() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Jendela login ditutup sebelum proses selesai. Silakan coba lagi.');
      } else {
        setErrorMsg('Tidak dapat masuk saat ini. Pastikan pop-up browser diizinkan lalu coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      num: '01',
      icon: BookOpen,
      title: 'Daftarkan Kelas & Siswa',
      desc: 'Catat kelas yang Anda ajar (mis. VII-A, VIII-B) dan masukkan daftar nama siswa secara cepat.',
    },
    {
      num: '02',
      icon: CalendarDays,
      title: 'Susun Jadwal Mengajar',
      desc: 'Atur jam pelajaran Senin–Sabtu lengkap dengan ruang kelas dan catatan materi mingguan.',
    },
    {
      num: '03',
      icon: ClipboardCheck,
      title: 'Absen Siswa per Pertemuan',
      desc: 'Catat kehadiran Hadir, Sakit, Izin, atau Alpa hanya dengan beberapa klik per kelas.',
    },
    {
      num: '04',
      icon: GraduationCap,
      title: 'Daftar Nilai & Jurnal PAI',
      desc: 'Kelola nilai Formatif, Sumatif, Praktik Ibadah, serta jurnal Kurikulum Merdeka harian.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Agenda Mengajar PAI
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#alur-mulai" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Alur Mulai
            </a>
            <a href="#fitur-utama" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Administrasi
            </a>
          </nav>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Menghubungkan...' : 'Masuk dengan Google'}
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-12 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium text-emerald-700 tracking-wide">
              Pendidikan Agama Islam &amp; Budi Pekerti · Jenjang SMP
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight text-balance">
              Mulai administrasi mengajar PAI secara terstruktur, langkah demi langkah.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Bingung memulai dari mana? Ruang kerja ini memandu Anda dari langkah pertama menyusun daftar kelas, mengatur jadwal mingguan, mencatat absensi siswa, menghitung daftar nilai, hingga menulis jurnal mengajar sesuai elemen Kurikulum Merdeka.
            </p>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>{loading ? 'Membuka Akun Google...' : 'Masuk dengan Akun Belajar / Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500">
                Data tersimpan aman &amp; otomatis tersinkron ke akun Anda
              </span>
            </div>
          </div>

          <div id="alur-mulai" className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Urutan Langkah yang Disarankan
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Cukup ikuti 4 tahapan ini atau muat contoh data Kelas VII-A &amp; VIII-A setelah masuk.
            </p>
            <div id="fitur-utama" className="divide-y divide-slate-100">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span className="font-mono text-xs text-emerald-700 tabular-nums">
                          {step.num}.
                        </span>
                        <span>{step.title}</span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Agenda Mengajar PAI &amp; Budi Pekerti SMP</span>
          <span>Mendukung ekspor CSV untuk laporan sekolah</span>
        </div>
      </footer>
    </div>
  );
}
