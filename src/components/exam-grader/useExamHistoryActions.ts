import { useMemo, useState } from 'react';
import { downloadCsv } from '../../lib/csvExport';
import { deleteExamGrading } from '../../lib/firestoreService';
import type { UseExamRecordActionsParams } from './useExamRecordEditor';

interface UseExamHistoryActionsParams extends UseExamRecordActionsParams {
  handleResetForm: () => void;
}

export function useExamHistoryActions({
  handleResetForm,
  editingRecordId,
  onRefreshAll,
  examGradings,
}: UseExamHistoryActionsParams) {
const [deletingId, setDeletingId] = useState<string | null>(null);

const [historySearch, setHistorySearch] = useState('');

const [historyClassFilter, setHistoryClassFilter] = useState('ALL');

const handleDeleteHistory = async (id: string) => {
  if (deletingId) return;
  setDeletingId(id);
  try {
    await deleteExamGrading(id);
    if (editingRecordId === id) {
      handleResetForm();
    }
    await onRefreshAll();
  } finally {
    setDeletingId(null);
  }
};

const filteredHistory = useMemo(() => {
  const q = historySearch.trim().toLowerCase();
  return examGradings.filter((item) => {
    if (historyClassFilter !== 'ALL' && (item.classId || '') !== historyClassFilter) return false;
    if (
      q &&
      !item.studentName.toLowerCase().includes(q) &&
      !item.examTitle.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}, [examGradings, historySearch, historyClassFilter]);

const handleExportHistoryCsv = () => {
  const headers = [
    'No',
    'Tanggal',
    'Judul Ulangan',
    'Mata Pelajaran',
    'Kelas',
    'Nama Siswa',
    'Benar',
    'Salah',
    'Kosong',
    'Total Soal',
    'Nilai',
    'KKM',
    'Ketuntasan',
  ];
  const rows = filteredHistory.map((r, idx) => [
    idx + 1,
    r.date,
    r.examTitle,
    r.subject,
    r.className || '-',
    r.studentName,
    r.correctCount,
    r.wrongCount,
    r.blankCount,
    r.totalQuestions,
    r.score,
    r.kkm,
    r.passedKkm ? 'Tuntas' : 'Remedial',
  ]);
  downloadCsv('Rekap_Periksa_Ulangan.csv', headers, rows);
};

return {
  deletingId,
  filteredHistory,
  handleDeleteHistory,
  handleExportHistoryCsv,
  historyClassFilter,
  historySearch,
  setHistoryClassFilter,
  setHistorySearch,
};
}
