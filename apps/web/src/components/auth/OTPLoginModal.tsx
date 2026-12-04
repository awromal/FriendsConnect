import React, { useState } from 'react';
import { Mail, ArrowRight, X, UserCheck, KeyRound } from 'lucide-react';
import { AuthSession } from '@friends/shared';
import { authService } from '../../services/authService';
import { ModalDialog } from '../common/ModalDialog';

interface OTPLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
}

export const OTPLoginModal: React.FC<OTPLoginModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [identifier, setIdentifier] = useState('');
  const [otpInput, setOtpInput] = useState('');

  const handleLogin = (targetId?: string) => {
    const id = (targetId || identifier).trim();
    if (!id) return;
    const session = authService.login(id);
    onSuccess(session);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="otp-modal-title"
      closedBy="any"
      className="max-w-md"
    >
      <div className="relative w-full bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 press-feedback"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-3 text-white">
            <UserCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 id="otp-modal-title" className="text-2xl font-bold text-white">
            Session Verification
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Enter your account email and verification code to continue.
          </p>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            handleLogin();
          }}
        >
          {/* Identifier Input */}
          <div className="mb-4">
            <label htmlFor="modal-otp-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Email or Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <Mail className="w-4 h-4" aria-hidden="true" />
              </div>
              <input
                id="modal-otp-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                required
                placeholder="yourname@gmail.com…"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 text-base sm:text-sm focus:border-white transition-colors"
              />
            </div>
          </div>

          {/* OTP Field */}
          <div className="mb-6">
            <label htmlFor="modal-otp-code" className="block text-xs font-medium text-zinc-300 mb-1.5">
              6-Digit Verification Code
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <KeyRound className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              </div>
              <input
                id="modal-otp-code"
                name="one-time-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                spellCheck={false}
                maxLength={6}
                placeholder="• • • • • •"
                value={otpInput}
                onChange={e => setOtpInput(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-sm font-mono tracking-widest tabular-nums focus:border-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm shadow-sm flex items-center justify-center space-x-2 press-feedback"
          >
            <span>Sign In to Account</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </ModalDialog>
  );
};
