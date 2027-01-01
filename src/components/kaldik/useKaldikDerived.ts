import { useMemo } from 'react';
import type { KaldikEvent } from '../../types/pai';
import { CATEGORY_PRIORITY, INDONESIAN_MONTHS, parseAcademicYears, toIsoDate } from './kaldikHelpers';

export interface UseKaldikDerivedParams {
  kaldikEvents: KaldikEvent[];
  defaultYear: string;
  selectedYear: string;
  semesterFilter: 'all' | 'Ganjil' | 'Genap';
  categoryFilter: string;
  searchQuery: string;
  selectedDate: string;
  workWeekMode: 5 | 6;
}

export function useKaldikDerived(params: UseKaldikDerivedParams) {
  const {
    kaldikEvents, defaultYear, selectedYear, semesterFilter, categoryFilter,
    searchQuery, selectedDate, workWeekMode,
  } = params;
  const availableYears = useMemo(() => {
    const set = new Set<string>([defaultYear]);
    kaldikEvents.forEach((ev) => {
      if (ev.academicYear) set.add(ev.academicYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [defaultYear, kaldikEvents]);

  const yearEvents = useMemo(() => {
    return kaldikEvents.filter((ev) => ev.academicYear === selectedYear);
  }, [kaldikEvents, selectedYear]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearEvents.filter((ev) => {
      if (semesterFilter !== 'all' && ev.semester !== semesterFilter) return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (q) {
        const hay = `${ev.title} ${ev.notes || ''} ${ev.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [yearEvents, semesterFilter, categoryFilter, searchQuery]);

  // Expand events into per-date lookup map for O(1) calendar cell rendering
  const eventsByDate = useMemo(() => {
    const map = new Map<string, KaldikEvent[]>();
    filteredEvents.forEach((ev) => {
      const [sy, sm, sd] = ev.startDate.split('-').map(Number);
      const [ey, em, ed] = (ev.endDate || ev.startDate).split('-').map(Number);
      if (!sy || !sm || !sd || !ey || !em || !ed) return;

      const cur = new Date(Date.UTC(sy, sm - 1, sd));
      const end = new Date(Date.UTC(ey, em - 1, ed));
      let guard = 0;
      while (cur <= end && guard < 370) {
        guard += 1;
        const iso = `${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, '0')}-${String(cur.getUTCDate()).padStart(2, '0')}`;
        const list = map.get(iso) || [];
        list.push(ev);
        map.set(iso, list);
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    });

    map.forEach((list) => {
      list.sort((a, b) => CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category]);
    });
    return map;
  }, [filteredEvents]);

  // 12 academic months (July..Dec of startYear, Jan..June of endYear)
  const academicMonths = useMemo(() => {
    const { startYear, endYear } = parseAcademicYears(selectedYear);
    const list: { year: number; monthIndex: number; semester: 'Ganjil' | 'Genap'; label: string }[] = [];
    for (let m = 6; m <= 11; m += 1) {
      list.push({
        year: startYear,
        monthIndex: m,
        semester: 'Ganjil',
        label: `${INDONESIAN_MONTHS[m]} ${startYear}`,
      });
    }
    for (let m = 0; m <= 5; m += 1) {
      list.push({
        year: endYear,
        monthIndex: m,
        semester: 'Genap',
        label: `${INDONESIAN_MONTHS[m]} ${endYear}`,
      });
    }
    return list.filter((item) => semesterFilter === 'all' || item.semester === semesterFilter);
  }, [selectedYear, semesterFilter]);

  // Monthly & total effective day stats
  const monthStatsMap = useMemo(() => {
    const stats = new Map<string, { effectiveDays: number; holidayDays: number; examDays: number; eventCount: number }>();

    academicMonths.forEach(({ year, monthIndex }) => {
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
      let effectiveDays = 0;
      let holidayDays = 0;
      let examDays = 0;
      const monthEventIds = new Set<string>();

      for (let day = 1; day <= daysInMonth; day += 1) {
        const dow = new Date(year, monthIndex, day).getDay();
        const iso = toIsoDate(year, monthIndex, day);
        const dayEvs = eventsByDate.get(iso) || [];
        dayEvs.forEach((ev) => monthEventIds.add(ev.id));

        const isWeekend = dow === 0 || (workWeekMode === 5 && dow === 6);
        const isHoliday = dayEvs.some(
          (ev) => ev.category === 'Hari Libur' || ev.category === 'Libur Semester'
        );
        const isExam = dayEvs.some((ev) => ev.category === 'Ujian / Asesmen');

        if (isExam && !isWeekend && !isHoliday) {
          examDays += 1;
        }
        if (isHoliday) {
          if (!isWeekend) holidayDays += 1;
        } else if (!isWeekend) {
          effectiveDays += 1;
        }
      }

      stats.set(`${year}-${monthIndex}`, {
        effectiveDays,
        holidayDays,
        examDays,
        eventCount: monthEventIds.size,
      });
    });

    return stats;
  }, [academicMonths, eventsByDate, workWeekMode]);

  const totalStats = useMemo(() => {
    let effective = 0;
    let holidays = 0;
    let exams = 0;
    monthStatsMap.forEach((v) => {
      effective += v.effectiveDays;
      holidays += v.holidayDays;
      exams += v.examDays;
    });
    return {
      effective,
      holidays,
      exams,
      weeks: (effective / workWeekMode).toFixed(1),
    };
  }, [monthStatsMap, workWeekMode]);

  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    return eventsByDate.get(selectedDate) || [];
  }, [selectedDate, eventsByDate]);

  return {
    availableYears,
    yearEvents,
    filteredEvents,
    eventsByDate,
    academicMonths,
    monthStatsMap,
    totalStats,
    selectedDateEvents,
  };
}
