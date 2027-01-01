import { useEffect, useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  buildChapterSubMaterialPlan,
  parseChapterSubMaterials,
  resolveNextSubMaterialTopic,
} from '../../lib/curriculumHelpers';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, ElementPai, Textbook } from '../../types/pai';

export interface UseSessionChapterParams {
  availableChapters: CurriculumItem[];
  activeSubject: string;
  textbookById: Map<string, Textbook>;
  selectedChapterId: string;
  presetCurriculumItem?: CurriculumItem | null;
  onClearPreset?: () => void;
  setSubView: Dispatch<SetStateAction<'catat' | 'riwayat' | 'rekap'>>;
  setActiveSessionId: Dispatch<SetStateAction<string>>;
  setSelectedChapterId: Dispatch<SetStateAction<string>>;
  setSelectedSubIdx: Dispatch<SetStateAction<number | null>>;
  setTopic: Dispatch<SetStateAction<string>>;
  setNextTopic: Dispatch<SetStateAction<string>>;
  setElementPai: Dispatch<SetStateAction<ElementPai>>;
  setLearningObjective: Dispatch<SetStateAction<string>>;
  setActivities: Dispatch<SetStateAction<string>>;
}

export function useSessionChapter(params: UseSessionChapterParams) {
  const {
    availableChapters, activeSubject, textbookById, selectedChapterId, presetCurriculumItem, onClearPreset, setSubView,
    setActiveSessionId, setSelectedChapterId, setSelectedSubIdx, setTopic, setNextTopic, setElementPai,
    setLearningObjective, setActivities,
  } = params;
  const selectedChapter = useMemo(
    () => availableChapters.find((c) => c.id === selectedChapterId) || null,
    [availableChapters, selectedChapterId]
  );

  const selectedBook = useMemo(
    () => (selectedChapter?.bookId ? textbookById.get(selectedChapter.bookId) || null : null),
    [selectedChapter, textbookById]
  );

  const chapterSubPlan = useMemo(() => {
    if (!selectedChapter) return [];
    return buildChapterSubMaterialPlan(selectedChapter, selectedBook);
  }, [selectedChapter, selectedBook]);

  // Apply external preset from CurriculumBank / TextbookLibrary

  useEffect(() => {
    if (!presetCurriculumItem) return;
    setSubView('catat');
    setActiveSessionId('new');
    setSelectedChapterId(presetCurriculumItem.id);
    const subs = parseChapterSubMaterials(presetCurriculumItem);
    const firstPlan = buildChapterSubMaterialPlan(
      presetCurriculumItem,
      presetCurriculumItem.bookId ? textbookById.get(presetCurriculumItem.bookId) : null
    )[0];
    setSelectedSubIdx(0);
    const chTag = presetCurriculumItem.kdCode ? `${presetCurriculumItem.kdCode}: ` : '';
    setTopic(subs[0] ? `${chTag}${subs[0]}`.slice(0, 160) : presetCurriculumItem.topicTitle);
    const nextTopicVal = resolveNextSubMaterialTopic(
      availableChapters,
      presetCurriculumItem,
      0
    );
    setNextTopic(nextTopicVal);
    if (subjectUsesPaiElements(presetCurriculumItem.subject)) {
      setElementPai(
        presetCurriculumItem.elementPai === 'Umum'
          ? "Al-Qur'an dan Hadis"
          : presetCurriculumItem.elementPai
      );
    } else {
      setElementPai('Umum');
    }
    const firstInd = presetCurriculumItem.indicators
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(' ');
    setLearningObjective((firstInd || presetCurriculumItem.competencyBasic).slice(0, 500));
    setActivities(firstPlan?.activityHint || '');
    onClearPreset?.();
  }, [presetCurriculumItem, availableChapters, textbookById, onClearPreset, setSubView, setActiveSessionId, setSelectedChapterId, setSelectedSubIdx, setTopic, setNextTopic, setElementPai, setLearningObjective, setActivities]);

  // Reset chapter selection if activeClass or activeSubject changes and current chapter doesn't match

  useEffect(() => {
    if (selectedChapterId && !availableChapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId('');
      setSelectedSubIdx(null);
    }
  }, [availableChapters, selectedChapterId, setSelectedChapterId, setSelectedSubIdx]);

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    setSelectedSubIdx(null);
    const ch = availableChapters.find((c) => c.id === chapterId);
    if (!ch) return;

    if (subjectUsesPaiElements(activeSubject)) {
      setElementPai(ch.elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : ch.elementPai);
    } else {
      setElementPai('Umum');
    }

    // Automatically pre-select the 1st sub-material of this Bab if teacher hasn't typed a custom topic
    const plans = buildChapterSubMaterialPlan(
      ch,
      ch.bookId ? textbookById.get(ch.bookId) || null : null
    );
    if (plans.length > 0) {
      applySubMaterial(ch, 0, plans[0]);
    }
  };

  const applySubMaterial = (
    ch: CurriculumItem,
    zeroIndex: number,
    planItem?: ReturnType<typeof buildChapterSubMaterialPlan>[number]
  ) => {
    const plan =
      planItem ||
      buildChapterSubMaterialPlan(ch, ch.bookId ? textbookById.get(ch.bookId) || null : null)[
        zeroIndex
      ];
    if (!plan) return;
    setSelectedSubIdx(zeroIndex);
    setTopic(plan.fullTopic);
    const nextPlanText = resolveNextSubMaterialTopic(availableChapters, ch, zeroIndex);
    setNextTopic(nextPlanText);

    const indLines = (ch.indicators || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const matchedInd = indLines[zeroIndex] || indLines.slice(0, 2).join(' ') || ch.competencyBasic;
    setLearningObjective(matchedInd.slice(0, 500));
    setActivities(plan.activityHint);
  };


  return { selectedChapter, selectedBook, chapterSubPlan, handleSelectChapter, applySubMaterial };
}
