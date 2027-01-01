import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { LkpdWorksheet, TeacherProfile } from '../../types/pai';

interface LkpdSheetPreviewProps {
  activeLkpd: LkpdWorksheet;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (id: string) => void;
  handleRegenerateActive: (item: LkpdWorksheet) => void;
  includeRubricInPrint: boolean;
  openEditModal: (item: LkpdWorksheet) => void;
  profile: TeacherProfile | null;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  setIncludeRubricInPrint: Dispatch<SetStateAction<boolean>>;
}

import { LkpdIdentityBox } from './LkpdIdentityBox';
import { LkpdPreviewToolbar } from './LkpdPreviewToolbar';
import { LkpdPrintKop } from './LkpdPrintKop';
import { LkpdSheetSections } from './LkpdSheetSections';

export function LkpdSheetPreview({
  activeLkpd,
  activeTheme,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  includeRubricInPrint,
  openEditModal,
  profile,
  regenerating,
  setConfirmDeleteId,
  setIncludeRubricInPrint,
}: LkpdSheetPreviewProps) {
  return (
    <section className="lg:col-span-8 space-y-4">
        <LkpdPreviewToolbar
          activeLkpd={activeLkpd}
          activeTheme={activeTheme}
          confirmDeleteId={confirmDeleteId}
          deletingId={deletingId}
          handleDelete={handleDelete}
          handleRegenerateActive={handleRegenerateActive}
          includeRubricInPrint={includeRubricInPrint}
          openEditModal={openEditModal}
          regenerating={regenerating}
          setConfirmDeleteId={setConfirmDeleteId}
          setIncludeRubricInPrint={setIncludeRubricInPrint}
        />

      {/* Printable Worksheet Document */}
      <article className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:rounded-none print:p-0">
        <LkpdPrintKop
          activeLkpd={activeLkpd}
          activeTheme={activeTheme}
          profile={profile}
        />

        <LkpdIdentityBox
        />

        <LkpdSheetSections
          activeLkpd={activeLkpd}
          includeRubricInPrint={includeRubricInPrint}
        />
      </article>
    </section>
  );
}
