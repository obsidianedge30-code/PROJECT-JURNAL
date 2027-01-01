import { BookOpen, Layers, Sparkles } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { ModulAjarPreview } from './ModulAjarPreview';
import { ModulChapterList } from './ModulChapterList';
import type { CurriculumItem, ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulMasterDetailProps {
  activeBook: Textbook | undefined;
  activeModul: ModulAjar | null;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  curriculumItems: CurriculumItem[];
  deletingId: string | null;
  filteredModuls: ModulAjar[];
  handleDelete: (modulId: string) => void;
  handleRegenerateActive: () => Promise<void>;
  modulAjars: ModulAjar[];
  onNavigateToBooks: () => void;
  openEditModal: (m: ModulAjar) => void;
  regenerating: boolean;
  profile: TeacherProfile | null;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  setShowPickerModal: Dispatch<SetStateAction<boolean>>;
  subjects: string[];
  textbookById: Map<string, Textbook>;
}

export function ModulMasterDetail({
  activeBook,
  activeModul,
  activeTheme,
  confirmDeleteId,
  curriculumItems,
  deletingId,
  filteredModuls,
  handleDelete,
  handleRegenerateActive,
  modulAjars,
  onNavigateToBooks,
  openEditModal,
  regenerating,
  profile,
  setConfirmDeleteId,
  setSelectedId,
  setShowPickerModal,
  subjects,
  textbookById,
}: ModulMasterDetailProps) {
  return (
    <>
    {filteredModuls.length === 0 ? (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <Layers className="w-8 h-8 text-slate-300 mx-auto" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">
            {modulAjars.length === 0
              ? 'Belum ada Modul Ajar tersimpan'
              : 'Tidak ada Modul Ajar yang sesuai dengan filter'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Unggah buku ajar di menu Buku &amp; Bahan Ajar agar seluruh bab otomatis dibuatkan Modul Ajar lengkap siap unduh, atau buat langsung dari daftar materi yang sudah ada.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={onNavigateToBooks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Unggah Buku Ajar</span>
          </button>
          {curriculumItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPickerModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Susun dari Materi Tersedia</span>
            </button>
          )}
        </div>
      </div>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Chapter List */}
        <ModulChapterList
          activeModul={activeModul}
          filteredModuls={filteredModuls}
          setSelectedId={setSelectedId}
          subjects={subjects}
          textbookById={textbookById}
        />

        {/* Right Modul Ajar Document Preview */}
        {activeModul && (
          <ModulAjarPreview
            activeBook={activeBook}
            activeModul={activeModul}
            activeTheme={activeTheme}
            confirmDeleteId={confirmDeleteId}
            deletingId={deletingId}
            handleDelete={handleDelete}
            handleRegenerateActive={handleRegenerateActive}
            openEditModal={openEditModal}
            profile={profile}
            regenerating={regenerating}
            setConfirmDeleteId={setConfirmDeleteId}
          />
        )}
      </div>
    )}
    </>
  );
}
