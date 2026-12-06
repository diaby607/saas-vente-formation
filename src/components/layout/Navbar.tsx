import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { GraduationCap, Menu, Shield, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { PWAInstallButton } from './PWAInstallButton';
import { EASE_PRO, SPRING_TAB } from '../ui/MotionPrimitives';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);
  const brandClicksRef = useRef(0);
  const lastBrandClickRef = useRef(0);

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const now = Date.now();
    if (now - lastBrandClickRef.current > 2000) {
      brandClicksRef.current = 1;
    } else {
      brandClicksRef.current += 1;
    }
    lastBrandClickRef.current = now;
    if (brandClicksRef.current >= 5) {
      e.preventDefault();
      brandClicksRef.current = 0;
      setMobileOpen(false);
      navigate('/admin');
    }
  };

  // Strictly 2 navigation tabs for users: Accueil & Formations
  const navLinks = [
    { to: '/', label: 'Accueil' },
    { to: '/catalogue', label: 'Formations' },
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith('/catalogue') || location.pathname.startsWith('/formations');
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6">
        {/* Brand wordmark & optional logo */}
        <Link
          to="/"
          onClick={handleBrandClick}
          className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-bold tracking-tight text-[#1E3A8A] min-w-0 truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          {settings.logoUrl && (
            <img
              src={settings.logoUrl}
              alt=""
              className="w-7 h-7 rounded-lg object-contain shrink-0"
            />
          )}
          <span className="truncate">{settings.siteName}</span>
        </Link>

        {/* Strictly 2 tabs for users with animated layoutId indicator */}
        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-8 h-full">
          {navLinks.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.label}
                to={link.to}
                className={`relative h-full inline-flex items-center text-sm font-semibold whitespace-nowrap shrink-0 transition-colors hover:text-[#1E3A8A] ${
                  active ? 'text-[#1E3A8A]' : 'text-slate-600'
                }`}
              >
                <span>{link.label}</span>
                {active && (
                  <motion.span
                    layoutId="navbar-active-bar"
                    transition={SPRING_TAB}
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#F97316]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Single global actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/enseignant"
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              location.pathname.startsWith('/enseignant') ||
              location.pathname.startsWith('/devenir-enseignant')
                ? 'border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
            <span>Devenir enseignant</span>
          </Link>

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                location.pathname.startsWith('/admin')
                  ? 'border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#1E3A8A]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Espace Admin</span>
            </Link>
          )}
          {user?.role === 'formateur' && (
            <Link
              to="/formateur"
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Formateur
            </Link>
          )}
          {user?.role === 'parent' && (
            <Link
              to="/parent"
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Mon espace
            </Link>
          )}

          <Link
            to="/inscrire"
            className="btn-pro hidden sm:inline-flex items-center justify-center rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            S’inscrire
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_PRO }}
            className="md:hidden absolute top-14 left-0 right-0 bg-white border-b border-slate-200 shadow-lg px-4 py-3 flex flex-col gap-1.5 z-40"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center px-3 py-3 rounded-xl text-base font-medium min-h-[44px] ${
                  isActive(link.to)
                    ? 'bg-blue-50 text-[#1E3A8A]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/enseignant"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
            >
              <GraduationCap className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
              <span>Devenir enseignant</span>
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 px-3 py-3 rounded-xl text-base font-medium min-h-[44px] ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-blue-50 text-[#1E3A8A]'
                    : 'text-[#1E3A8A] bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <Shield className="w-4 h-4" aria-hidden="true" />
                <span>Espace Admin</span>
              </Link>
            )}
            {user?.role === 'formateur' && (
              <Link
                to="/formateur"
                onClick={() => setMobileOpen(false)}
                className="flex items-center px-3 py-3 rounded-xl text-base font-medium text-[#1E3A8A] bg-slate-50 min-h-[44px]"
              >
                Espace Formateur
              </Link>
            )}
            {user?.role === 'parent' && (
              <Link
                to="/parent"
                onClick={() => setMobileOpen(false)}
                className="flex items-center px-3 py-3 rounded-xl text-base font-medium text-[#1E3A8A] bg-slate-50 min-h-[44px]"
              >
                Mon espace
              </Link>
            )}
            <Link
              to="/inscrire"
              onClick={() => setMobileOpen(false)}
              className="btn-pro mt-1 flex items-center justify-center rounded-xl bg-[#F97316] px-4 py-3 text-base font-semibold text-white min-h-[44px]"
            >
              S’inscrire
            </Link>
            <div className="pt-1">
              <PWAInstallButton variant="subtle" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
