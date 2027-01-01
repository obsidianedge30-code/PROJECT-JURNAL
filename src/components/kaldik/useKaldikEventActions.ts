import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { deleteKaldikEvent, deleteKaldikEventsByYear } from '../../lib/firestoreService';
import { csvCell } from './kaldikHelpers';
import type { KaldikEvent } from '../../types/pai';

interface UseKaldikEventActionsParams {
  filteredEvents: KaldikEvent[];
  onRefreshAll: () => Promise<void>;
  selectedYear: string;
  setFeedback: Dispatch<SetStateAction<string | null>>;
  uid: string;
}

export function useKaldikEventActions({
  filteredEvents,
  onRefreshAll,
  selectedYear,
  setFeedback,
  uid,
}: UseKaldikEventActionsParams) {

const [deletingId, setDeletingId] = useState<string | null>(null);
const [confirmClearYear, setConfirmClearYear] = useState(false);
const [clearingYear, setClearingYear] = useState(false);

const handleDeleteSingle = async (id: string) => {
  if (deletingId) return;
  setDeletingId(id);
  try {
    await deleteKaldikEvent(id);
    await onRefreshAll();
  } finally {
    setDeletingId(null);
  }
};

const handleClearYear = async () => {
  setClearingYear(true);
  setFeedback(null);
  try {
    await deleteKaldikEventsByYear(uid, selectedYear);
    await onRefreshAll();
    setConfirmClearYear(false);
    setFeedback(`Seluruh data Kalender Pendidikan tahun ajaran ${selectedYear} telah dihapus.`);
  } finally {
    setClearingYear(false);
  }
};

const handleExportCsv = () => {
  const header = ['Tahun Ajaran', 'Semester', 'Tanggal Mulai', 'Tanggal Selesai', 'Kategori', 'Agenda / Kegiatan', 'Keterangan', 'Sumber'];
  const lines = filteredEvents.map((ev) =>
    [
      csvCell(ev.academicYear),
      csvCell(ev.semester),
      csvCell(ev.startDate),
      csvCell(ev.endDate),
      csvCell(ev.category),
      csvCell(ev.title),
      csvCell(ev.notes || ''),
      csvCell(ev.sourceFile || ''),
    ].join(',')
  );
  const csvContent = `\uFEFF${[header.join(','), ...lines].join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Kaldik_${selectedYear.replace('/', '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

return {
    clearingYear,
    confirmClearYear,
    deletingId,
    handleClearYear,
    handleDeleteSingle,
    handleExportCsv,
    setConfirmClearYear,
  };
}
