export interface SubjectTheme {
  key: 'emerald' | 'indigo' | 'amber' | 'rose';
  activeSegment: string;
  inactiveSegment: string;
  solidButton: string;
  surfaceTint: string;
  rowTint: string;
  borderTint: string;
  headerBorderTint: string;
  textAccent: string;
  subTextAccent: string;
  softButton: string;
  swatchBg: string;
  activeListRow: string;
}

const SUBJECT_PALETTES: SubjectTheme[] = [
  {
    key: 'emerald',
    activeSegment: 'bg-emerald-700 text-white border-emerald-700 shadow-xs',
    inactiveSegment:
      'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100/80',
    solidButton: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    surfaceTint: 'bg-emerald-50/60',
    rowTint: 'bg-emerald-50/35 hover:bg-emerald-50/65',
    borderTint: 'border-emerald-200',
    headerBorderTint: 'border-emerald-200/80',
    textAccent: 'text-emerald-900',
    subTextAccent: 'text-emerald-700',
    softButton: 'text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80',
    swatchBg: 'bg-emerald-600',
    activeListRow: 'bg-emerald-50/80',
  },
  {
    key: 'indigo',
    activeSegment: 'bg-indigo-700 text-white border-indigo-700 shadow-xs',
    inactiveSegment:
      'bg-indigo-50/70 text-indigo-900 border-indigo-200 hover:bg-indigo-100/80',
    solidButton: 'bg-indigo-700 hover:bg-indigo-800 text-white',
    surfaceTint: 'bg-indigo-50/60',
    rowTint: 'bg-indigo-50/35 hover:bg-indigo-50/65',
    borderTint: 'border-indigo-200',
    headerBorderTint: 'border-indigo-200/80',
    textAccent: 'text-indigo-900',
    subTextAccent: 'text-indigo-700',
    softButton: 'text-indigo-800 bg-indigo-100/80 hover:bg-indigo-200/80',
    swatchBg: 'bg-indigo-600',
    activeListRow: 'bg-indigo-50/80',
  },
  {
    key: 'amber',
    activeSegment: 'bg-amber-700 text-white border-amber-700 shadow-xs',
    inactiveSegment:
      'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100/80',
    solidButton: 'bg-amber-700 hover:bg-amber-800 text-white',
    surfaceTint: 'bg-amber-50/60',
    rowTint: 'bg-amber-50/35 hover:bg-amber-50/65',
    borderTint: 'border-amber-200',
    headerBorderTint: 'border-amber-200/80',
    textAccent: 'text-amber-900',
    subTextAccent: 'text-amber-800',
    softButton: 'text-amber-900 bg-amber-100/80 hover:bg-amber-200/80',
    swatchBg: 'bg-amber-600',
    activeListRow: 'bg-amber-50/80',
  },
  {
    key: 'rose',
    activeSegment: 'bg-rose-700 text-white border-rose-700 shadow-xs',
    inactiveSegment:
      'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100/80',
    solidButton: 'bg-rose-700 hover:bg-rose-800 text-white',
    surfaceTint: 'bg-rose-50/60',
    rowTint: 'bg-rose-50/35 hover:bg-rose-50/65',
    borderTint: 'border-rose-200',
    headerBorderTint: 'border-rose-200/80',
    textAccent: 'text-rose-900',
    subTextAccent: 'text-rose-700',
    softButton: 'text-rose-800 bg-rose-100/80 hover:bg-rose-200/80',
    swatchBg: 'bg-rose-600',
    activeListRow: 'bg-rose-50/80',
  },
];

export function getSubjectTheme(subject: string | undefined, subjects: string[]): SubjectTheme {
  if (!subject) return SUBJECT_PALETTES[0];
  const idx = subjects.indexOf(subject);
  if (idx >= 0) {
    return SUBJECT_PALETTES[idx % SUBJECT_PALETTES.length];
  }
  const lower = subject.toLowerCase();
  if (lower.includes("al-qur'an") && !lower.includes('budi pekerti')) {
    return SUBJECT_PALETTES[1];
  }
  return SUBJECT_PALETTES[0];
}
