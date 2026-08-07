import React from 'react';

interface NotificationBannerProps {
  error: { message: string; code?: string } | null;
  onClose: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ error, onClose }) => {
  if (!error) return null;

  const isConflict = error.code === 'DUPLICATE_INCIDENT' || error.code === 'OUTDATED_VERSION';

  return (
    <div
      className={`rounded-xl border p-4 mb-6 flex items-start justify-between shadow-lg transition-all ${
        isConflict
          ? 'bg-amber-950/90 border-amber-800 text-amber-200'
          : 'bg-rose-950/90 border-rose-800 text-rose-200'
      }`}
    >
      <div className="flex items-start space-x-3">
        <div className={`p-1.5 rounded-lg ${isConflict ? 'bg-amber-900/60' : 'bg-rose-900/60'} shrink-0`}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div>
          <div className="font-bold text-sm flex items-center gap-2">
            <span>{isConflict ? 'Action Blocked (Conflict)' : 'Request Failed'}</span>
            {error.code && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-black/40 font-mono tracking-wider border border-white/10">
                {error.code}
              </span>
            )}
          </div>
          <p className="text-xs mt-1 leading-relaxed opacity-90">{error.message}</p>
        </div>
      </div>

      <button
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-black/20 text-current transition-colors ml-4 shrink-0"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};
