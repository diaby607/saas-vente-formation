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
    <MotionPage className="max-w-md mx-auto px-4 sm:px-6 py-3 sm:py-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#1E3A8A] leading-tight">
              Accès Administrateur
            </h1>
            <p className="text-xs text-slate-600 leading-snug">
              Entrez votre nom d’utilisateur et votre login pour accéder au tableau de bord.
            </p>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-3 space-y-2.5">
          <div>
            <label htmlFor="admin-username" className="block text-xs font-medium text-slate-700 mb-0.5">
              Nom d’utilisateur
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                {...form.register('username')}
                placeholder="Nom d’utilisateur"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[36px]"
              />
            </div>
            {form.formState.errors.username && (
              <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.username.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="admin-login" className="block text-xs font-medium text-slate-700 mb-0.5">
              Login
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="admin-login"
                type={showLogin ? 'text' : 'password'}
                autoComplete="current-password"
                {...form.register('login')}
                placeholder="•••••"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-10 py-1.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[36px]"
              />
              <button
                type="button"
                onClick={() => setShowLogin((prev) => !prev)}
                aria-label={showLogin ? 'Masquer le login' : 'Afficher le login'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                {showLogin ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {form.formState.errors.login && (
              <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.login.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-pro w-full rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 py-2 text-sm font-semibold text-white min-h-[38px]"
          >
            {submitting ? 'Vérification...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </MotionPage>
  );
}
