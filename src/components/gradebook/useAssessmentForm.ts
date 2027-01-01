import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createAssessment, deleteAssessment } from '../../lib/firestoreService';
import { getTodayIsoDate } from '../../lib/validation';
import { subjectUsesPaiElements, type AssessmentCategory, type ClassRoom, type ElementPai } from '../../types/pai';

interface UseAssessmentFormParams {
  activeClass: ClassRoom | null;
  activeSubject: string;
  onRefreshAll: () => Promise<void>;
  showPaiElements: boolean;
  uid: string;
}

export function useAssessmentForm({
  activeClass,
  activeSubject,
  onRefreshAll,
  showPaiElements,
  uid,
}: UseAssessmentFormParams) {

const [showAddForm, setShowAddForm] = useState(false);
const [title, setTitle] = useState('');
const [category, setCategory] = useState<AssessmentCategory>('Sumatif');
const [elementPai, setElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
const [date, setDate] = useState(getTodayIsoDate());
const [weight, setWeight] = useState('25');
const [creatingAssessment, setCreatingAssessment] = useState(false);
const [deletingAssessmentId, setDeletingAssessmentId] = useState<string | null>(null);

useEffect(() => {
  if (!subjectUsesPaiElements(activeSubject)) {
    setElementPai('Umum');
  } else {
    setElementPai("Al-Qur'an dan Hadis");
  }
}, [activeSubject]);

const handleCreateAssessment = async (e: FormEvent) => {
  e.preventDefault();
  if (!activeClass || !title.trim()) return;
  setCreatingAssessment(true);
  try {
    await createAssessment(uid, {
      classId: activeClass.id,
      className: activeClass.name,
      subject: activeSubject,
      title: title.trim(),
      category,
      elementPai: showPaiElements ? elementPai : 'Umum',
      date,
      maxScore: 100,
      weight: Number(weight) || 20,
    });
    await onRefreshAll();
    setTitle('');
    setShowAddForm(false);
  } finally {
    setCreatingAssessment(false);
  }
};

const handleDeleteAssessment = async (assessmentId: string) => {
  if (deletingAssessmentId) return;
  setDeletingAssessmentId(assessmentId);
  try {
    await deleteAssessment(uid, assessmentId);
    await onRefreshAll();
  } finally {
    setDeletingAssessmentId(null);
  }
};

return {
    category,
    creatingAssessment,
    date,
    deletingAssessmentId,
    elementPai,
    handleCreateAssessment,
    handleDeleteAssessment,
    setCategory,
    setDate,
    setElementPai,
    setShowAddForm,
    setTitle,
    setWeight,
    showAddForm,
    title,
    weight,
  };
}
