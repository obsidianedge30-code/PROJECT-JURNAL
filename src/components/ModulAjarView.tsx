import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileDown,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  deleteModulAjar,
  saveModulAjar,
  saveModulAjarsBulk,
} from '../lib/firestoreService';
import { downloadBulkModulsAsWord, downloadSingleModulAsWord } from '../lib/modulExport';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
  PAI_ELEMENTS,
  subjectUsesPaiElements,
  type CurriculumItem,
  type ElementPai,
  type ModulAjar,
  type TeacherProfile,
  type Textbook,
} from '../types/pai';

interface ModulAjarViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  modulAjars: ModulAjar[];
  curriculumItems: CurriculumItem[];
  textbooks: Textbook[];
  initialSelectedModulId?: string;
  initialFilterBookId?: string;
  onClearExternalFilter?: () => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToBooks: () => void;
}

interface GeneratedModulDraft {
  moduleTitle: string;
  phase: string;
  meetingCount: number;
  kompetensiAwal: string;
  profilPelajar: string;
  saranaPrasarana: string;
  targetPesertaDidik: string;
  modelPembelajaran: string;
  capaianPembelajaran: string;
  tujuanPembelajaran: string;
  pemahamanBermakna: string;
  pertanyaanPemantik: string;
  kegiatanPembelajaran: string;
  asesmen: string;
  pengayaanRemedial: string;
  refleksi: string;
  bahanBacaan: string;
  glosarium: string;
  daftarPustaka: string;
}

