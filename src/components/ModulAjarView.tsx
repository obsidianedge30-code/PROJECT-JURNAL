import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  FileDown,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  deleteModulAjar,
  saveModulAjar,
  saveModulAjarsBulk,
} from '../lib/firestoreService';
import { downloadBulkModulsAsWord } from '../lib/modulExport';
import { GenerateModulModal } from './modul-ajar/GenerateModulModal';
import { ModulAjarPreview } from './modul-ajar/ModulAjarPreview';
import { ModulChapterList } from './modul-ajar/ModulChapterList';
import { ModulEditorModal } from './modul-ajar/ModulEditorModal';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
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
          <ModulChapterList
            activeModul={activeModul}
            filteredModuls={filteredModuls}
            setSelectedId={setSelectedId}
            subjects={subjects}
            textbookById={textbookById}
          />

          {/* Right Modul Ajar Document Preview */}
          {activeModul && (
            <ModulAjarPreview
              activeBook={activeBook}
              activeModul={activeModul}
              activeTheme={activeTheme}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              handleDelete={handleDelete}
              handleRegenerateActive={handleRegenerateActive}
              openEditModal={openEditModal}
              profile={profile}
              regenerating={regenerating}
              setConfirmDeleteId={setConfirmDeleteId}
            />
          )}
        </div>
      )}

      {/* Modal: Generate from Curriculum / Book */}
      {showPickerModal && (
        <GenerateModulModal
          filteredPickerChapters={filteredPickerChapters}
          generatingForId={generatingForId}
          handleGenerateFromCurriculum={handleGenerateFromCurriculum}
          pickerSearch={pickerSearch}
          setPickerSearch={setPickerSearch}
          setShowPickerModal={setShowPickerModal}
          textbookById={textbookById}
        />
      )}

      {/* Modal: Manual Create / Full Edit */}
      {showEditor && (
        <ModulEditorModal
          editingModul={editingModul}
          formAsesmen={formAsesmen}
          formBahanBacaan={formBahanBacaan}
          formCp={formCp}
          formDaftarPustaka={formDaftarPustaka}
          formElement={formElement}
          formGlosarium={formGlosarium}
          formGrade={formGrade}
          formJp={formJp}
          formKdCode={formKdCode}
          formKegiatan={formKegiatan}
          formKompetensiAwal={formKompetensiAwal}
          formMeetings={formMeetings}
          formModuleTitle={formModuleTitle}
          formPemahaman={formPemahaman}
          formPemantik={formPemantik}
          formPengayaan={formPengayaan}
          formProfilPelajar={formProfilPelajar}
          formRefleksi={formRefleksi}
          formSaranaPrasarana={formSaranaPrasarana}
          formSemester={formSemester}
          formSubject={formSubject}
          formTopicTitle={formTopicTitle}
          formTujuan={formTujuan}
          handleSaveEditor={handleSaveEditor}
          saving={saving}
          setFormAsesmen={setFormAsesmen}
          setFormBahanBacaan={setFormBahanBacaan}
          setFormCp={setFormCp}
          setFormDaftarPustaka={setFormDaftarPustaka}
          setFormElement={setFormElement}
          setFormGlosarium={setFormGlosarium}
          setFormGrade={setFormGrade}
          setFormJp={setFormJp}
          setFormKdCode={setFormKdCode}
          setFormKegiatan={setFormKegiatan}
          setFormKompetensiAwal={setFormKompetensiAwal}
          setFormMeetings={setFormMeetings}
          setFormModuleTitle={setFormModuleTitle}
          setFormPemahaman={setFormPemahaman}
          setFormPemantik={setFormPemantik}
          setFormPengayaan={setFormPengayaan}
          setFormProfilPelajar={setFormProfilPelajar}
          setFormRefleksi={setFormRefleksi}
          setFormSaranaPrasarana={setFormSaranaPrasarana}
          setFormSemester={setFormSemester}
          setFormSubject={setFormSubject}
          setFormTopicTitle={setFormTopicTitle}
          setFormTujuan={setFormTujuan}
          setShowEditor={setShowEditor}
          subjects={subjects}
        />
      )}
    </div>
  );
}
