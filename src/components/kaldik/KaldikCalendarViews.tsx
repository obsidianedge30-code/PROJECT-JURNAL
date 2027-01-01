import type { Dispatch, SetStateAction } from 'react';
import type { KaldikEvent } from '../../types/pai';

interface KaldikCalendarProps {
  academicMonths: { year: number; monthIndex: number; semester: 'Ganjil' | 'Genap'; label: string }[];
  deletingId: string | null;
  eventsByDate: Map<string, KaldikEvent[]>;
  filteredEvents: KaldikEvent[];
  handleDeleteSingle: (id: string) => void;
  monthStatsMap: Map<string, { effectiveDays: number; holidayDays: number; examDays: number; eventCount: number }>;
  openEditForm: (ev: KaldikEvent) => void;
  searchQuery: string;
  selectedDate: string;
  selectedYear: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  setSelectedDate: Dispatch<SetStateAction<string>>;
  viewMode: 'kalendar' | 'daftar';
  workWeekMode: 5 | 6;
}

import { KaldikEventList } from './KaldikEventList';
import { KaldikMonthGrid } from './KaldikMonthGrid';

export function KaldikCalendarViews({
  academicMonths,
  deletingId,
  eventsByDate,
  filteredEvents,
  handleDeleteSingle,
  monthStatsMap,
  openEditForm,
  searchQuery,
  selectedDate,
  selectedYear,
  setSearchQuery,
  setSelectedDate,
  viewMode,
  workWeekMode,
}: KaldikCalendarProps) {
    return viewMode === 'kalendar' ? (
      <KaldikMonthGrid
        academicMonths={academicMonths}
        deletingId={deletingId}
        eventsByDate={eventsByDate}
        handleDeleteSingle={handleDeleteSingle}
        monthStatsMap={monthStatsMap}
        openEditForm={openEditForm}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        workWeekMode={workWeekMode}
      />
    ) : (
      <KaldikEventList
        deletingId={deletingId}
        filteredEvents={filteredEvents}
        handleDeleteSingle={handleDeleteSingle}
        openEditForm={openEditForm}
        searchQuery={searchQuery}
        selectedYear={selectedYear}
        setSearchQuery={setSearchQuery}
      />
    );
}
