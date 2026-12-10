import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, UserPlus, X, Loader2, Mail, Lock, User, CheckCircle2 } from 'lucide-react';
import { authClient } from '../api/auth';
import { sounds } from '../audio';

export type AuthMode = 'signin' | 'signup';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  language: string;
  onClose: () => void;
  onSuccess: (user: { id: string; name: string; email: string }) => void;
}

const TEXT = {
  tr: {
    welcome: 'Magic Bloom\'a Hoş Geldin',
    welcomeSub: 'Devam etmek için giriş yap veya hesap oluştur',
    signin: 'Giriş Yap',
    signup: 'Kayıt Ol',
    email: 'E-posta',
    password: 'Şifre',
    name: 'Oyuncu Adı',
    namePlaceholder: 'Örn. Bloom',
    emailPlaceholder: 'ornek@email.com',
    passwordPlaceholder: 'En az 8 karakter',
    haveAccount: 'Zaten hesabın var mı?',
    noAccount: 'Hesabın yok mu?',
    or: 'veya',
    continueWithGoogle: 'Google ile devam et',
    continueWithGithub: 'GitHub ile devam et',
    success: 'Giriş başarılı! Hoş geldin',
    offline: 'Çevrimdışı mod - giriş yapılamıyor',
  },
  en: {
    welcome: 'Welcome to Magic Bloom',
    welcomeSub: 'Sign in or create an account to continue',
    signin: 'Sign In',
    signup: 'Sign Up',
    email: 'Email',
    password: 'Password',
    name: 'Player Name',
    namePlaceholder: 'e.g. Bloom',
    emailPlaceholder: 'you@example.com',
    passwordPlaceholder: 'At least 8 characters',
    haveAccount: 'Already have an account?',
    noAccount: "Don't have an account?",
    or: 'or',
    continueWithGoogle: 'Continue with Google',
    continueWithGithub: 'Continue with GitHub',
    success: 'Signed in successfully! Welcome',
    offline: 'Offline mode - cannot sign in',
  },
};

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'signin',
  language,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const lang = language === 'tr' ? 'tr' : 'en';
  const t = TEXT[lang];

  if (!open) return null;

  const validate = (): string | null => {
    if (!email.includes('@') || !email.includes('.')) {
      return lang === 'tr' ? 'Geçerli bir e-posta girin' : 'Enter a valid email';
    }
    if (password.length < 8) {
      return lang === 'tr'
        ? 'Şifre en az 8 karakter olmalı'
        : 'Password must be at least 8 characters';
    }
    if (mode === 'signup' && !name.trim()) {
      return lang === 'tr' ? 'Oyuncu adı gerekli' : 'Player name is required';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: err } = await authClient.signUp.email({
          email,
          password,
          name: name.trim(),
        });
        if (err) {
          setError(err.message || (lang === 'tr' ? 'Kayıt başarısız' : 'Sign-up failed'));
        } else if (data?.user) {
          setSuccess(t.success);
          sounds.playBooster();
          onSuccess({
            id: data.user.id,
            name: data.user.name || name.trim(),
            email: data.user.email,
          });
          setTimeout(() => onClose(), 700);
        }
      } else {
        const { data, error: err } = await authClient.signIn.email({ email, password });
        if (err) {
          setError(
            err.message ||
              (lang === 'tr' ? 'Giriş başarısız' : 'Sign-in failed')
          );
        } else if (data?.user) {
          setSuccess(t.success);
          sounds.playBooster();
          onSuccess({
            id: data.user.id,
            name: data.user.name || email.split('@')[0],
            email: data.user.email,
          });
          setTimeout(() => onClose(), 700);
        }
      }
    } catch (err) {
      setError(
        (err as Error).message ||
          (lang === 'tr' ? 'Bir hata oluştu' : 'Something went wrong')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = async (provider: 'google' | 'github') => {
    setError(null);
    setLoading(true);
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: window.location.origin,
      });
    } catch (err) {
      setError((err as Error).message || t.offline);
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-[#9B59B6]/40 bg-gradient-to-b from-[#3B1470] to-[#2A0A5E] p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="text-xl font-bold text-[#FFD700]">{t.welcome}</h3>
            <p className="mt-0.5 text-xs text-[#FDF4FF]/60">{t.welcomeSub}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab: sign in / sign up */}
        <div className="mb-4 flex rounded-2xl bg-black/30 p-1">
          {(['signin', 'signup'] as AuthMode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 rounded-xl py-2 text-sm font-bold transition-all ${
                mode === m
                  ? 'bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] text-white shadow-lg'
                  : 'text-[#FDF4FF]/60 hover:text-[#FDF4FF]'
              }`}
            >
              {m === 'signin' ? t.signin : t.signup}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FDF4FF]/40" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.namePlaceholder}
                className="w-full rounded-xl border border-white/10 bg-black/25 py-3 pl-9 pr-3 text-sm text-[#FDF4FF] placeholder-[#FDF4FF]/30 outline-none transition-colors focus:border-[#9B59B6]"
              />
            </div>
          )}

          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FDF4FF]/40" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              autoComplete="email"
              className="w-full rounded-xl border border-white/10 bg-black/25 py-3 pl-9 pr-3 text-sm text-[#FDF4FF] placeholder-[#FDF4FF]/30 outline-none transition-colors focus:border-[#9B59B6]"
            />
          </div>

          <div className="relative">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FDF4FF]/40" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="w-full rounded-xl border border-white/10 bg-black/25 py-3 pl-9 pr-3 text-sm text-[#FDF4FF] placeholder-[#FDF4FF]/30 outline-none transition-colors focus:border-[#9B59B6]"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}
          {success && (
            <p className="flex items-center gap-1.5 rounded-xl bg-green-500/15 px-3 py-2 text-xs text-green-300">
              <CheckCircle2 size={14} /> {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] py-3 font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : mode === 'signin' ? (
              <LogIn size={18} />
            ) : (
              <UserPlus size={18} />
            )}
            {mode === 'signin' ? t.signin : t.signup}
          </button>
        </form>

        {/* Social */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#FDF4FF]/35">
            {t.or}
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="space-y-2">
          <button
            onClick={() => handleSocial('google')}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-[#FDF4FF] transition-colors hover:bg-white/20 disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.11a6.6 6.6 0 010-4.22V7.05H2.18a11 11 0 000 9.9l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84c.87-2.6 3.3-4.51 6.16-4.51z"
              />
            </svg>
            {t.continueWithGoogle}
          </button>
          <button
            onClick={() => handleSocial('github')}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-[#FDF4FF] transition-colors hover:bg-white/20 disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            {t.continueWithGithub}
          </button>
        </div>

        {/* Switch mode */}
        <p className="mt-4 text-center text-xs text-[#FDF4FF]/50">
          {mode === 'signin' ? t.noAccount : t.haveAccount}{' '}
          <button
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError(null);
            }}
            className="font-bold text-[#FFD700] hover:underline"
          >
            {mode === 'signin' ? t.signup : t.signin}
          </button>
        </p>
      </motion.div>
    </motion.div>
  );
};
