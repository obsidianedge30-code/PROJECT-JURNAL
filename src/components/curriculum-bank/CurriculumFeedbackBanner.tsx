

interface CurriculumFeedbackBannerProps {
  feedback: string | null;
}

export function CurriculumFeedbackBanner({
  feedback,
}: CurriculumFeedbackBannerProps) {
  return (
    <>
    {feedback && (
      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 no-print">
        {feedback}
      </div>
    )}
    </>
  );
}
