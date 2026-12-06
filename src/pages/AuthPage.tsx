import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { GraduationCap, Shield, User } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { loginSchema, registerSchema } from '../utils/validation';
import { EASE_PRO, MotionPage, SPRING_TAB } from '../components/ui/MotionPrimitives';
import type { z } from 'zod';

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const showDemoPanel = import.meta.env.DEV && searchParams.get('demo') === '1';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetting, setResetting] = useState(false);

  const loginWithGoogle = useAppStore((s) => s.loginWithGoogle);
  const loginWithEmail = useAppStore((s) => s.loginWithEmail);
  const registerWithEmail = useAppStore((s) => s.registerWithEmail);
  const resetPassword = useAppStore((s) => s.resetPassword);
  const enterDemoMode = useAppStore((s) => s.enterDemoMode);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'register') setMode('register');
    else if (paramMode === 'login') setMode('login');
  }, [searchParams]);

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const redirectByRole = () => {
    const u = useAppStore.getState().user;
    if (u?.role === 'admin') navigate('/admin');
    else if (u?.role === 'formateur') navigate('/formateur');
    else navigate('/parent');
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    const ok = await loginWithGoogle();
    setSubmitting(false);
    if (ok) redirectByRole();
  };

  const onLoginSubmit = async (data: LoginForm) => {
    setSubmitting(true);
    const ok = await loginWithEmail(data.email, data.password);
    setSubmitting(false);
    if (ok) redirectByRole();
  };

  const onRegisterSubmit = async (data: RegisterForm) => {
    setSubmitting(true);
    const ok = await registerWithEmail(data);
    setSubmitting(false);
    if (ok) redirectByRole();
  };

  const handleResetPassword = async () => {
    setResetting(true);
    const ok = await resetPassword(resetEmail);
    setResetting(false);
    if (ok) {
      setForgotOpen(false);
    }
  };

  return (
    <MotionPage
      className={`${showDemoPanel ? 'max-w-5xl' : 'max-w-xl'} mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6`}
    >
      <div className={showDemoPanel ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start' : ''}>
        {/* Main Auth Card */}
        <div
          className={`${showDemoPanel ? 'lg:col-span-7' : ''} rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm`}
        >
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
            {mode === 'login' ? 'Connexion à votre espace' : 'Créer un compte'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Suivez vos demandes d’inscription, les séances à domicile et vos certificats en temps réel.
          </p>

          {/* Animated Segmented Switch */}
          <div className="mt-3.5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setForgotOpen(false);
              }}
              className={`relative py-2 text-sm font-semibold rounded-lg transition-colors min-h-[40px] ${
                mode === 'login' ? 'text-[#1E3A8A]' : 'text-slate-600'
              }`}
            >
              {mode === 'login' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={SPRING_TAB}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">Se connecter</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setForgotOpen(false);
              }}
              className={`relative py-2 text-sm font-semibold rounded-lg transition-colors min-h-[40px] ${
                mode === 'register' ? 'text-[#1E3A8A]' : 'text-slate-600'
              }`}
            >
              {mode === 'register' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={SPRING_TAB}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">Créer un compte</span>
            </button>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="mt-4 w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors min-h-[44px]"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>Continuer avec Google</span>
          </button>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200" />
            <span>ou par email</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE_PRO }}
                onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1">
                    Adresse email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    {...loginForm.register('email')}
                    placeholder="parent@exemple.fr"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {loginForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-red-600">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(loginForm.getValues('email') || '');
                        setForgotOpen((prev) => !prev);
                      }}
                      className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                  <input
                    id="login-password"
                    type="password"
                    {...loginForm.register('password')}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {loginForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-red-600">
                      {loginForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                {forgotOpen && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2.5">
                    <p className="text-xs font-semibold text-[#1E3A8A]">
                      Réinitialiser votre mot de passe
                    </p>
                    <p className="text-xs text-slate-600">
                      Saisissez votre email pour recevoir un lien de réinitialisation sécurisé.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        aria-label="Email de réinitialisation"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="votre@email.fr"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[40px]"
                      />
                      <button
                        type="button"
                        disabled={resetting}
                        onClick={() => void handleResetPassword()}
                        className="rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white min-h-[40px] whitespace-nowrap"
                      >
                        {resetting ? 'Envoi...' : 'Envoyer le lien'}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-pro w-full rounded-xl bg-[#1E3A8A] hover:bg-blue-900 py-3.5 text-sm font-semibold text-white min-h-[48px]"
                >
                  {submitting ? 'Connexion en cours...' : 'Se connecter'}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="register-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE_PRO }}
                onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1">
                    Nom complet
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    {...registerForm.register('displayName')}
                    placeholder="Ex : Aminata Diallo"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {registerForm.formState.errors.displayName && (
                    <p className="mt-1 text-xs text-red-600">
                      {registerForm.formState.errors.displayName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1">
                    Téléphone / WhatsApp
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    {...registerForm.register('phone')}
                    placeholder="+225 07 00 00 00 00"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {registerForm.formState.errors.phone && (
                    <p className="mt-1 text-xs text-red-600">
                      {registerForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1">
                    Adresse email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    {...registerForm.register('email')}
                    placeholder="parent@exemple.fr"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {registerForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {registerForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1">
                    Mot de passe (min. 6 caractères)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    {...registerForm.register('password')}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {registerForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-red-600">
                      {registerForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-pro w-full rounded-xl bg-[#F97316] hover:bg-orange-600 py-3.5 text-sm font-semibold text-white min-h-[48px]"
                >
                  {submitting ? 'Création en cours...' : 'Créer mon compte'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Interactive Demo Access (Development preview only via ?demo=1) */}
        {showDemoPanel && (
          <aside className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#1E3A8A]">
              Mode Aperçu Local (Développement)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Pour tester localement sans compte. En production, connectez-vous à gauche avec Google ou par email.
            </p>

            <div className="mt-3.5 space-y-2.5">
              <motion.button
                type="button"
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  enterDemoMode('parent');
                  navigate('/parent');
                }}
                className="w-full flex items-center gap-4 rounded-2xl border border-slate-200 hover:border-[#1E3A8A] hover:bg-blue-50/40 p-4 text-left transition-colors min-h-[64px]"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900">Espace Parent</p>
                  <p className="text-xs text-slate-600">
                    Suivi des enfants, séances, notifications & certificat PDF
                  </p>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  enterDemoMode('formateur');
                  navigate('/formateur');
                }}
                className="w-full flex items-center gap-4 rounded-2xl border border-slate-200 hover:border-[#F97316] hover:bg-orange-50/40 p-4 text-left transition-colors min-h-[64px]"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900">Espace Formateur</p>
                  <p className="text-xs text-slate-600">
                    Élèves assignés, validation de séances & clôture certifiante
                  </p>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  enterDemoMode('admin');
                  navigate('/admin');
                }}
                className="w-full flex items-center gap-4 rounded-2xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 p-4 text-left transition-colors min-h-[64px]"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900">Dashboard Admin</p>
                  <p className="text-xs text-slate-600">
                    Revenus, assignation formateurs, gestion formations & export CSV
                  </p>
                </div>
              </motion.button>
            </div>
          </aside>
        )}
      </div>
    </MotionPage>
  );
}
