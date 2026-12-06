import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export function PWAInstallButton({ variant = 'subtle' }: { variant?: 'subtle' | 'footer' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'footer'
            ? 'inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]'
            : 'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[44px]'
        }
      >
        <Download className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
        <span>Installer l’application</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'footer'
              ? 'inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]'
              : 'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[44px]'
          }
        >
          <Smartphone className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
          <span>Installer sur iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl text-slate-900">
              <h3 id="ios-install-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Installer sur iPhone / iPad
              </h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                1. Appuyez sur le bouton <strong>Partager</strong> dans Safari.
                <br />
                2. Faites défiler et sélectionnez <strong>Sur l’écran d’accueil</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#1E3A8A] py-2.5 text-sm font-semibold text-white hover:bg-blue-900 transition-colors min-h-[44px]"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
