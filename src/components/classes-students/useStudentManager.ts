import { useState } from 'react';
import type * as React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { deleteStudent, updateStudent } from '../../lib/firestoreService';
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

import { useStudentDrafts } from './useStudentDrafts';

export function useStudentManager({
  uid,
  activeClass,
  classStudents,
  onRefreshAll,
  setActionError,
}: UseStudentManagerParams) {

const drafts = useStudentDrafts({ uid, activeClass, classStudents, onRefreshAll });
const { setSavingStudents } = drafts;

const [editingStudent, setEditingStudent] = useState<Student | null>(null);
const [stuName, setStuName] = useState('');
const [stuNis, setStuNis] = useState('');
const [stuGender, setStuGender] = useState<'L' | 'P'>('L');

const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);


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
  ...drafts,
  editingStudent,
  setEditingStudent,
  stuName,
  setStuName,
  stuNis,
  setStuNis,
  stuGender,
  setStuGender,
  deletingStudentId,
  startEditStudent,
  handleSaveEditStudent,
  handleDeleteStudent,
};
}
