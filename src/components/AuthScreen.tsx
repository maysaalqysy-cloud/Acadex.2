import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe, Lock, Mail, User } from 'lucide-react';
import type { AppLanguage, UserSession } from '../types';
import loginBgImg from '../assets/images/programming_login_bg_1797189375602.jpg';
import { localizeServerMessage, toLatinDigits } from '../utils/i18n';

interface AuthScreenProps {
  onLoginSuccess: (user: UserSession, rememberMe?: boolean) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  lang: AppLanguage;
  onToggleLang: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  lang,
  onToggleLang,
}) => {
  const isEn = lang === 'en';
  const [authMode, setAuthMode] = useState<'login' | 'forgot'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [emailForReset, setEmailForReset] = useState('');
  const [resetInfoMsg, setResetInfoMsg] = useState('');
  const [resetCodeVisible, setResetCodeVisible] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [bgFailed, setBgFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Invalid login credentials.' : 'بيانات الدخول غير صحيحة.'),
        );
      } else {
        onLoginSuccess(data.user, rememberMe);
      }
    } catch {
      setErrorMsg(isEn ? 'Unable to reach the server.' : 'تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetCode = async () => {
    setErrorMsg('');
    setResetInfoMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailForReset }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn
              ? 'No account found with this email address.'
              : 'لم يتم العثور على حساب مرتبط بهذا البريد.'),
        );
      } else {
        setResetInfoMsg(
          isEn && data.previewCode
            ? `SMTP is not configured; preview verification code shown. | Code: ${toLatinDigits(data.previewCode)}`
            : data.message,
        );
        setResetCodeVisible(true);
      }
    } catch {
      setErrorMsg(isEn ? 'Unable to reach the server.' : 'تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailForReset,
          code: enteredCode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn
              ? 'Invalid verification code or password is too short.'
              : 'الكود غير صحيح أو كلمة المرور قصيرة.'),
        );
      } else {
        setSuccessMsg(
          isEn ? 'Password updated successfully.' : 'تم تحديث كلمة المرور بنجاح.',
        );
        setResetCodeVisible(false);
        setResetInfoMsg('');
        setEnteredCode('');
        setNewPassword('');
        setAuthMode('login');
      }
    } catch {
      setErrorMsg(isEn ? 'Unable to reach the server.' : 'تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between bg-[#060D1A] text-white">
      {/* Full-Bleed Programming Workstation Background */}
      {!bgFailed ? (
        <img
          src={loginBgImg}
          alt={isEn ? 'Programming and software workspace' : 'بيئة برمجة وتطوير برمجيات'}
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#060D1A] via-[#0A1930] to-[#022C43]" />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(27,84,209,0.48),rgba(11,40,110,0.80))]" />

      {/* Top Header with Official Acadex Logo + Language Toggle */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3 shrink-0">
          {!logoFailed ? (
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md shrink-0 ring-1 ring-blue-300/35">
              <img
                src="/assets/aistudio/image_42eef3d5.png"
                alt="Acadex"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover scale-[1.24]"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#1A6EFF] flex items-center justify-center shadow-md font-bold text-white">
              A
            </div>
          )}
          <span className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            <span className="text-[#60A5FA]">Aca</span>dex
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={isEn ? 'Switch language to Arabic' : 'تغيير اللغة إلى الإنجليزية'}
          className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{isEn ? 'العربية' : 'English'}</span>
        </button>
      </header>

      {/* Main Centered Frosted-Glass Login Card */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl backdrop-blur-2xl bg-[#071C4B]/70 border border-blue-400/25 p-7 sm:p-9 shadow-[0_24px_60px_-14px_rgba(2,8,28,0.85)] space-y-6">
          <div className={`space-y-1.5 ${isEn ? 'text-left' : 'text-right'}`}>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-arabic-alt">
              {authMode === 'login'
                ? isEn
                  ? 'Sign In'
                  : 'تسجيل الدخول'
                : isEn
                ? 'Reset Password'
                : 'استعادة كلمة المرور'}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80">
              {authMode === 'login'
                ? isEn
                  ? 'Welcome back! Sign in to your academy workspace'
                  : 'أهلاً بعودتك، يرجى تسجيل الدخول إلى حسابك البرمجي'
                : isEn
                ? 'Enter your email address to receive a verification code'
                : 'أدخل بريدك الإلكتروني لاستلام رمز التحقق'}
            </p>
          </div>

          {authMode === 'login' ? (
            <div className="space-y-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="relative">
                  <User
                    className={`w-4 h-4 text-blue-200/80 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isEn ? 'right-4' : 'left-4'
                    }`}
                  />
                  <input
                    id="login-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={isEn ? 'Username or email address' : 'اسم المستخدم أو البريد الإلكتروني'}
                    aria-label={isEn ? 'Username or email address' : 'اسم المستخدم أو البريد الإلكتروني'}
                    className={`w-full min-h-[46px] py-2.5 rounded-full bg-white/10 border border-blue-300/30 text-sm text-white placeholder:text-blue-200/65 focus:outline-none focus:border-[#60A5FA] transition-colors ${
                      isEn ? 'pl-4 pr-11' : 'pr-4 pl-11'
                    }`}
                  />
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? isEn
                          ? 'Hide password'
                          : 'إخفاء كلمة المرور'
                        : isEn
                        ? 'Show password'
                        : 'إظهار كلمة المرور'
                    }
                    className={`w-8 h-8 flex items-center justify-center text-blue-200/80 hover:text-white absolute top-1/2 -translate-y-1/2 cursor-pointer ${
                      isEn ? 'right-2.5' : 'left-2.5'
                    }`}
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isEn ? 'Password' : 'كلمة المرور'}
                    aria-label={isEn ? 'Password' : 'كلمة المرور'}
                    className={`w-full min-h-[46px] py-2.5 rounded-full bg-white/10 border border-blue-300/30 text-sm text-white placeholder:text-blue-200/65 focus:outline-none focus:border-[#60A5FA] transition-colors ${
                      isEn ? 'pl-4 pr-11' : 'pr-4 pl-11'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-blue-100/90 px-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2B82FF]"
                    />
                    <span>{isEn ? 'Remember me' : 'تذكرني'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthMode('forgot');
                    }}
                    className="text-[#60A5FA] hover:text-blue-200 hover:underline cursor-pointer"
                  >
                    {isEn ? 'Forgot password?' : 'نسيت كلمة المرور؟'}
                  </button>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-400/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
                  >
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white disabled:opacity-50 text-sm font-bold shadow-lg shadow-blue-950/40 transition-all duration-150 cursor-pointer"
                >
                  {loading
                    ? isEn
                      ? 'Verifying...'
                      : 'جاري التحقق...'
                    : isEn
                    ? 'Sign In'
                    : 'تسجيل الدخول'}
                </button>
              </form>

              <div className="pt-3 border-t border-blue-300/15 space-y-2.5">
                <p className="text-[11px] text-blue-200/75 text-center">
                  {isEn ? 'Quick Demo Accounts' : 'حسابات التجربة السريعة'}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('admin');
                      setPassword('acadex-admin');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#EEF5FF]/90 text-[#062266] border border-blue-300/70 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    {isEn ? 'Admin Account' : 'حساب الإدارة'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('student');
                      setPassword('1234');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#EEF5FF]/90 text-[#062266] border border-blue-300/70 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    {isEn ? 'Trainee Account' : 'حساب المتدرب'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Mail
                  className={`w-4 h-4 text-slate-200/80 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isEn ? 'right-4' : 'left-4'
                  }`}
                />
                <input
                  id="reset-email"
                  type="email"
                  value={emailForReset}
                  onChange={(e) => setEmailForReset(e.target.value)}
                  placeholder="student@acadex.local"
                  aria-label={isEn ? 'Account email address' : 'البريد الإلكتروني المرتبط بالحساب'}
                  className={`w-full min-h-[46px] py-2.5 rounded-full bg-white/10 border border-white/30 text-sm text-white placeholder:text-slate-300/80 focus:outline-none focus:border-[#00C4F0] ${
                    isEn ? 'pl-4 pr-11' : 'pr-4 pl-11'
                  }`}
                />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleSendResetCode}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-sm font-bold transition-all cursor-pointer"
              >
                {isEn ? 'Send Verification Code' : 'إرسال كود التحقق'}
              </button>

              {resetInfoMsg && (
                <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/50 px-3.5 py-2.5 text-xs text-cyan-100">
                  {resetInfoMsg}
                </div>
              )}

              {resetCodeVisible && (
                <div className="space-y-3 pt-3 border-t border-white/15">
                  <input
                    type="text"
                    value={enteredCode}
                    onChange={(e) => setEnteredCode(e.target.value)}
                    placeholder={isEn ? 'Verification code (6 digits)' : 'كود التحقق (6 أرقام)'}
                    className="w-full min-h-[42px] px-4 py-2 rounded-full bg-white/10 border border-white/30 text-sm text-white font-mono tabular-nums placeholder:text-slate-300/80"
                  />
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 text-slate-200/80 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                        isEn ? 'right-4' : 'left-4'
                      }`}
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isEn ? 'New password' : 'كلمة المرور الجديدة'}
                      className={`w-full min-h-[42px] py-2 rounded-full bg-white/10 border border-white/30 text-sm text-white placeholder:text-slate-300/80 ${
                        isEn ? 'pl-4 pr-11' : 'pr-4 pl-11'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleUpdatePassword}
                    className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#EEF5FF] text-[#062266] border border-blue-300/80 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-sm font-bold transition-all cursor-pointer"
                  >
                    {isEn ? 'Update Password' : 'تحديث كلمة المرور'}
                  </button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setAuthMode('login');
                }}
                className="w-full min-h-[40px] px-4 py-2 rounded-full bg-[#EEF5FF]/90 text-[#062266] border border-blue-300/70 hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isEn ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                <span>{isEn ? 'Back to Sign In' : 'العودة لتسجيل الدخول'}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
