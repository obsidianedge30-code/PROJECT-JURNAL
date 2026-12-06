import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import {
  addStudentsBulk,
  createClassRoom,
  deleteClassRoom,
  deleteStudent,
  updateClassRoom,
  updateStudent,
} from '../lib/firestoreService';
import type { ClassRoom, Student, TeacherProfile } from '../types/pai';

interface ClassesStudentsViewProps {
  uid: string;
  profile: TeacherProfile | null;
  classes: ClassRoom[];
  students: Student[];
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  onRefreshAll: () => Promise<void>;
}

export function ClassesStudentsView({
  uid,
  profile,
  classes,
  students,
  selectedClassId,
  onSelectClass,
  onRefreshAll,
}: ClassesStudentsViewProps) {
  const [showClassForm, setShowClassForm] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [className, setClassName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<'7' | '8' | '9'>('7');
  const [academicYear, setAcademicYear] = useState(profile?.academicYear || '2026/2027');
  const [homeroomTeacher, setHomeroomTeacher] = useState('');
  const [savingClass, setSavingClass] = useState(false);

  const [showAddStudents, setShowAddStudents] = useState(false);
  const [inputMode, setInputMode] = useState<'grid' | 'paste'>('grid');
  const [studentDrafts, setStudentDrafts] = useState<
    { id: string; nis: string; name: string; gender: 'L' | 'P' }[]
  >([
    { id: 'r1', nis: '', name: '', gender: 'L' },
    { id: 'r2', nis: '', name: '', gender: 'L' },
    { id: 'r3', nis: '', name: '', gender: 'L' },
  ]);
  const [bulkText, setBulkText] = useState('');
  const [defaultGender, setDefaultGender] = useState<'L' | 'P'>('L');
  const [savingStudents, setSavingStudents] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [stuName, setStuName] = useState('');
  const [stuNis, setStuNis] = useState('');
  const [stuGender, setStuGender] = useState<'L' | 'P'>('L');
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null);
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === activeClass?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, activeClass]
  );

  const openNewClass = () => {
    setEditingClass(null);
    setClassName('');
    setGradeLevel('7');
    setAcademicYear(profile?.academicYear || '2026/2027');
    setHomeroomTeacher('');
    setShowClassForm(true);
  };

  const openEditClass = (cls: ClassRoom) => {
    setEditingClass(cls);
    setClassName(cls.name);
    setGradeLevel(cls.gradeLevel);
    setAcademicYear(cls.academicYear);
    setHomeroomTeacher(cls.homeroomTeacher || '');
    setShowClassForm(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setSavingClass(true);
    try {
      if (editingClass) {
        await updateClassRoom(editingClass.id, {
          name: className.trim(),
          gradeLevel,
          academicYear: academicYear.trim() || '2026/2027',
          homeroomTeacher: homeroomTeacher.trim(),
        });
      } else {
        const newId = await createClassRoom(uid, {
          name: className.trim(),
          gradeLevel,
          academicYear: academicYear.trim() || '2026/2027',
          homeroomTeacher: homeroomTeacher.trim(),
        });
        onSelectClass(newId);
      }
      await onRefreshAll();
      setShowClassForm(false);
    } finally {
      setSavingClass(false);
    }
  };

  const handleDeleteClass = async (cls: ClassRoom) => {
    if (deletingClassId) return;
    setDeletingClassId(cls.id);
    setActionError(null);
    try {
      await deleteClassRoom(uid, cls.id);
      setConfirmDeleteClassId(null);
      await onRefreshAll();
    } catch {
      setActionError(`Gagal menghapus kelas ${cls.name}. Silakan muat ulang halaman dan coba kembali.`);
    } finally {
      setDeletingClassId(null);
    }
  };

  const createEmptyDraftRows = (count: number) =>
    Array.from({ length: count }, (_, idx) => ({
      id: `draft_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      nis: '',
      name: '',
      gender: defaultGender,
    }));

  const handleOpenAddStudents = () => {
    setShowAddStudents((prev) => {
      const next = !prev;
      if (next && studentDrafts.length === 0) {
        setStudentDrafts(createEmptyDraftRows(3));
      }
      return next;
    });
  };

  const handleUpdateDraft = (
    rowId: string,
    field: 'nis' | 'name' | 'gender',
    value: string
  ) => {
    setStudentDrafts((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              [field]: field === 'gender' ? (value === 'P' ? 'P' : 'L') : value,
            }
          : row
      )
    );
  };

  const handleAppendDraftRows = (count: number) => {
    setStudentDrafts((prev) => [...prev, ...createEmptyDraftRows(count)]);
  };

  const handleRemoveDraftRow = (rowId: string) => {
    setStudentDrafts((prev) => {
      const filtered = prev.filter((r) => r.id !== rowId);
      return filtered.length > 0 ? filtered : createEmptyDraftRows(1);
    });
  };

  const handleParsePasteToBoxes = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = lines
      .map((line, idx) => {
        const parts = line.split(/[,|;\t]/).map((p) => p.trim());
        if (parts.length >= 3) {
          const g = parts[2].toUpperCase().startsWith('P') ? 'P' : 'L';
          return {
            id: `paste_${Date.now()}_${idx}`,
            nis: parts[0],
            name: parts[1],
            gender: g as 'L' | 'P',
          };
        }
        if (parts.length === 2) {
          const secondUpper = parts[1].toUpperCase();
          if (secondUpper === 'L' || secondUpper === 'P') {
            return {
              id: `paste_${Date.now()}_${idx}`,
              nis: '',
              name: parts[0],
              gender: secondUpper as 'L' | 'P',
            };
          }
          return {
            id: `paste_${Date.now()}_${idx}`,
            nis: parts[0],
            name: parts[1],
            gender: defaultGender,
          };
        }
        return {
          id: `paste_${Date.now()}_${idx}`,
          nis: '',
          name: parts[0],
          gender: defaultGender,
        };
      })
      .filter((r) => r.name.length > 0);

    if (parsed.length === 0) return;
    setStudentDrafts(parsed);
    setBulkText('');
    setInputMode('grid');
  };

  const handleSaveStudentDrafts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
    const validRows = studentDrafts
      .map((r) => ({
        nis: r.nis.trim(),
        name: r.name.trim(),
        gender: r.gender,
      }))
      .filter((r) => r.name.length > 0);

    if (validRows.length === 0) return;

    setSavingStudents(true);
    try {
      await addStudentsBulk(uid, activeClass.id, classStudents.length, validRows);
      await onRefreshAll();
      setStudentDrafts(createEmptyDraftRows(3));
      setShowAddStudents(false);
    } finally {
      setSavingStudents(false);
    }
  };

  const startEditStudent = (s: Student) => {
    setEditingStudent(s);
    setStuName(s.name);
    setStuNis(s.nis || '');
    setStuGender(s.gender);
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !stuName.trim()) return;
    setSavingStudents(true);
    try {
      await updateStudent(editingStudent.id, {
        name: stuName.trim(),
        nis: stuNis.trim(),
        gender: stuGender,
        orderIndex: editingStudent.orderIndex,
      });
      await onRefreshAll();
      setEditingStudent(null);
    } finally {
      setSavingStudents(false);
    }
  };

  const handleDeleteStudent = async (s: Student) => {
    if (!activeClass || deletingStudentId) return;
    setDeletingStudentId(s.id);
    setActionError(null);
    try {
      await deleteStudent(s.id, activeClass.id, Math.max(0, classStudents.length - 1));
      await onRefreshAll();
    } catch {
      setActionError(`Gagal menghapus siswa ${s.name}. Silakan coba kembali.`);
    } finally {
      setDeletingStudentId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Daftar Kelas &amp; Siswa</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Langkah 1: Tambahkan kelas SMP yang Anda ajar lalu masukkan daftar nama siswa.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewClass}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kelas</span>
        </button>
      </div>

      {/* Add/Edit Class Form */}
      {showClassForm && (
        <form
          onSubmit={handleSaveClass}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900">
            {editingClass ? `Ubah Data Kelas ${editingClass.name}` : 'Tambah Kelas Baru'}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Kelas *
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Contoh: VII-A"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tingkat / Jenjang
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value as '7' | '8' | '9')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="7">Kelas VII (7)</option>
                <option value="8">Kelas VIII (8)</option>
                <option value="9">Kelas IX (9)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tahun Ajaran
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Wali Kelas (Opsional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={homeroomTeacher}
                onChange={(e) => setHomeroomTeacher(e.target.value)}
                placeholder="Nama wali kelas"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowClassForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingClass}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
            >
              {savingClass ? 'Menyimpan...' : 'Simpan Kelas'}
            </button>
          </div>
        </form>
      )}

      {classes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900">Belum Ada Kelas Terdaftar</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Tambahkan kelas pertama Anda (misalnya VII-A atau VIII-B) agar bisa menyusun jadwal, mengabsen, dan mengisi nilai siswa.
          </p>
          <button
            type="button"
            onClick={openNewClass}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Kelas Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Class Selector List */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-semibold text-slate-600">
                Pilih Kelas ({classes.length})
              </h3>
            </div>
            {actionError && (
              <div className="m-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                {actionError}
              </div>
            )}
            <div className="divide-y divide-slate-100">
              {classes.map((cls) => {
                const isActive = cls.id === activeClass?.id;
                const count = students.filter((s) => s.classId === cls.id).length;
                const isConfirming = confirmDeleteClassId === cls.id;
                const isDeleting = deletingClassId === cls.id;
                return (
                  <div
                    key={cls.id}
                    className={`p-4 space-y-2.5 transition-colors ${
                      isActive ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectClass(cls.id)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className={`text-sm font-semibold ${isActive ? 'text-emerald-800' : 'text-slate-900'}`}>
                          Kelas {cls.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          Tingkat {cls.gradeLevel} · {count} siswa
                          {cls.homeroomTeacher ? ` · ${cls.homeroomTeacher}` : ''}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => openEditClass(cls)}
                          aria-label={`Ubah ${cls.name}`}
                          className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-40 rounded-lg"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(deletingClassId)}
                          onClick={() =>
                            setConfirmDeleteClassId((prev) =>
                              prev === cls.id ? null : cls.id
                            )
                          }
                          aria-label={`Hapus ${cls.name}`}
                          className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isConfirming && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
                        <span className="text-rose-700 font-medium">
                          Hapus kelas &amp; datanya?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteClassId(null)}
                            className="px-2.5 py-1 text-slate-600 hover:text-slate-900 rounded"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteClass(cls)}
                            className="px-2.5 py-1 font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded whitespace-nowrap"
                          >
                            {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Student Roster Panel */}
          {activeClass && (
            <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Daftar Siswa Kelas {activeClass.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {classStudents.length} siswa · Tahun Ajaran {activeClass.academicYear}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddStudents}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah Data Siswa</span>
                </button>
              </div>

              {showAddStudents && (
                <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Input Data Siswa Kelas {activeClass.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Isi NIS, Nama Siswa, dan Jenis Kelamin pada kotak terpisah masing-masing.
                      </p>
                    </div>
                    <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start">
                      <button
                        type="button"
                        onClick={() => setInputMode('grid')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          inputMode === 'grid'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Isi per Kotak
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('paste')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          inputMode === 'paste'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tempel dari Excel
                      </button>
                    </div>
                  </div>

                  {inputMode === 'paste' ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Tempel daftar dari Excel/Word (1 baris = 1 siswa), lalu klik{' '}
                        <span className="font-semibold">Pisahkan ke Kotak</span> untuk memeriksa hasil pemisahan NIS, Nama Siswa, dan Jenis Kelamin.
                      </p>
                      <textarea
                        rows={4}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        placeholder={`2607001\tAhmad Fauzan\tL\n2607002, Aisyah Putri, P`}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-slate-700">
                          <span>Jenis kelamin bawaan jika kosong:</span>
                          <select
                            value={defaultGender}
                            onChange={(e) => setDefaultGender(e.target.value as 'L' | 'P')}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-xs"
                          >
                            <option value="L">Laki-laki (L)</option>
                            <option value="P">Perempuan (P)</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={handleParsePasteToBoxes}
                          disabled={!bulkText.trim()}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Pisahkan ke Kotak
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveStudentDrafts} className="space-y-3">
                      <div className="bg-white border border-slate-300 rounded-lg overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-100/80 text-xs font-semibold text-slate-700 divide-x divide-slate-200">
                              <th className="py-2.5 px-3 w-10 text-center">No</th>
                              <th className="py-2.5 px-3 w-36">NIS</th>
                              <th className="py-2.5 px-3 min-w-[200px]">Nama Lengkap Siswa *</th>
                              <th className="py-2.5 px-3 w-40">Jenis Kelamin *</th>
                              <th className="py-2.5 px-2 w-12 text-center">Hapus</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {studentDrafts.map((row, idx) => (
                              <tr key={row.id} className="divide-x divide-slate-200">
                                <td className="p-2 text-center font-mono text-xs text-slate-500 tabular-nums bg-slate-50/50">
                                  {idx + 1}
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    maxLength={30}
                                    value={row.nis}
                                    onChange={(e) =>
                                      handleUpdateDraft(row.id, 'nis', e.target.value)
                                    }
                                    placeholder="Contoh: 2607001"
                                    aria-label={`NIS siswa baris ${idx + 1}`}
                                    className="w-full px-2.5 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    maxLength={120}
                                    value={row.name}
                                    onChange={(e) =>
                                      handleUpdateDraft(row.id, 'name', e.target.value)
                                    }
                                    placeholder="Ketik nama lengkap siswa..."
                                    aria-label={`Nama siswa baris ${idx + 1}`}
                                    className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <div className="grid grid-cols-2 gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateDraft(row.id, 'gender', 'L')}
                                      className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                        row.gender === 'L'
                                          ? 'bg-emerald-700 text-white border-emerald-700'
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                      }`}
                                    >
                                      Laki-laki
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateDraft(row.id, 'gender', 'P')}
                                      className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                        row.gender === 'P'
                                          ? 'bg-emerald-700 text-white border-emerald-700'
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                      }`}
                                    >
                                      Perempuan
                                    </button>
                                  </div>
                                </td>
                                <td className="p-1.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDraftRow(row.id)}
                                    aria-label={`Hapus baris ${idx + 1}`}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAppendDraftRows(1)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah 1 Baris</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAppendDraftRows(5)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah 5 Baris</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddStudents(false)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={
                              savingStudents ||
                              studentDrafts.every((r) => r.name.trim().length === 0)
                            }
                            className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {savingStudents ? 'Menyimpan...' : 'Simpan Siswa ke Kelas'}
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {editingStudent && (
                <form
                  onSubmit={handleSaveEditStudent}
                  className="p-5 bg-amber-50/60 border-b border-slate-200 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-800">
                    Ubah Data Siswa
                  </div>
                  <div className="grid sm:grid-cols-12 bg-white border border-slate-300 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
                    <div className="sm:col-span-3 p-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        NIS
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={stuNis}
                        onChange={(e) => setStuNis(e.target.value)}
                        placeholder="Nomor Induk"
                        className="w-full px-2.5 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                    <div className="sm:col-span-6 p-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Nama Lengkap Siswa *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={stuName}
                        onChange={(e) => setStuName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                    <div className="sm:col-span-3 p-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Jenis Kelamin
                      </label>
                      <select
                        value={stuGender}
                        onChange={(e) => setStuGender(e.target.value as 'L' | 'P')}
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        <option value="L">Laki-laki (L)</option>
                        <option value="P">Perempuan (P)</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingStudent(null)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingStudents}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                    >
                      {savingStudents ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </form>
              )}

              {classStudents.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">
                    Belum ada siswa di kelas {activeClass.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Klik tombol &ldquo;Tambah Data Siswa&rdquo; di kanan atas untuk mengisi NIS, Nama Siswa, dan Jenis Kelamin.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 bg-slate-50/80 divide-x divide-slate-200">
                        <th className="py-3 px-4 w-14 text-right tabular-nums">No</th>
                        <th className="py-3 px-4 w-36">NIS</th>
                        <th className="py-3 px-4">Nama Lengkap Siswa</th>
                        <th className="py-3 px-4 w-32 text-center">Jenis Kelamin</th>
                        <th className="py-3 px-4 w-24 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {classStudents.map((s, idx) => (
                        <tr
                          key={s.id}
                          className="hover:bg-slate-50/80 transition-colors divide-x divide-slate-200"
                        >
                          <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                            {s.nis || '-'}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">{s.name}</td>
                          <td className="py-2.5 px-4 text-center text-xs text-slate-700">
                            {s.gender === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditStudent(s)}
                                aria-label={`Ubah ${s.name}`}
                                className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingStudentId === s.id}
                                onClick={() => handleDeleteStudent(s)}
                                aria-label={`Hapus ${s.name}`}
                                className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
