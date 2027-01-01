import type { Dispatch, SetStateAction } from 'react';
import { KaldikMonthCard } from './KaldikMonthCard';
import type { KaldikEvent } from '../../types/pai';

interface KaldikMonthGridProps {
  academicMonths: { year: number; monthIndex: number; semester: 'Ganjil' | 'Genap'; label: string }[];
  deletingId: string | null;
  eventsByDate: Map<string, KaldikEvent[]>;
  handleDeleteSingle: (id: string) => void;
  monthStatsMap: Map<string, { effectiveDays: number; holidayDays: number; examDays: number; eventCount: number }>;
  openEditForm: (ev: KaldikEvent) => void;
  selectedDate: string;
  setSelectedDate: Dispatch<SetStateAction<string>>;
  workWeekMode: 5 | 6;
}

export function KaldikMonthGrid({
  academicMonths,
  deletingId,
  eventsByDate,
  handleDeleteSingle,
  monthStatsMap,
  openEditForm,
  selectedDate,
  setSelectedDate,
  workWeekMode,
}: KaldikMonthGridProps) {
  return (
<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
  {academicMonths.map(({ year, monthIndex, semester, label }) => (
    <KaldikMonthCard
      key={`${year}-${monthIndex}`}
      year={year}
      monthIndex={monthIndex}
      semester={semester}
      label={label}
      deletingId={deletingId}
      eventsByDate={eventsByDate}
      handleDeleteSingle={handleDeleteSingle}
      monthStatsMap={monthStatsMap}
      openEditForm={openEditForm}
      selectedDate={selectedDate}
      setSelectedDate={setSelectedDate}
      workWeekMode={workWeekMode}
    />
  ))}
</div>
  );
}
