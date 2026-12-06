import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  Check,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderTree,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { COURSE_IMAGE_PRESETS } from '../data/seedData';
import {
  buildEnrollmentsCsv,
  buildRegisteredDirectory,
  calculateAgeFromBirthDate,
  computeAdminMetrics,
  deriveShortDescription,
  filterAndSortEnrollments,
  formatCurrency,
  getPaymentMethodLabel,
  inferCourseAgeBounds,
  sortSchoolLevels,
  type RegisteredPersonSummary,
} from '../utils/businessRules';
import { EnrollmentStatusLabel, PaymentStatusLabel } from '../components/ui/StatusLabel';
import { SafeImage } from '../components/ui/SafeImage';
import { ImageDropImporter } from '../components/ui/ImageDropImporter';
import { generateCertificatePdf } from '../utils/pdfCertificate';
import {
  EASE_PRO,
  MotionModal,
  MotionPage,
  SPRING_TAB,
} from '../components/ui/MotionPrimitives';
import type {
  AppUser,
  Category,
  CertificateRecord,
  ChildProfile,
  Course,
  CourseLevel,
  Enrollment,
  EnrollmentStatus,
  PaymentMethod,
  PaymentStatus,
  SchoolLevel,
  SessionStatus,
  TeacherApplication,
  TeacherApplicationStatus,
  Trainer,
  TrainingSession,
  UserRole,
} from '../types/domain';

type AdminTab =
  | 'overview'
  | 'people'
  | 'enrollments'
  | 'teacher_apps'
  | 'courses'
  | 'taxonomy'
  | 'trainers'
  | 'certificates'
  | 'settings';

const CHART_COLORS = ['#1E3A8A', '#F97316', '#059669', '#6366F1', '#DC2626'];

const ROLE_LABELS: Record<UserRole, string> = {
  parent: 'Parent',
  formateur: 'Formateur',
  admin: 'Administrateur',
};

