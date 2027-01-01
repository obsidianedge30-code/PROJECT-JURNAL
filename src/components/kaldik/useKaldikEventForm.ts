import { useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { saveKaldikEvent } from '../../lib/firestoreService';
import { parseAcademicYears } from './kaldikHelpers';
import type { KaldikCategory, KaldikEvent } from '../../types/pai';

interface UseKaldikEventFormParams {
  defaultYear: string;
  onRefreshAll: () => Promise<void>;
  selectedYear: string;
  setFeedback: Dispatch<SetStateAction<string | null>>;
  uid: string;
}

export function useKaldikEventForm({
  defaultYear,
  onRefreshAll,
  selectedYear,
  setFeedback,
  uid,
}: UseKaldikEventFormParams) {

const [showForm, setShowForm] = useState(false);
const [editing, setEditing] = useState<KaldikEvent | null>(null);
const [formTitle, setFormTitle] = useState('');
const [formStartDate, setFormStartDate] = useState('');
const [formEndDate, setFormEndDate] = useState('');
const [formCategory, setFormCategory] = useState<KaldikCategory>('Kegiatan Sekolah');
const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
const [formAcademicYear, setFormAcademicYear] = useState(defaultYear);
const [formNotes, setFormNotes] = useState('');
const [savingSingle, setSavingSingle] = useState(false);

const openNewForm = (presetDate?: string) => {
  const fallbackDate = presetDate || `${parseAcademicYears(selectedYear).startYear}-07-13`;
  const month = Number(fallbackDate.slice(5, 7));
  setEditing(null);
  setFormTitle('');
  setFormStartDate(fallbackDate);
  setFormEndDate(fallbackDate);
  setFormCategory('Kegiatan Sekolah');
  setFormSemester(month >= 7 ? 'Ganjil' : 'Genap');
  setFormAcademicYear(selectedYear);
  setFormNotes('');
  setShowForm(true);
};

const openEditForm = (ev: KaldikEvent) => {
  setEditing(ev);
  setFormTitle(ev.title);
  setFormStartDate(ev.startDate);
  setFormEndDate(ev.endDate);
  setFormCategory(ev.category);
  setFormSemester(ev.semester);
  setFormAcademicYear(ev.academicYear);
  setFormNotes(ev.notes || '');
  setShowForm(true);
};

const handleSaveSingle = async (e: FormEvent) => {
  e.preventDefault();
  if (!formTitle.trim() || !formStartDate) return;
  setSavingSingle(true);
  setFeedback(null);
  try {
    const end = formEndDate && formEndDate >= formStartDate ? formEndDate : formStartDate;
    await saveKaldikEvent(
      uid,
      {
        academicYear: formAcademicYear.trim() || selectedYear,
        semester: formSemester,
        title: formTitle.trim(),
        startDate: formStartDate,
        endDate: end,
        category: formCategory,
        notes: formNotes.trim(),
        sourceFile: editing?.sourceFile || 'Input Manual',
      },
      editing?.id
    );
    await onRefreshAll();
    setShowForm(false);
    setFeedback(editing ? 'Agenda Kaldik berhasil diperbarui.' : 'Agenda Kaldik baru berhasil ditambahkan.');
  } finally {
    setSavingSingle(false);
  }
};

return {
    editing,
    formAcademicYear,
    formCategory,
    formEndDate,
    formNotes,
    formSemester,
    formStartDate,
    formTitle,
    handleSaveSingle,
    openEditForm,
    openNewForm,
    savingSingle,
    setFormAcademicYear,
    setFormCategory,
    setFormEndDate,
    setFormNotes,
    setFormSemester,
    setFormStartDate,
    setFormTitle,
    setShowForm,
    showForm,
  };
}
