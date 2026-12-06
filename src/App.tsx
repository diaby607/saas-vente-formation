import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { useAppStore } from './store/useAppStore';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Navbar } from './components/layout/Navbar';
import { WhatsAppFloat } from './components/layout/WhatsAppFloat';
import { OfflineIndicator } from './components/layout/OfflineIndicator';
import { ToastContainer } from './components/ui/ToastContainer';

import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { AuthPage } from './pages/AuthPage';
import { EnrollWizardPage } from './pages/EnrollWizardPage';
import { TeacherApplyPage } from './pages/TeacherApplyPage';
import { ParentDashboardPage } from './pages/ParentDashboardPage';
import { TrainerDashboardPage } from './pages/TrainerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';

function AppRoutes() {
  const init = useAppStore((s) => s.init);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const cleanup = init();
    return () => cleanup();
  }, [init]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/admin');
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />
      <ToastContainer />
      <main
        className={`flex-1 ${
          pathname.startsWith('/admin') || pathname.startsWith('/connexion')
            ? 'pb-3'
            : 'pb-14 sm:pb-10'
        }`}
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogue" element={<CatalogPage />} />
          <Route path="/formations/:id" element={<CourseDetailPage />} />
          <Route path="/connexion" element={<AuthPage />} />
          <Route path="/inscrire" element={<EnrollWizardPage />} />
          <Route path="/enseignant" element={<TeacherApplyPage />} />
          <Route path="/devenir-enseignant" element={<TeacherApplyPage />} />
          <Route path="/parent" element={<ParentDashboardPage />} />
          <Route path="/formateur" element={<TrainerDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/verifier/:numero" element={<VerifyCertificatePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <WhatsAppFloat />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