export function AdminDashboardPage() {
  const user = useAppStore((s) => s.user);
  const adminToken = useAppStore((s) => s.adminToken);
  const adminUsername = useAppStore((s) => s.adminUsername);
  const isLiveFirebase = useAppStore((s) => s.isLiveFirebase);
  const isDemoMode = useAppStore((s) => s.isDemoMode);
  const registeredUsers = useAppStore((s) => s.registeredUsers);
  const children = useAppStore((s) => s.children);
  const categories = useAppStore((s) => s.categories);
  const schoolLevels = useAppStore((s) => s.schoolLevels);
  const enrollments = useAppStore((s) => s.enrollments);
  const sessions = useAppStore((s) => s.sessions);
  const teacherApplications = useAppStore((s) => s.teacherApplications);
  const courses = useAppStore((s) => s.courses);
  const trainers = useAppStore((s) => s.trainers);
  const certificates = useAppStore((s) => s.certificates);
  const settings = useAppStore((s) => s.settings);

  const loginAdminWithCredentials = useAppStore((s) => s.loginAdminWithCredentials);
  const adminUpdateCredentials = useAppStore((s) => s.adminUpdateCredentials);
  const adminUpdateEnrollment = useAppStore((s) => s.adminUpdateEnrollment);
  const adminEditEnrollment = useAppStore((s) => s.adminEditEnrollment);
  const adminDeleteEnrollment = useAppStore((s) => s.adminDeleteEnrollment);
  const adminUpdateSession = useAppStore((s) => s.adminUpdateSession);
  const adminDeleteSession = useAppStore((s) => s.adminDeleteSession);
  const adminAcceptTeacherApplication = useAppStore((s) => s.adminAcceptTeacherApplication);
  const adminRejectTeacherApplication = useAppStore((s) => s.adminRejectTeacherApplication);
  const adminUpdateTeacherApplication = useAppStore((s) => s.adminUpdateTeacherApplication);
  const adminDeleteTeacherApplication = useAppStore((s) => s.adminDeleteTeacherApplication);
  const adminGenerateCertificate = useAppStore((s) => s.adminGenerateCertificate);
  const adminUpdateCertificate = useAppStore((s) => s.adminUpdateCertificate);
  const adminDeleteCertificate = useAppStore((s) => s.adminDeleteCertificate);
  const adminSaveCourse = useAppStore((s) => s.adminSaveCourse);
  const adminDeleteCourse = useAppStore((s) => s.adminDeleteCourse);
  const adminSaveCategory = useAppStore((s) => s.adminSaveCategory);
  const adminDeleteCategory = useAppStore((s) => s.adminDeleteCategory);
  const adminSaveSchoolLevel = useAppStore((s) => s.adminSaveSchoolLevel);
  const adminDeleteSchoolLevel = useAppStore((s) => s.adminDeleteSchoolLevel);
  const adminUpdateUserRole = useAppStore((s) => s.adminUpdateUserRole);
  const adminUpdateUser = useAppStore((s) => s.adminUpdateUser);
  const adminDeleteUser = useAppStore((s) => s.adminDeleteUser);
  const adminUpdateChild = useAppStore((s) => s.adminUpdateChild);
  const adminDeleteChild = useAppStore((s) => s.adminDeleteChild);
  const adminSaveTrainer = useAppStore((s) => s.adminSaveTrainer);
  const adminToggleTrainerActive = useAppStore((s) => s.adminToggleTrainerActive);
  const adminDeleteTrainer = useAppStore((s) => s.adminDeleteTrainer);
  const adminSaveSettings = useAppStore((s) => s.adminSaveSettings);
  const adminSeedFirebaseCatalog = useAppStore((s) => s.adminSeedFirebaseCatalog);
  const createEnrollmentFlow = useAppStore((s) => s.createEnrollmentFlow);
  const addToast = useAppStore((s) => s.addToast);
  const logout = useAppStore((s) => s.logout);

  const [tab, setTab] = useState<AdminTab>('overview');

  // Inline admin login gate state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [showGateCode, setShowGateCode] = useState(false);
  const [gateBusy, setGateBusy] = useState(false);

  // Enrollments filters & quick direct enrollment
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EnrollmentStatus | 'tous'>('tous');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'child_asc'>('date_desc');
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null);
  const [editingSession, setEditingSession] = useState<TrainingSession | null>(null);
  const [quickEnrollDraft, setQuickEnrollDraft] = useState<{
    firstName: string;
    lastName: string;
    phone: string;
    schoolLevel: string;
    courseId: string;
    address: string;
    preferredSchedule: string;
    contactEmail: string;
  } | null>(null);
  const [quickEnrollSaving, setQuickEnrollSaving] = useState(false);

  // Registered people filters & edit modals
  const [peopleSearch, setPeopleSearch] = useState('');
  const [peopleRoleFilter, setPeopleRoleFilter] = useState<UserRole | 'tous'>('tous');
  const [selectedPerson, setSelectedPerson] = useState<RegisteredPersonSummary | null>(null);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);

  // Teacher application filters & edit modal
  const [teacherAppFilter, setTeacherAppFilter] = useState<TeacherApplicationStatus | 'tous'>('tous');
  const [editingTeacherApp, setEditingTeacherApp] = useState<TeacherApplication | null>(null);

  // Course modal state
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null);
  const [objectivesText, setObjectivesText] = useState('');
  const [programText, setProgramText] = useState('');

  // Category & School level modal + quick inline add states
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [editingLevel, setEditingLevel] = useState<Partial<SchoolLevel> | null>(null);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [quickLevelName, setQuickLevelName] = useState('');

  // Trainer & Certificate edit modals
  const [newTrainer, setNewTrainer] = useState<Partial<Trainer> | null>(null);
  const [editingCertificate, setEditingCertificate] = useState<CertificateRecord | null>(null);

  // Reusable delete confirmation state
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Settings draft synced with store
  const [settingsDraft, setSettingsDraft] = useState(settings);
  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Admin credentials draft inside Settings tab
  const [credUsername, setCredUsername] = useState(adminUsername || user?.displayName || '');
  const [credNewLogin, setCredNewLogin] = useState('');
  const [credConfirmLogin, setCredConfirmLogin] = useState('');
  const [showCredLogin, setShowCredLogin] = useState(false);
  const [credSaving, setCredSaving] = useState(false);

  useEffect(() => {
    setCredUsername(adminUsername || user?.displayName || '');
  }, [adminUsername, user?.displayName]);

  const metrics = useMemo(() => computeAdminMetrics(enrollments), [enrollments]);
  const filteredEnrollments = useMemo(
    () => filterAndSortEnrollments(enrollments, { search, status: statusFilter, sortBy }),
    [enrollments, search, statusFilter, sortBy]
  );

  const allRegistered = useMemo(
    () => buildRegisteredDirectory(registeredUsers, children, enrollments),
    [registeredUsers, children, enrollments]
  );

  const filteredPeople = useMemo(
    () =>
      buildRegisteredDirectory(registeredUsers, children, enrollments, {
        search: peopleSearch,
        role: peopleRoleFilter,
      }),
    [registeredUsers, children, enrollments, peopleSearch, peopleRoleFilter]
  );

  // Keep selectedPerson & selectedEnrollment fresh after edits/deletes
  const currentSelectedPerson = useMemo(() => {
    if (!selectedPerson) return null;
    return allRegistered.find((p) => p.user.uid === selectedPerson.user.uid) || null;
  }, [selectedPerson, allRegistered]);

  const currentSelectedEnrollment = useMemo(() => {
    if (!selectedEnrollment) return null;
    return enrollments.find((e) => e.id === selectedEnrollment.id) || null;
  }, [selectedEnrollment, enrollments]);

  const sortedLevels = useMemo(() => sortSchoolLevels(schoolLevels, false), [schoolLevels]);

  const pendingTeacherApps = useMemo(
    () => teacherApplications.filter((a) => a.status === 'en_attente').length,
    [teacherApplications]
  );

  const filteredTeacherApps = useMemo(() => {
    if (teacherAppFilter === 'tous') return teacherApplications;
    return teacherApplications.filter((a) => a.status === teacherAppFilter);
  }, [teacherApplications, teacherAppFilter]);

  if (!user || user.role !== 'admin') {
    return (
      <MotionPage className="max-w-md mx-auto px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mb-4">
            <Shield className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
            Dashboard Administrateur
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Entrez votre nom d’utilisateur et votre login pour gérer la plateforme.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setGateBusy(true);
              await loginAdminWithCredentials(loginUsername, loginCode);
              setGateBusy(false);
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="gate-user" className="block text-sm font-medium text-slate-700 mb-1">
                Nom d’utilisateur
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="gate-user"
                  required
                  type="text"
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Nom d’utilisateur"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="gate-code" className="block text-sm font-medium text-slate-700 mb-1">
                Login
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="gate-code"
                  required
                  type={showGateCode ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value)}
                  placeholder="•••••"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-11 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowGateCode((prev) => !prev)}
                  aria-label={showGateCode ? 'Masquer le login' : 'Afficher le login'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  {showGateCode ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={gateBusy}
              className="btn-pro w-full rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 py-3 text-sm font-semibold text-white min-h-[46px]"
            >
              {gateBusy ? 'Vérification...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </MotionPage>
    );
  }

  const openCourseModal = (course?: Course) => {
    const defaultCat = categories.find((c) => c.active)?.name || 'Pédagogique';
    const isPro = defaultCat.toLowerCase().includes('professionnel');
    const target: Partial<Course> = course
      ? { ...course }
      : {
          id: `course_${Date.now()}`,
          title: '',
          category: defaultCat,
          ageRange: isPro ? 'Tout public (Pro)' : '5ème - Terminale',
          minAge: isPro ? 15 : 10,
          maxAge: 20,
          level: 'Débutant',
          durationHours: 12,
          sessionsCount: 8,
          price: 55000,
          imageUrl: COURSE_IMAGE_PRESETS[0].url,
          shortDescription: '',
          description: '',
          objectives: ['Maîtriser les bases pratiques à domicile', 'Réaliser un projet complet'],
          program: [
            'Séances 1-2 : Découverte et bases essentielles',
            'Séances 3-5 : Pratique guidée et exercices',
            'Séances 6-8 : Projet final et certification',
          ],
          active: true,
          createdAt: new Date().toISOString(),
        };
    setEditingCourse(target);
    setObjectivesText((target.objectives ?? []).join('\n'));
    setProgramText((target.program ?? []).join('\n'));
  };

  const openQuickEnrollModal = () => {
    const firstLevel = sortedLevels.find((l) => l.active)?.name || '5ème';
    const firstCourse = courses.find((c) => c.active)?.id || courses[0]?.id || '';
    setQuickEnrollDraft({
      firstName: '',
      lastName: '',
      phone: '',
      schoolLevel: firstLevel,
      courseId: firstCourse,
      address: '',
      preferredSchedule: 'Mercredi 15h00 & Samedi 10h00',
      contactEmail: '',
    });
  };

  const openNewTrainerModal = () => {
    setNewTrainer({
      id: `trainer_${Date.now()}`,
      fullName: '',
      email: '',
      phone: '',
      specialty: '',
      cityZone: '',
      active: true,
      createdAt: new Date().toISOString(),
    });
  };

  const handleExportCsv = () => {
    const csv = buildEnrollmentsCsv(filteredEnrollments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inscriptions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
    { id: 'people', label: 'Personnes inscrites', icon: UserCheck },
    { id: 'enrollments', label: 'Inscriptions', icon: FileSpreadsheet },
    {
      id: 'teacher_apps',
      label: pendingTeacherApps > 0 ? `Demandes enseignants (${pendingTeacherApps})` : 'Demandes enseignants',
      icon: GraduationCap,
    },
    { id: 'courses', label: 'Formations & Prix', icon: BookOpen },
    { id: 'taxonomy', label: 'Catégories & Classes', icon: FolderTree },
    { id: 'trainers', label: 'Formateurs', icon: Users },
    { id: 'certificates', label: 'Certificats', icon: Award },
    { id: 'settings', label: 'Infos Plateforme', icon: Settings },
  ];

  return (
    <MotionPage className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      {/* Top Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 pb-3 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#F97316]">
            Administration complète · {settings.siteName}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A] mt-0.5">
            Pilotage & Configuration Globale
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDemoMode && (
            <span className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 min-h-[38px] inline-flex items-center">
              Aperçu local
            </span>
          )}
          {isLiveFirebase && (
            <button
              type="button"
              onClick={() => void adminSeedFirebaseCatalog()}
              className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] min-h-[38px]"
            >
              Synchroniser catalogue par défaut
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 min-h-[38px]"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs with Sliding Spring Highlight */}
      <nav aria-label="Sections administration" className="mt-3 flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[42px] ${
                active
                  ? 'text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-active-tab"
                  transition={SPRING_TAB}
                  className="absolute inset-0 rounded-xl bg-[#1E3A8A] shadow-sm"
                />
              )}
              <Icon className="relative z-10 w-4 h-4" aria-hidden="true" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_PRO }}
      >

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-3 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-500">Personnes inscrites</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#1E3A8A] tabular-nums">
                {allRegistered.length}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {children.length} enfant(s) · {metrics.totalEnrollments} inscription(s)
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-500">Inscriptions du jour</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#F97316] tabular-nums">
                {metrics.todayEnrollments}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {metrics.pendingCount} en attente de validation
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-500">Revenus confirmés</p>
              <p className="mt-0.5 font-display text-xl font-bold text-emerald-700 tabular-nums">
                {formatCurrency(metrics.confirmedRevenue, settings.currency)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {metrics.completedCount} formation(s) certifiée(s)
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-500">Offre pédagogique</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {courses.length}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {categories.filter((c) => c.active).length} catégories ·{' '}
                {schoolLevels.filter((l) => l.active).length} classes
              </p>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#1E3A8A]">
                Actions rapides
              </h2>
              <p className="text-xs text-slate-500">
                Ajoutez directement une formation, une inscription reçue par téléphone ou un formateur.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCourseModal()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Ajouter une formation</span>
              </button>
              <button
                type="button"
                onClick={openQuickEnrollModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Ajouter une inscription</span>
              </button>
              <button
                type="button"
                onClick={openNewTrainerModal}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 min-h-[40px]"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Ajouter un formateur</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('taxonomy')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 min-h-[40px]"
              >
                <FolderTree className="w-4 h-4" aria-hidden="true" />
                <span>Catégories & Classes</span>
              </button>
            </div>
          </div>

          {pendingTeacherApps > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium text-amber-950">
                  <strong className="tabular-nums">{pendingTeacherApps}</strong> demande(s) d’enseignant en attente de prise de contact et validation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('teacher_apps')}
                className="rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap self-start sm:self-auto min-h-[38px]"
              >
                Voir les demandes
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <h2 className="font-display text-base font-bold text-slate-900 mb-2.5">
                Formations les plus demandées
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.topCourses} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 18)}…` : v)}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar
                      dataKey="inscriptions"
                      name="Inscriptions"
                      fill="#1E3A8A"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <h2 className="font-display text-base font-bold text-slate-900 mb-2.5">
                Répartition par statut
              </h2>
              <div className="h-64 w-full">
                {(() => {
                  const activeStatusData = metrics.statusBreakdown.filter((s) => s.value > 0);
                  return (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={activeStatusData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          isAnimationActive={false}
                        >
                          {activeStatusData.map((entry, idx) => (
                            <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL REGISTERED PEOPLE (PARENTS, CHILDREN, TRAINERS, ACCOUNTS) */}
      {tab === 'people' && (
        <div className="mt-3 space-y-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Total comptes</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#1E3A8A] tabular-nums">
                {allRegistered.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Parents inscrits</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#F97316] tabular-nums">
                {allRegistered.filter((p) => p.user.role === 'parent').length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Enfants enregistrés</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {children.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Formateurs & Admins</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {allRegistered.filter((p) => p.user.role !== 'parent').length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                aria-label="Rechercher une personne inscrite"
                value={peopleSearch}
                onChange={(e) => setPeopleSearch(e.target.value)}
                placeholder="Rechercher nom, email, téléphone, quartier, enfant ou classe..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              />
            </div>
            <select
              aria-label="Filtrer par rôle"
              value={peopleRoleFilter}
              onChange={(e) => setPeopleRoleFilter(e.target.value as UserRole | 'tous')}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white min-h-[44px]"
            >
              <option value="tous">Tous les rôles ({allRegistered.length})</option>
              <option value="parent">Parents</option>
              <option value="formateur">Formateurs</option>
              <option value="admin">Administrateurs</option>
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Personne inscrite</th>
                  <th className="py-3.5 px-4">Coordonnées & Adresse</th>
                  <th className="py-3.5 px-4">Rôle</th>
                  <th className="py-3.5 px-4">Enfants & Classes</th>
                  <th className="py-3.5 px-4 text-right">Inscriptions / Total</th>
                  <th className="py-3.5 px-4 text-right">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPeople.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Aucune personne ne correspond à votre recherche.
                    </td>
                  </tr>
                ) : (
                  filteredPeople.map((entry) => (
                    <tr key={entry.user.uid} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{entry.user.displayName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Inscrit le {entry.user.createdAt.slice(0, 10)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 space-y-0.5">
                        <p className="font-medium">{entry.user.email}</p>
                        <p className="text-slate-500">
                          {entry.user.phone || entry.enrollments[0]?.phone || 'Téléphone non renseigné'}
                        </p>
                        <p className="text-slate-500 max-w-[230px] truncate">
                          {entry.user.address || entry.enrollments[0]?.address || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Rôle de ${entry.user.displayName}`}
                          value={entry.user.role}
                          onChange={(e) =>
                            void adminUpdateUserRole(entry.user.uid, e.target.value as UserRole)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="parent">Parent</option>
                          <option value="formateur">Formateur</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        {entry.children.length === 0 ? (
                          <span className="text-xs text-slate-400">Aucun enfant</span>
                        ) : (
                          <div className="space-y-1">
                            {entry.children.map((ch) => {
                              const age = calculateAgeFromBirthDate(ch.birthDate);
                              return (
                                <p key={ch.id} className="text-xs text-slate-800">
                                  <span className="font-semibold">
                                    {ch.firstName} {ch.lastName}
                                  </span>{' '}
                                  · {ch.schoolLevel}
                                  {age !== null ? ` (${age} ans)` : ''}
                                </p>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums">
                        <p className="font-semibold text-[#1E3A8A]">
                          {formatCurrency(entry.totalSpent, settings.currency)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {entry.enrollments.length} dossier(s)
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedPerson(entry)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Profil</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Modifier ${entry.user.displayName}`}
                            onClick={() => setEditingUser({ ...entry.user })}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Supprimer ${entry.user.displayName}`}
                            onClick={() =>
                              setConfirmDelete({
                                title: 'Supprimer cet utilisateur ?',
                                description: `Voulez-vous supprimer définitivement "${entry.user.displayName}" (${entry.user.email}) ?`,
                                onConfirm: async () => {
                                  await adminDeleteUser(entry.user.uid);
                                },
                              })
                            }
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ENROLLMENTS */}
      {tab === 'enrollments' && (
        <div className="mt-3 space-y-3.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="flex flex-1 flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Rechercher un parent, enfant, quartier ou formation"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher parent, enfant, formation, quartier..."
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                />
              </div>
              <select
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as EnrollmentStatus | 'tous')}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white min-h-[44px]"
              >
                <option value="tous">Tous les statuts</option>
                <option value="en_attente">En attente</option>
                <option value="confirmee">Confirmée</option>
                <option value="en_cours">En cours</option>
                <option value="terminee">Terminée</option>
                <option value="refusee">Refusée</option>
              </select>
              <select
                aria-label="Trier les inscriptions"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'date_desc' | 'date_asc' | 'amount_desc' | 'child_asc'
                  )
                }
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white min-h-[44px]"
              >
                <option value="date_desc">Plus récentes</option>
                <option value="date_asc">Plus anciennes</option>
                <option value="amount_desc">Montant décroissant</option>
                <option value="child_asc">Nom enfant (A-Z)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openQuickEnrollModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap min-h-[44px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Nouvelle inscription</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap min-h-[44px]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Exporter CSV / Excel</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Enfant & Parent</th>
                  <th className="py-3.5 px-4">Formation</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4">Formateur assigné</th>
                  <th className="py-3.5 px-4">Paiement</th>
                  <th className="py-3.5 px-4 text-right">Montant</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEnrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{enr.childName}</p>
                      <p className="text-xs text-slate-500">
                        {enr.parentName} · {enr.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800 max-w-[220px] truncate">
                        {enr.courseTitle}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {enr.completedSessions}/{enr.totalSessions} séances ({enr.progressPercent}%)
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Changer le statut pour ${enr.childName}`}
                        value={enr.status}
                        onChange={(e) =>
                          void adminUpdateEnrollment(enr.id, {
                            status: e.target.value as EnrollmentStatus,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="en_attente">En attente</option>
                        <option value="confirmee">Confirmée</option>
                        <option value="en_cours">En cours</option>
                        <option value="terminee">Terminée</option>
                        <option value="refusee">Refusée</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Assigner un formateur à ${enr.childName}`}
                        value={enr.trainerId || ''}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          void adminUpdateEnrollment(enr.id, { trainerId: e.target.value });
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium max-w-[180px]"
                      >
                        <option value="">Non assigné</option>
                        {trainers
                          .filter((t) => t.active)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.fullName}
                            </option>
                          ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Statut de paiement pour ${enr.childName}`}
                        value={enr.paymentStatus}
                        onChange={(e) =>
                          void adminUpdateEnrollment(enr.id, {
                            paymentStatus: e.target.value as PaymentStatus,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="en_attente">En attente</option>
                        <option value="paye">Payé</option>
                        <option value="echoue">Échoué</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#1E3A8A] tabular-nums whitespace-nowrap">
                      {formatCurrency(enr.amount, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedEnrollment(enr)}
                          aria-label={`Voir la fiche de ${enr.childName}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Fiche</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Modifier l’inscription de ${enr.childName}`}
                          onClick={() => setEditingEnrollment({ ...enr })}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer l’inscription de ${enr.childName}`}
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Supprimer cette inscription ?',
                              description: `L’inscription de "${enr.childName}" (${enr.courseTitle}) et ses séances associées seront supprimées.`,
                              onConfirm: async () => {
                                await adminDeleteEnrollment(enr.id);
                              },
                            })
                          }
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3B: TEACHER APPLICATIONS (SELF-REGISTERED ON SITE) */}
      {tab === 'teacher_apps' && (
        <div className="mt-3 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Candidatures d’enseignants ({teacherApplications.length})
              </h2>
              <p className="text-xs text-slate-500">
                Contactez chaque candidat par téléphone ou WhatsApp puis acceptez ou refusez sa demande.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'tous', label: `Toutes (${teacherApplications.length})` },
                  {
                    id: 'en_attente',
                    label: `En attente (${teacherApplications.filter((a) => a.status === 'en_attente').length})`,
                  },
                  {
                    id: 'acceptee',
                    label: `Acceptées (${teacherApplications.filter((a) => a.status === 'acceptee').length})`,
                  },
                  {
                    id: 'refusee',
                    label: `Refusées (${teacherApplications.filter((a) => a.status === 'refusee').length})`,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTeacherAppFilter(opt.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[38px] ${
                    teacherAppFilter === opt.id
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTeacherApps.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Aucune candidature d’enseignant dans cette catégorie.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTeacherApps.map((app) => {
                const cleanWa = app.phone.replace(/[^0-9]/g, '');
                const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
                  `Bonjour ${app.fullName}, suite à votre candidature d'enseignant sur ${settings.siteName} (${app.specialty}), nous souhaitons échanger avec vous.`
                )}`;
                const statusLabel =
                  app.status === 'acceptee'
                    ? 'Acceptée'
                    : app.status === 'refusee'
                      ? 'Refusée'
                      : 'En attente';
                const statusColor =
                  app.status === 'acceptee'
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    : app.status === 'refusee'
                      ? 'text-red-800 bg-red-50 border-red-200'
                      : 'text-amber-800 bg-amber-50 border-amber-200';

                return (
                  <article
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {app.fullName}
                          </h3>
                          <p className="text-xs font-semibold text-[#F97316] mt-0.5">
                            {app.specialty}
                          </p>
                        </div>
                        <span
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 ${statusColor}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <dl className="text-xs text-slate-600 space-y-1.5 border-t border-slate-100 pt-3">
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-400">Parcours</dt>
                          <dd className="font-medium text-slate-800 text-right">{app.teachingTracks}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-400">Zone</dt>
                          <dd className="font-medium text-slate-800 text-right">{app.cityZone}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-400">Disponibilités</dt>
                          <dd className="font-medium text-slate-800 text-right">{app.availability}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-400">Téléphone</dt>
                          <dd className="font-semibold text-[#1E3A8A] text-right">{app.phone}</dd>
                        </div>
                        {app.email && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-400">Email</dt>
                            <dd className="text-slate-700 text-right">{app.email}</dd>
                          </div>
                        )}
                      </dl>

                      <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 leading-relaxed">
                        {app.experience}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition-colors min-h-[38px]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={`tel:${app.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors min-h-[38px]"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Appeler</span>
                      </a>

                      <div className="ml-auto flex flex-wrap items-center gap-1.5">
                        {app.status !== 'acceptee' && (
                          <button
                            type="button"
                            onClick={() => void adminAcceptTeacherApplication(app.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-3 py-2 text-xs font-semibold text-white transition-colors min-h-[38px]"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Accepter</span>
                          </button>
                        )}
                        {app.status === 'en_attente' && (
                          <button
                            type="button"
                            onClick={() => void adminRejectTeacherApplication(app.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 hover:bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors min-h-[38px]"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Refuser</span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Modifier candidature de ${app.fullName}`}
                          onClick={() => setEditingTeacherApp({ ...app })}
                          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 min-h-[38px]"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer candidature de ${app.fullName}`}
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Supprimer cette candidature ?',
                              description: `La candidature de "${app.fullName}" sera définitivement supprimée.`,
                              onConfirm: async () => {
                                await adminDeleteTeacherApplication(app.id);
                              },
                            })
                          }
                          className="rounded-xl border border-red-200 p-2 text-red-700 hover:bg-red-50 min-h-[38px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COURSES CRUD (WITH CATEGORIES, FULL PRICING, OBJECTIVES, PROGRAM & IMAGES) */}
      {tab === 'courses' && (
        <div className="mt-3 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Catalogue des formations & Tarifs ({courses.length})
              </h2>
              <p className="text-xs text-slate-500">
                Créez ou modifiez chaque formation : catégorie, prix, âges, image, objectifs et programme détaillé.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCourseModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white min-h-[44px] self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nouvelle formation</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((course) => (
              <div
                key={course.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <SafeImage
                      src={course.imageUrl}
                      alt={course.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={course.title}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F97316]">
                      {course.category} · {course.ageRange} · {course.level} ·{' '}
                      {course.active ? 'Visible' : 'Masquée'}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 mt-0.5 truncate">
                      {course.title}
                    </h3>
                    <p className="text-sm font-semibold text-[#1E3A8A] mt-1 tabular-nums">
                      {formatCurrency(course.price, settings.currency)} · {course.durationHours}h (
                      {course.sessionsCount} séances)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={course.active ? `Masquer ${course.title}` : `Publier ${course.title}`}
                    title={course.active ? 'Masquer du catalogue' : 'Rendre visible'}
                    onClick={() => void adminSaveCourse({ ...course, active: !course.active })}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    {course.active ? (
                      <Eye className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openCourseModal(course)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    aria-label={`Supprimer ${course.title}`}
                    onClick={() =>
                      setConfirmDelete({
                        title: 'Supprimer cette formation ?',
                        description: `Voulez-vous supprimer définitivement la formation "${course.title}" du catalogue ?`,
                        onConfirm: async () => {
                          await adminDeleteCourse(course.id);
                        },
                      })
                    }
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CATEGORIES & SCHOOL LEVELS (CLASSES) */}
      {tab === 'taxonomy' && (
        <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {/* Categories Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FolderTree className="w-5 h-5 text-[#F97316]" aria-hidden="true" />
                  <span>Catégories de formation ({categories.length})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Utilisées dans le filtre catalogue et le formulaire de création de formation.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingCategory({
                    id: `cat_${Date.now()}`,
                    name: '',
                    description: '',
                    active: true,
                    createdAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px] shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Créer catégorie</span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = quickCategoryName.trim();
                if (name.length < 2) return;
                const ok = await adminSaveCategory({
                  id: `cat_${Date.now()}`,
                  name,
                  description: '',
                  active: true,
                  createdAt: new Date().toISOString(),
                });
                if (ok) setQuickCategoryName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                aria-label="Ajout rapide d’une catégorie"
                placeholder="Ajout rapide (ex : Langues, Musique...)"
                minLength={2}
                maxLength={60}
                value={quickCategoryName}
                onChange={(e) => setQuickCategoryName(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm min-h-[40px]"
              />
              <button
                type="submit"
                disabled={quickCategoryName.trim().length < 2}
                className="rounded-xl bg-[#F97316] hover:bg-orange-600 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px] shrink-0"
              >
                Ajouter
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {categories.map((cat) => {
                const count = courses.filter((c) => c.category === cat.name).length;
                return (
                  <div key={cat.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 text-sm">{cat.name}</p>
                        <span className="text-xs text-slate-500 tabular-nums">
                          · {count} formation(s) · {cat.active ? 'Active' : 'Masquée'}
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Modifier catégorie ${cat.name}`}
                        onClick={() => setEditingCategory(cat)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer catégorie ${cat.name}`}
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Supprimer cette catégorie ?',
                            description: `La catégorie "${cat.name}" sera supprimée.`,
                            onConfirm: async () => {
                              await adminDeleteCategory(cat.id);
                            },
                          })
                        }
                        className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* School Levels / Classes Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#1E3A8A]" aria-hidden="true" />
                  <span>Classes & Niveaux scolaires ({sortedLevels.length})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Proposés aux parents lors de l’inscription de leur enfant (Étape 1).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingLevel({
                    id: `lvl_${Date.now()}`,
                    name: '',
                    order: sortedLevels.length + 1,
                    active: true,
                    createdAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px] shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Créer classe</span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = quickLevelName.trim();
                if (!name) return;
                const ok = await adminSaveSchoolLevel({
                  id: `lvl_${Date.now()}`,
                  name,
                  order: Math.min(100, sortedLevels.length + 1),
                  active: true,
                  createdAt: new Date().toISOString(),
                });
                if (ok) setQuickLevelName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                aria-label="Ajout rapide d’une classe"
                placeholder="Ajout rapide (ex : 4ème, 3ème, Licence...)"
                minLength={1}
                maxLength={60}
                value={quickLevelName}
                onChange={(e) => setQuickLevelName(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm min-h-[40px]"
              />
              <button
                type="submit"
                disabled={!quickLevelName.trim()}
                className="rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px] shrink-0"
              >
                Ajouter
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {sortedLevels.map((lvl) => (
                <div key={lvl.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {lvl.name}{' '}
                      <span className="text-xs font-normal text-slate-500 tabular-nums">
                        · Ordre {lvl.order} · {lvl.active ? 'Active' : 'Masquée'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Modifier classe ${lvl.name}`}
                      onClick={() => setEditingLevel(lvl)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Supprimer classe ${lvl.name}`}
                      onClick={() =>
                        setConfirmDelete({
                          title: 'Supprimer cette classe ?',
                          description: `La classe "${lvl.name}" sera supprimée.`,
                          onConfirm: async () => {
                            await adminDeleteSchoolLevel(lvl.id);
                          },
                        })
                      }
                      className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: TRAINERS */}
      {tab === 'trainers' && (
        <div className="mt-3 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Équipe de formateurs ({trainers.length})
            </h2>
            <button
              type="button"
              onClick={openNewTrainerModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white min-h-[44px]"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Ajouter un formateur</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trainers.map((t) => {
              const assigned = enrollments.filter(
                (e) => e.trainerId === t.id || e.trainerName === t.fullName
              );
              return (
                <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {t.fullName}
                      </h3>
                      <p className="text-xs text-[#F97316] font-medium">{t.specialty}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Modifier formateur ${t.fullName}`}
                        onClick={() => setNewTrainer({ ...t })}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminToggleTrainerActive(t.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          t.active
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {t.active ? 'Actif' : 'Inactif'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer formateur ${t.fullName}`}
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Supprimer ce formateur ?',
                            description: `Voulez-vous supprimer définitivement le formateur "${t.fullName}" ?`,
                            onConfirm: async () => {
                              await adminDeleteTrainer(t.id);
                            },
                          })
                        }
                        className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>Secteur : {t.cityZone}</p>
                    <p>Tél : {t.phone}</p>
                    <p>Email : {t.email}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-800 tabular-nums">
                      Planning : {assigned.length} élève(s) suivi(s)
                    </p>
                    {assigned.slice(0, 2).map((a) => (
                      <p key={a.id} className="text-xs text-slate-500 mt-1 truncate">
                        • {a.childName} ({a.preferredSchedule})
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 7: CERTIFICATES */}
      {tab === 'certificates' && (
        <div className="mt-3 space-y-3.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
              Certificats émis ({certificates.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {certificates.map((cert) => (
                <div
                  key={cert.certificateNumber}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[#1E3A8A]">
                      {cert.certificateNumber}
                    </p>
                    <p className="font-semibold text-slate-900 text-sm">
                      {cert.childName} — {cert.courseTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      Délivré le {cert.issuedAtLabel} · Formateur : {cert.trainerName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void generateCertificatePdf(cert, settings.siteName, settings.directorName)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </button>
                    <Link
                      to={`/verifier/${cert.certificateNumber}`}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Page publique
                    </Link>
                    <button
                      type="button"
                      aria-label={`Modifier certificat ${cert.certificateNumber}`}
                      onClick={() => setEditingCertificate({ ...cert })}
                      className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Supprimer certificat ${cert.certificateNumber}`}
                      onClick={() =>
                        setConfirmDelete({
                          title: 'Supprimer ce certificat ?',
                          description: `Le certificat "${cert.certificateNumber}" (${cert.childName}) sera définitivement supprimé.`,
                          onConfirm: async () => {
                            await adminDeleteCertificate(cert.certificateNumber);
                          },
                        })
                      }
                      className="rounded-xl border border-red-200 p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
            <h3 className="font-display text-base font-bold text-slate-900 mb-2">
              Générer un certificat pour une inscription en cours
            </h3>
            <div className="space-y-2">
              {enrollments
                .filter((e) => e.status !== 'terminee' && e.status !== 'refusee')
                .map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 p-3 text-sm"
                  >
                    <span>
                      <strong>{e.childName}</strong> — {e.courseTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => void adminGenerateCertificate(e.id)}
                      className="rounded-lg bg-[#1E3A8A] hover:bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                    >
                      Certifier maintenant
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: COMPLETE PLATFORM SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void adminSaveSettings(settingsDraft);
          }}
          className="mt-3 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-[#1E3A8A]">
              Informations complètes de la plateforme
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Du nom et logo jusqu’aux coordonnées, zones couvertes, signature des certificats et tarifs.
            </p>
          </div>

          {/* Section 1: Identity & Brand */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 w-full">
              1. Identité, Logo & Page d’accueil
            </legend>
            <div className="space-y-4">
              <div>
                <label htmlFor="set-name" className="block text-xs font-medium text-slate-600 mb-1">
                  Nom de la plateforme
                </label>
                <input
                  id="set-name"
                  required
                  minLength={2}
                  maxLength={80}
                  type="text"
                  value={settingsDraft.siteName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <ImageDropImporter
                label="Logo de la plateforme (importé depuis votre appareil)"
                value={settingsDraft.logoUrl || '/icon.svg'}
                onChange={(nextLogo) => setSettingsDraft({ ...settingsDraft, logoUrl: nextLogo })}
                fallbackTitle={settingsDraft.siteName}
                defaultResetUrl="/icon.svg"
                defaultResetLabel="Logo par défaut"
                maxWidth={400}
                maxHeight={400}
                maxChars={120_000}
                preserveAlpha
                compact
                helperText="Importez votre logo (PNG, SVG ou JPG) depuis votre téléphone ou ordinateur."
              />
            </div>

            <div>
              <label htmlFor="set-slogan" className="block text-xs font-medium text-slate-600 mb-1">
                Slogan de la plateforme (utilisé sur les certificats et métadonnées)
              </label>
              <input
                id="set-slogan"
                required
                minLength={5}
                maxLength={200}
                type="text"
                value={settingsDraft.slogan}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, slogan: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </fieldset>

          {/* Section 2: Contacts & Territory */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 w-full">
              2. Contacts, Siège & Zones desservies
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-phone" className="block text-xs font-medium text-slate-600 mb-1">
                  Téléphone support
                </label>
                <input
                  id="set-phone"
                  required
                  minLength={6}
                  maxLength={30}
                  type="text"
                  value={settingsDraft.contactPhone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, contactPhone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="set-wa" className="block text-xs font-medium text-slate-600 mb-1">
                  Numéro WhatsApp (sans +)
                </label>
                <input
                  id="set-wa"
                  required
                  minLength={6}
                  maxLength={30}
                  type="text"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="set-email" className="block text-xs font-medium text-slate-600 mb-1">
                  Email officiel
                </label>
                <input
                  id="set-email"
                  required
                  minLength={3}
                  maxLength={200}
                  type="email"
                  value={settingsDraft.contactEmail}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-address" className="block text-xs font-medium text-slate-600 mb-1">
                  Adresse du siège / bureau
                </label>
                <input
                  id="set-address"
                  type="text"
                  maxLength={250}
                  value={settingsDraft.officeAddress || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, officeAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="set-hours" className="block text-xs font-medium text-slate-600 mb-1">
                  Horaires d’ouverture & support
                </label>
                <input
                  id="set-hours"
                  type="text"
                  maxLength={160}
                  value={settingsDraft.openingHours || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, openingHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-cities" className="block text-xs font-medium text-slate-600 mb-1">
                Villes et quartiers couverts à domicile
              </label>
              <input
                id="set-cities"
                type="text"
                maxLength={250}
                value={settingsDraft.serviceCities || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, serviceCities: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </fieldset>

          {/* Section 3: Pricing, Certificates & Legal */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 w-full">
              3. Tarification, Certificats & Mentions légales
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-currency" className="block text-xs font-medium text-slate-600 mb-1">
                  Devise affichée
                </label>
                <input
                  id="set-currency"
                  required
                  minLength={1}
                  maxLength={16}
                  type="text"
                  value={settingsDraft.currency}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, currency: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="set-fee" className="block text-xs font-medium text-slate-600 mb-1">
                  Frais de déplacement à domicile
                </label>
                <input
                  id="set-fee"
                  required
                  type="number"
                  min={0}
                  max={1000000}
                  value={settingsDraft.homeFee}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSettingsDraft({
                      ...settingsDraft,
                      homeFee: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="set-director" className="block text-xs font-medium text-slate-600 mb-1">
                  Direction / Signataire certificats PDF
                </label>
                <input
                  id="set-director"
                  type="text"
                  value={settingsDraft.directorName || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, directorName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-legal" className="block text-xs font-medium text-slate-600 mb-1">
                Mention légale / Agrément
              </label>
              <input
                id="set-legal"
                type="text"
                value={settingsDraft.legalNotice || ''}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, legalNotice: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </fieldset>

          <button
            type="submit"
            className="rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-7 py-3.5 text-sm font-semibold text-white min-h-[48px]"
          >
            Enregistrer toutes les informations
          </button>
        </form>
      )}

      {/* TAB 8B: ADMIN ACCESS CREDENTIALS SECTION IN SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (credNewLogin && credNewLogin !== credConfirmLogin) {
              addToast('error', 'Les deux saisies du nouveau login ne correspondent pas.');
              return;
            }
            if (!credUsername.trim() && !credNewLogin.trim()) {
              addToast('error', 'Veuillez modifier le nom d’utilisateur ou le login.');
              return;
            }
            setCredSaving(true);
            const ok = await adminUpdateCredentials({
              newUsername: credUsername.trim(),
              ...(credNewLogin.trim() ? { newLogin: credNewLogin.trim() } : {}),
            });
            setCredSaving(false);
            if (ok) {
              setCredNewLogin('');
              setCredConfirmLogin('');
            }
          }}
          className="mt-4 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#1E3A8A]">
                4. Accès Administrateur (Nom d’utilisateur & Login)
              </h3>
              <p className="text-xs text-slate-500">
                Modifiez ici le nom d’utilisateur et le code login utilisés pour accéder au tableau de bord.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cred-username" className="block text-xs font-medium text-slate-600 mb-1">
                Nom d’utilisateur
              </label>
              <input
                id="cred-username"
                required
                minLength={2}
                maxLength={60}
                type="text"
                value={credUsername}
                onChange={(e) => setCredUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor="cred-login" className="block text-xs font-medium text-slate-600 mb-1">
                Nouveau login (laisser vide pour conserver)
              </label>
              <div className="relative">
                <input
                  id="cred-login"
                  type={showCredLogin ? 'text' : 'password'}
                  minLength={4}
                  maxLength={120}
                  value={credNewLogin}
                  onChange={(e) => setCredNewLogin(e.target.value)}
                  placeholder="•••••"
                  className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2.5 text-sm min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowCredLogin((prev) => !prev)}
                  aria-label={showCredLogin ? 'Masquer le login' : 'Afficher le login'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  {showCredLogin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="cred-login-confirm" className="block text-xs font-medium text-slate-600 mb-1">
                Confirmer le nouveau login
              </label>
              <input
                id="cred-login-confirm"
                type={showCredLogin ? 'text' : 'password'}
                minLength={4}
                maxLength={120}
                value={credConfirmLogin}
                onChange={(e) => setCredConfirmLogin(e.target.value)}
                placeholder="•••••"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={credSaving || !adminToken}
            className="rounded-xl bg-[#F97316] hover:bg-orange-600 disabled:opacity-50 px-6 py-3 text-sm font-semibold text-white min-h-[44px]"
          >
            {credSaving ? 'Mise à jour...' : 'Mettre à jour les identifiants'}
          </button>
          {!adminToken && (
            <p className="text-xs text-amber-700">
              Connectez-vous avec votre nom d’utilisateur et login pour modifier ces identifiants.
            </p>
          )}
        </form>
      )}

      </motion.div>

      {/* PERSON PROFILE MODAL */}
      <MotionModal
        open={Boolean(currentSelectedPerson)}
        onClose={() => setSelectedPerson(null)}
        labelledBy="person-modal-title"
        maxWidthClass="max-w-xl"
      >
        {currentSelectedPerson && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#F97316]">
                  {ROLE_LABELS[currentSelectedPerson.user.role]}
                </p>
                <h2 id="person-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
                  {currentSelectedPerson.user.displayName}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingUser({ ...currentSelectedPerson.user })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Modifier</span>
                </button>
                <button
                  type="button"
                  aria-label="Fermer la fiche personne"
                  onClick={() => setSelectedPerson(null)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{currentSelectedPerson.user.email}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-500">Téléphone</dt>
                <dd className="font-medium text-slate-900">
                  {currentSelectedPerson.user.phone || currentSelectedPerson.enrollments[0]?.phone || '—'}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-500">Adresse</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {currentSelectedPerson.user.address || currentSelectedPerson.enrollments[0]?.address || '—'}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-500">Date d’inscription</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {currentSelectedPerson.user.createdAt.slice(0, 10)}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-bold text-slate-700 mb-2">
                Enfants / Apprenants associés ({currentSelectedPerson.children.length})
              </h3>
              {currentSelectedPerson.children.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun enfant enregistré.</p>
              ) : (
                <div className="space-y-2">
                  {currentSelectedPerson.children.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {ch.firstName} {ch.lastName}
                        </span>
                        <span className="text-slate-600 ml-2">
                          · {ch.schoolLevel} · Né(e) le {ch.birthDate}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Modifier ${ch.firstName} ${ch.lastName}`}
                          onClick={() => setEditingChild({ ...ch })}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer ${ch.firstName} ${ch.lastName}`}
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Supprimer cet apprenant ?',
                              description: `Supprimer "${ch.firstName} ${ch.lastName}" de la fiche ?`,
                              onConfirm: async () => {
                                await adminDeleteChild(ch.id);
                              },
                            })
                          }
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700 mb-2">
                Formations inscrites ({currentSelectedPerson.enrollments.length})
              </h3>
              {currentSelectedPerson.enrollments.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune inscription à une formation.</p>
              ) : (
                <div className="space-y-2">
                  {currentSelectedPerson.enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {enr.childName} — {enr.courseTitle}
                        </p>
                        <p className="text-slate-500">
                          {enr.preferredSchedule} · Formateur : {enr.trainerName || 'Non assigné'}
                        </p>
                      </div>
                      <span className="font-semibold text-[#1E3A8A] tabular-nums">
                        {formatCurrency(enr.amount, settings.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </MotionModal>

      {/* DETAIL MODAL FOR ENROLLMENT */}
      <MotionModal
        open={Boolean(currentSelectedEnrollment)}
        onClose={() => setSelectedEnrollment(null)}
        labelledBy="detail-modal-title"
        maxWidthClass="max-w-lg"
      >
        {currentSelectedEnrollment && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="detail-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
                  Fiche complète — {currentSelectedEnrollment.childName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{currentSelectedEnrollment.courseTitle}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingEnrollment({ ...currentSelectedEnrollment })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Modifier</span>
                </button>
                <button
                  type="button"
                  aria-label="Fermer la fiche"
                  onClick={() => setSelectedEnrollment(null)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <EnrollmentStatusLabel status={currentSelectedEnrollment.status} />
              <PaymentStatusLabel status={currentSelectedEnrollment.paymentStatus} />
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Parent</dt>
                <dd className="font-medium text-slate-900">{currentSelectedEnrollment.parentName}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Email / Tél</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {currentSelectedEnrollment.parentEmail} · {currentSelectedEnrollment.phone}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Adresse</dt>
                <dd className="font-medium text-slate-900 text-right">{currentSelectedEnrollment.address}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Horaires</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {currentSelectedEnrollment.preferredSchedule}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Paiement</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {getPaymentMethodLabel(currentSelectedEnrollment.paymentMethod)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">Formateur</dt>
                <dd className="font-semibold text-[#1E3A8A]">
                  {currentSelectedEnrollment.trainerName || 'Non assigné'}
                </dd>
              </div>
            </dl>

            {/* Associated Training Sessions with Edit / Delete */}
            {(() => {
              const enrSessions = sessions.filter(
                (s) => s.enrollmentId === currentSelectedEnrollment.id
              );
              if (enrSessions.length === 0) return null;
              return (
                <div>
                  <h3 className="text-xs font-bold text-slate-700 mb-2">
                    Séances enregistrées ({enrSessions.length})
                  </h3>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {enrSessions.map((sess) => (
                      <div
                        key={sess.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            Séance {sess.sessionNumber} · {sess.scheduledDate} ({sess.status})
                          </p>
                          {sess.summary && (
                            <p className="text-slate-600 truncate">{sess.summary}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Modifier séance ${sess.sessionNumber}`}
                            onClick={() => setEditingSession({ ...sess })}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Supprimer séance ${sess.sessionNumber}`}
                            onClick={() =>
                              setConfirmDelete({
                                title: 'Supprimer cette séance ?',
                                description: `La séance ${sess.sessionNumber} du ${sess.scheduledDate} sera supprimée.`,
                                onConfirm: async () => {
                                  await adminDeleteSession(sess.id);
                                },
                              })
                            }
                            className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              {currentSelectedEnrollment.status !== 'terminee' && (
                <button
                  type="button"
                  onClick={async () => {
                    await adminGenerateCertificate(currentSelectedEnrollment.id);
                    setSelectedEnrollment(null);
                  }}
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white"
                >
                  Clôturer & générer certificat
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedEnrollment(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </MotionModal>

      {/* COURSE MODAL (STREAMLINED WITH DEVICE IMAGE IMPORT) */}
      <MotionModal
        open={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        labelledBy="course-modal-title"
        maxWidthClass="max-w-2xl"
      >
        {editingCourse && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingCourse.imageUrl) {
                addToast('error', 'Veuillez importer une image ou choisir une illustration.');
                return;
              }
              const categoryName = editingCourse.category || 'Pédagogique';
              const ageLabel = editingCourse.ageRange?.trim() || '5ème - Terminale';
              const { minAge, maxAge } = inferCourseAgeBounds(categoryName, ageLabel);
              const fullDescription = (editingCourse.description || '').trim();
              const shortDescription = deriveShortDescription(fullDescription, 280);
              const program = programText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean);
              const objectives = objectivesText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean);

              const ok = await adminSaveCourse({
                ...(editingCourse as Course),
                category: categoryName,
                minAge,
                maxAge,
                ageRange: ageLabel,
                shortDescription,
                description: fullDescription,
                objectives:
                  objectives.length > 0
                    ? objectives
                    : ['Maîtriser les bases pratiques à domicile', 'Réaliser un projet final'],
                program: program.length > 0 ? program : ['Séances 1-8 : Programme complet'],
                active: editingCourse.active ?? true,
              });
              if (ok) {
                setEditingCourse(null);
              }
            }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="course-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
                {courses.some((c) => c.id === editingCourse.id)
                  ? 'Modifier la formation'
                  : 'Nouvelle formation'}
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingCourse(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label htmlFor="course-title" className="block text-xs font-medium text-slate-600 mb-1">
                Titre de la formation
              </label>
              <input
                id="course-title"
                required
                minLength={3}
                maxLength={140}
                type="text"
                placeholder="Ex : Mathématiques Terminale ou Informatique & Bureautique"
                value={editingCourse.title || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="course-cat" className="block text-xs font-medium text-slate-600 mb-1">
                  Catégorie
                </label>
                <select
                  id="course-cat"
                  required
                  value={editingCourse.category || ''}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const isPro = nextCat.toLowerCase().includes('professionnel');
                    setEditingCourse({
                      ...editingCourse,
                      category: nextCat,
                      ...(isPro && (!editingCourse.ageRange || editingCourse.ageRange === '5ème - Terminale')
                        ? { ageRange: 'Tout public (Pro)' }
                        : !isPro && editingCourse.ageRange === 'Tout public (Pro)'
                        ? { ageRange: '5ème - Terminale' }
                        : {}),
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {editingCourse.category &&
                    !categories.some((c) => c.name === editingCourse.category) && (
                      <option value={editingCourse.category}>{editingCourse.category}</option>
                    )}
                </select>
              </div>
              <div>
                <label htmlFor="course-level" className="block text-xs font-medium text-slate-600 mb-1">
                  Niveau
                </label>
                <select
                  id="course-level"
                  value={editingCourse.level || 'Débutant'}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, level: e.target.value as CourseLevel })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="Débutant">Débutant</option>
                  <option value="Intermédiaire">Intermédiaire</option>
                  <option value="Avancé">Avancé</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="course-age-label" className="block text-xs font-medium text-slate-600 mb-1">
                  Public / Classes
                </label>
                <input
                  id="course-age-label"
                  required
                  minLength={3}
                  maxLength={40}
                  type="text"
                  placeholder="Ex : 5ème - Terminale"
                  value={editingCourse.ageRange || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, ageRange: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="course-price" className="block text-xs font-medium text-slate-600 mb-1">
                  Prix ({settings.currency})
                </label>
                <input
                  id="course-price"
                  required
                  type="number"
                  min={0}
                  max={10000000}
                  value={editingCourse.price ?? 0}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, price: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="course-hours" className="block text-xs font-medium text-slate-600 mb-1">
                  Durée (h)
                </label>
                <input
                  id="course-hours"
                  required
                  type="number"
                  min={1}
                  max={500}
                  value={editingCourse.durationHours ?? 12}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, durationHours: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="course-sessions" className="block text-xs font-medium text-slate-600 mb-1">
                  Séances
                </label>
                <input
                  id="course-sessions"
                  required
                  type="number"
                  min={1}
                  max={200}
                  value={editingCourse.sessionsCount ?? 8}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, sessionsCount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <ImageDropImporter
              label="Image de la formation (importée depuis votre appareil)"
              value={editingCourse.imageUrl || ''}
              onChange={(nextUrl) => setEditingCourse({ ...editingCourse, imageUrl: nextUrl })}
              fallbackTitle={editingCourse.title || 'Formation'}
              presets={COURSE_IMAGE_PRESETS}
            />

            <div>
              <label htmlFor="course-desc" className="block text-xs font-medium text-slate-600 mb-1">
                Description de la formation
              </label>
              <textarea
                id="course-desc"
                required
                minLength={12}
                maxLength={2000}
                rows={3}
                placeholder="Expliquez simplement ce que l'élève ou le participant va apprendre..."
                value={editingCourse.description || ''}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="course-obj" className="block text-xs font-medium text-slate-600 mb-1">
                Objectifs pédagogiques (1 objectif par ligne)
              </label>
              <textarea
                id="course-obj"
                rows={2}
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="course-prog" className="block text-xs font-medium text-slate-600 mb-1">
                Programme séance par séance (1 étape par ligne, optionnel)
              </label>
              <textarea
                id="course-prog"
                rows={3}
                value={programText}
                onChange={(e) => setProgramText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingCourse.active ?? true}
                onChange={(e) => setEditingCourse({ ...editingCourse, active: e.target.checked })}
                className="accent-[#1E3A8A] w-4 h-4"
              />
              <span>Formation visible publiquement dans le catalogue</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer la formation
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* CATEGORY MODAL */}
      <MotionModal
        open={Boolean(editingCategory)}
        onClose={() => setEditingCategory(null)}
        labelledBy="cat-modal-title"
        maxWidthClass="max-w-md"
      >
        {editingCategory && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminSaveCategory(editingCategory as Category);
              if (ok) {
                setEditingCategory(null);
              }
            }}
            className="space-y-4"
          >
            <h2 id="cat-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
              Catégorie de formation
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nom de la catégorie
              </label>
              <input
                required
                minLength={2}
                maxLength={60}
                type="text"
                placeholder="Ex : Sciences & Expériences"
                value={editingCategory.name || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                maxLength={300}
                placeholder="Brève description de cette catégorie..."
                value={editingCategory.description || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingCategory.active ?? true}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, active: e.target.checked })
                }
                className="accent-[#1E3A8A] w-4 h-4"
              />
              <span>Catégorie active dans le catalogue</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#F97316] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* SCHOOL LEVEL / CLASS MODAL */}
      <MotionModal
        open={Boolean(editingLevel)}
        onClose={() => setEditingLevel(null)}
        labelledBy="level-modal-title"
        maxWidthClass="max-w-md"
      >
        {editingLevel && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminSaveSchoolLevel(editingLevel as SchoolLevel);
              if (ok) {
                setEditingLevel(null);
              }
            }}
            className="space-y-4"
          >
            <h2 id="level-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
              Classe / Niveau scolaire
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nom de la classe
              </label>
              <input
                required
                minLength={1}
                maxLength={60}
                type="text"
                placeholder="Ex : Grande Section, CM2, 3ème..."
                value={editingLevel.name || ''}
                onChange={(e) => setEditingLevel({ ...editingLevel, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Ordre d’affichage (0 - 100)
              </label>
              <input
                required
                type="number"
                min={0}
                max={100}
                value={editingLevel.order ?? 1}
                onChange={(e) =>
                  setEditingLevel({ ...editingLevel, order: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingLevel.active ?? true}
                onChange={(e) => setEditingLevel({ ...editingLevel, active: e.target.checked })}
                className="accent-[#1E3A8A] w-4 h-4"
              />
              <span>Classe proposée à l’inscription</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingLevel(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* NEW TRAINER MODAL */}
      <MotionModal
        open={Boolean(newTrainer)}
        onClose={() => setNewTrainer(null)}
        labelledBy="trainer-modal-title"
        maxWidthClass="max-w-md"
      >
        {newTrainer && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminSaveTrainer(newTrainer as Trainer);
              if (ok) {
                setNewTrainer(null);
              }
            }}
            className="space-y-3.5"
          >
            <h2 id="trainer-modal-title" className="font-display text-xl font-bold text-[#1E3A8A]">
              {trainers.some((t) => t.id === newTrainer.id)
                ? 'Modifier le formateur'
                : 'Ajouter un formateur'}
            </h2>
            <input
              required
              minLength={2}
              maxLength={120}
              type="text"
              placeholder="Nom complet"
              value={newTrainer.fullName || ''}
              onChange={(e) => setNewTrainer({ ...newTrainer, fullName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              required
              minLength={3}
              maxLength={200}
              type="email"
              placeholder="Email"
              value={newTrainer.email || ''}
              onChange={(e) => setNewTrainer({ ...newTrainer, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              required
              minLength={6}
              maxLength={30}
              type="tel"
              placeholder="Téléphone"
              value={newTrainer.phone || ''}
              onChange={(e) => setNewTrainer({ ...newTrainer, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              required
              minLength={2}
              maxLength={120}
              type="text"
              placeholder="Spécialité (ex: Mathématiques & Physique)"
              value={newTrainer.specialty || ''}
              onChange={(e) => setNewTrainer({ ...newTrainer, specialty: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              required
              minLength={2}
              maxLength={120}
              type="text"
              placeholder="Secteur géographique"
              value={newTrainer.cityZone || ''}
              onChange={(e) => setNewTrainer({ ...newTrainer, cityZone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            {registeredUsers.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Compte connecté associé (optionnel, pour accès Formateur)
                </label>
                <select
                  value={newTrainer.userId || ''}
                  onChange={(e) => setNewTrainer({ ...newTrainer, userId: e.target.value || undefined })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Aucun compte lié pour l’instant</option>
                  {registeredUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newTrainer.active ?? true}
                onChange={(e) => setNewTrainer({ ...newTrainer, active: e.target.checked })}
                className="accent-[#1E3A8A] w-4 h-4"
              />
              <span>Formateur actif</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewTrainer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* QUICK DIRECT ENROLLMENT MODAL (PHONE / WHATSAPP LEAD) */}
      <MotionModal
        open={Boolean(quickEnrollDraft)}
        onClose={() => setQuickEnrollDraft(null)}
        labelledBy="quick-enroll-title"
        maxWidthClass="max-w-lg"
      >
        {quickEnrollDraft && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const targetCourse = courses.find((c) => c.id === quickEnrollDraft.courseId);
              if (!targetCourse) {
                addToast('error', 'Veuillez sélectionner une formation.');
                return;
              }
              setQuickEnrollSaving(true);
              const created = await createEnrollmentFlow({
                firstName: quickEnrollDraft.firstName,
                lastName: quickEnrollDraft.lastName,
                phone: quickEnrollDraft.phone,
                schoolLevel: quickEnrollDraft.schoolLevel,
                course: targetCourse,
                address: quickEnrollDraft.address,
                preferredSchedule: quickEnrollDraft.preferredSchedule,
                contactEmail: quickEnrollDraft.contactEmail || undefined,
                asClientLead: true,
              });
              setQuickEnrollSaving(false);
              if (created) {
                setQuickEnrollDraft(null);
                setTab('enrollments');
              }
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="quick-enroll-title" className="font-display text-xl font-bold text-[#1E3A8A]">
                  Nouvelle inscription directe
                </h2>
                <p className="text-xs text-slate-500">
                  Enregistrez rapidement un élève ou client reçu par téléphone ou WhatsApp.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setQuickEnrollDraft(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="qe-first" className="block text-xs font-medium text-slate-600 mb-1">
                  Prénom
                </label>
                <input
                  id="qe-first"
                  required
                  minLength={2}
                  maxLength={60}
                  type="text"
                  placeholder="Ex : Moussa"
                  value={quickEnrollDraft.firstName}
                  onChange={(e) =>
                    setQuickEnrollDraft({ ...quickEnrollDraft, firstName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qe-last" className="block text-xs font-medium text-slate-600 mb-1">
                  Nom
                </label>
                <input
                  id="qe-last"
                  required
                  minLength={2}
                  maxLength={60}
                  type="text"
                  placeholder="Ex : Koné"
                  value={quickEnrollDraft.lastName}
                  onChange={(e) =>
                    setQuickEnrollDraft({ ...quickEnrollDraft, lastName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="qe-phone" className="block text-xs font-medium text-slate-600 mb-1">
                  Téléphone / WhatsApp
                </label>
                <input
                  id="qe-phone"
                  required
                  minLength={6}
                  maxLength={30}
                  type="tel"
                  placeholder="+225 07 00 00 00 00"
                  value={quickEnrollDraft.phone}
                  onChange={(e) =>
                    setQuickEnrollDraft({ ...quickEnrollDraft, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qe-level" className="block text-xs font-medium text-slate-600 mb-1">
                  Classe / Niveau
                </label>
                <select
                  id="qe-level"
                  required
                  value={quickEnrollDraft.schoolLevel}
                  onChange={(e) =>
                    setQuickEnrollDraft({ ...quickEnrollDraft, schoolLevel: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {sortedLevels
                    .filter((l) => l.active)
                    .map((lvl) => (
                      <option key={lvl.id} value={lvl.name}>
                        {lvl.name}
                      </option>
                    ))}
                  <option value="Formation Pro">Formation Pro</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="qe-course" className="block text-xs font-medium text-slate-600 mb-1">
                Formation choisie
              </label>
              <select
                id="qe-course"
                required
                value={quickEnrollDraft.courseId}
                onChange={(e) =>
                  setQuickEnrollDraft({ ...quickEnrollDraft, courseId: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({formatCurrency(c.price, settings.currency)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="qe-addr" className="block text-xs font-medium text-slate-600 mb-1">
                Quartier & Adresse à domicile
              </label>
              <input
                id="qe-addr"
                required
                minLength={3}
                maxLength={250}
                type="text"
                placeholder="Ex : Cocody Angré 8ème Tranche"
                value={quickEnrollDraft.address}
                onChange={(e) =>
                  setQuickEnrollDraft({ ...quickEnrollDraft, address: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="qe-sched" className="block text-xs font-medium text-slate-600 mb-1">
                  Horaires souhaités
                </label>
                <input
                  id="qe-sched"
                  required
                  minLength={3}
                  maxLength={120}
                  type="text"
                  value={quickEnrollDraft.preferredSchedule}
                  onChange={(e) =>
                    setQuickEnrollDraft({
                      ...quickEnrollDraft,
                      preferredSchedule: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qe-email" className="block text-xs font-medium text-slate-600 mb-1">
                  Email (optionnel)
                </label>
                <input
                  id="qe-email"
                  type="email"
                  maxLength={200}
                  placeholder="client@exemple.com"
                  value={quickEnrollDraft.contactEmail}
                  onChange={(e) =>
                    setQuickEnrollDraft({ ...quickEnrollDraft, contactEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setQuickEnrollDraft(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={quickEnrollSaving}
                className="rounded-xl bg-[#F97316] hover:bg-orange-600 disabled:opacity-60 px-5 py-2 text-sm font-semibold text-white"
              >
                {quickEnrollSaving ? 'Enregistrement...' : 'Enregistrer l’inscription'}
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT USER MODAL */}
      <MotionModal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        labelledBy="edit-user-title"
        maxWidthClass="max-w-md"
      >
        {editingUser && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminUpdateUser(editingUser.uid, {
                displayName: editingUser.displayName,
                email: editingUser.email,
                phone: editingUser.phone,
                address: editingUser.address,
                role: editingUser.role,
              });
              if (ok) setEditingUser(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-user-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Modifier la personne inscrite
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingUser(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nom complet</label>
              <input
                required
                minLength={2}
                maxLength={120}
                type="text"
                value={editingUser.displayName}
                onChange={(e) => setEditingUser({ ...editingUser, displayName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
              <input
                required
                type="email"
                maxLength={200}
                value={editingUser.email}
                onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Téléphone</label>
                <input
                  type="text"
                  maxLength={30}
                  value={editingUser.phone || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Rôle</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="parent">Parent</option>
                  <option value="formateur">Formateur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Adresse</label>
              <input
                type="text"
                maxLength={250}
                value={editingUser.address || ''}
                onChange={(e) => setEditingUser({ ...editingUser, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT CHILD MODAL */}
      <MotionModal
        open={Boolean(editingChild)}
        onClose={() => setEditingChild(null)}
        labelledBy="edit-child-title"
        maxWidthClass="max-w-md"
      >
        {editingChild && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminUpdateChild(editingChild.id, {
                firstName: editingChild.firstName,
                lastName: editingChild.lastName,
                birthDate: editingChild.birthDate,
                schoolLevel: editingChild.schoolLevel,
              });
              if (ok) setEditingChild(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-child-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Modifier l’élève / apprenant
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingChild(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Prénom</label>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  type="text"
                  value={editingChild.firstName}
                  onChange={(e) => setEditingChild({ ...editingChild, firstName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nom</label>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  type="text"
                  value={editingChild.lastName}
                  onChange={(e) => setEditingChild({ ...editingChild, lastName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date de naissance</label>
                <input
                  required
                  maxLength={20}
                  type="text"
                  value={editingChild.birthDate}
                  onChange={(e) => setEditingChild({ ...editingChild, birthDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Classe / Niveau</label>
                <input
                  required
                  maxLength={60}
                  type="text"
                  value={editingChild.schoolLevel}
                  onChange={(e) => setEditingChild({ ...editingChild, schoolLevel: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingChild(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT ENROLLMENT MODAL */}
      <MotionModal
        open={Boolean(editingEnrollment)}
        onClose={() => setEditingEnrollment(null)}
        labelledBy="edit-enr-title"
        maxWidthClass="max-w-2xl"
      >
        {editingEnrollment && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const matchedTrainer = trainers.find((t) => t.id === editingEnrollment.trainerId);
              const matchedCourse = courses.find((c) => c.id === editingEnrollment.courseId);
              const ok = await adminEditEnrollment(editingEnrollment.id, {
                childName: editingEnrollment.childName,
                parentName: editingEnrollment.parentName,
                parentEmail: editingEnrollment.parentEmail,
                phone: editingEnrollment.phone,
                address: editingEnrollment.address,
                preferredSchedule: editingEnrollment.preferredSchedule,
                courseId: editingEnrollment.courseId,
                courseTitle: matchedCourse?.title || editingEnrollment.courseTitle,
                amount: Number(editingEnrollment.amount),
                status: editingEnrollment.status,
                paymentStatus: editingEnrollment.paymentStatus,
                paymentMethod: editingEnrollment.paymentMethod,
                trainerId: editingEnrollment.trainerId || undefined,
                trainerUserId: matchedTrainer?.userId || matchedTrainer?.id || undefined,
                trainerName: matchedTrainer?.fullName || undefined,
                completedSessions: Number(editingEnrollment.completedSessions),
                totalSessions: Number(editingEnrollment.totalSessions),
                progressPercent: Number(editingEnrollment.progressPercent),
                trainerNotes: editingEnrollment.trainerNotes || '',
              });
              if (ok) setEditingEnrollment(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-enr-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Modifier l’inscription
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingEnrollment(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nom de l’élève</label>
                <input
                  required
                  minLength={2}
                  maxLength={160}
                  type="text"
                  value={editingEnrollment.childName}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, childName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nom du parent / demandeur</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingEnrollment.parentName}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, parentName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  required
                  type="email"
                  maxLength={200}
                  value={editingEnrollment.parentEmail}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, parentEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Téléphone</label>
                <input
                  required
                  minLength={6}
                  maxLength={30}
                  type="text"
                  value={editingEnrollment.phone}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Formation</label>
                <select
                  value={editingEnrollment.courseId}
                  onChange={(e) => {
                    const c = courses.find((x) => x.id === e.target.value);
                    setEditingEnrollment({
                      ...editingEnrollment,
                      courseId: e.target.value,
                      courseTitle: c?.title || editingEnrollment.courseTitle,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                  {!courses.some((c) => c.id === editingEnrollment.courseId) && (
                    <option value={editingEnrollment.courseId}>{editingEnrollment.courseTitle}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Formateur assigné</label>
                <select
                  value={editingEnrollment.trainerId || ''}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, trainerId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Non assigné</option>
                  {trainers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Adresse</label>
                <input
                  required
                  minLength={5}
                  maxLength={300}
                  type="text"
                  value={editingEnrollment.address}
                  onChange={(e) =>
                    setEditingEnrollment({ ...editingEnrollment, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Horaires préférés</label>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  type="text"
                  value={editingEnrollment.preferredSchedule}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      preferredSchedule: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Statut</label>
                <select
                  value={editingEnrollment.status}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      status: e.target.value as EnrollmentStatus,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="en_attente">En attente</option>
                  <option value="confirmee">Confirmée</option>
                  <option value="en_cours">En cours</option>
                  <option value="terminee">Terminée</option>
                  <option value="refusee">Refusée</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Paiement</label>
                <select
                  value={editingEnrollment.paymentStatus}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      paymentStatus: e.target.value as PaymentStatus,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="en_attente">En attente</option>
                  <option value="paye">Payé</option>
                  <option value="echoue">Échoué</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Méthode</label>
                <select
                  value={editingEnrollment.paymentMethod}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      paymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="especes">Espèces</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="carte">Carte</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Montant ({settings.currency})
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  max={10000000}
                  value={editingEnrollment.amount}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      amount: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Séances faites</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={200}
                  value={editingEnrollment.completedSessions}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      completedSessions: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Total séances</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={200}
                  value={editingEnrollment.totalSessions}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      totalSessions: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Progression (%)</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  value={editingEnrollment.progressPercent}
                  onChange={(e) =>
                    setEditingEnrollment({
                      ...editingEnrollment,
                      progressPercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Notes formateur</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={editingEnrollment.trainerNotes || ''}
                onChange={(e) =>
                  setEditingEnrollment({ ...editingEnrollment, trainerNotes: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingEnrollment(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT SESSION MODAL */}
      <MotionModal
        open={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        labelledBy="edit-session-title"
        maxWidthClass="max-w-md"
      >
        {editingSession && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminUpdateSession(editingSession.id, {
                sessionNumber: editingSession.sessionNumber,
                scheduledDate: editingSession.scheduledDate,
                status: editingSession.status,
                summary: editingSession.summary || '',
              });
              if (ok) setEditingSession(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-session-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Modifier la séance
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingSession(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">N° Séance</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={200}
                  value={editingSession.sessionNumber}
                  onChange={(e) =>
                    setEditingSession({
                      ...editingSession,
                      sessionNumber: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Statut</label>
                <select
                  value={editingSession.status}
                  onChange={(e) =>
                    setEditingSession({
                      ...editingSession,
                      status: e.target.value as SessionStatus,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="planifiee">Planifiée</option>
                  <option value="effectuee">Effectuée</option>
                  <option value="annulee">Annulée</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date prévue / réalisée</label>
              <input
                required
                minLength={4}
                maxLength={40}
                type="text"
                value={editingSession.scheduledDate}
                onChange={(e) =>
                  setEditingSession({ ...editingSession, scheduledDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Compte-rendu</label>
              <textarea
                rows={2}
                maxLength={500}
                value={editingSession.summary || ''}
                onChange={(e) =>
                  setEditingSession({ ...editingSession, summary: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT TEACHER APPLICATION MODAL */}
      <MotionModal
        open={Boolean(editingTeacherApp)}
        onClose={() => setEditingTeacherApp(null)}
        labelledBy="edit-tapp-title"
        maxWidthClass="max-w-lg"
      >
        {editingTeacherApp && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminUpdateTeacherApplication(editingTeacherApp.id, {
                fullName: editingTeacherApp.fullName,
                phone: editingTeacherApp.phone,
                email: editingTeacherApp.email,
                specialty: editingTeacherApp.specialty,
                teachingTracks: editingTeacherApp.teachingTracks,
                cityZone: editingTeacherApp.cityZone,
                experience: editingTeacherApp.experience,
                availability: editingTeacherApp.availability,
                status: editingTeacherApp.status,
              });
              if (ok) setEditingTeacherApp(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-tapp-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                Modifier la candidature enseignant
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingTeacherApp(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nom complet</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingTeacherApp.fullName}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Téléphone</label>
                <input
                  required
                  minLength={6}
                  maxLength={30}
                  type="text"
                  value={editingTeacherApp.phone}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  maxLength={200}
                  value={editingTeacherApp.email || ''}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Statut</label>
                <select
                  value={editingTeacherApp.status}
                  onChange={(e) =>
                    setEditingTeacherApp({
                      ...editingTeacherApp,
                      status: e.target.value as TeacherApplicationStatus,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="en_attente">En attente</option>
                  <option value="acceptee">Acceptée</option>
                  <option value="refusee">Refusée</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Spécialité</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingTeacherApp.specialty}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, specialty: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Parcours</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingTeacherApp.teachingTracks}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, teachingTracks: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Zone</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingTeacherApp.cityZone}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, cityZone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Disponibilités</label>
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  type="text"
                  value={editingTeacherApp.availability}
                  onChange={(e) =>
                    setEditingTeacherApp({ ...editingTeacherApp, availability: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Expérience</label>
              <textarea
                required
                minLength={2}
                maxLength={300}
                rows={2}
                value={editingTeacherApp.experience}
                onChange={(e) =>
                  setEditingTeacherApp({ ...editingTeacherApp, experience: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingTeacherApp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* EDIT CERTIFICATE MODAL */}
      <MotionModal
        open={Boolean(editingCertificate)}
        onClose={() => setEditingCertificate(null)}
        labelledBy="edit-cert-title"
        maxWidthClass="max-w-md"
      >
        {editingCertificate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await adminUpdateCertificate(editingCertificate.certificateNumber, {
                childName: editingCertificate.childName,
                courseTitle: editingCertificate.courseTitle,
                trainerName: editingCertificate.trainerName,
                issuedAtLabel: editingCertificate.issuedAtLabel,
                valid: editingCertificate.valid,
              });
              if (ok) setEditingCertificate(null);
            }}
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="edit-cert-title" className="font-display text-lg font-bold text-[#1E3A8A]">
                  Modifier le certificat
                </h2>
                <p className="text-xs font-mono text-slate-500">
                  {editingCertificate.certificateNumber}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setEditingCertificate(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nom de l’apprenant</label>
              <input
                required
                minLength={2}
                maxLength={160}
                type="text"
                value={editingCertificate.childName}
                onChange={(e) =>
                  setEditingCertificate({ ...editingCertificate, childName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Formation</label>
              <input
                required
                minLength={3}
                maxLength={140}
                type="text"
                value={editingCertificate.courseTitle}
                onChange={(e) =>
                  setEditingCertificate({ ...editingCertificate, courseTitle: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Formateur</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  type="text"
                  value={editingCertificate.trainerName}
                  onChange={(e) =>
                    setEditingCertificate({ ...editingCertificate, trainerName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date d’émission</label>
                <input
                  required
                  minLength={4}
                  maxLength={40}
                  type="text"
                  value={editingCertificate.issuedAtLabel}
                  onChange={(e) =>
                    setEditingCertificate({
                      ...editingCertificate,
                      issuedAtLabel: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingCertificate.valid}
                onChange={(e) =>
                  setEditingCertificate({ ...editingCertificate, valid: e.target.checked })
                }
                className="accent-[#1E3A8A] w-4 h-4"
              />
              <span>Certificat valide</span>
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingCertificate(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </MotionModal>

      {/* CONFIRM DELETE MODAL */}
      <MotionModal
        open={Boolean(confirmDelete)}
        onClose={() => !deleteBusy && setConfirmDelete(null)}
        labelledBy="confirm-delete-title"
        maxWidthClass="max-w-sm"
      >
        {confirmDelete && (
          <div className="space-y-4">
            <h2 id="confirm-delete-title" className="font-display text-lg font-bold text-red-700">
              {confirmDelete.title}
            </h2>
            <p className="text-sm text-slate-600">{confirmDelete.description}</p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={async () => {
                  setDeleteBusy(true);
                  await confirmDelete.onConfirm();
                  setDeleteBusy(false);
                  setConfirmDelete(null);
                }}
                className="rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white"
              >
                {deleteBusy ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        )}
      </MotionModal>
    </MotionPage>
  );
}
