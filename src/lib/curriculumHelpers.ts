import type { CurriculumItem, Textbook } from '../types/pai';

/**
 * Natural comparator for curriculum chapters so Bab 1, Bab 2, ..., Bab 10 sort numerically.
 */
export function compareCurriculumOrder(a: CurriculumItem, b: CurriculumItem): number {
  const gradeDiff = Number(a.gradeLevel || 0) - Number(b.gradeLevel || 0);
  if (gradeDiff !== 0) return gradeDiff;

  const semA = a.semester === 'Ganjil' ? 0 : 1;
  const semB = b.semester === 'Ganjil' ? 0 : 1;
  if (semA !== semB) return semA - semB;

  const codeA = (a.kdCode || '').trim();
  const codeB = (b.kdCode || '').trim();
  if (codeA && codeB) {
    const codeCmp = codeA.localeCompare(codeB, 'id', { numeric: true, sensitivity: 'base' });
    if (codeCmp !== 0) return codeCmp;
  } else if (codeA || codeB) {
    return codeA ? -1 : 1;
  }

  return (a.topicTitle || '').localeCompare(b.topicTitle || '', 'id', {
    numeric: true,
    sensitivity: 'base',
  });
}

export interface ChapterSubMaterialItem {
  index: number;
  label: string;
  fullTopic: string;
  activityHint: string;
}

function stripLeadingIndex(line: string): string {
  return line
    .replace(/^(?:pertemuan\s*\d+\s*[:\-–.]?\s*)/i, '')
    .replace(/^(?:\d+[.)]\s*)/, '')
    .replace(/^(?:[-•*]\s*)/, '')
    .trim();
}

/**
 * Extracts clean, ordered sub-materials strictly belonging to the given chapter.
 */
export function parseChapterSubMaterials(item: CurriculumItem): string[] {
  const rawSub = (item.subMaterials || '')
    .split('\n')
    .map((line) => stripLeadingIndex(line))
    .filter(Boolean);

  if (rawSub.length > 0) {
    return rawSub;
  }

  const rawIndicators = (item.indicators || '')
    .split('\n')
    .map((line) => stripLeadingIndex(line))
    .filter(Boolean);

  if (rawIndicators.length > 0) {
    return rawIndicators;
  }

  const meetingCount = Math.max(1, Math.min(6, Math.round((item.allocationJp || 2) / 2)));
  if (meetingCount === 1) {
    return [item.topicTitle];
  }
  return Array.from({ length: meetingCount }, (_, idx) => {
    if (idx === 0) return `Pemahaman Dasar: ${item.topicTitle}`;
    if (idx === meetingCount - 1) return `Evaluasi & Praktik: ${item.topicTitle}`;
    return `Pendalaman Materi (${idx + 1}): ${item.topicTitle}`;
  });
}

/**
 * Builds structured meeting-by-meeting breakdown exclusively for a chosen CurriculumItem.
 */
export function buildChapterSubMaterialPlan(
  item: CurriculumItem,
  book?: Textbook | null
): ChapterSubMaterialItem[] {
  const subs = parseChapterSubMaterials(item);
  const indicatorLines = (item.indicators || '')
    .split('\n')
    .map((l) => stripLeadingIndex(l))
    .filter(Boolean);
  const bookNote = book
    ? `Rujukan: ${book.title}${item.pageRange ? ` (${item.pageRange})` : ''}.`
    : item.pageRange
    ? `Rujukan halaman buku: ${item.pageRange}.`
    : '';
  const chapterTag = item.kdCode ? `${item.kdCode}: ` : '';

  return subs.map((sub, idx) => {
    const ind = indicatorLines[idx] || indicatorLines[0] || item.competencyBasic || sub;
    const fullTopic = sub.toLowerCase().includes(item.topicTitle.toLowerCase().slice(0, 12))
      ? `${chapterTag}${sub}`
      : `${chapterTag}${sub} (${item.topicTitle})`;

    return {
      index: idx + 1,
      label: sub,
      fullTopic: fullTopic.slice(0, 160),
      activityHint: [
        `1. Pembukaan, doa, & apersepsi materi "${sub}".`,
        `2. Eksplorasi konsep & latihan: ${ind}.`,
        bookNote ? `3. Pendalaman bacaan — ${bookNote}` : '3. Diskusi, praktik, & penguatan karakter.',
        '4. Refleksi pembelajaran & doa penutup.',
      ]
        .join('\n')
        .slice(0, 1000),
    };
  });
}

/**
 * Given a list of sorted chapters and the currently selected chapter + sub-material index,
 * determines the exact next sub-material topic (within the same chapter, or the first sub-material of the next chapter).
 */
export function resolveNextSubMaterialTopic(
  sortedChapters: CurriculumItem[],
  currentChapter: CurriculumItem,
  currentSubIndexZeroBased: number
): string {
  const subs = parseChapterSubMaterials(currentChapter);
  if (currentSubIndexZeroBased >= 0 && currentSubIndexZeroBased + 1 < subs.length) {
    const nextSub = subs[currentSubIndexZeroBased + 1];
    const tag = currentChapter.kdCode ? `${currentChapter.kdCode} — ` : '';
    return `${tag}${nextSub}`.slice(0, 200);
  }

  const chapterIdx = sortedChapters.findIndex((c) => c.id === currentChapter.id);
  if (chapterIdx >= 0 && chapterIdx + 1 < sortedChapters.length) {
    const nextChapter = sortedChapters[chapterIdx + 1];
    const nextSubs = parseChapterSubMaterials(nextChapter);
    const tag = nextChapter.kdCode ? `${nextChapter.kdCode}: ` : '';
    return nextSubs[0]
      ? `${tag}${nextSubs[0]}`.slice(0, 200)
      : `${tag}${nextChapter.topicTitle}`.slice(0, 200);
  }

  return `Evaluasi / Penguatan ${currentChapter.kdCode || currentChapter.topicTitle}`.slice(0, 200);
}
