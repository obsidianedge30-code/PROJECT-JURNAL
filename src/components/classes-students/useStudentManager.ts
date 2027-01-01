import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { addStudentsBulk, deleteStudent, updateStudent } from '../../lib/firestoreService';
import type { ClassRoom, Student } from '../../types/pai';

export interface StudentDraft {
  id: string;
  nis: string;
  name: string;
  gender: 'L' | 'P';
}


interface UseStudentManagerParams {
  uid: string;
  activeClass: ClassRoom | null;
  classStudents: Student[];
  onRefreshAll: () => Promise<void>;
  setActionError: Dispatch<SetStateAction<string | null>>;
}

export function useStudentManager({
  uid,
  activeClass,
  classStudents,
  onRefreshAll,
  setActionError,
}: UseStudentManagerParams) {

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

const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);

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

return {
  showAddStudents,
  setShowAddStudents,
  inputMode,
  setInputMode,
  studentDrafts,
  setStudentDrafts,
  bulkText,
  setBulkText,
  defaultGender,
  setDefaultGender,
  savingStudents,
  editingStudent,
  setEditingStudent,
  stuName,
  setStuName,
  stuNis,
  setStuNis,
  stuGender,
  setStuGender,
  deletingStudentId,
  handleOpenAddStudents,
  handleUpdateDraft,
  handleAppendDraftRows,
  handleRemoveDraftRow,
  handleParsePasteToBoxes,
  startEditStudent,
  handleSaveStudentDrafts,
  handleSaveEditStudent,
  handleDeleteStudent,
};
}
