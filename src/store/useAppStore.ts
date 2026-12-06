import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import {
  createCertificateDoc,
  createEnrollmentWithChildBatch,
  createNotificationDoc,
  createSessionDoc,
  createTeacherApplicationDoc,
  deleteCategoryDoc,
  deleteCourseDoc,
  deleteSchoolLevelDoc,
  markNotificationReadDoc,
  saveCategoryDoc,
  saveCourseDoc,
  saveSchoolLevelDoc,
  saveSiteSettingsDoc,
  saveTrainerDoc,
  seedInitialCoursesIfEmpty,
  subscribeCategories,
  subscribePublicCourses,
  subscribeRoleCollections,
  subscribeSchoolLevels,
  subscribeSiteSettings,
  updateEnrollmentDoc,
  updateTeacherApplicationStatusDoc,
  updateUserRoleDoc,
  upsertUserProfile,
} from '../services/firestoreApi';
import {
  SEED_CATEGORIES,
  SEED_CERTIFICATES,
  SEED_CHILDREN,
  SEED_COURSES,
  SEED_DEMO_USERS,
  SEED_ENROLLMENTS,
  SEED_NOTIFICATIONS,
  SEED_REGISTERED_USERS,
  SEED_SCHOOL_LEVELS,
  SEED_SESSIONS,
  SEED_SETTINGS,
  SEED_TEACHER_APPLICATIONS,
  SEED_TRAINERS,
} from '../data/seedData';
import type {
  AppNotification,
  AppUser,
  Category,
  CertificateRecord,
  ChildProfile,
  Course,
  Enrollment,
  EnrollmentStatus,
  PaymentMethod,
  PaymentStatus,
  SchoolLevel,
  SiteSettings,
  TeacherApplication,
  Trainer,
  TrainingSession,
  UserRole,
} from '../types/domain';
import { calculateProgressPercent, generateCertificateNumber, getStatusLabel } from '../utils/businessRules';
import {
  enqueueOfflineEnrollment,
  enqueueOfflineTeacherApplication,
  loadOfflineQueue,
  loadOfflineTeacherQueue,
  removeOfflineQueueItem,
  removeOfflineTeacherQueueItem,
} from '../utils/offlineQueue';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface SandboxState {
  registeredUsers: AppUser[];
  children: ChildProfile[];
  categories: Category[];
  schoolLevels: SchoolLevel[];
  courses: Course[];
  trainers: Trainer[];
  teacherApplications: TeacherApplication[];
  enrollments: Enrollment[];
  sessions: TrainingSession[];
  certificates: CertificateRecord[];
  notifications: AppNotification[];
  settings: SiteSettings;
}

const SANDBOX_STORAGE_KEY = 'savoirchezvous_sandbox_v2';
const DEMO_ROLE_KEY = 'savoirchezvous_demo_role_v1';

function hasSavedDemoRole(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem(DEMO_ROLE_KEY));
  } catch {
    return false;
  }
}

function loadSandboxState(): SandboxState {
  const defaults: SandboxState = {
    registeredUsers: SEED_REGISTERED_USERS,
    children: SEED_CHILDREN,
    categories: SEED_CATEGORIES,
    schoolLevels: SEED_SCHOOL_LEVELS,
    courses: SEED_COURSES,
    trainers: SEED_TRAINERS,
    teacherApplications: SEED_TEACHER_APPLICATIONS,
    enrollments: SEED_ENROLLMENTS,
    sessions: SEED_SESSIONS,
    certificates: SEED_CERTIFICATES,
    notifications: SEED_NOTIFICATIONS,
    settings: SEED_SETTINGS,
  };
  try {
    const raw = localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SandboxState>;
      return {
        registeredUsers:
          parsed.registeredUsers && parsed.registeredUsers.length > 0
            ? parsed.registeredUsers
            : defaults.registeredUsers,
        children: parsed.children ?? defaults.children,
        categories:
          parsed.categories && parsed.categories.length > 0
            ? parsed.categories
            : defaults.categories,
        schoolLevels:
          parsed.schoolLevels && parsed.schoolLevels.length > 0
            ? parsed.schoolLevels
            : defaults.schoolLevels,
        courses: parsed.courses ?? defaults.courses,
        trainers: parsed.trainers ?? defaults.trainers,
        teacherApplications: parsed.teacherApplications ?? defaults.teacherApplications,
        enrollments: parsed.enrollments ?? defaults.enrollments,
        sessions: parsed.sessions ?? defaults.sessions,
        certificates: parsed.certificates ?? defaults.certificates,
        notifications: parsed.notifications ?? defaults.notifications,
        settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  return defaults;
}

function saveSandboxState(state: SandboxState) {
  try {
    localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function isTransientNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('unavailable') ||
    msg.includes('client is offline') ||
    msg.includes('could not reach') ||
    msg.includes('network')
  );
}

function formatActionError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const msg = error.message.toLowerCase();
  if (msg.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
    return `${fallback} Vérifiez que vous êtes connecté avec un compte autorisé et que les champs respectent les longueurs requises.`;
  }
  if (isTransientNetworkError(error)) {
    return 'Connexion instable ou hors ligne. Réessayez dès que le réseau est rétabli.';
  }
  return fallback;
}

interface AppStore {
  authReady: boolean;
  isLiveFirebase: boolean;
  isDemoMode: boolean;
  user: AppUser | null;
  registeredUsers: AppUser[];
  categories: Category[];
  schoolLevels: SchoolLevel[];
  courses: Course[];
  children: ChildProfile[];
  trainers: Trainer[];
  teacherApplications: TeacherApplication[];
  enrollments: Enrollment[];
  sessions: TrainingSession[];
  certificates: CertificateRecord[];
  notifications: AppNotification[];
  settings: SiteSettings;
  toasts: ToastItem[];
  pendingSyncCount: number;

  init: () => () => void;
  syncOfflineQueue: () => Promise<number>;
  addToast: (type: ToastItem['type'], message: string) => void;
  removeToast: (id: string) => void;

  loginWithGoogle: () => Promise<boolean>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
    phone: string;
  }) => Promise<boolean>;
  enterDemoMode: (role: UserRole) => void;
  logout: () => Promise<void>;

  createEnrollmentFlow: (input: {
    firstName: string;
    lastName: string;
    birthDate?: string;
    schoolLevel: string;
    course: Course;
    address: string;
    preferredSchedule: string;
    phone: string;
    contactEmail?: string;
    paymentMethod?: PaymentMethod;
    asClientLead?: boolean;
  }) => Promise<Enrollment | null>;

  submitTeacherApplication: (input: {
    fullName: string;
    phone: string;
    email?: string;
    specialty: string;
    teachingTracks: string;
    cityZone: string;
    experience: string;
    availability: string;
  }) => Promise<TeacherApplication | null>;

  trainerMarkSessionDone: (enrollmentId: string, summary: string) => Promise<boolean>;
  trainerUpdateProgress: (enrollmentId: string, progressPercent: number, notes: string) => Promise<boolean>;
  trainerCompleteTraining: (enrollmentId: string, notes: string) => Promise<CertificateRecord | null>;

  adminUpdateEnrollment: (
    enrollmentId: string,
    updates: {
      status?: EnrollmentStatus;
      paymentStatus?: PaymentStatus;
      trainerId?: string;
    }
  ) => Promise<boolean>;
  adminGenerateCertificate: (enrollmentId: string) => Promise<CertificateRecord | null>;
  adminSaveCourse: (course: Course) => Promise<boolean>;
  adminDeleteCourse: (courseId: string) => Promise<boolean>;
  adminSaveCategory: (category: Category) => Promise<boolean>;
  adminDeleteCategory: (categoryId: string) => Promise<boolean>;
  adminSaveSchoolLevel: (level: SchoolLevel) => Promise<boolean>;
  adminDeleteSchoolLevel: (levelId: string) => Promise<boolean>;
  adminUpdateUserRole: (uid: string, role: UserRole) => Promise<boolean>;
  adminSaveTrainer: (trainer: Trainer) => Promise<boolean>;
  adminToggleTrainerActive: (trainerId: string) => Promise<boolean>;
  adminAcceptTeacherApplication: (appId: string) => Promise<boolean>;
  adminRejectTeacherApplication: (appId: string) => Promise<boolean>;
  adminSaveSettings: (settings: SiteSettings) => Promise<boolean>;
  adminSeedFirebaseCatalog: () => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
}

