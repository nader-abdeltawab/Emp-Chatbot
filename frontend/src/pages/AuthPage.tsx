import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, Globe, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { login, signup } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { SwipeToLogin } from '../components/auth/SwipeToLogin';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const passwordSchema = z
  .string()
  .min(8, 'Minimum 8 characters')
  .regex(/[A-Z]/, 'At least one uppercase letter')
  .regex(/[a-z]/, 'At least one lowercase letter')
  .regex(/[0-9]/, 'At least one number');

const signupSchema = z
  .object({
    name: z.string().min(2, 'Name is required'),
    email: z.string().email('Enter a valid email address'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

const AuthPage: React.FC = () => {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const { language, isRtl, toggleLanguage, t } = useLanguageStore();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onChange',
  });

  const passwordValue = signupForm.watch('password', '');

  const passwordStrength = (() => {
    let score = 0;
    if (passwordValue.length >= 8) score++;
    if (/[A-Z]/.test(passwordValue)) score++;
    if (/[a-z]/.test(passwordValue)) score++;
    if (/[0-9]/.test(passwordValue)) score++;
    if (/[^A-Za-z0-9]/.test(passwordValue)) score++;
    return score;
  })();

  const onSubmitLogin = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const res = await login(values);
      setAuth(res.user, res.access_token);
      toast.success(t('welcomeBack'));
      window.location.href = '/chat';
    } catch (error: any) {
      toast.error(t('loginFailed'));
    } finally {
      setLoading(false);
    }
  };

  const onSubmitSignup = async (values: SignupFormValues) => {
    setLoading(true);
    try {
      const { name, email, password } = values;
      const res = await signup({ name, email, password });
      setAuth(res.user, res.access_token);
      toast.success(t('accountCreated'));
      window.location.href = '/chat';
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordStrength = () => {
    if (!passwordValue) return null;
    const labels = [
      t('passStrengthVeryWeak'),
      t('passStrengthWeak'),
      t('passStrengthFair'),
      t('passStrengthGood'),
      t('passStrengthStrong'),
    ];
    const idx = Math.min(passwordStrength - 1, labels.length - 1);
    const percent = (passwordStrength / 5) * 100;
    return (
      <div className="mt-1">
        <div className="mb-0.5 flex items-center justify-between text-[10px] text-slate-400">
          <span>{language === 'ar' ? 'قوة كلمة المرور' : 'Password strength'}</span>
          <span className="font-medium text-primary">{labels[idx]}</span>
        </div>
        <div className="h-1.5 rounded-full bg-surfaceMuted">
          <div
            className="h-1.5 rounded-full bg-primary transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    );
  };

  const isLoginValid = loginForm.formState.isValid && !loading;
  const isSignupValid = signupForm.formState.isValid && !loading;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-background to-surface px-4" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card relative">
        {/* Language switch button in top corner */}
        <div className={`absolute top-4 ${isRtl ? 'left-4' : 'right-4'}`}>
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surfaceMuted px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-surface hover:text-slate-100 transition shadow-sm"
          >
            <Globe className="h-3.5 w-3.5 text-primary" />
            <span>{t('langSwitch')}</span>
          </button>
        </div>

        <div className="mb-6 text-center pt-2">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MessageCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-50">{t('appName')}</h1>
          <p className="mt-1 text-xs text-slate-400">
            {tab === 'login' ? t('loginSubtitle') : t('signupSubtitle')}
          </p>
        </div>

        <div className="mb-4 flex rounded-xl bg-surfaceMuted p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex-1 rounded-lg py-2 font-medium transition ${
              tab === 'login' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-slate-300 hover:bg-surface'
            }`}
          >
            {t('login')}
          </button>
          <button
            type="button"
            onClick={() => setTab('signup')}
            className={`flex-1 rounded-lg py-2 font-medium transition ${
              tab === 'signup' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-slate-300 hover:bg-surface'
            }`}
          >
            {t('signup')}
          </button>
        </div>

        {tab === 'login' ? (
          <form onSubmit={loginForm.handleSubmit(onSubmitLogin)} className="space-y-4">
            {/* Quick Login for Recruiters */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
              <p className="mb-2 text-center text-[11px] font-medium text-slate-400">
                {language === 'ar' ? 'للتجربة السريعة (للموظفين)' : 'Quick Access for Recruiters'}
              </p>
              <SwipeToLogin 
                text={language === 'ar' ? 'اسحب لتسجيل الدخول كـ زائر' : 'Swipe to login as Guest'}
                onSuccess={() => {
                  loginForm.setValue('email', 'mo@gmail.com', { shouldValidate: true });
                  loginForm.setValue('password', '745698520Mo', { shouldValidate: true });
                  setTimeout(() => loginForm.handleSubmit(onSubmitLogin)(), 0);
                }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('emailAddress')}</label>
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center text-slate-500`}>
                  <Mail className="h-3.5 w-3.5" />
                </span>
                <input
                  type="email"
                  className={`h-9 w-full rounded-xl border border-border bg-surfaceMuted ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  } text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start`}
                  placeholder="name@company.com"
                  {...loginForm.register('email')}
                />
              </div>
              {loginForm.formState.errors.email && (
                <p className="mt-1 text-[11px] text-danger">{t('enterValidEmail')}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('password')}</label>
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center text-slate-500`}>
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`h-9 w-full rounded-xl border border-border bg-surfaceMuted ${
                    isRtl ? 'pr-9 pl-9' : 'pl-9 pr-9'
                  } text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start`}
                  {...loginForm.register('password')}
                />
                <button
                  type="button"
                  className={`absolute inset-y-0 ${isRtl ? 'left-3' : 'right-3'} flex items-center text-slate-500 hover:text-slate-300`}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-[11px] text-danger">{t('passwordRequired')}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={!isLoginValid}
              className={`mt-2 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold shadow-card transition focus:outline-none focus:ring-2 focus:ring-primary ${
                isLoginValid
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'cursor-not-allowed bg-surfaceMuted text-slate-500 opacity-60'
              }`}
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                t('login')
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={signupForm.handleSubmit(onSubmitSignup)} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('fullName')}</label>
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center text-slate-500`}>
                  <UserIcon className="h-3.5 w-3.5" />
                </span>
                <input
                  type="text"
                  className={`h-9 w-full rounded-xl border border-border bg-surfaceMuted ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  } text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start`}
                  placeholder={language === 'ar' ? 'محمد أحمد' : 'Jane Doe'}
                  {...signupForm.register('name')}
                />
              </div>
              {signupForm.formState.errors.name && (
                <p className="mt-1 text-[11px] text-danger">{t('nameRequired')}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('emailAddress')}</label>
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center text-slate-500`}>
                  <Mail className="h-3.5 w-3.5" />
                </span>
                <input
                  type="email"
                  className={`h-9 w-full rounded-xl border border-border bg-surfaceMuted ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  } text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start`}
                  placeholder="name@company.com"
                  {...signupForm.register('email')}
                />
              </div>
              {signupForm.formState.errors.email && (
                <p className="mt-1 text-[11px] text-danger">{t('enterValidEmail')}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('password')}</label>
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center text-slate-500`}>
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`h-9 w-full rounded-xl border border-border bg-surfaceMuted ${
                    isRtl ? 'pr-9 pl-9' : 'pl-9 pr-9'
                  } text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start`}
                  {...signupForm.register('password')}
                />
                <button
                  type="button"
                  className={`absolute inset-y-0 ${isRtl ? 'left-3' : 'right-3'} flex items-center text-slate-500 hover:text-slate-300`}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              {signupForm.formState.errors.password && (
                <p className="mt-1 text-[11px] text-danger">{t('passwordRequired')}</p>
              )}
              {renderPasswordStrength()}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">{t('confirmPassword')}</label>
              <input
                type="password"
                className="h-9 w-full rounded-xl border border-border bg-surfaceMuted px-3 text-sm text-slate-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary text-start"
                {...signupForm.register('confirmPassword')}
              />
              {signupForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-[11px] text-danger">
                  {t('passwordMismatch')}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!isSignupValid}
              className={`mt-2 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold shadow-card transition focus:outline-none focus:ring-2 focus:ring-primary ${
                isSignupValid
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'cursor-not-allowed bg-surfaceMuted text-slate-500 opacity-60'
              }`}
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                t('signup')
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;


