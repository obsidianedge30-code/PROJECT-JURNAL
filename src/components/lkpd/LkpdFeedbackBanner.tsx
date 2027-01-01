

interface LkpdFeedbackBannerProps {
  feedback: { type: 'success' | 'error'; message: string } | null;
}

export function LkpdFeedbackBanner({
  feedback,
}: LkpdFeedbackBannerProps) {
  return (
    <>
    {feedback && (
      <div
        className={`p-3.5 rounded-xl border text-sm no-print ${
          feedback.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}
      >
        {feedback.message}
      </div>
    )}
    </>
  );
}