const initialSandbox = loadSandboxState();
const initialDemoMode = hasSavedDemoRole();
let isSyncingOffline = false;
let liveCoursesHydrated = false;
let liveCategoriesHydrated = false;
let liveLevelsHydrated = false;
let autoSeedAttempted = false;

export const useAppStore = create<AppStore>((set, get) => ({
  authReady: false,
  isLiveFirebase: false,
  isDemoMode: initialDemoMode,
  user: null,
  registeredUsers: initialDemoMode ? initialSandbox.registeredUsers : [],
  categories: initialSandbox.categories,
  schoolLevels: initialSandbox.schoolLevels,
  courses: initialSandbox.courses,
  children: initialDemoMode ? initialSandbox.children : [],
  trainers: initialDemoMode ? initialSandbox.trainers : [],
  teacherApplications: initialDemoMode ? initialSandbox.teacherApplications : [],
  enrollments: initialDemoMode ? initialSandbox.enrollments : [],
  sessions: initialDemoMode ? initialSandbox.sessions : [],
  certificates: initialDemoMode ? initialSandbox.certificates : [],
  notifications: initialDemoMode ? initialSandbox.notifications : [],
  settings: initialSandbox.settings,
  toasts: [],
  pendingSyncCount: loadOfflineQueue().length + loadOfflineTeacherQueue().length,

  syncOfflineQueue: async () => {
    if (isSyncingOffline) return 0;
    const state = get();
    if (state.isDemoMode) return 0;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

    const queue = loadOfflineQueue();
    const teacherQueue = loadOfflineTeacherQueue();
    if (queue.length === 0 && teacherQueue.length === 0) return 0;

    isSyncingOffline = true;
    try {
      let synced = 0;
      const activeUid = auth.currentUser?.uid;

      for (const item of queue) {
        try {
          const remapToUser = Boolean(activeUid && item.child.parentId.startsWith('inscrit_'));
          const childPayload = remapToUser
            ? { ...item.child, parentId: activeUid! }
            : item.child;
          const enrollmentPayload = remapToUser
            ? { ...item.enrollment, parentId: activeUid! }
            : item.enrollment;
          const notifPayload = remapToUser
            ? { ...item.notification, userId: activeUid! }
            : item.notification;

          await createEnrollmentWithChildBatch(childPayload, enrollmentPayload);
          if (activeUid) {
            try {
              await createNotificationDoc(notifPayload);
            } catch {
              // notification failure must not block enrollment sync
            }
          }
          removeOfflineQueueItem(item.id);
          synced += 1;
        } catch (error) {
          if (isTransientNetworkError(error)) {
            break;
          }
          // Drop malformed legacy queue entry to avoid permanent deadlock
          removeOfflineQueueItem(item.id);
        }
      }

      for (const tItem of teacherQueue) {
        try {
          await createTeacherApplicationDoc(tItem.application);
          removeOfflineTeacherQueueItem(tItem.id);
          synced += 1;
        } catch (error) {
          if (isTransientNetworkError(error)) {
            break;
          }
          removeOfflineTeacherQueueItem(tItem.id);
        }
      }

      const remaining = loadOfflineQueue().length + loadOfflineTeacherQueue().length;
      set({ pendingSyncCount: remaining });
      if (synced > 0) {
        get().addToast('success', `${synced} demande(s) hors ligne synchronisée(s).`);
      }
      return synced;
    } finally {
      isSyncingOffline = false;
    }
  },

  addToast: (type, message) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4500);
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  init: () => {
    let roleUnsubs: (() => void)[] = [];

    const unsubCourses = subscribePublicCourses(
      (liveCourses) => {
        if (liveCourses.length > 0) {
          liveCoursesHydrated = true;
        }
        if (get().isDemoMode) return;
        if (liveCourses.length > 0 || liveCoursesHydrated) {
          set({ courses: liveCourses });
          saveSandboxState({ ...loadSandboxState(), courses: liveCourses });
        }
      },
      () => {
        // Fallback already seeded in state
      }
    );

    const unsubCategories = subscribeCategories(
      (liveCategories) => {
        if (liveCategories.length > 0) {
          liveCategoriesHydrated = true;
        }
        if (get().isDemoMode) return;
        if (liveCategories.length > 0 || liveCategoriesHydrated) {
          set({ categories: liveCategories });
          saveSandboxState({ ...loadSandboxState(), categories: liveCategories });
        }
      },
      () => {
        // Fallback already seeded in state
      }
    );

    const unsubLevels = subscribeSchoolLevels(
      (liveLevels) => {
        if (liveLevels.length > 0) {
          liveLevelsHydrated = true;
        }
        if (get().isDemoMode) return;
        if (liveLevels.length > 0 || liveLevelsHydrated) {
          set({ schoolLevels: liveLevels });
          saveSandboxState({ ...loadSandboxState(), schoolLevels: liveLevels });
        }
      },
      () => {
        // Fallback already seeded in state
      }
    );

    const unsubSettings = subscribeSiteSettings((liveSettings) => {
      if (get().isDemoMode || !liveSettings) return;
      set((s) => {
        const merged = { ...s.settings, ...liveSettings };
        saveSandboxState({ ...loadSandboxState(), settings: merged });
        return { settings: merged };
      });
    });

    const handleOnline = () => {
      void get().syncOfflineQueue();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
    }

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      roleUnsubs.forEach((u) => u());
      roleUnsubs = [];

      if (fbUser) {
        localStorage.removeItem(DEMO_ROLE_KEY);
        try {
          const profile = await upsertUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'Utilisateur',
          });
          set({
            authReady: true,
            isLiveFirebase: true,
            isDemoMode: false,
            user: profile,
          });

          if (profile.role === 'admin' && !autoSeedAttempted) {
            autoSeedAttempted = true;
            void seedInitialCoursesIfEmpty(
              SEED_COURSES,
              SEED_TRAINERS,
              SEED_SETTINGS,
              SEED_CATEGORIES,
              SEED_SCHOOL_LEVELS
            ).catch(() => {});
          }

          roleUnsubs = subscribeRoleCollections(profile, {
            onChildren: (children) => {
              if (!get().isDemoMode) set({ children });
            },
            onEnrollments: (enrollments) => {
              if (!get().isDemoMode) set({ enrollments });
            },
            onSessions: (sessions) => {
              if (!get().isDemoMode) set({ sessions });
            },
            onCertificates: (certificates) => {
              if (!get().isDemoMode) set({ certificates });
            },
            onNotifications: (notifications) => {
              if (!get().isDemoMode) set({ notifications });
            },
            onTrainers: (trainers) => {
              if (!get().isDemoMode) set({ trainers });
            },
            onTeacherApplications: (teacherApplications) => {
              if (!get().isDemoMode) set({ teacherApplications });
            },
            onUsers: (registeredUsers) => {
              if (!get().isDemoMode) set({ registeredUsers });
            },
          });

          void get().syncOfflineQueue();
        } catch (error) {
          set({ authReady: true, isLiveFirebase: true, isDemoMode: false });
          get().addToast(
            'error',
            formatActionError(error, 'Impossible de charger votre profil utilisateur.')
          );
        }
      } else {
        const savedDemoRole = localStorage.getItem(DEMO_ROLE_KEY) as UserRole | null;
        if (savedDemoRole && SEED_DEMO_USERS[savedDemoRole]) {
          const sandbox = loadSandboxState();
          set({
            authReady: true,
            isLiveFirebase: false,
            isDemoMode: true,
            user: SEED_DEMO_USERS[savedDemoRole],
            registeredUsers: sandbox.registeredUsers,
            categories: sandbox.categories,
            schoolLevels: sandbox.schoolLevels,
            children: sandbox.children,
            courses: sandbox.courses,
            trainers: sandbox.trainers,
            teacherApplications: sandbox.teacherApplications,
            enrollments: sandbox.enrollments,
            sessions: sandbox.sessions,
            certificates: sandbox.certificates,
            notifications: sandbox.notifications,
            settings: sandbox.settings,
          });
        } else {
          // Public visitor mode: keep live-synced courses, categories, schoolLevels & settings untouched
          set({
            authReady: true,
            isLiveFirebase: false,
            isDemoMode: false,
            user: null,
            registeredUsers: [],
            children: [],
            trainers: [],
            teacherApplications: [],
            enrollments: [],
            sessions: [],
            certificates: [],
            notifications: [],
          });
          void get().syncOfflineQueue();
        }
      }
    });

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
      }
      unsubAuth();
      unsubCourses();
      unsubCategories();
      unsubLevels();
      unsubSettings();
      roleUnsubs.forEach((u) => u());
    };
  },

  loginWithGoogle: async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      get().addToast('error', 'Connexion Google indisponible hors ligne. Utilisez un accès rapide ci-dessous.');
      return false;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      get().addToast('success', 'Connexion Google réussie !');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erreur de connexion Google';
      if (msg.includes('unauthorized-domain')) {
        get().addToast(
          'error',
          'Domaine non autorisé dans Firebase Auth. Ajoutez votre domaine Vercel dans Console Firebase > Authentication > Domaines autorisés.'
        );
      } else if (msg.includes('popup-blocked')) {
        get().addToast(
          'error',
          'La fenêtre Google a été bloquée par votre navigateur. Autorisez les popups ou connectez-vous par email.'
        );
      } else if (msg.includes('popup-closed-by-user')) {
        get().addToast('info', 'Connexion Google annulée.');
      } else {
        get().addToast('error', `Connexion impossible : ${msg}`);
      }
      return false;
    }
  },

  loginWithEmail: async (email, password) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      get().addToast('error', 'Connexion email impossible hors ligne. Utilisez un accès rapide hors ligne.');
      return false;
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      get().addToast('success', 'Bon retour parmi nous !');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Identifiants invalides';
      if (msg.includes('operation-not-allowed')) {
        get().addToast(
          'error',
          'Activez la méthode E-mail/Mot de passe dans la console Firebase Authentication, ou utilisez Google.'
        );
      } else if (msg.includes('too-many-requests')) {
        get().addToast('error', 'Trop de tentatives. Patientez quelques instants avant de réessayer.');
      } else {
        get().addToast('error', 'Email ou mot de passe incorrect.');
      }
      return false;
    }
  },

  registerWithEmail: async ({ email, password, displayName, phone }) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      await upsertUserProfile({
        uid: cred.user.uid,
        email,
        displayName,
        phone,
        role: 'parent',
      });
      get().addToast('success', 'Compte parent créé avec succès !');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erreur lors de la création';
      if (msg.includes('operation-not-allowed')) {
        get().addToast(
          'error',
          'Activez E-mail/Mot de passe dans Firebase Console > Authentication > Sign-in method.'
        );
      } else if (msg.includes('email-already-in-use')) {
        get().addToast('error', 'Un compte existe déjà avec cet email. Connectez-vous dans l’onglet Se connecter.');
      } else if (msg.includes('weak-password')) {
        get().addToast('error', 'Mot de passe trop court (minimum 6 caractères).');
      } else {
        get().addToast('error', `Inscription impossible : ${msg}`);
      }
      return false;
    }
  },

  enterDemoMode: (role) => {
    localStorage.setItem(DEMO_ROLE_KEY, role);
    const sandbox = loadSandboxState();
    set({
      isLiveFirebase: false,
      isDemoMode: true,
      user: SEED_DEMO_USERS[role],
      ...sandbox,
    });
    const labels: Record<UserRole, string> = {
      parent: 'Espace Parent',
      formateur: 'Espace Formateur',
      admin: 'Dashboard Administrateur',
    };
    get().addToast('info', `Mode aperçu local activé : ${labels[role]}`);
  },

  logout: async () => {
    localStorage.removeItem(DEMO_ROLE_KEY);
    if (auth.currentUser) {
      await signOut(auth);
    }
    set({
      user: null,
      isLiveFirebase: false,
      isDemoMode: false,
      children: [],
      enrollments: [],
      sessions: [],
      certificates: [],
      notifications: [],
      registeredUsers: [],
      trainers: [],
      teacherApplications: [],
    });
    get().addToast('info', 'Vous êtes déconnecté.');
  },

  createEnrollmentFlow: async (input) => {
    const state = get();
    const nowIso = new Date().toISOString();
    const fullName = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();
    const authUid = !state.isDemoMode ? auth.currentUser?.uid : state.user?.uid;

    const applicantUser: AppUser =
      !input.asClientLead && state.user && (state.isDemoMode || authUid === state.user.uid)
        ? state.user
        : {
            uid: `inscrit_${Date.now()}`,
            email: input.contactEmail?.trim() || 'contact@demande-client.fr',
            displayName: fullName,
            phone: input.phone.trim(),
            address: input.address.trim(),
            role: 'parent',
            createdAt: nowIso,
            updatedAt: nowIso,
          };

    const stamp = Date.now();
    const childId = `child_${stamp}`;
    const enrollmentId = `enr_${stamp}`;

    const newChild: ChildProfile = {
      id: childId,
      parentId: applicantUser.uid,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      birthDate: input.birthDate?.trim() || '2005-01-01',
      schoolLevel: input.schoolLevel.trim(),
      createdAt: nowIso,
    };

    const newEnrollment: Enrollment = {
      id: enrollmentId,
      parentId: applicantUser.uid,
      parentName: applicantUser.displayName,
      parentEmail: input.contactEmail?.trim() || applicantUser.email,
      childId,
      childName: fullName,
      courseId: input.course.id,
      courseTitle: input.course.title,
      address: input.address.trim(),
      preferredSchedule: input.preferredSchedule.trim(),
      phone: input.phone.trim(),
      status: 'en_attente',
      paymentStatus: 'en_attente',
      paymentMethod: input.paymentMethod ?? 'especes',
      amount: input.course.price + (state.settings.homeFee || 0),
      progressPercent: 0,
      completedSessions: 0,
      totalSessions: input.course.sessionsCount,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const newNotif: AppNotification = {
      id: `notif_${stamp}`,
      userId: applicantUser.uid,
      title: 'Demande d’inscription enregistrée',
      message: `La demande pour ${newEnrollment.childName} (${input.course.title}) a bien été transmise. Notre équipe vous contactera rapidement.`,
      read: false,
      createdAt: nowIso,
    };

    if (state.isDemoMode) {
      const existingSandbox = loadSandboxState();
      const userExists = existingSandbox.registeredUsers.some((u) => u.uid === applicantUser.uid);
      const nextUsers = userExists
        ? existingSandbox.registeredUsers
        : [applicantUser, ...existingSandbox.registeredUsers];
      const nextState: SandboxState = {
        ...existingSandbox,
        registeredUsers: nextUsers,
        children: [newChild, ...state.children],
        enrollments: [newEnrollment, ...state.enrollments],
        notifications: [newNotif, ...state.notifications],
      };
      saveSandboxState(nextState);
      set({
        registeredUsers: nextState.registeredUsers,
        children: nextState.children,
        enrollments: nextState.enrollments,
        notifications: nextState.notifications,
      });
      get().addToast('success', 'Demande enregistrée (aperçu local).');
      return newEnrollment;
    }

    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline) {
      const updatedQueue = enqueueOfflineEnrollment({
        child: newChild,
        enrollment: newEnrollment,
        notification: newNotif,
      });
      set({ pendingSyncCount: updatedQueue.length + loadOfflineTeacherQueue().length });
      get().addToast(
        'info',
        'Enregistrée hors ligne ! Votre demande sera synchronisée automatiquement dès le retour d’internet.'
      );
      return newEnrollment;
    }

    try {
      await createEnrollmentWithChildBatch(newChild, newEnrollment);
      if (auth.currentUser) {
        try {
          await createNotificationDoc(newNotif);
        } catch {
          // Notification failure does not block enrollment
        }
      }
      get().addToast('success', 'Demande envoyée ! Notre équipe vous contactera très rapidement.');
      return newEnrollment;
    } catch (error) {
      if (isTransientNetworkError(error)) {
        const updatedQueue = enqueueOfflineEnrollment({
          child: newChild,
          enrollment: newEnrollment,
          notification: newNotif,
        });
        set({ pendingSyncCount: updatedQueue.length + loadOfflineTeacherQueue().length });
        get().addToast(
          'info',
          'Connexion instable : demande sauvegardée localement pour synchronisation.'
        );
        return newEnrollment;
      }
      get().addToast(
        'error',
        formatActionError(error, 'Impossible d’envoyer la demande d’inscription.')
      );
      return null;
    }
  },

  submitTeacherApplication: async (input) => {
    const state = get();
    const nowIso = new Date().toISOString();
    const newApp: TeacherApplication = {
      id: `tapp_${Date.now()}`,
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      ...(input.email?.trim() ? { email: input.email.trim() } : {}),
      specialty: input.specialty.trim(),
      teachingTracks: input.teachingTracks.trim(),
      cityZone: input.cityZone.trim(),
      experience: input.experience.trim(),
      availability: input.availability.trim(),
      status: 'en_attente',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (state.isDemoMode) {
      const existingSandbox = loadSandboxState();
      const nextApps = [newApp, ...existingSandbox.teacherApplications];
      saveSandboxState({ ...existingSandbox, teacherApplications: nextApps });
      set({ teacherApplications: nextApps });
      get().addToast('success', 'Candidature enseignant envoyée (aperçu local).');
      return newApp;
    }

    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline) {
      enqueueOfflineTeacherApplication(newApp);
      set({
        pendingSyncCount: loadOfflineQueue().length + loadOfflineTeacherQueue().length,
      });
      get().addToast(
        'info',
        'Candidature enregistrée hors ligne ! Elle sera transmise dès le retour du réseau.'
      );
      return newApp;
    }

    try {
      await createTeacherApplicationDoc(newApp);
      get().addToast('success', 'Candidature enseignant envoyée ! L’administration vous contactera bientôt.');
      return newApp;
    } catch (error) {
      if (isTransientNetworkError(error)) {
        enqueueOfflineTeacherApplication(newApp);
        set({
          pendingSyncCount: loadOfflineQueue().length + loadOfflineTeacherQueue().length,
        });
        get().addToast(
          'info',
          'Connexion instable : candidature sauvegardée localement pour synchronisation.'
        );
        return newApp;
      }
      get().addToast(
        'error',
        formatActionError(error, 'Impossible d’envoyer la candidature enseignant.')
      );
      return null;
    }
  },

  trainerMarkSessionDone: async (enrollmentId, summary) => {
    const state = get();
    const target = state.enrollments.find((e) => e.id === enrollmentId);
    if (!target) return false;

    const nextCompleted = Math.min(target.totalSessions, target.completedSessions + 1);
    const nextProgress = calculateProgressPercent(nextCompleted, target.totalSessions);
    const nextStatus: EnrollmentStatus = target.status === 'confirmee' ? 'en_cours' : target.status;
    const nowIso = new Date().toISOString();

    const newSession: TrainingSession = {
      id: `sess_${Date.now()}`,
      enrollmentId: target.id,
      parentId: target.parentId,
      trainerId: target.trainerUserId ?? state.user?.uid ?? 'demo_trainer_uid',
      sessionNumber: nextCompleted,
      scheduledDate: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
      status: 'effectuee',
      summary: summary || `Séance ${nextCompleted} réalisée à domicile avec succès.`,
      createdAt: nowIso,
    };

    const notif: AppNotification = {
      id: `notif_${Date.now()}`,
      userId: target.parentId,
      title: `Séance ${nextCompleted}/${target.totalSessions} effectuée`,
      message: `${target.trainerName ?? 'Votre formateur'} a validé la séance ${nextCompleted} pour ${target.childName}.`,
      read: false,
      createdAt: nowIso,
    };

    if (!state.isDemoMode) {
      try {
        await createSessionDoc(newSession);
        await updateEnrollmentDoc(enrollmentId, {
          completedSessions: nextCompleted,
          progressPercent: nextProgress,
          status: nextStatus,
        });
        try {
          await createNotificationDoc(notif);
        } catch {
          // non-blocking
        }
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Échec de validation de la séance.'));
        return false;
      }
    } else {
      const nextEnrollments = state.enrollments.map((e) =>
        e.id === enrollmentId
          ? {
              ...e,
              completedSessions: nextCompleted,
              progressPercent: nextProgress,
              status: nextStatus,
              updatedAt: nowIso,
            }
          : e
      );
      const nextState: SandboxState = {
        ...loadSandboxState(),
        enrollments: nextEnrollments,
        sessions: [newSession, ...state.sessions],
        notifications: [notif, ...state.notifications],
      };
      saveSandboxState(nextState);
      set({
        enrollments: nextState.enrollments,
        sessions: nextState.sessions,
        notifications: nextState.notifications,
      });
    }

    get().addToast('success', `Séance ${nextCompleted} marquée comme effectuée.`);
    return true;
  },

  trainerUpdateProgress: async (enrollmentId, progressPercent, notes) => {
    const state = get();
    const nowIso = new Date().toISOString();
    const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));

    if (!state.isDemoMode) {
      try {
        await updateEnrollmentDoc(enrollmentId, {
          progressPercent: clamped,
          trainerNotes: notes,
          status: 'en_cours',
        });
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer la progression.'));
        return false;
      }
    } else {
      const nextEnrollments = state.enrollments.map((e) =>
        e.id === enrollmentId
          ? { ...e, progressPercent: clamped, trainerNotes: notes, status: 'en_cours' as const, updatedAt: nowIso }
          : e
      );
      const nextState: SandboxState = { ...loadSandboxState(), enrollments: nextEnrollments };
      saveSandboxState(nextState);
      set({ enrollments: nextEnrollments });
    }
    get().addToast('success', 'Progression pédagogique enregistrée.');
    return true;
  },

  trainerCompleteTraining: async (enrollmentId, notes) => {
    const state = get();
    const target = state.enrollments.find((e) => e.id === enrollmentId);
    if (!target) return null;

    const certNumber = target.certificateNumber || generateCertificateNumber(target.id);
    const nowIso = new Date().toISOString();
    const issuedLabel = new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const cert: CertificateRecord = {
      certificateNumber: certNumber,
      enrollmentId: target.id,
      parentId: target.parentId,
      childName: target.childName,
      courseTitle: target.courseTitle,
      trainerName: target.trainerName || state.user?.displayName || 'Formateur certifié',
      issuedAtLabel: issuedLabel,
      valid: true,
      createdAt: nowIso,
    };

    const notif: AppNotification = {
      id: `notif_${Date.now()}`,
      userId: target.parentId,
      title: 'Formation terminée : Certificat généré !',
      message: `${target.childName} a terminé "${target.courseTitle}". Le certificat ${certNumber} est prêt au téléchargement.`,
      read: false,
      createdAt: nowIso,
    };

    if (!state.isDemoMode) {
      try {
        await createCertificateDoc(cert);
        await updateEnrollmentDoc(enrollmentId, {
          status: 'terminee',
          progressPercent: 100,
          completedSessions: target.totalSessions,
          trainerNotes: notes || target.trainerNotes,
          certificateNumber: certNumber,
        });
        try {
          await createNotificationDoc(notif);
        } catch {
          // non-blocking
        }
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de générer le certificat.'));
        return null;
      }
    } else {
      const nextEnrollments = state.enrollments.map((e) =>
        e.id === enrollmentId
          ? {
              ...e,
              status: 'terminee' as const,
              progressPercent: 100,
              completedSessions: e.totalSessions,
              trainerNotes: notes || e.trainerNotes,
              certificateNumber: certNumber,
              updatedAt: nowIso,
            }
          : e
      );
      const existsCert = state.certificates.some((c) => c.certificateNumber === certNumber);
      const nextCerts = existsCert ? state.certificates : [cert, ...state.certificates];
      const nextState: SandboxState = {
        ...loadSandboxState(),
        enrollments: nextEnrollments,
        certificates: nextCerts,
        notifications: [notif, ...state.notifications],
      };
      saveSandboxState(nextState);
      set({
        enrollments: nextState.enrollments,
        certificates: nextState.certificates,
        notifications: nextState.notifications,
      });
    }

    get().addToast('success', `Formation terminée ! Certificat ${certNumber} généré.`);
    return cert;
  },

  adminUpdateEnrollment: async (enrollmentId, updates) => {
    const state = get();
    const target = state.enrollments.find((e) => e.id === enrollmentId);
    if (!target) return false;

    const trainer = updates.trainerId
      ? state.trainers.find((t) => t.id === updates.trainerId)
      : undefined;

    const nowIso = new Date().toISOString();
    const nextStatus = updates.status ?? target.status;

    const notif: AppNotification | null =
      updates.status && updates.status !== target.status
        ? {
            id: `notif_${Date.now()}`,
            userId: target.parentId,
            title: `Statut mis à jour : ${getStatusLabel(nextStatus)}`,
            message: `L’inscription de ${target.childName} (${target.courseTitle}) est désormais "${getStatusLabel(nextStatus)}".`,
            read: false,
            createdAt: nowIso,
          }
        : trainer
          ? {
              id: `notif_${Date.now()}`,
              userId: target.parentId,
              title: 'Formateur assigné à votre enfant',
              message: `${trainer.fullName} (${trainer.specialty}) a été assigné pour accompagner ${target.childName} à domicile.`,
              read: false,
              createdAt: nowIso,
            }
          : null;

    if (!state.isDemoMode) {
      try {
        await updateEnrollmentDoc(enrollmentId, {
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
          ...(trainer
            ? {
                trainerId: trainer.id,
                trainerUserId: trainer.userId || trainer.id,
                trainerName: trainer.fullName,
              }
            : {}),
        });
        if (notif) {
          try {
            await createNotificationDoc(notif);
          } catch {
            // non-blocking
          }
        }
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de mettre à jour l’inscription.'));
        return false;
      }
    } else {
      const nextEnrollments = state.enrollments.map((e) =>
        e.id === enrollmentId
          ? {
              ...e,
              status: nextStatus,
              paymentStatus: updates.paymentStatus ?? e.paymentStatus,
              ...(trainer
                ? {
                    trainerId: trainer.id,
                    trainerUserId: trainer.userId || trainer.id,
                    trainerName: trainer.fullName,
                  }
                : {}),
              updatedAt: nowIso,
            }
          : e
      );
      const nextNotifs = notif ? [notif, ...state.notifications] : state.notifications;
      const nextState: SandboxState = {
        ...loadSandboxState(),
        enrollments: nextEnrollments,
        notifications: nextNotifs,
      };
      saveSandboxState(nextState);
      set({ enrollments: nextEnrollments, notifications: nextNotifs });
    }

    get().addToast('success', 'Inscription mise à jour.');
    return true;
  },

  adminGenerateCertificate: async (enrollmentId) => {
    return get().trainerCompleteTraining(enrollmentId, 'Validation administrative et certification officielle.');
  },

  adminSaveCourse: async (course) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await saveCourseDoc(course);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer cette formation.'));
        return false;
      }
    } else {
      const exists = state.courses.some((c) => c.id === course.id);
      const nextCourses = exists
        ? state.courses.map((c) => (c.id === course.id ? course : c))
        : [course, ...state.courses];
      const nextState: SandboxState = { ...loadSandboxState(), courses: nextCourses };
      saveSandboxState(nextState);
      set({ courses: nextCourses });
    }
    get().addToast('success', `Formation "${course.title}" enregistrée.`);
    return true;
  },

  adminDeleteCourse: async (courseId) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await deleteCourseDoc(courseId);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de supprimer cette formation.'));
        return false;
      }
    } else {
      const nextCourses = state.courses.filter((c) => c.id !== courseId);
      const nextState: SandboxState = { ...loadSandboxState(), courses: nextCourses };
      saveSandboxState(nextState);
      set({ courses: nextCourses });
    }
    get().addToast('info', 'Formation supprimée.');
    return true;
  },

  adminSaveCategory: async (category) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await saveCategoryDoc(category);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer cette catégorie.'));
        return false;
      }
    } else {
      const exists = state.categories.some((c) => c.id === category.id);
      const nextCategories = exists
        ? state.categories.map((c) => (c.id === category.id ? category : c))
        : [category, ...state.categories];
      const nextState: SandboxState = { ...loadSandboxState(), categories: nextCategories };
      saveSandboxState(nextState);
      set({ categories: nextCategories });
    }
    get().addToast('success', `Catégorie "${category.name}" enregistrée.`);
    return true;
  },

  adminDeleteCategory: async (categoryId) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await deleteCategoryDoc(categoryId);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de supprimer cette catégorie.'));
        return false;
      }
    } else {
      const nextCategories = state.categories.filter((c) => c.id !== categoryId);
      const nextState: SandboxState = { ...loadSandboxState(), categories: nextCategories };
      saveSandboxState(nextState);
      set({ categories: nextCategories });
    }
    get().addToast('info', 'Catégorie supprimée.');
    return true;
  },

  adminSaveSchoolLevel: async (level) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await saveSchoolLevelDoc(level);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer cette classe.'));
        return false;
      }
    } else {
      const exists = state.schoolLevels.some((l) => l.id === level.id);
      const nextLevels = exists
        ? state.schoolLevels.map((l) => (l.id === level.id ? level : l))
        : [...state.schoolLevels, level];
      const nextState: SandboxState = { ...loadSandboxState(), schoolLevels: nextLevels };
      saveSandboxState(nextState);
      set({ schoolLevels: nextLevels });
    }
    get().addToast('success', `Classe "${level.name}" enregistrée.`);
    return true;
  },

  adminDeleteSchoolLevel: async (levelId) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await deleteSchoolLevelDoc(levelId);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de supprimer cette classe.'));
        return false;
      }
    } else {
      const nextLevels = state.schoolLevels.filter((l) => l.id !== levelId);
      const nextState: SandboxState = { ...loadSandboxState(), schoolLevels: nextLevels };
      saveSandboxState(nextState);
      set({ schoolLevels: nextLevels });
    }
    get().addToast('info', 'Classe supprimée.');
    return true;
  },

  adminUpdateUserRole: async (uid, role) => {
    const state = get();
    const targetUser = state.registeredUsers.find((u) => u.uid === uid);

    if (!state.isDemoMode) {
      try {
        await updateUserRoleDoc(uid, role);
        if (role === 'formateur' && targetUser) {
          const matchedTrainer = state.trainers.find(
            (t) =>
              t.userId === uid ||
              (targetUser.email && t.email.toLowerCase() === targetUser.email.toLowerCase())
          );
          if (matchedTrainer) {
            if (matchedTrainer.userId !== uid) {
              await saveTrainerDoc({ ...matchedTrainer, userId: uid });
            }
            const linkedEnrollments = state.enrollments.filter(
              (e) => e.trainerId === matchedTrainer.id && e.trainerUserId !== uid
            );
            for (const enr of linkedEnrollments) {
              await updateEnrollmentDoc(enr.id, { trainerUserId: uid });
            }
          } else {
            await saveTrainerDoc({
              id: `trainer_${uid.slice(0, 12)}`,
              userId: uid,
              fullName: targetUser.displayName || 'Formateur',
              email: targetUser.email,
              phone: targetUser.phone && targetUser.phone.length >= 6 ? targetUser.phone : '+225 00 00 00 00',
              specialty: 'Formateur à domicile',
              cityZone: targetUser.address && targetUser.address.length >= 2 ? targetUser.address : 'À préciser',
              active: true,
              createdAt: new Date().toISOString(),
            });
          }
        }
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de modifier le rôle utilisateur.'));
        return false;
      }
    } else {
      const nowIso = new Date().toISOString();
      const nextUsers = state.registeredUsers.map((u) =>
        u.uid === uid ? { ...u, role, updatedAt: nowIso } : u
      );
      const nextState: SandboxState = { ...loadSandboxState(), registeredUsers: nextUsers };
      saveSandboxState(nextState);
      set({ registeredUsers: nextUsers });
    }
    get().addToast('success', 'Rôle utilisateur mis à jour.');
    return true;
  },

  adminSaveTrainer: async (trainer) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await saveTrainerDoc(trainer);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer ce formateur.'));
        return false;
      }
    } else {
      const exists = state.trainers.some((t) => t.id === trainer.id);
      const nextTrainers = exists
        ? state.trainers.map((t) => (t.id === trainer.id ? trainer : t))
        : [trainer, ...state.trainers];
      const nextState: SandboxState = { ...loadSandboxState(), trainers: nextTrainers };
      saveSandboxState(nextState);
      set({ trainers: nextTrainers });
    }
    get().addToast('success', `Formateur ${trainer.fullName} enregistré.`);
    return true;
  },

  adminToggleTrainerActive: async (trainerId) => {
    const state = get();
    const target = state.trainers.find((t) => t.id === trainerId);
    if (!target) return false;
    return get().adminSaveTrainer({ ...target, active: !target.active });
  },

  adminAcceptTeacherApplication: async (appId) => {
    const state = get();
    const target = state.teacherApplications.find((a) => a.id === appId);
    if (!target) return false;
    const nowIso = new Date().toISOString();

    const matchedUser = target.email
      ? state.registeredUsers.find((u) => u.email.toLowerCase() === target.email!.toLowerCase())
      : undefined;

    const cleanSlug = target.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.') || 'formateur';
    const newTrainer: Trainer = {
      id: `trainer_${target.id.replace(/^tapp_/, '')}`,
      ...(matchedUser ? { userId: matchedUser.uid } : {}),
      fullName: target.fullName,
      email: target.email || `${cleanSlug}@savoirchezvous.fr`,
      phone: target.phone,
      specialty: `${target.specialty} (${target.teachingTracks})`.slice(0, 120),
      cityZone: target.cityZone,
      active: true,
      createdAt: nowIso,
    };

    if (!state.isDemoMode) {
      try {
        await updateTeacherApplicationStatusDoc(appId, 'acceptee');
        await saveTrainerDoc(newTrainer);
        if (matchedUser && matchedUser.role === 'parent') {
          await updateUserRoleDoc(matchedUser.uid, 'formateur');
        }
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’accepter cette candidature.'));
        return false;
      }
    } else {
      const nextApps = state.teacherApplications.map((a) =>
        a.id === appId ? { ...a, status: 'acceptee' as const, updatedAt: nowIso } : a
      );
      const trainerExists = state.trainers.some((t) => t.id === newTrainer.id || t.phone === newTrainer.phone);
      const nextTrainers = trainerExists ? state.trainers : [newTrainer, ...state.trainers];
      const nextState: SandboxState = {
        ...loadSandboxState(),
        teacherApplications: nextApps,
        trainers: nextTrainers,
      };
      saveSandboxState(nextState);
      set({ teacherApplications: nextApps, trainers: nextTrainers });
    }
    get().addToast('success', `Demande acceptée : ${target.fullName} ajouté(e) à l’équipe des formateurs !`);
    return true;
  },

  adminRejectTeacherApplication: async (appId) => {
    const state = get();
    const target = state.teacherApplications.find((a) => a.id === appId);
    if (!target) return false;
    const nowIso = new Date().toISOString();

    if (!state.isDemoMode) {
      try {
        await updateTeacherApplicationStatusDoc(appId, 'refusee');
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible de refuser cette candidature.'));
        return false;
      }
    } else {
      const nextApps = state.teacherApplications.map((a) =>
        a.id === appId ? { ...a, status: 'refusee' as const, updatedAt: nowIso } : a
      );
      const nextState: SandboxState = {
        ...loadSandboxState(),
        teacherApplications: nextApps,
      };
      saveSandboxState(nextState);
      set({ teacherApplications: nextApps });
    }
    get().addToast('info', `Demande de ${target.fullName} refusée.`);
    return true;
  },

  adminSaveSettings: async (settings) => {
    const state = get();
    const updated = { ...settings, updatedAt: new Date().toISOString() };
    if (!state.isDemoMode) {
      try {
        await saveSiteSettingsDoc(updated);
      } catch (error) {
        get().addToast('error', formatActionError(error, 'Impossible d’enregistrer les paramètres.'));
        return false;
      }
    } else {
      const nextState: SandboxState = { ...loadSandboxState(), settings: updated };
      saveSandboxState(nextState);
      set({ settings: updated });
    }
    get().addToast('success', 'Paramètres de la plateforme enregistrés.');
    return true;
  },

  adminSeedFirebaseCatalog: async () => {
    try {
      const seeded = await seedInitialCoursesIfEmpty(
        SEED_COURSES,
        SEED_TRAINERS,
        SEED_SETTINGS,
        SEED_CATEGORIES,
        SEED_SCHOOL_LEVELS
      );
      if (seeded) {
        get().addToast('success', 'Catalogue, catégories et classes initialisés dans Firestore !');
      } else {
        get().addToast('info', 'Le catalogue Firestore est déjà synchronisé.');
      }
    } catch (error) {
      get().addToast('error', formatActionError(error, 'Échec de l’initialisation Firestore.'));
    }
  },

  markNotificationRead: async (notifId) => {
    const state = get();
    if (!state.isDemoMode) {
      try {
        await markNotificationReadDoc(notifId);
      } catch {
        // non-blocking
      }
    } else {
      const nextNotifs = state.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      );
      const nextState: SandboxState = { ...loadSandboxState(), notifications: nextNotifs };
      saveSandboxState(nextState);
      set({ notifications: nextNotifs });
    }
  },
}));
