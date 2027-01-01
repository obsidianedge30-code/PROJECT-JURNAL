import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulAjarPreviewProps {
  activeBook: Textbook | undefined;
  activeModul: ModulAjar;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (modulId: string) => void;
  handleRegenerateActive: () => void;
  openEditModal: (m: ModulAjar) => void;
  profile: TeacherProfile | null;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
}

import { ModulPreviewAppendixSection } from './ModulPreviewAppendixSection';
import { ModulPreviewCoreSection } from './ModulPreviewCoreSection';
import { ModulPreviewHeader } from './ModulPreviewHeader';
import { ModulPreviewInfoSection } from './ModulPreviewInfoSection';
import { ModulPreviewToolbar } from './ModulPreviewToolbar';

export function ModulAjarPreview({
  activeBook,
  activeModul,
  activeTheme,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  openEditModal,
  profile,
  regenerating,
  setConfirmDeleteId,
}: ModulAjarPreviewProps) {
  return (
    <div className="lg:col-span-8 space-y-4">
        <ModulPreviewToolbar
          activeBook={activeBook}
          activeModul={activeModul}
          confirmDeleteId={confirmDeleteId}
          deletingId={deletingId}
          handleDelete={handleDelete}
          handleRegenerateActive={handleRegenerateActive}
          openEditModal={openEditModal}
          profile={profile}
          regenerating={regenerating}
          setConfirmDeleteId={setConfirmDeleteId}
        />

      {/* Official Printable Modul Ajar Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:p-0 print:rounded-none">
        <ModulPreviewHeader
          activeModul={activeModul}
          activeTheme={activeTheme}
          profile={profile}
        />

        <ModulPreviewInfoSection
          activeBook={activeBook}
          activeModul={activeModul}
          profile={profile}
        />

        <ModulPreviewCoreSection
          activeModul={activeModul}
        />

        <ModulPreviewAppendixSection
          activeModul={activeModul}
        />
      </article>
    </div>
  );
}
