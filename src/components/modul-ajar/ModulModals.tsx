import type { Textbook } from '../../types/pai';
import { GenerateModulModal } from './GenerateModulModal';
import { ModulEditorModal } from './ModulEditorModal';
import type { useModulEditor } from './useModulEditor';
import type { useModulGeneration } from './useModulGeneration';
import type { useModulLibrary } from './useModulLibrary';

interface ModulModalsProps {
  generation: ReturnType<typeof useModulGeneration>;
  editor: ReturnType<typeof useModulEditor>;
  textbookById: Map<string, Textbook>;
  library: ReturnType<typeof useModulLibrary>;
  subjects: string[];
}

export function ModulModals({ generation, editor, textbookById, library, subjects }: ModulModalsProps) {
  const {
    generatingForId,
    handleGenerateFromCurriculum,
  } = generation;
  const {
    filteredPickerChapters,
    pickerSearch,
    setPickerSearch,
    setShowPickerModal,
    showPickerModal,
  } = library;
  const {
    editingModul,
    formAsesmen,
    formBahanBacaan,
    formCp,
    formDaftarPustaka,
    formElement,
    formGlosarium,
    formGrade,
    formJp,
    formKdCode,
    formKegiatan,
    formKompetensiAwal,
    formMeetings,
    formModuleTitle,
    formPemahaman,
    formPemantik,
    formPengayaan,
    formProfilPelajar,
    formRefleksi,
    formSaranaPrasarana,
    formSemester,
    formSubject,
    formTujuan,
    formTopicTitle,
    handleSaveEditor,
    saving,
    setFormAsesmen,
    setFormBahanBacaan,
    setFormCp,
    setFormDaftarPustaka,
    setFormElement,
    setFormGlosarium,
    setFormGrade,
    setFormJp,
    setFormKdCode,
    setFormKegiatan,
    setFormKompetensiAwal,
    setFormMeetings,
    setFormModuleTitle,
    setFormPemahaman,
    setFormPemantik,
    setFormPengayaan,
    setFormProfilPelajar,
    setFormRefleksi,
    setFormSaranaPrasarana,
    setFormSemester,
    setFormSubject,
    setFormTujuan,
    setFormTopicTitle,
    setShowEditor,
    showEditor,
  } = editor;

  return (
    <>
    {/* Modal: Generate from Curriculum / Book */}
    {showPickerModal && (
      <GenerateModulModal
        filteredPickerChapters={filteredPickerChapters}
        generatingForId={generatingForId}
        handleGenerateFromCurriculum={handleGenerateFromCurriculum}
        pickerSearch={pickerSearch}
        setPickerSearch={setPickerSearch}
        setShowPickerModal={setShowPickerModal}
        textbookById={textbookById}
      />
    )}

    {/* Modal: Manual Create / Full Edit */}
    {showEditor && (
      <ModulEditorModal
        editingModul={editingModul}
        formAsesmen={formAsesmen}
        formBahanBacaan={formBahanBacaan}
        formCp={formCp}
        formDaftarPustaka={formDaftarPustaka}
        formElement={formElement}
        formGlosarium={formGlosarium}
        formGrade={formGrade}
        formJp={formJp}
        formKdCode={formKdCode}
        formKegiatan={formKegiatan}
        formKompetensiAwal={formKompetensiAwal}
        formMeetings={formMeetings}
        formModuleTitle={formModuleTitle}
        formPemahaman={formPemahaman}
        formPemantik={formPemantik}
        formPengayaan={formPengayaan}
        formProfilPelajar={formProfilPelajar}
        formRefleksi={formRefleksi}
        formSaranaPrasarana={formSaranaPrasarana}
        formSemester={formSemester}
        formSubject={formSubject}
        formTopicTitle={formTopicTitle}
        formTujuan={formTujuan}
        handleSaveEditor={handleSaveEditor}
        saving={saving}
        setFormAsesmen={setFormAsesmen}
        setFormBahanBacaan={setFormBahanBacaan}
        setFormCp={setFormCp}
        setFormDaftarPustaka={setFormDaftarPustaka}
        setFormElement={setFormElement}
        setFormGlosarium={setFormGlosarium}
        setFormGrade={setFormGrade}
        setFormJp={setFormJp}
        setFormKdCode={setFormKdCode}
        setFormKegiatan={setFormKegiatan}
        setFormKompetensiAwal={setFormKompetensiAwal}
        setFormMeetings={setFormMeetings}
        setFormModuleTitle={setFormModuleTitle}
        setFormPemahaman={setFormPemahaman}
        setFormPemantik={setFormPemantik}
        setFormPengayaan={setFormPengayaan}
        setFormProfilPelajar={setFormProfilPelajar}
        setFormRefleksi={setFormRefleksi}
        setFormSaranaPrasarana={setFormSaranaPrasarana}
        setFormSemester={setFormSemester}
        setFormSubject={setFormSubject}
        setFormTopicTitle={setFormTopicTitle}
        setFormTujuan={setFormTujuan}
        setShowEditor={setShowEditor}
        subjects={subjects}
      />
    )}
    </>
  );
}
