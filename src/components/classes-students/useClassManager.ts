import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { createClassRoom, deleteClassRoom, updateClassRoom } from '../../lib/firestoreService';
import type { ClassRoom, TeacherProfile } from '../../types/pai';

interface UseClassManagerParams {
  uid: string;
  profile: TeacherProfile | null;
  onSelectClass: (classId: string) => void;
  onRefreshAll: () => Promise<void>;
  setActionError: Dispatch<SetStateAction<string | null>>;
}

export function useClassManager({
  uid,
  profile,
  onSelectClass,
  onRefreshAll,
  setActionError,
}: UseClassManagerParams) {

const [showClassForm, setShowClassForm] = useState(false);
const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
const [className, setClassName] = useState('');
const [gradeLevel, setGradeLevel] = useState<'7' | '8' | '9'>('7');
const [academicYear, setAcademicYear] = useState(profile?.academicYear || '2026/2027');
const [homeroomTeacher, setHomeroomTeacher] = useState('');
const [savingClass, setSavingClass] = useState(false);

const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);

const [deletingClassId, setDeletingClassId] = useState<string | null>(null);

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

return {
  showClassForm,
  setShowClassForm,
  editingClass,
  className,
  setClassName,
  gradeLevel,
  setGradeLevel,
  academicYear,
  setAcademicYear,
  homeroomTeacher,
  setHomeroomTeacher,
  savingClass,
  confirmDeleteClassId,
  setConfirmDeleteClassId,
  deletingClassId,
  openNewClass,
  openEditClass,
  handleSaveClass,
  handleDeleteClass,
};
}
