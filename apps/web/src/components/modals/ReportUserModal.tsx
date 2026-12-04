import React, { useState } from 'react';
import { AlertTriangle, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { ReportCategory } from '@friends/shared';
import { ModalDialog } from '../common/ModalDialog';

interface ReportUserModalProps {
  isOpen: boolean;
  targetUserId: string;
  targetUsername: string;
  onClose: () => void;
  onSubmitReport: (category: ReportCategory, details: string) => void;
}

export const ReportUserModal: React.FC<ReportUserModalProps> = ({
  isOpen,
  targetUserId,
  targetUsername,
  onClose,
  onSubmitReport,
}) => {
  const [category, setCategory] = useState<ReportCategory>('harassment');
  const [details, setDetails] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;
    onSubmitReport(category, details.trim());
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setDetails('');
      onClose();
    }, 1500);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="report-dialog-title"
      closedBy="any"
      className="max-w-md"
    >
      <div className="relative w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report dialog"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 press-feedback"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {submitted ? (
          <div role="status" aria-live="polite" className="text-center py-8">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" aria-hidden="true" />
            <h1 id="report-dialog-title" className="text-lg font-bold text-white">
              Report Submitted to Admins
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Our safety team logged this incident for user {targetUserId} and will review it shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="flex items-center space-x-3 mb-4 pr-10">
              <div className="w-10 h-10 rounded-xl bg-red-950/50 border border-red-800/40 flex items-center justify-center text-red-400 flex-shrink-0">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 id="report-dialog-title" className="text-base font-bold text-white truncate">
                  Report @{targetUsername}
                </h1>
                <p className="text-xs text-zinc-400">Sent directly to Platform Admin Moderation</p>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="report-category" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Violation Category
              </label>
              <select
                id="report-category"
                name="category"
                value={category}
                onChange={e => setCategory(e.target.value as ReportCategory)}
                className="w-full min-h-[44px] px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-base sm:text-xs text-white focus:border-white transition-colors"
              >
                <option value="harassment">Harassment or abusive behavior</option>
                <option value="inappropriate_video">Inappropriate video / exposure</option>
                <option value="spam">Commercial spam or advertising</option>
                <option value="impersonation">Fake profile or impersonation</option>
                <option value="scam_event">Event ticket scam or fraudulent host</option>
                <option value="other">Other policy violation</option>
              </select>
            </div>

            <div className="mb-6">
              <label htmlFor="report-details" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Description & Context
              </label>
              <textarea
                id="report-details"
                name="details"
                rows={3}
                required
                placeholder="Please describe what happened…"
                value={details}
                onChange={e => setDetails(e.target.value)}
                className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-base sm:text-xs text-white placeholder-zinc-500 focus:border-white transition-colors"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold rounded-xl text-xs shadow-md shadow-red-950/50 press-feedback flex items-center justify-center space-x-2"
            >
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>Submit Report for Admin Review</span>
            </button>
          </form>
        )}
      </div>
    </ModalDialog>
  );
};