export function ModulAjarView({
  uid,
  profile,
  subjects,
  modulAjars,
  curriculumItems,
  textbooks,
  initialSelectedModulId,
  initialFilterBookId,
  onClearExternalFilter,
  onRefreshAll,
  onNavigateToBooks,
}: ModulAjarViewProps) {
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
  const [filterBookId, setFilterBookId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string>('');
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [generatingForId, setGeneratingForId] = useState<string | null>(null);
  const [generatingBookId, setGeneratingBookId] = useState<string | null>(null);

  // Edit / Create Manual Modal
  const [showEditor, setShowEditor] = useState(false);
  const [editingModul, setEditingModul] = useState<ModulAjar | null>(null);
  const [formSubject, setFormSubject] = useState(subjects[0] || '');
  const [formGrade, setFormGrade] = useState<'7' | '8' | '9'>('7');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formElement, setFormElement] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [formKdCode, setFormKdCode] = useState('');
  const [formTopicTitle, setFormTopicTitle] = useState('');
  const [formModuleTitle, setFormModuleTitle] = useState('');
  const [formPhase, setFormPhase] = useState('Fase D (Kelas VII)');
  const [formJp, setFormJp] = useState('6');
  const [formMeetings, setFormMeetings] = useState('3');
  const [formKompetensiAwal, setFormKompetensiAwal] = useState('');
  const [formProfilPelajar, setFormProfilPelajar] = useState('');
  const [formSaranaPrasarana, setFormSaranaPrasarana] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formCp, setFormCp] = useState('');
  const [formTujuan, setFormTujuan] = useState('');
  const [formPemahaman, setFormPemahaman] = useState('');
  const [formPemantik, setFormPemantik] = useState('');
  const [formKegiatan, setFormKegiatan] = useState('');
  const [formAsesmen, setFormAsesmen] = useState('');
  const [formPengayaan, setFormPengayaan] = useState('');
  const [formRefleksi, setFormRefleksi] = useState('');
  const [formBahanBacaan, setFormBahanBacaan] = useState('');
  const [formGlosarium, setFormGlosarium] = useState('');
  const [formDaftarPustaka, setFormDaftarPustaka] = useState('');
  const [formBookId, setFormBookId] = useState('');
  const [formCurriculumId, setFormCurriculumId] = useState('');
  const [formPageRange, setFormPageRange] = useState('');

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (initialFilterBookId) {
      setFilterBookId(initialFilterBookId);
      setFilterSubject('all');
      setFilterGrade('all');
      setFilterSemester('all');
    }
  }, [initialFilterBookId]);

  useEffect(() => {
    if (initialSelectedModulId && modulAjars.some((m) => m.id === initialSelectedModulId)) {
      setSelectedId(initialSelectedModulId);
    }
  }, [initialSelectedModulId, modulAjars]);

  const textbookById = useMemo(() => {
    const map = new Map<string, Textbook>();
    textbooks.forEach((b) => map.set(b.id, b));
    return map;
  }, [textbooks]);

  const filteredModuls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modulAjars.filter((item) => {
      if (filterSubject !== 'all' && item.subject !== filterSubject) return false;
      if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
      if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
      if (filterBookId !== 'all' && item.bookId !== filterBookId) return false;
      if (q) {
        const hay = `${item.moduleTitle} ${item.topicTitle} ${item.kdCode || ''} ${item.tujuanPembelajaran} ${item.kegiatanPembelajaran}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [modulAjars, filterSubject, filterGrade, filterSemester, filterBookId, searchQuery]);

  useEffect(() => {
    if (filteredModuls.length === 0) {
      setSelectedId('');
      return;
    }
    if (!filteredModuls.some((m) => m.id === selectedId)) {
      setSelectedId(filteredModuls[0].id);
    }
  }, [filteredModuls, selectedId]);

  const activeModul = useMemo(
    () => filteredModuls.find((m) => m.id === selectedId) || filteredModuls[0] || null,
    [filteredModuls, selectedId]
  );

  const booksMissingModuls = useMemo(() => {
    return textbooks
      .map((book) => {
        const bookChapters = curriculumItems.filter((c) => c.bookId === book.id);
        const existingForBook = modulAjars.filter((m) => m.bookId === book.id);
        const missingChapters = bookChapters.filter(
          (ch) => !existingForBook.some((m) => m.curriculumItemId === ch.id || m.topicTitle === ch.topicTitle)
        );
        return { book, totalChapters: bookChapters.length, missingChapters };
      })
      .filter((entry) => entry.missingChapters.length > 0);
  }, [textbooks, curriculumItems, modulAjars]);

  const handleGenerateAllForBook = async (
    book: Textbook,
    chaptersToBuild: CurriculumItem[]
  ) => {
    if (chaptersToBuild.length === 0 || generatingBookId) return;
    setGeneratingBookId(book.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk ulang.');

      const res = await fetch('/api/modul-ajar/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId: book.id,
          bookTitle: book.title,
          subject: book.subject,
          gradeLevel: book.gradeLevel,
          chapters: chaptersToBuild.map((c) => ({
            kdCode: c.kdCode || '',
            topicTitle: c.topicTitle,
            semester: c.semester,
            elementPai: c.elementPai,
            competencyBasic: c.competencyBasic,
            indicators: c.indicators,
            subMaterials: c.subMaterials || '',
            allocationJp: c.allocationJp,
            pageRange: c.pageRange || '',
          })),
        }),
      });
      const data = (await res.json()) as {
        modulAjars?: GeneratedModulDraft[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.modulAjars)) {
        throw new Error(data.error || 'Gagal menyusun Modul Ajar otomatis dari buku ajar.');
      }

      const payloads: Omit<ModulAjar, 'id' | 'ownerId'>[] = chaptersToBuild.map((ch, idx) => {
        const draft = data.modulAjars?.[idx];
        const gradeRoman = ch.gradeLevel === '7' ? 'VII' : ch.gradeLevel === '8' ? 'VIII' : 'IX';
        return {
          subject: ch.subject,
          gradeLevel: ch.gradeLevel,
          semester: ch.semester,
          elementPai: ch.elementPai,
          kdCode: ch.kdCode || '',
          topicTitle: ch.topicTitle,
          moduleTitle: draft?.moduleTitle || `Modul Ajar ${ch.kdCode ? `${ch.kdCode}: ` : ''}${ch.topicTitle}`,
          phase: draft?.phase || `Fase D (Kelas ${gradeRoman})`,
          allocationJp: ch.allocationJp || 6,
          meetingCount: draft?.meetingCount || Math.max(1, Math.round((ch.allocationJp || 4) / 2)),
          kompetensiAwal: draft?.kompetensiAwal || `Pengetahuan awal terkait ${ch.topicTitle}.`,
          profilPelajar:
            draft?.profilPelajar ||
            'Beriman, bertakwa kepada Tuhan YME dan berakhlak mulia; Bernalar kritis; Gotong royong.',
          saranaPrasarana:
            draft?.saranaPrasarana || `Buku "${book.title}"${ch.pageRange ? ` (${ch.pageRange})` : ''}, Mushaf, LKPD.`,
          targetPesertaDidik: draft?.targetPesertaDidik || `Peserta didik reguler Kelas ${gradeRoman} SMP.`,
          modelPembelajaran: draft?.modelPembelajaran || 'Discovery Learning (Tatap Muka)',
          capaianPembelajaran: draft?.capaianPembelajaran || ch.competencyBasic,
          tujuanPembelajaran: draft?.tujuanPembelajaran || ch.indicators,
          pemahamanBermakna: draft?.pemahamanBermakna || `Memahami ${ch.topicTitle} dalam kehidupan.`,
          pertanyaanPemantik: draft?.pertanyaanPemantik || `Mengapa penting mempelajari ${ch.topicTitle}?`,
          kegiatanPembelajaran: draft?.kegiatanPembelajaran || `Pendahuluan, Inti, dan Penutup untuk ${ch.topicTitle}.`,
          asesmen: draft?.asesmen || 'Asesmen Diagnostik, Formatif, dan Sumatif.',
          pengayaanRemedial: draft?.pengayaanRemedial || 'Pengayaan & Remedial sesuai ketuntasan.',
          refleksi: draft?.refleksi || 'Refleksi Guru dan Peserta Didik.',
          bahanBacaan: draft?.bahanBacaan || `Buku "${book.title}"${ch.pageRange ? ` (${ch.pageRange})` : ''}.`,
          glosarium: draft?.glosarium || `${ch.topicTitle}: Tema pembelajaran utama.`,
          daftarPustaka: draft?.daftarPustaka || `${book.title}. Kemendikbudristek RI.`,
          bookId: book.id,
          curriculumItemId: ch.id,
          pageRange: ch.pageRange || '',
        };
      });

      const createdIds = await saveModulAjarsBulk(uid, payloads);
      await onRefreshAll();
      setFilterBookId(book.id);
      if (createdIds[0]) setSelectedId(createdIds[0]);
      setFeedback({
        type: 'success',
        message: `${payloads.length} Modul Ajar lengkap untuk buku "${book.title}" berhasil dibuat otomatis dan siap diunduh.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyusun Modul Ajar dari buku.',
      });
    } finally {
      setGeneratingBookId(null);
    }
  };

  const handleGenerateFromCurriculum = async (item: CurriculumItem) => {
    setGeneratingForId(item.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk ulang.');

      const book = item.bookId ? textbookById.get(item.bookId) : undefined;
      const res = await fetch('/api/modul-ajar/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: item.subject,
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: item.kdCode || '',
          topicTitle: item.topicTitle,
          competencyBasic: item.competencyBasic,
          indicators: item.indicators,
          subMaterials: item.subMaterials || '',
          allocationJp: item.allocationJp,
          pageRange: item.pageRange || '',
          bookId: item.bookId || '',
          bookTitle: book?.title || '',
        }),
      });
      const data = (await res.json()) as { modulAjar?: GeneratedModulDraft; error?: string };
      if (!res.ok || !data.modulAjar) {
        throw new Error(data.error || 'Gagal menyusun Modul Ajar dari materi terpilih.');
      }

      const draft = data.modulAjar;
      const newId = await saveModulAjar(uid, {
        subject: item.subject,
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        moduleTitle: draft.moduleTitle,
        phase: draft.phase,
        allocationJp: item.allocationJp,
        meetingCount: draft.meetingCount,
        kompetensiAwal: draft.kompetensiAwal,
        profilPelajar: draft.profilPelajar,
        saranaPrasarana: draft.saranaPrasarana,
        targetPesertaDidik: draft.targetPesertaDidik,
        modelPembelajaran: draft.modelPembelajaran,
        capaianPembelajaran: draft.capaianPembelajaran,
        tujuanPembelajaran: draft.tujuanPembelajaran,
        pemahamanBermakna: draft.pemahamanBermakna,
        pertanyaanPemantik: draft.pertanyaanPemantik,
        kegiatanPembelajaran: draft.kegiatanPembelajaran,
        asesmen: draft.asesmen,
        pengayaanRemedial: draft.pengayaanRemedial,
        refleksi: draft.refleksi,
        bahanBacaan: draft.bahanBacaan,
        glosarium: draft.glosarium,
        daftarPustaka: draft.daftarPustaka,
        bookId: item.bookId || '',
        curriculumItemId: item.id,
        pageRange: item.pageRange || '',
      });

      await onRefreshAll();
      setSelectedId(newId);
      setShowPickerModal(false);
      setFeedback({
        type: 'success',
        message: `Modul Ajar "${draft.moduleTitle}" berhasil disusun otomatis dan siap diunduh.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyusun Modul Ajar.',
      });
    } finally {
      setGeneratingForId(null);
    }
  };

  const handleRegenerateActive = async () => {
    if (!activeModul || regenerating) return;
    setRegenerating(true);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sesi masuk tidak ditemukan.');

      const linkedKur = curriculumItems.find((c) => c.id === activeModul.curriculumItemId);
      const linkedBook = activeModul.bookId ? textbookById.get(activeModul.bookId) : undefined;
      const res = await fetch('/api/modul-ajar/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: activeModul.subject,
          gradeLevel: activeModul.gradeLevel,
          semester: activeModul.semester,
          elementPai: activeModul.elementPai,
          kdCode: activeModul.kdCode || '',
          topicTitle: activeModul.topicTitle,
          competencyBasic: linkedKur?.competencyBasic || activeModul.capaianPembelajaran,
          indicators: linkedKur?.indicators || activeModul.tujuanPembelajaran,
          subMaterials: linkedKur?.subMaterials || '',
          allocationJp: activeModul.allocationJp,
          pageRange: activeModul.pageRange || '',
          bookId: activeModul.bookId || '',
          bookTitle: linkedBook?.title || '',
        }),
      });
      const data = (await res.json()) as { modulAjar?: GeneratedModulDraft; error?: string };
      if (!res.ok || !data.modulAjar) {
        throw new Error(data.error || 'Gagal menyusun ulang Modul Ajar.');
      }

      const d = data.modulAjar;
      await saveModulAjar(
        uid,
        {
          ...activeModul,
          moduleTitle: d.moduleTitle,
          phase: d.phase,
          meetingCount: d.meetingCount,
          kompetensiAwal: d.kompetensiAwal,
          profilPelajar: d.profilPelajar,
          saranaPrasarana: d.saranaPrasarana,
          targetPesertaDidik: d.targetPesertaDidik,
          modelPembelajaran: d.modelPembelajaran,
          capaianPembelajaran: d.capaianPembelajaran,
          tujuanPembelajaran: d.tujuanPembelajaran,
          pemahamanBermakna: d.pemahamanBermakna,
          pertanyaanPemantik: d.pertanyaanPemantik,
          kegiatanPembelajaran: d.kegiatanPembelajaran,
          asesmen: d.asesmen,
          pengayaanRemedial: d.pengayaanRemedial,
          refleksi: d.refleksi,
          bahanBacaan: d.bahanBacaan,
          glosarium: d.glosarium,
          daftarPustaka: d.daftarPustaka,
        },
        activeModul.id
      );

      await onRefreshAll();
      setFeedback({
        type: 'success',
        message: 'Modul Ajar berhasil diperbarui dengan rumusan kegiatan dan asesmen terbaru.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyusun ulang Modul Ajar.',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const openManualCreate = () => {
    const subj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
    const grade = filterGrade !== 'all' ? filterGrade : '7';
    const roman = grade === '7' ? 'VII' : grade === '8' ? 'VIII' : 'IX';
    setEditingModul(null);
    setFormSubject(subj);
    setFormGrade(grade);
    setFormSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
    setFormElement(subjectUsesPaiElements(subj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setFormKdCode('');
    setFormTopicTitle('');
    setFormModuleTitle('');
    setFormPhase(`Fase D (Kelas ${roman})`);
    setFormJp('6');
    setFormMeetings('3');
    setFormKompetensiAwal('');
    setFormProfilPelajar(
      'Beriman, bertakwa kepada Tuhan Yang Maha Esa dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.'
    );
    setFormSaranaPrasarana('Buku Paket, Al-Qur’an / Juz ‘Amma, Papan Tulis, LCD Proyektor, LKPD.');
    setFormTarget(`Peserta didik reguler / tipikal Kelas ${roman} SMP.`);
    setFormModel('Discovery Learning & Cooperative Learning');
    setFormCp('');
    setFormTujuan('');
    setFormPemahaman('');
    setFormPemantik('');
    setFormKegiatan('');
    setFormAsesmen(
      '1. Asesmen Diagnostik (Awal)\n2. Asesmen Formatif (Observasi & LKPD)\n3. Asesmen Sumatif (Akhir Bab)'
    );
    setFormPengayaan(
      'Pengayaan: Pendalaman materi bagi siswa melampaui KKTP.\nRemedial: Bimbingan ulang bagi siswa belum tuntas.'
    );
    setFormRefleksi('Refleksi Guru & Refleksi Peserta Didik di akhir pertemuan.');
    setFormBahanBacaan('');
    setFormGlosarium('');
    setFormDaftarPustaka('Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi RI.');
    setFormBookId('');
    setFormCurriculumId('');
    setFormPageRange('');
    setShowEditor(true);
  };

  const openEditModal = (m: ModulAjar) => {
    setEditingModul(m);
    setFormSubject(m.subject);
    setFormGrade(m.gradeLevel);
    setFormSemester(m.semester);
    setFormElement(m.elementPai);
    setFormKdCode(m.kdCode || '');
    setFormTopicTitle(m.topicTitle);
    setFormModuleTitle(m.moduleTitle);
    setFormPhase(m.phase);
    setFormJp(String(m.allocationJp));
    setFormMeetings(String(m.meetingCount));
    setFormKompetensiAwal(m.kompetensiAwal);
    setFormProfilPelajar(m.profilPelajar);
    setFormSaranaPrasarana(m.saranaPrasarana);
    setFormTarget(m.targetPesertaDidik);
    setFormModel(m.modelPembelajaran);
    setFormCp(m.capaianPembelajaran);
    setFormTujuan(m.tujuanPembelajaran);
    setFormPemahaman(m.pemahamanBermakna);
    setFormPemantik(m.pertanyaanPemantik);
    setFormKegiatan(m.kegiatanPembelajaran);
    setFormAsesmen(m.asesmen);
    setFormPengayaan(m.pengayaanRemedial);
    setFormRefleksi(m.refleksi);
    setFormBahanBacaan(m.bahanBacaan);
    setFormGlosarium(m.glosarium);
    setFormDaftarPustaka(m.daftarPustaka);
    setFormBookId(m.bookId || '');
    setFormCurriculumId(m.curriculumItemId || '');
    setFormPageRange(m.pageRange || '');
    setShowEditor(true);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTopicTitle.trim() || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveModulAjar(
        uid,
        {
          subject: formSubject,
          gradeLevel: formGrade,
          semester: formSemester,
          elementPai: subjectUsesPaiElements(formSubject) ? formElement : 'Umum',
          kdCode: formKdCode,
          topicTitle: formTopicTitle,
          moduleTitle: formModuleTitle || `Modul Ajar: ${formTopicTitle}`,
          phase: formPhase || 'Fase D',
          allocationJp: Number(formJp) || 6,
          meetingCount: Number(formMeetings) || 2,
          kompetensiAwal: formKompetensiAwal,
          profilPelajar: formProfilPelajar,
          saranaPrasarana: formSaranaPrasarana,
          targetPesertaDidik: formTarget,
          modelPembelajaran: formModel,
          capaianPembelajaran: formCp,
          tujuanPembelajaran: formTujuan,
          pemahamanBermakna: formPemahaman,
          pertanyaanPemantik: formPemantik,
          kegiatanPembelajaran: formKegiatan,
          asesmen: formAsesmen,
          pengayaanRemedial: formPengayaan,
          refleksi: formRefleksi,
          bahanBacaan: formBahanBacaan,
          glosarium: formGlosarium,
          daftarPustaka: formDaftarPustaka,
          bookId: formBookId,
          curriculumItemId: formCurriculumId,
          pageRange: formPageRange,
        },
        editingModul?.id
      );
      await onRefreshAll();
      setSelectedId(savedId);
      setShowEditor(false);
      setFeedback({
        type: 'success',
        message: editingModul
          ? 'Perubahan Modul Ajar berhasil disimpan.'
          : 'Modul Ajar baru berhasil ditambahkan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan Modul Ajar.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (modulId: string) => {
    if (deletingId) return;
    setDeletingId(modulId);
    setFeedback(null);
    try {
      await deleteModulAjar(modulId);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({ type: 'success', message: 'Modul Ajar berhasil dihapus.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menghapus Modul Ajar.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredPickerChapters = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return curriculumItems.filter((item) => {
      if (!q) return true;
      return `${item.kdCode || ''} ${item.topicTitle} ${item.subject} ${item.competencyBasic}`
        .toLowerCase()
        .includes(q);
    });
  }, [curriculumItems, pickerSearch]);

  const activeBook = activeModul?.bookId ? textbookById.get(activeModul.bookId) : undefined;
  const activeTheme = activeModul
    ? getSubjectTheme(activeModul.subject, subjects)
    : getSubjectTheme(subjects[0] || '', subjects);

  return (
    <div className="space-y-6">
      {/* Header (Hidden when printing) */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Ruang Modul Ajar (Kurikulum Merdeka Fase D)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Modul ajar lengkap otomatis tersusun dari setiap bab buku ajar yang diunggah, siap edit, cetak PDF, atau unduh ke Microsoft Word (.doc).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {filteredModuls.length > 1 && (
            <button
              type="button"
              onClick={() =>
                downloadBulkModulsAsWord(
                  filteredModuls,
                  filterBookId !== 'all'
                    ? textbookById.get(filterBookId)?.title || 'Buku_Ajar'
                    : filterSubject !== 'all'
                      ? filterSubject
                      : 'Semua_Bab',
                  profile,
                  textbookById
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Unduh Semua ({filteredModuls.length} Bab) Word</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPickerModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Buat dari Materi / Buku</span>
          </button>
          <button
            type="button"
            onClick={openManualCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tulis Manual</span>
          </button>
        </div>
      </div>

      {/* Auto-detect books missing Modul Ajar */}
      {booksMissingModuls.length > 0 && (
        <div className="print:hidden bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-indigo-950">
                Buku Ajar Siap Dibuatkan Modul Ajar Lengkap Secara Otomatis
              </p>
              <p className="text-xs text-indigo-800 mt-0.5">
                Ditemukan buku ajar yang babnya belum memiliki Modul Ajar. Klik untuk langsung menyusun semua bab dalam 1 klik:
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {booksMissingModuls.map(({ book, missingChapters }) => (
              <button
                key={book.id}
                type="button"
                disabled={!!generatingBookId}
                onClick={() => void handleGenerateAllForBook(book, missingChapters)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-indigo-900 bg-white border border-indigo-300 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
              >
                {generatingBookId === book.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-indigo-700" />
                )}
                <span>
                  {generatingBookId === book.id
                    ? `Menyusun ${missingChapters.length} bab...`
                    : `Buat ${missingChapters.length} Modul: ${book.title}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`print:hidden p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="print:hidden bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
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
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari bab atau judul modul..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
              aria-label="Filter Jenjang Kelas"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Kelas</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>

            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
              aria-label="Filter Semester"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Semester</option>
              <option value="Ganjil">Semester Ganjil</option>
              <option value="Genap">Semester Genap</option>
            </select>

            {textbooks.length > 0 && (
              <select
                value={filterBookId}
                onChange={(e) => {
                  setFilterBookId(e.target.value);
                  if (e.target.value === 'all') onClearExternalFilter?.();
                }}
                aria-label="Filter Sumber Buku"
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[220px]"
              >
                <option value="all">Semua Sumber Buku</option>
                {textbooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredModuls.length} Modul Ajar
          </span>
        </div>
      </div>

      {/* Main Master-Detail Content */}
      {filteredModuls.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {modulAjars.length === 0
                ? 'Belum ada Modul Ajar tersimpan'
                : 'Tidak ada Modul Ajar yang sesuai dengan filter'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Unggah buku ajar di menu Buku &amp; Bahan Ajar agar seluruh bab otomatis dibuatkan Modul Ajar lengkap siap unduh, atau buat langsung dari daftar materi yang sudah ada.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onNavigateToBooks}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Unggah Buku Ajar</span>
            </button>
            {curriculumItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPickerModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Susun dari Materi Tersedia</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Chapter List */}
          <aside className="print:hidden lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Daftar Bab &amp; Modul ({filteredModuls.length})
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredModuls.map((mod) => {
                const isSelected = activeModul?.id === mod.id;
                const theme = getSubjectTheme(mod.subject, subjects);
                const book = mod.bookId ? textbookById.get(mod.bookId) : undefined;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedId(mod.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      isSelected ? `${theme.surfaceTint}` : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className={`font-semibold truncate ${theme.subTextAccent}`}>
                        {mod.kdCode || `Kelas ${mod.gradeLevel}`} · Sem {mod.semester}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {mod.allocationJp} JP
                      </span>
                    </div>
                    <p
                      className={`text-xs font-bold mt-1 line-clamp-2 ${
                        isSelected ? 'text-slate-950' : 'text-slate-800'
                      }`}
                    >
                      {mod.moduleTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {book ? `Buku: ${book.title}` : mod.subject}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Modul Ajar Document Preview */}
          {activeModul && (
            <div className="lg:col-span-8 space-y-4">
              {/* Action Toolbar (Hidden in print) */}
              <div className="print:hidden bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadSingleModulAsWord(activeModul, profile, activeBook)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Word (.doc)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(activeModul)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={regenerating}
                    onClick={() => void handleRegenerateActive()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {regenerating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{regenerating ? 'Menyusun Ulang...' : 'Susun Ulang AI'}</span>
                  </button>
                </div>

                {confirmDeleteId === activeModul.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === activeModul.id}
                      onClick={() => void handleDelete(activeModul.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
                    >
                      {deletingId === activeModul.id ? 'Menghapus...' : 'Hapus Permanen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeModul.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-rose-600 border border-slate-200 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>

              {/* Official Printable Modul Ajar Sheet */}
              <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:p-0 print:rounded-none">
                {/* Document Header */}
                <header className="text-center border-b-2 border-slate-900 pb-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Perangkat Pembelajaran Kurikulum Merdeka
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    {activeModul.moduleTitle}
                  </h3>
                  <p className={`text-xs font-semibold ${activeTheme.subTextAccent}`}>
                    {activeModul.subject} · {activeModul.phase} · Semester {activeModul.semester}
                  </p>
                  <p className="text-xs text-slate-500">
                    {profile?.schoolName || 'SMP Negeri / Swasta'} · Tahun Ajaran{' '}
                    {profile?.academicYear || '2026/2027'}
                  </p>
                </header>

                {/* A. Informasi Umum */}
                <section className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
                    A. Informasi Umum
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs border border-slate-200 rounded-lg p-4">
                    <div>
                      <span className="text-slate-500">Nama Penyusun: </span>
                      <span className="font-semibold text-slate-900">
                        {profile?.name || 'Guru PAI SMP'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Alokasi Waktu: </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {activeModul.allocationJp} JP ({activeModul.meetingCount} Pertemuan)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Bab / Topik: </span>
                      <span className="font-semibold text-slate-900">
                        {activeModul.kdCode ? `${activeModul.kdCode} — ` : ''}
                        {activeModul.topicTitle}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Sumber Buku: </span>
                      <span className="font-semibold text-slate-900">
                        {activeBook ? activeBook.title : 'Buku Paket Kurikulum Merdeka'}
                        {activeModul.pageRange ? ` (${activeModul.pageRange})` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
                    <div>
                      <p className="font-bold text-slate-900">1. Kompetensi Awal</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.kompetensiAwal}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        2. Profil Pelajar Pancasila &amp; Rahmatan lil ‘Alamin
                      </p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.profilPelajar}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="font-bold text-slate-900">3. Sarana dan Prasarana</p>
                        <p className="whitespace-pre-line text-slate-700 mt-0.5">
                          {activeModul.saranaPrasarana}
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="font-bold text-slate-900">4. Target Peserta Didik</p>
                          <p className="whitespace-pre-line text-slate-700 mt-0.5">
                            {activeModul.targetPesertaDidik}
                          </p>
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">5. Model Pembelajaran</p>
                          <p className="whitespace-pre-line text-slate-700 mt-0.5">
                            {activeModul.modelPembelajaran}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* B. Komponen Inti */}
                <section className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
                    B. Komponen Inti
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
                    <div>
                      <p className="font-bold text-slate-900">
                        1. Capaian Pembelajaran / Kompetensi Dasar
                      </p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.capaianPembelajaran}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">2. Tujuan Pembelajaran</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.tujuanPembelajaran}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">3. Pemahaman Bermakna</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.pemahamanBermakna}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">4. Pertanyaan Pemantik</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.pertanyaanPemantik}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 mb-1.5">
                        5. Kegiatan Pembelajaran ({activeModul.meetingCount} Pertemuan)
                      </p>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 whitespace-pre-line text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {activeModul.kegiatanPembelajaran}
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">6. Asesmen</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.asesmen}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">7. Pengayaan dan Remedial</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.pengayaanRemedial}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        8. Refleksi Guru dan Peserta Didik
                      </p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.refleksi}
                      </p>
                    </div>
                  </div>
                </section>

                {/* C. Lampiran */}
                <section className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
                    C. Lampiran
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
                    <div>
                      <p className="font-bold text-slate-900">
                        1. Bahan Bacaan Guru dan Peserta Didik
                      </p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.bahanBacaan}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">2. Glosarium</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.glosarium}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">3. Daftar Pustaka</p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">
                        {activeModul.daftarPustaka}
                      </p>
                    </div>
                  </div>
                </section>
              </article>
            </div>
          )}
        </div>
      )}

      {/* Modal: Generate from Curriculum / Book */}
      {showPickerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Susun Modul Ajar Otomatis dari Materi / Buku
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih salah satu bab di Bank Materi untuk langsung dibuatkan Modul Ajar lengkap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPickerModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cari kode bab atau judul materi..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredPickerChapters.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada materi yang cocok. Silakan unggah buku ajar atau tambahkan bab di menu Materi, KD &amp; IPK.
                </div>
              ) : (
                filteredPickerChapters.map((item) => {
                  const book = item.bookId ? textbookById.get(item.bookId) : undefined;
                  const isLoading = generatingForId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[11px] font-semibold text-slate-500">
                          {item.subject} · Kelas {item.gradeLevel} · {item.kdCode || 'Bab'}
                          {book ? ` · ${book.title}` : ''}
                        </p>
                        <p className="text-xs font-bold text-slate-900">{item.topicTitle}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!!generatingForId}
                        onClick={() => void handleGenerateFromCurriculum(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shrink-0 disabled:opacity-50"
                      >
                        {isLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{isLoading ? 'Menyusun...' : 'Buat Modul'}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Manual Create / Full Edit */}
      {showEditor && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingModul ? 'Edit Modul Ajar Lengkap' : 'Buat Modul Ajar Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEditor(e)} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                  <select
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value as '7' | '8' | '9')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="7">Kelas VII (7)</option>
                    <option value="8">Kelas VIII (8)</option>
                    <option value="9">Kelas IX (9)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode Bab</label>
                  <input
                    type="text"
                    value={formKdCode}
                    onChange={(e) => setFormKdCode(e.target.value)}
                    placeholder="Bab 1"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Judul Materi Pokok *</label>
                  <input
                    type="text"
                    required
                    value={formTopicTitle}
                    onChange={(e) => setFormTopicTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">JP / Pertemuan</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={formJp}
                      onChange={(e) => setFormJp(e.target.value)}
                      title="Total JP"
                      className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={formMeetings}
                      onChange={(e) => setFormMeetings(e.target.value)}
                      title="Jumlah Pertemuan"
                      className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Judul Modul Ajar</label>
                  <input
                    type="text"
                    value={formModuleTitle}
                    onChange={(e) => setFormModuleTitle(e.target.value)}
                    placeholder="Modul Ajar Bab 1: ..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                {subjectUsesPaiElements(formSubject) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
                    <select
                      value={formElement}
                      onChange={(e) => setFormElement(e.target.value as ElementPai)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {PAI_ELEMENTS.map((el) => (
                        <option key={el} value={el}>{el}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kompetensi Awal</label>
                <textarea
                  rows={2}
                  value={formKompetensiAwal}
                  onChange={(e) => setFormKompetensiAwal(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Profil Pelajar Pancasila &amp; PPRA</label>
                  <textarea
                    rows={2}
                    value={formProfilPelajar}
                    onChange={(e) => setFormProfilPelajar(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sarana &amp; Prasarana</label>
                  <textarea
                    rows={2}
                    value={formSaranaPrasarana}
                    onChange={(e) => setFormSaranaPrasarana(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Capaian Pembelajaran (CP / KD)</label>
                  <textarea
                    rows={3}
                    value={formCp}
                    onChange={(e) => setFormCp(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tujuan Pembelajaran</label>
                  <textarea
                    rows={3}
                    value={formTujuan}
                    onChange={(e) => setFormTujuan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pemahaman Bermakna</label>
                  <textarea
                    rows={2}
                    value={formPemahaman}
                    onChange={(e) => setFormPemahaman(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pertanyaan Pemantik</label>
                  <textarea
                    rows={2}
                    value={formPemantik}
                    onChange={(e) => setFormPemantik(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kegiatan Pembelajaran (Per Pertemuan)
                </label>
                <textarea
                  rows={6}
                  value={formKegiatan}
                  onChange={(e) => setFormKegiatan(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Asesmen</label>
                  <textarea
                    rows={3}
                    value={formAsesmen}
                    onChange={(e) => setFormAsesmen(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pengayaan &amp; Remedial</label>
                  <textarea
                    rows={3}
                    value={formPengayaan}
                    onChange={(e) => setFormPengayaan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
                  <textarea
                    rows={3}
                    value={formRefleksi}
                    onChange={(e) => setFormRefleksi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Bahan Bacaan</label>
                  <textarea
                    rows={3}
                    value={formBahanBacaan}
                    onChange={(e) => setFormBahanBacaan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Glosarium</label>
                  <textarea
                    rows={3}
                    value={formGlosarium}
                    onChange={(e) => setFormGlosarium(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Daftar Pustaka</label>
                <textarea
                  rows={2}
                  value={formDaftarPustaka}
                  onChange={(e) => setFormDaftarPustaka(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditor(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Modul Ajar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
