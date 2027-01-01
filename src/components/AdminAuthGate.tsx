import React, { useState, useEffect } from 'react';
import {
  getActiveSupabaseAdminEmail,
  isAdminUnlockedInSession,
  isCloudConfigured,
  setAdminUnlockedInSession,
  signInAdminWithSupabase,
  verifyAdminPin
} from '../supabaseClient';
import { Lock, Mail, KeyRound, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';

interface AdminAuthGateProps {
  settingsPinHash?: string;
  onAuthenticated: () => void;
  onCancel: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  settingsPinHash,
  onAuthenticated,
  onCancel
}) => {
  const [mode, setMode] = useState<'pin' | 'supabase'>('pin');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);

  const cloudReady = isCloudConfigured();

  useEffect(() => {
    let mounted = true;
    const checkExistingAuth = async () => {
      if (isAdminUnlockedInSession()) {
        if (mounted) onAuthenticated();
        return;
      }
      const activeEmail = await getActiveSupabaseAdminEmail();
      if (activeEmail) {
        setAdminUnlockedInSession(true);
        if (mounted) onAuthenticated();
        return;
      }
      if (mounted) setLoading(false);
    };
    checkExistingAuth();
    return () => {
      mounted = false;
    };
  }, [onAuthenticated]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (lockedUntil > now) {
      const secs = Math.ceil((lockedUntil - now) / 1000);
      setError(`تم قفل المحاولات مؤقتاً — انتظر ${secs} ثانية.`);
      return;
    }

    if (verifyAdminPin(pin, settingsPinHash)) {
      setError('');
      setAdminUnlockedInSession(true);
      onAuthenticated();
    } else {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      setPin('');
      if (nextFails >= 5) {
        setLockedUntil(Date.now() + 30000);
        setFailedAttempts(0);
        setError('رمز خاطئ 5 مرات — تم قفل الدخول لمدة 30 ثانية للحماية.');
      } else {
        setError('رمز المشرف السري (PIN) غير صحيح.');
      }
    }
  };

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await signInAdminWithSupabase(email, password);
    setLoading(false);
    if (res.ok) {
      onAuthenticated();
    } else {
      setError(res.error || 'تعذّر تسجيل الدخول عبر Supabase Auth');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-950 flex items-center justify-center text-yellow-400 font-bold">
        جارٍ التحقق من صلاحية المشرف...
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-gray-950/95 backdrop-blur-md flex items-center justify-center p-5">
      <div className="w-full max-w-sm bg-gray-900 border-2 border-yellow-400/50 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-yellow-400/15 border border-yellow-400/40 flex items-center justify-center text-yellow-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-base text-yellow-400">بوابة حماية المشرف</h2>
              <p className="text-[11px] text-gray-400">حافلات رهط • /admin</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="text-xs text-gray-300 bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1"
          >
            <span>رجوع</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mode Switcher: Quick Admin PIN vs Supabase Email Auth */}
        <div className="grid grid-cols-2 gap-1.5 bg-gray-950 p-1 rounded-2xl border border-gray-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('pin');
              setError('');
            }}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              mode === 'pin' ? 'bg-yellow-400 text-gray-950' : 'text-gray-400'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>رمز PIN السري</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('supabase');
              setError('');
            }}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              mode === 'supabase' ? 'bg-yellow-400 text-gray-950' : 'text-gray-400'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>حساب Supabase</span>
          </button>
        </div>

        {error && (
          <div className="bg-red-500/15 border border-red-500/40 text-red-300 rounded-2xl p-3 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'pin' ? (
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 block mb-1.5 text-center">
                أدخل الرمز السري للمشرف لفتح لوحة التحكم
              </label>
              <input
                dir="ltr"
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full bg-gray-950 border border-gray-700 focus:border-yellow-400 rounded-2xl px-4 py-3.5 text-center text-2xl tracking-[0.4em] font-black text-yellow-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-950 font-black py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-yellow-400/20"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>فتح لوحة التحكم</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSupabaseLogin} className="space-y-3">
            {!cloudReady && (
              <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-xl p-2.5">
                ملاحظة: لم يتم ربط رابط Supabase بعد. ادخل برمز PIN أولاً لإعداد مشروع Supabase.
              </p>
            )}
            <div>
              <label className="text-xs text-gray-400 block mb-1">البريد الإلكتروني للمشرف (Supabase Auth)</label>
              <input
                dir="ltr"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rahatpost.com"
                className="w-full bg-gray-950 border border-gray-700 focus:border-yellow-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">كلمة المرور</label>
              <input
                dir="ltr"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-gray-950 border border-gray-700 focus:border-yellow-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!cloudReady}
              className="w-full bg-yellow-400 disabled:opacity-40 text-gray-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>دخول بحساب Supabase</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
