import { useMemo, useState } from 'react';
import {
  BookMarked,
  ClipboardList,
  Database,
  Download,
  FileText,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import { compareCurriculumOrder } from '../lib/curriculumHelpers';
import { auth } from '../lib/firebase';
import {
  deleteCurriculumItem,
  saveCurriculumItem,
  saveCurriculumItemsBulk,
  saveLkpd,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
  PAI_ELEMENTS,
  subjectUsesPaiElements,
  type CurriculumItem,
  type ElementPai,
  type LkpdWorksheet,
  type TeacherProfile,
} from '../types/pai';

interface CurriculumBankViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  onRefreshAll: () => Promise<void>;
  onUseInJournal: (item: CurriculumItem) => void;
  onOpenLkpd: (options: { lkpdId: string; bookId?: string }) => void;
}

function buildStarterBank(subjects: string[]): Omit<CurriculumItem, 'id' | 'ownerId'>[] {
  const subjMain = subjects[0] || "Pendidikan Al-Qur'an dan Budi Pekerti";
  const subjQuran = subjects[1] || subjects[0] || "Pendidikan Al-Qur'an";

  return [
    {
      subject: subjMain,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: "Al-Qur'an dan Hadis",
      kdCode: '3.1 / 4.1',
      topicTitle: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59 & an-Nahl/16:64)',
      competencyBasic:
        'Memahami makna Q.S. an-Nisa/4:59 dan Q.S. an-Nahl/16:64 tentang kedudukan Al-Qur’an dan Hadis sebagai pedoman hidup serta hukum bacaan Alif Lam Syamsiyah dan Qamariyah.',
      indicators:
        '3.1.1 Membaca Q.S. an-Nisa/4:59 dan Q.S. an-Nahl/16:64 dengan tartil.\n3.1.2 Mengidentifikasi hukum bacaan Alif Lam Syamsiyah dan Alif Lam Qamariyah.\n3.1.3 Menjelaskan isi kandungan ayat tentang ketaatan kepada Allah, Rasul, dan ulil amri.\n4.1.1 Mendemonstrasikan hafalan Q.S. an-Nisa/4:59 dengan makhraj yang tepat.',
      subMaterials:
        '• Bacaan tartil Q.S. an-Nisa/4:59 & Q.S. an-Nahl/16:64\n• Hukum tajwid Alif Lam Syamsiyah dan Qamariyah\n• Perilaku berpedoman pada Al-Qur’an dan Hadis di lingkungan SMP',
      allocationJp: 9,
    },
    {
      subject: subjQuran,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: 'Umum',
      kdCode: '1.1 / 2.1',
      topicTitle: 'Makharijul Huruf & Hukum Bacaan Nun Sukun / Tanwin',
      competencyBasic:
        'Menerapkan pelafalan makharijul huruf hijaiyah secara tepat serta menguasai kaidah hukum bacaan nun sukun dan tanwin (Izhar Halqi, Idgham Bighunnah, Idgham Bilaghunnah, Iqlab, Ikhfa Haqiqi).',
      indicators:
        '1.1.1 Menunjukkan 5 tempat keluarnya huruf (Al-Jauf, Al-Halq, Al-Lisan, Asy-Syafatan, Al-Khaisyum).\n1.1.2 Membedakan contoh bacaan Izhar, Idgham, Iqlab, dan Ikhfa pada surah Juz 30.\n2.1.1 Mempraktikkan bacaan ghunnah dan ikhfa secara fasih saat talaqqi.',
      subMaterials:
        '• Pembagian Makharijul Huruf\n• Klasifikasi 4 hukum Nun Sukun dan Tanwin\n• Praktik talaqqi pada Q.S. an-Naba’ s.d. an-Nazi’at',
      allocationJp: 8,
    },
    {
      subject: subjMain,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: 'Akidah',
      kdCode: '3.2 / 4.2',
      topicTitle: 'Meneladani Al-Asma’ al-Husna (al-Alim, al-Khabir, as-Sami’, al-Basir)',
      competencyBasic:
        'Memahami makna empat Al-Asma’ al-Husna (al-Alim, al-Khabir, as-Sami’, al-Basir) dan menampilkan perilaku teliti, jujur, serta gemar menuntut ilmu.',
      indicators:
        '3.2.1 Menjelaskan arti al-Alim, al-Khabir, as-Sami’, dan al-Basir beserta dalil naqlinya.\n3.2.2 Menganalisis contoh perilaku nyata yang mencerminkan keyakinan terhadap sifat Allah tersebut.\n4.2.1 Menyajikan karya/poster keteladanan empat Asmaul Husna di kelas.',
      subMaterials:
        '• Pengertian Al-Asma’ al-Husna dan dalil Q.S. al-A’raf/7:180\n• Hikmah meneladani sifat Maha Mengetahui, Teliti, Mendengar, dan Melihat',
      allocationJp: 6,
    },
    {
      subject: subjQuran,
      gradeLevel: '8',
      semester: 'Ganjil',
      elementPai: 'Umum',
      kdCode: '1.2 / 2.2',
      topicTitle: 'Hukum Bacaan Mad Thabi’i dan Mad Far’i (Wajib Muttasil & Jaiz Munfasil)',
      competencyBasic:
        'Memahami ketentuan panjang harakat mad thabi’i dan mad far’i serta menerapkannya dengan konsisten pada bacaan Al-Qur’an.',
      indicators:
        '1.2.1 Mengidentifikasi huruf mad (alif, wau, ya) dan perbedaan mad wajib muttasil dengan mad jaiz munfasil.\n2.2.1 Membaca ayat-ayat pilihan Juz 1–2 dengan panjang mad 2, 4–5 harakat secara konsisten.',
      subMaterials:
        '• Kadar panjang mad thabi’i (2 harakat)\n• Mad Wajib Muttasil dan Mad Jaiz Munfasil\n• Evaluasi kelancaran tartil individu',
      allocationJp: 6,
    },
    {
      subject: subjMain,
      gradeLevel: '8',
      semester: 'Genap',
      elementPai: 'Akhlak',
      kdCode: '3.5 / 4.5',
      topicTitle: 'Menjadi Pribadi Berintegritas dengan Sifat Amanah dan Jujur',
      competencyBasic:
        'Menganalisis hakikat sifat amanah dan jujur serta membiasakannya dalam interaksi sosial dan tugas sekolah.',
      indicators:
        '3.5.1 Menguraikan pengertian dan pembagian amanah menurut ajaran Islam.\n3.5.2 Memberikan contoh penerapan kejujuran di kelas, rumah, dan media sosial.\n4.5.1 Menunjukkan sikap tanggung jawab dalam pelaksanaan tugas kelompok.',
      subMaterials:
        '• Dalil tentang amanah dan jujur\n• Dampak positif sikap jujur dalam pergaulan remaja SMP',
      allocationJp: 6,
    },
    {
      subject: subjMain,
      gradeLevel: '9',
      semester: 'Ganjil',
      elementPai: 'Fikih',
      kdCode: '3.4 / 4.4',
      topicTitle: 'Ketentuan Penyembelihan Hewan, Akikah, dan Kurban',
      competencyBasic:
        'Memahami ketentuan syari penyembelihan hewan serta tata cara dan hikmah ibadah akikah dan kurban.',
      indicators:
        '3.4.1 Menjelaskan syarat penyembelih, hewan sembelihan, dan alat penyembelihan secara syari.\n3.4.2 Membedakan ketentuan jumlah kambing, waktu, dan pembagian daging akikah serta kurban.\n4.4.1 Mempraktikkan tata cara penyembelihan hewan sesuai tuntunan fikih.',
      subMaterials:
        '• Rukun dan sunnah penyembelihan\n• Ketentuan akikah dan kurban\n• Hikmah kepedulian sosial dari ibadah kurban',
      allocationJp: 9,
    },
  ];
}

