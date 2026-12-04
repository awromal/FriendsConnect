import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Mail,
  Lock,
  Building,
  Users,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
  UserPlus,
  LogIn,
  Send,
} from 'lucide-react';
import { AuthSession, UserRole } from '@friends/shared';
import { authService } from '../../services/authService';
import { rateLimiter } from '../../services/rateLimiter';

interface LoginViewProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [activePortal, setActivePortal] = useState<'user' | 'organizer' | 'admin'>('user');

  // User form modes
  const [userMode, setUserMode] = useState<'signin' | 'signup'>('signin');
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');

  // Form inputs - strictly blank by default, never pre-populated
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');

  // Security Rate Limiter Cooldown (in seconds)
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => {
    return Math.max(
      rateLimiter.getRemainingCooldown('auth_login'),
      rateLimiter.getRemainingCooldown('auth_signup'),
      rateLimiter.getRemainingCooldown('auth_otp')
    );
  });

  // Countdown timer for rate limiter cooldown
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  // State
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpSentNotice, setOtpSentNotice] = useState<string | null>(null);

  // Switch portals with clean inputs - no hardcoded credentials exposed
  const handleSwitchPortal = (portal: 'user' | 'organizer' | 'admin') => {
    setActivePortal(portal);
    setError(null);
    setOtpSentNotice(null);
    setEmail('');
    setPassword('');
    setAdminPasscode('');
    if (portal === 'user') {
      setUserMode('signin');
    }
  };

  // Dispatch OTP
  const handleRequestOTP = () => {
    setError(null);
    setOtpSentNotice(null);
    try {
      const res = authService.requestOTP(email);
      setOtpSentNotice(res.message);
    } catch (err: any) {
      const rem = rateLimiter.getRemainingCooldown('auth_otp');
      if (rem > 0) setCooldownSeconds(rem);
      setError(err.message || 'Failed to dispatch verification code.');
    }
  };

  // Submit Handler with Rate Limiter protection
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cooldownSeconds > 0) {
      setError(`Security cooldown active. Please wait ${cooldownSeconds} seconds before trying again.`);
      return;
    }

    try {
      // 1. Sign up new user
      if (activePortal === 'user' && userMode === 'signup') {
        const session = authService.registerUser(fullName, email, password, 'user');
        onLoginSuccess(session);
        return;
      }

      // 2. User OTP login
      if (activePortal === 'user' && authMethod === 'otp') {
        const session = authService.verifyOTP(email, otpCode, 'user');
        onLoginSuccess(session);
        return;
      }

      // 3. User Password login
      if (activePortal === 'user') {
        const session = authService.loginWithPassword(email, password, 'user');
        onLoginSuccess(session);
        return;
      }

      // 4. Organizer Login
      if (activePortal === 'organizer') {
        const session = authService.loginWithPassword(email, password, 'org_admin');
        onLoginSuccess(session);
        return;
      }

      // 5. Super Admin Login
      if (activePortal === 'admin') {
        const session = authService.loginWithPassword(email, password, 'super_admin', adminPasscode);
        onLoginSuccess(session);
        return;
      }
    } catch (err: any) {
      const rem = Math.max(
        rateLimiter.getRemainingCooldown('auth_login'),
        rateLimiter.getRemainingCooldown('auth_signup'),
        rateLimiter.getRemainingCooldown('auth_otp')
      );
      if (rem > 0) {
        setCooldownSeconds(rem);
      }
      setError(err.message || 'Authentication failed. Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="max-w-2xl mx-auto w-full relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-red-950/40 border border-red-800/40 text-red-300 text-xs font-semibold mb-3">
            <ShieldCheck className="w-4 h-4 text-red-400" />
            <span>Role-Based Authentication Gateway</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
            Friends<span className="text-red-500">Connect</span>
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Standard secure access for Community Members, Event Teams, and Administrators.
          </p>
        </div>

        {/* 3 Portal Selection Tabs */}
        <div role="tablist" aria-label="Authentication portals" className="flex bg-zinc-950 border border-zinc-800 p-1.5 rounded-2xl mb-6 gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={activePortal === 'user'}
            onClick={() => handleSwitchPortal('user')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 rounded-xl text-xs font-semibold press-feedback flex items-center justify-center space-x-2 ${
              activePortal === 'user'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg shadow-red-950/60'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>1. Users Portal</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activePortal === 'organizer'}
            onClick={() => handleSwitchPortal('organizer')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 rounded-xl text-xs font-semibold press-feedback flex items-center justify-center space-x-2 ${
              activePortal === 'organizer'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg shadow-red-950/60'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Building className="w-4 h-4" aria-hidden="true" />
            <span>2. Event Team</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activePortal === 'admin'}
            onClick={() => handleSwitchPortal('admin')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 rounded-xl text-xs font-semibold press-feedback flex items-center justify-center space-x-2 ${
              activePortal === 'admin'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg shadow-red-950/60'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>3. Super Admin</span>
          </button>
        </div>

        {/* Main Authentication Card */}
        <main className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
          {/* Security Alert / Error Banner */}
          {error && (
            <div role="alert" className="mb-6 p-4 rounded-2xl bg-zinc-950 border border-red-800/60 text-rose-300 text-xs font-semibold flex items-start space-x-3">
              <ShieldAlert className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <span className="font-bold block text-white">Authentication Error:</span>
                <span className="text-zinc-300 leading-relaxed">{error}</span>
              </div>
            </div>
          )}

          {/* OTP Sent Notice */}
          {otpSentNotice && (
            <div role="status" aria-live="polite" className="mb-6 p-4 rounded-2xl bg-zinc-950 border border-emerald-800/50 text-emerald-300 text-xs font-semibold flex items-center space-x-3">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{otpSentNotice}</span>
            </div>
          )}

          {/* Form Header by Role */}
          <div className="text-center mb-6">
            <span className="text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full border border-zinc-800 bg-zinc-950 text-zinc-300 inline-block">
              {activePortal === 'user'
                ? 'Community Member Authentication'
                : activePortal === 'organizer'
                ? 'Event Management Lead Portal'
                : 'Platform Administration'}
            </span>
            <h2 className="text-2xl font-bold text-white mt-2">
              {activePortal === 'user'
                ? userMode === 'signup'
                  ? 'Create New Member Account'
                  : 'Sign In to Your Account'
                : activePortal === 'organizer'
                ? 'Host & Organization Sign In'
                : 'Super Admin Security Gate'}
            </h2>
          </div>

          {/* User Sign In vs Sign Up Tabs */}
          {activePortal === 'user' && (
            <div className="flex border-b border-zinc-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setUserMode('signin');
                  setError(null);
                }}
                className={`flex-1 pb-3 text-xs font-semibold transition-all border-b-2 flex items-center justify-center space-x-2 ${
                  userMode === 'signin'
                    ? 'border-white text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Existing Member Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserMode('signup');
                  setError(null);
                }}
                className={`flex-1 pb-3 text-xs font-semibold transition-all border-b-2 flex items-center justify-center space-x-2 ${
                  userMode === 'signup'
                    ? 'border-white text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>New Member Registration</span>
              </button>
            </div>
          )}

          {/* User Sign In Method Toggle: Password vs OTP */}
          {activePortal === 'user' && userMode === 'signin' && (
            <div className="flex bg-zinc-950 p-1 rounded-xl mb-6 max-w-xs mx-auto border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('password');
                  setError(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  authMethod === 'password'
                    ? 'bg-zinc-800 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Password Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('otp');
                  setError(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  authMethod === 'otp'
                    ? 'bg-zinc-800 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                6-Digit OTP Login
              </button>
            </div>
          )}

          {/* The Unified Secure Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name for Registration */}
            {activePortal === 'user' && userMode === 'signup' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="e.g. John Doe…"
                  className="w-full min-h-[44px] px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-xs focus:border-white transition-colors"
                />
              </div>
            )}

            {/* Email Field with Strict Gmail Verification */}
            <div>
              <div className="flex justify-between items-center mb-1.5 gap-2">
                <label htmlFor="auth-email" className="text-xs font-semibold text-zinc-300">
                  {activePortal === 'admin'
                    ? 'Administrator Email'
                    : activePortal === 'organizer'
                    ? 'Organization Host Email'
                    : 'Google Mail Address (@gmail.com)'}
                </label>
                {email && (
                  <span
                    aria-live="polite"
                    className={`text-[10px] font-bold ${
                      authService.validateUserEmail(email, activePortal === 'user' ? 'user' : 'super_admin')
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {authService.validateUserEmail(email, activePortal === 'user' ? 'user' : 'super_admin')
                      ? '✓ Verified @gmail.com'
                      : activePortal === 'user'
                      ? 'Only genuine @gmail.com allowed'
                      : 'Format: name@domain.com'}
                  </span>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </div>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={
                    activePortal === 'user'
                      ? 'yourname@gmail.com…'
                      : activePortal === 'organizer'
                      ? 'organizer@domain.org…'
                      : 'admin@domain.com…'
                  }
                  className={`w-full min-h-[44px] pl-10 pr-4 py-3 bg-zinc-950 border rounded-xl text-white text-base sm:text-xs transition-colors font-mono ${
                    email && !authService.validateUserEmail(email, activePortal === 'user' ? 'user' : 'super_admin')
                      ? 'border-red-500/60 focus:border-red-500'
                      : 'border-zinc-800 focus:border-white'
                  }`}
                />
              </div>

              {/* Quick @gmail.com auto-append chip */}
              {activePortal === 'user' && email && !email.includes('@') && (
                <div className="mt-1.5 flex items-center space-x-2">
                  <span className="text-[10px] text-zinc-500">Quick complete:</span>
                  <button
                    type="button"
                    onClick={() => setEmail(`${email.trim()}@gmail.com`)}
                    className="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-800/60 hover:bg-red-900/60 text-red-300 text-[10px] font-mono font-bold press-feedback"
                  >
                    + @gmail.com
                  </button>
                </div>
              )}
            </div>

            {/* Password Field */}
            {(activePortal !== 'user' || authMethod === 'password' || userMode === 'signup') && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-zinc-300">
                    {userMode === 'signup' ? 'Create Password' : 'Password'}
                  </label>
                  {userMode === 'signup' && (
                    <span id="password-hint" className="text-[10px] text-zinc-400">Min. 6 characters</span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={userMode === 'signup' ? 6 : undefined}
                    autoComplete={activePortal === 'user' && userMode === 'signup' ? 'new-password' : 'current-password'}
                    aria-describedby={userMode === 'signup' ? 'password-hint' : undefined}
                    enterKeyHint={activePortal === 'admin' ? 'next' : 'done'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password…"
                    className="w-full min-h-[44px] pl-10 pr-11 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-xs focus:border-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-zinc-400 hover:text-white rounded-r-xl"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}

            {/* OTP Field */}
            {activePortal === 'user' && userMode === 'signin' && authMethod === 'otp' && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="auth-otp" className="text-xs font-semibold text-zinc-300">
                    6-Digit Security OTP Code
                  </label>
                  <button
                    type="button"
                    onClick={handleRequestOTP}
                    className="text-[11px] text-white hover:underline font-semibold flex items-center space-x-1 py-1"
                  >
                    <Send className="w-3 h-3" aria-hidden="true" />
                    <span>Dispatch OTP to Email</span>
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="auth-otp"
                    name="one-time-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    spellCheck={false}
                    enterKeyHint="done"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value)}
                    placeholder="• • • • • •"
                    className="w-full min-h-[44px] pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-xs tracking-widest font-mono focus:border-white transition-colors text-center font-bold tabular-nums"
                  />
                </div>
              </div>
            )}

            {/* Master Passcode Field for Super Admin */}
            {activePortal === 'admin' && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="auth-admin-passcode" className="text-xs font-semibold text-zinc-300">
                    Master Admin Security Passcode
                  </label>
                  <span className="text-[10px] text-zinc-400">
                    Dual-factor requirement
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="auth-admin-passcode"
                    name="admin-passcode"
                    type="password"
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={adminPasscode}
                    onChange={e => setAdminPasscode(e.target.value)}
                    placeholder="Enter security passcode…"
                    className="w-full min-h-[44px] pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-xs font-mono focus:border-white transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Rate Limit Cooldown Notice */}
            {cooldownSeconds > 0 && (
              <div role="alert" className="p-3 bg-red-950/80 border border-red-500/60 rounded-xl text-red-200 text-xs flex items-center space-x-2.5 shadow-lg shadow-red-950/50">
                <ShieldAlert className="w-4 h-4 text-red-400 flex-shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <span className="font-bold">Rate Limiter Active:</span>
                  <span className="ml-1">Too many attempts. Wait <strong className="text-white font-mono tabular-nums">{cooldownSeconds}s</strong> before retrying.</span>
                </div>
              </div>
            )}

            {/* Submit Button with Rate Limiter protection */}
            <button
              type="submit"
              disabled={cooldownSeconds > 0}
              className={`w-full min-h-[44px] py-3.5 rounded-xl text-xs font-black press-feedback flex items-center justify-center space-x-2 mt-4 ${
                cooldownSeconds > 0
                  ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-xl shadow-red-950/70'
              }`}
            >
              {cooldownSeconds > 0 ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                  <span className="tabular-nums">Rate Limit Active ({cooldownSeconds}s Cooldown)</span>
                </>
              ) : activePortal === 'user' ? (
                userMode === 'signup' ? (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Complete Registration & Sign In</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Sign In to Community</span>
                  </>
                )
              ) : activePortal === 'organizer' ? (
                <>
                  <Building className="w-4 h-4" aria-hidden="true" />
                  <span>Authenticate as Event Organizer</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Verify Credentials & Enter Admin Panel</span>
                </>
              )}
            </button>
          </form>
        </main>

        {/* Security Isolation Notice */}
        <p className="text-center text-xs text-zinc-500 mt-6 flex items-center justify-center space-x-1.5">
          <CheckCircle2 className="w-4 h-4 text-zinc-400" />
          <span>Strict Validation: Invalid credentials or unauthorized roles are denied.</span>
        </p>
      </div>
    </div>
  );
};
