import { ACCEPTED_BOOK_EXTENSIONS } from './textbookHelpers';
import type { RefObject } from 'react';

interface BookUploadInputsProps {
  handleReattachFileSelected: (file: File) => void;
  handleUploadBookFile: (file: File) => void;
  reattachInputRef: RefObject<HTMLInputElement | null>;
  uploadInputRef: RefObject<HTMLInputElement | null>;
}

export function BookUploadInputs({
  handleReattachFileSelected,
  handleUploadBookFile,
  reattachInputRef,
  uploadInputRef,
}: BookUploadInputsProps) {
  return (
    <>
    <input
      ref={uploadInputRef}
      type="file"
      accept={ACCEPTED_BOOK_EXTENSIONS}
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void handleUploadBookFile(f);
      }}
    />
    <input
      ref={reattachInputRef}
      type="file"
      accept={ACCEPTED_BOOK_EXTENSIONS}
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void handleReattachFileSelected(f);
      }}
    />
    </>
  );
}