export function CurriculumBankView({
  uid,
  profile,
  subjects,
  curriculumItems,
  lkpds,
  onRefreshAll,
  onUseInJournal,
  onOpenLkpd,
}: CurriculumBankViewProps) {
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CurriculumItem | null>(null);
  const [subject, setSubject] = useState(subjects[0] || '');
  const [gradeLevel, setGradeLevel] = useState<'7' | '8' | '9'>('7');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [elementPai, setElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [kdCode, setKdCode] = useState('');
  const [allocationJp, setAllocationJp] = useState('6');
  const [topicTitle, setTopicTitle] = useState('');
  const [competencyBasic, setCompetencyBasic] = useState('');
  const [indicators, setIndicators] = useState('');
  const [subMaterials, setSubMaterials] = useState('');

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [generatingLkpdId, setGeneratingLkpdId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return curriculumItems
      .filter((item) => {
        const itemSubj = item.subject || subjects[0];
        if (filterSubject !== 'all' && itemSubj !== filterSubject) return false;
        if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
        if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
        if (q) {
          const hay = `${item.kdCode || ''} ${item.topicTitle} ${item.competencyBasic} ${item.indicators} ${item.subMaterials || ''} ${item.elementPai}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(compareCurriculumOrder);
  }, [curriculumItems, filterSubject, filterGrade, filterSemester, searchQuery, subjects]);

  const totalJp = useMemo(() => {
    return filteredItems.reduce((sum, item) => sum + (item.allocationJp || 0), 0);
  }, [filteredItems]);

  const openNewForm = () => {
    const initialSubj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
    setEditing(null);
    setSubject(initialSubj);
    setGradeLevel(filterGrade !== 'all' ? filterGrade : '7');
    setSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
    setElementPai(subjectUsesPaiElements(initialSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setKdCode('');
    setAllocationJp('6');
    setTopicTitle('');
    setCompetencyBasic('');
    setIndicators('');
    setSubMaterials('');
    setShowForm(true);
  };

  const openEditForm = (item: CurriculumItem) => {
    setEditing(item);
    setSubject(item.subject || subjects[0] || '');
    setGradeLevel(item.gradeLevel);
    setSemester(item.semester);
    setElementPai(item.elementPai);
    setKdCode(item.kdCode || '');
    setAllocationJp(String(item.allocationJp || 6));
    setTopicTitle(item.topicTitle);
    setCompetencyBasic(item.competencyBasic);
    setIndicators(item.indicators);
    setSubMaterials(item.subMaterials || '');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim() || !competencyBasic.trim() || !indicators.trim()) return;
    const usesElements = subjectUsesPaiElements(subject || subjects[0]);
    setSaving(true);
    setFeedback(null);
    try {
      await saveCurriculumItem(
        uid,
        {
          subject: subject || subjects[0],
          gradeLevel,
          semester,
          elementPai: usesElements
            ? elementPai === 'Umum'
              ? "Al-Qur'an dan Hadis"
              : elementPai
            : 'Umum',
          kdCode: kdCode.trim(),
          topicTitle: topicTitle.trim(),
          competencyBasic: competencyBasic.trim(),
          indicators: indicators.trim(),
          subMaterials: subMaterials.trim(),
          allocationJp: Math.max(1, Math.min(60, Number(allocationJp) || 6)),
        },
        editing?.id
      );
      await onRefreshAll();
      setShowForm(false);
      setFeedback(
        editing
          ? 'Data Materi, KD, dan IPK berhasil diperbarui.'
          : 'Data Materi, KD, dan IPK baru berhasil ditambahkan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedExamples = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const starter = buildStarterBank(subjects);
      await saveCurriculumItemsBulk(uid, starter);
      await onRefreshAll();
      setFeedback(`${starter.length} contoh perangkat Materi, KD & IPK berhasil dimuat.`);
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteCurriculumItem(id);
      await onRefreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const findLinkedLkpd = (item: CurriculumItem): LkpdWorksheet | undefined => {
    return (
      lkpds.find((l) => l.curriculumItemId === item.id) ||
      lkpds.find(
        (l) =>
          l.topicTitle === item.topicTitle &&
          l.gradeLevel === item.gradeLevel &&
          l.subject === (item.subject || subjects[0])
      )
    );
  };

  const handleOpenOrGenerateLkpd = async (item: CurriculumItem) => {
    const existing = findLinkedLkpd(item);
    if (existing) {
      onOpenLkpd({ lkpdId: existing.id, bookId: existing.bookId || undefined });
      return;
    }
    if (generatingLkpdId) return;
    setGeneratingLkpdId(item.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setFeedback('Sesi login tidak aktif. Silakan masuk ulang.');
        return;
      }
      const res = await fetch('/api/lkpd/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: item.subject || subjects[0],
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: item.kdCode,
          topicTitle: item.topicTitle,
          competencyBasic: item.competencyBasic,
          indicators: item.indicators,
          subMaterials: item.subMaterials,
          allocationJp: item.allocationJp,
          pageRange: item.pageRange,
          bookId: item.bookId,
        }),
      });
      const data = (await res.json()) as {
        lkpd?: {
          lkpdTitle: string;
          learningObjectives: string;
          toolsAndMaterials: string;
          workSteps: string;
          activitiesAndQuestions: string;
          assessmentRubric: string;
          estimatedMinutes: number;
        };
        error?: string;
      };
      if (!res.ok || !data.lkpd) {
        setFeedback(data.error || 'Gagal menyusun LKPD.');
        return;
      }
      const newId = await saveLkpd(uid, {
        subject: item.subject || subjects[0],
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        lkpdTitle: data.lkpd.lkpdTitle,
        competencyBasic: item.competencyBasic,
        indicators: item.indicators,
        learningObjectives: data.lkpd.learningObjectives,
        toolsAndMaterials: data.lkpd.toolsAndMaterials,
        workSteps: data.lkpd.workSteps,
        activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
        assessmentRubric: data.lkpd.assessmentRubric,
        estimatedMinutes: data.lkpd.estimatedMinutes,
        bookId: item.bookId || '',
        curriculumItemId: item.id,
        pageRange: item.pageRange || '',
      });
      await onRefreshAll();
      onOpenLkpd({ lkpdId: newId, bookId: item.bookId || undefined });
    } finally {
      setGeneratingLkpdId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Mata Pelajaran',
      'Kelas',
      'Semester',
      'Elemen',
      'Kode KD/CP',
      'Alokasi (JP)',
      'Materi Pokok',
      'Sub-Materi',
      'Kompetensi Dasar (KD)',
      'Indikator Pencapaian Kompetensi (IPK)',
    ];
    const rows = filteredItems.map((item) => [
      item.subject,
      `Kelas ${item.gradeLevel}`,
      item.semester,
      subjectUsesPaiElements(item.subject) && item.elementPai !== 'Umum' ? item.elementPai : '-',
      item.kdCode || '',
      item.allocationJp,
      item.topicTitle,
      item.subMaterials || '',
      item.competencyBasic,
      item.indicators,
    ]);
    downloadCsv('Bank_Materi_KD_IPK.csv', headers, rows);
  };

  const formTheme = getSubjectTheme(subject, subjects);
  const formUsesElements = subjectUsesPaiElements(subject);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Bank Materi, Kompetensi Dasar (KD) &amp; IPK
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Ruang terstruktur untuk menyimpan Materi Pokok, KD, dan Indikator Pencapaian Kompetensi per mapel dan jenjang kelas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {curriculumItems.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedExamples}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seeding ? 'Memuat Contoh...' : 'Muat Contoh KD & IPK'}</span>
            </button>
          )}
          {filteredItems.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Materi, KD &amp; IPK</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 no-print">
          {feedback}
        </div>
      )}

      {/* Contrasting Subject Filter Bar + Grade/Semester/Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              filterSubject === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Semua Mapel
          </button>
          {subjects.map((subj) => {
            const theme = getSubjectTheme(subj, subjects);
            const active = filterSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setFilterSubject(subj)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  active ? theme.activeSegment : theme.inactiveSegment
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{subj}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari materi, KD, kode, atau indikator IPK..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
              aria-label="Filter Jenjang Kelas"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Jenjang (VII–IX)</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>

            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
              aria-label="Filter Semester"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Semester</option>
              <option value="Ganjil">Semester Ganjil</option>
              <option value="Genap">Semester Genap</option>
            </select>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3">
            <span className="text-xs text-slate-500 tabular-nums font-mono">
              {filteredItems.length} paket · {totalJp} JP
            </span>
            <div className="inline-flex border border-slate-300 rounded-lg overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Kartu</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'table'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Tabel</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className={`bg-white border rounded-xl p-6 space-y-5 no-print ${formTheme.borderTint}`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className={`text-base font-semibold ${formTheme.textAccent}`}>
              {editing ? 'Ubah Materi, KD & IPK' : 'Tambah Materi, KD & IPK Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Mata Pelajaran *
              </label>
              {subjects.length <= 4 ? (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((subj) => {
                    const theme = getSubjectTheme(subj, subjects);
                    const selected = subject === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setSubject(subj);
                          if (!subjectUsesPaiElements(subj)) {
                            setElementPai('Umum');
                          } else if (elementPai === 'Umum') {
                            setElementPai("Al-Qur'an dan Hadis");
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          selected ? theme.activeSegment : theme.inactiveSegment
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                          aria-hidden="true"
                        />
                        <span>{subj}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select
                  value={subject}
                  onChange={(e) => {
                    const nextSubj = e.target.value;
                    setSubject(nextSubj);
                    if (!subjectUsesPaiElements(nextSubj)) {
                      setElementPai('Umum');
                    } else if (elementPai === 'Umum') {
                      setElementPai("Al-Qur'an dan Hadis");
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenjang Kelas *
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value as '7' | '8' | '9')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="7">Kelas VII (7)</option>
                <option value="8">Kelas VIII (8)</option>
                <option value="9">Kelas IX (9)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Semester *
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            {formUsesElements && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Elemen PAI *
                </label>
                <select
                  value={elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai}
                  onChange={(e) => setElementPai(e.target.value as ElementPai)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={formUsesElements ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kode KD / ATP (Opsional)
              </label>
              <input
                type="text"
                maxLength={30}
                value={kdCode}
                onChange={(e) => setKdCode(e.target.value)}
                placeholder="Contoh: 3.1 / 4.1"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className={formUsesElements ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alokasi Waktu (JP) *
              </label>
              <input
                type="number"
                required
                min={1}
                max={60}
                value={allocationJp}
                onChange={(e) => setAllocationJp(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                1. Materi Pokok / Judul Bab *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="Contoh: Hukum Bacaan Mad Thabi'i dan Mad Far'i"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                2. Kompetensi Dasar (KD) / Capaian Pembelajaran *
              </label>
              <textarea
                rows={3}
                required
                maxLength={800}
                value={competencyBasic}
                onChange={(e) => setCompetencyBasic(e.target.value)}
                placeholder="Tuliskan rumusan Kompetensi Dasar (KD) pengetahuan dan keterampilan..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                3. Indikator Pencapaian Kompetensi (IPK) — pisahkan per baris *
              </label>
              <textarea
                rows={4}
                required
                maxLength={1500}
                value={indicators}
                onChange={(e) => setIndicators(e.target.value)}
                placeholder={
                  '3.1.1 Menjelaskan pengertian...\n3.1.2 Mengidentifikasi hukum bacaan...\n4.1.1 Mempraktikkan bacaan dengan tartil...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                4. Rincian Sub-Materi / Pokok Bahasan (Opsional)
              </label>
              <textarea
                rows={3}
                maxLength={1500}
                value={subMaterials}
                onChange={(e) => setSubMaterials(e.target.value)}
                placeholder="• Pengertian dan dalil naqli&#10;• Contoh penerapan di kehidupan sehari-hari"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${formTheme.solidButton}`}
            >
              {saving ? 'Menyimpan...' : 'Simpan Perangkat'}
            </button>
          </div>
        </form>
      )}

      {/* Print Kop */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-lg font-bold text-slate-900">
          KUMPULAN MATERI, KOMPETENSI DASAR (KD), DAN INDIKATOR PENCAPAIAN KOMPETENSI (IPK)
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {profile?.schoolName || 'Sekolah Menengah Pertama'} · Tahun Ajaran {profile?.academicYear || '2026/2027'} · Guru: {profile?.name || 'Guru PAI'}
        </p>
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <BookMarked className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {curriculumItems.length === 0
                ? 'Belum ada data Materi, KD & IPK yang tersimpan'
                : 'Tidak ada data yang cocok dengan filter pencarian'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {curriculumItems.length === 0
                ? 'Klik "Tambah Materi, KD & IPK" untuk menulis sendiri, atau klik "Muat Contoh KD & IPK" untuk melihat format siap pakai.'
                : 'Coba ubah filter mata pelajaran, jenjang kelas, semester, atau kata kunci pencarian.'}
            </p>
          </div>
          {curriculumItems.length === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={openNewForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Manual</span>
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedExamples}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{seeding ? 'Memuat...' : 'Muat Contoh KD & IPK'}</span>
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        /* Structured 3-Box Cards View */
        <div className="space-y-5">
          {filteredItems.map((item) => {
            const itemSubject = item.subject || subjects[0];
            const theme = getSubjectTheme(itemSubject, subjects);
            const ipkLines = item.indicators
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean);

            return (
              <article
                key={item.id}
                className={`bg-white border rounded-xl overflow-hidden break-inside-avoid ${theme.borderTint}`}
              >
                {/* Card Top Bar */}
                <div
                  className={`px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.surfaceTint}`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                          aria-hidden="true"
                        />
                        <span>{itemSubject}</span>
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-800">
                        Kelas {item.gradeLevel}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">Semester {item.semester}</span>
                      {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600">{item.elementPai}</span>
                        </>
                      )}
                      {item.kdCode && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono font-semibold text-slate-800">
                            KD {item.kdCode}
                          </span>
                        </>
                      )}
                      {item.pageRange && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono text-slate-600">{item.pageRange}</span>
                        </>
                      )}
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {item.allocationJp} JP
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {item.topicTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                    <button
                      type="button"
                      disabled={generatingLkpdId === item.id}
                      onClick={() => void handleOpenOrGenerateLkpd(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      {generatingLkpdId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ClipboardList className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {generatingLkpdId === item.id
                          ? 'Menyusun...'
                          : findLinkedLkpd(item)
                            ? 'Buka LKPD'
                            : 'Buat LKPD'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseInJournal(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Pakai di Absensi &amp; Jurnal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      aria-label="Ubah perangkat materi"
                      className="p-1.5 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                      aria-label="Hapus perangkat materi"
                      className="p-1.5 text-slate-500 hover:text-rose-600 bg-white border border-slate-200 rounded-lg disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Separated Compartments: Materi | KD | IPK */}
                <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                  <div className="lg:col-span-3 p-4 sm:p-5 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Materi &amp; Sub-Materi
                    </p>
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {item.topicTitle}
                    </p>
                    {item.subMaterials && (
                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed pt-1">
                        {item.subMaterials}
                      </p>
                    )}
                  </div>

                  <div className="lg:col-span-4 p-4 sm:p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Kompetensi Dasar (KD)
                      </p>
                      {item.kdCode && (
                        <span className="text-[11px] font-mono font-semibold text-slate-600">
                          {item.kdCode}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {item.competencyBasic}
                    </p>
                  </div>

                  <div className="lg:col-span-5 p-4 sm:p-5 space-y-2 bg-slate-50/40">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Indikator Pencapaian Kompetensi (IPK)
                    </p>
                    <ul className="space-y-1.5">
                      {ipkLines.map((line, idx) => (
                        <li
                          key={idx}
                          className="text-xs sm:text-sm text-slate-800 leading-relaxed"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Compact Matrix Table View */
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold w-10">No</th>
                  <th className="py-3 px-4 font-semibold min-w-[160px]">Mapel &amp; Kelas</th>
                  <th className="py-3 px-4 font-semibold min-w-[190px]">Materi Pokok</th>
                  <th className="py-3 px-4 font-semibold min-w-[230px]">Kompetensi Dasar (KD)</th>
                  <th className="py-3 px-4 font-semibold min-w-[260px]">Indikator Pencapaian Kompetensi (IPK)</th>
                  <th className="py-3 px-3 font-semibold text-center w-16">JP</th>
                  <th className="py-3 px-4 text-right font-semibold no-print w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item, idx) => {
                  const itemSubject = item.subject || subjects[0];
                  const theme = getSubjectTheme(itemSubject, subjects);
                  return (
                    <tr key={item.id} className="align-top hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.subTextAccent}`}>
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                          <span>{itemSubject}</span>
                        </p>
                        <p className="text-xs text-slate-600">
                          Kelas {item.gradeLevel} · {item.semester}
                        </p>
                        {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                          <p className="text-[11px] text-slate-500">{item.elementPai}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                          {item.topicTitle}
                        </p>
                        {item.pageRange && (
                          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                            {item.pageRange}
                          </p>
                        )}
                        {item.subMaterials && (
                          <p className="text-xs text-slate-500 whitespace-pre-line mt-1">
                            {item.subMaterials}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                        {item.kdCode && (
                          <span className="font-mono font-semibold text-slate-900 block mb-1">
                            [{item.kdCode}]
                          </span>
                        )}
                        {item.competencyBasic}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                        {item.indicators}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-xs text-slate-700 tabular-nums">
                        {item.allocationJp}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={generatingLkpdId === item.id}
                            onClick={() => void handleOpenOrGenerateLkpd(item)}
                            title={findLinkedLkpd(item) ? 'Buka LKPD' : 'Buat LKPD otomatis'}
                            className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded disabled:opacity-50"
                          >
                            {generatingLkpdId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ClipboardList className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUseInJournal(item)}
                            title="Pakai di Absensi & Jurnal"
                            className={`p-1.5 rounded ${theme.softButton}`}
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Ubah"
                            className="p-1.5 text-slate-400 hover:text-slate-800 rounded"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item.id)}
                            aria-label="Hapus"
                            className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
