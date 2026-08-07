import React from 'react';
import type { ToastNotification } from '../types/incident';

interface NotificationBannerProps {
  toast: ToastNotification | null;
  onClose: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ toast, onClose }) => {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isConflict = toast.code === 'DUPLICATE_INCIDENT' || toast.code === 'OUTDATED_VERSION';
  const isOffline = toast.code === 'SERVER_OFFLINE';

  const getTitleAndBadge = () => {
    if (isSuccess) {
      return { title: 'Success', badge: 'COMPLETED' };
    }
    switch (toast.code) {
      case 'DUPLICATE_INCIDENT':
        return { title: 'Duplicate Incident', badge: '409 CONFLICT' };
      case 'OUTDATED_VERSION':
        return { title: 'Concurrent Update Conflict', badge: '409 CONFLICT' };
      case 'INVALID_STATUS_TRANSITION':
        return { title: 'Invalid Status Transition', badge: '400 BAD REQUEST' };
      case 'VALIDATION_ERROR':
        return { title: 'Validation Error', badge: '400 BAD REQUEST' };
      case 'SERVER_OFFLINE':
        return { title: 'Backend Server Offline', badge: 'SERVER DISCONNECTED' };
      case 'INCIDENT_NOT_FOUND':
        return { title: 'Incident Not Found', badge: '404 NOT FOUND' };
      default:
        return { title: 'Request Failed', badge: toast.code || 'ERROR' };
    }
  };

  const { title, badge } = getTitleAndBadge();

  let containerStyles = 'bg-rose-950/90 border-rose-800 text-rose-200';
  let iconBg = 'bg-rose-900/60';
  let icon = (
    <svg className="w-5 h-5 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  );

  if (isSuccess) {
    containerStyles = 'bg-emerald-950/90 border-emerald-800 text-emerald-200';
    iconBg = 'bg-emerald-900/60';
    icon = (
      <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
      </svg>
    );
  } else if (isConflict || isOffline) {
    containerStyles = 'bg-amber-950/90 border-amber-800 text-amber-200';
    iconBg = 'bg-amber-900/60';
    if (isOffline) {
      icon = (
        <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M18.364 5.636a9 9 0 010 12.728m-12.728 0a9 9 0 010-12.728m10.607 2.121a6 6 0 010 8.485m-8.485 0a6 6 0 010-8.485m5.657 2.121a2 2 0 010 2.828"
          />
        </svg>
      );
    }
  }

  return (
    <div
      className={`rounded-xl border p-4 mb-6 flex items-start justify-between shadow-lg transition-all transform animate-fade-in relative overflow-hidden ${containerStyles}`}
    >
      <div className="flex items-start space-x-3">
        <div className={`p-1.5 rounded-lg ${iconBg} shrink-0`}>
          {icon}
        </div>
        <div>
          <div className="font-bold text-sm flex items-center gap-2">
            <span>{title}</span>
            {badge && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-black/40 font-mono tracking-wider border border-white/10 font-bold">
                {badge}
              </span>
            )}
          </div>
          <p className="text-xs mt-1 leading-relaxed opacity-90">{toast.message}</p>
        </div>
      </div>

      <button
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-black/20 text-current transition-colors ml-4 shrink-0 cursor-pointer"
        aria-label="Dismiss toast notification"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Auto-dismiss progress bar (5s duration) */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
        <div className="h-full bg-current opacity-40 animate-toast-progress" />
      </div>
    </div>
  );
};
