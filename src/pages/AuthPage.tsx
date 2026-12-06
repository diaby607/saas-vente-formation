import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Shield, User } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { adminLoginSchema } from '../utils/validation';
import { MotionPage } from '../components/ui/MotionPrimitives';
import type { z } from 'zod';

type AdminLoginForm = z.infer<typeof adminLoginSchema>;

export function AuthPage() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const loginAdminWithCredentials = useAppStore((s) => s.loginAdminWithCredentials);

  const [submitting, setSubmitting] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const form = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
  });

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  const onSubmit = async (data: AdminLoginForm) => {
    setSubmitting(true);
    const ok = await loginAdminWithCredentials(data.username, data.login);
    setSubmitting(false);
    if (ok) {
      navigate('/admin');
    }
  };

  return (
    <MotionPage className="max-w-md mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mb-4">
          <Shield className="w-6 h-6" aria-hidden="true" />
        </div>

        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
          Accès Administrateur
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          Entrez votre nom d’utilisateur et votre login pour accéder au tableau de bord.
        </p>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-sm font-medium text-slate-700 mb-1">
              Nom d’utilisateur
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                {...form.register('username')}
                placeholder="Nom d’utilisateur"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              />
            </div>
            {form.formState.errors.username && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.username.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="admin-login" className="block text-sm font-medium text-slate-700 mb-1">
              Login
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="admin-login"
                type={showLogin ? 'text' : 'password'}
                autoComplete="current-password"
                {...form.register('login')}
                placeholder="•••••"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-11 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowLogin((prev) => !prev)}
                aria-label={showLogin ? 'Masquer le login' : 'Afficher le login'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                {showLogin ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {form.formState.errors.login && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.login.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-pro w-full rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 py-3 text-sm font-semibold text-white min-h-[46px]"
          >
            {submitting ? 'Vérification...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </MotionPage>
  );
}
