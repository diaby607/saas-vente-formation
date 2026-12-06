import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PhoneCall,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { childStepSchema, logisticsStepSchema } from '../utils/validation';
import { formatCurrency, sortSchoolLevels } from '../utils/businessRules';
import {
  EASE_PRO,
  MotionPage,
  MotionSuccessBadge,
} from '../components/ui/MotionPrimitives';
import type { z } from 'zod';
import type { Enrollment } from '../types/domain';

type ChildStepValues = z.infer<typeof childStepSchema>;
type LogisticsStepValues = z.infer<typeof logisticsStepSchema>;

const STEPS = [
  { number: 1, label: 'Vos informations' },
  { number: 2, label: 'Formation' },
  { number: 3, label: 'Coordonnées & Envoi' },
];

export function EnrollWizardPage() {
  const [searchParams] = useSearchParams();

  const allCourses = useAppStore((s) => s.courses);
  const courses = useMemo(() => allCourses.filter((c) => c.active), [allCourses]);
  const allCategories = useAppStore((s) => s.categories);
  const categories = useMemo(() => allCategories.filter((c) => c.active), [allCategories]);
  const allLevels = useAppStore((s) => s.schoolLevels);
  const schoolLevels = useMemo(() => sortSchoolLevels(allLevels, true), [allLevels]);
  const settings = useAppStore((s) => s.settings);
  const user = useAppStore((s) => s.user);
  const createEnrollmentFlow = useAppStore((s) => s.createEnrollmentFlow);

  const paramCourse = searchParams.get('course');
  const paramLevel = searchParams.get('level');
  const initialCourseId = (paramCourse && courses.find((c) => c.id === paramCourse)?.id) || courses[0]?.id || '';
  const initialLevel =
    (paramLevel && schoolLevels.find((l) => l.name === paramLevel)?.name) ||
    schoolLevels[0]?.name ||
    '5ème';

  const [step, setStep] = useState(1);
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);
  const [courseCatFilter, setCourseCatFilter] = useState<string>('Toutes');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEnrollment, setSubmittedEnrollment] = useState<Enrollment | null>(null);

  const [childData, setChildData] = useState<ChildStepValues>({
    firstName: '',
    lastName: '',
    birthDate: '',
    schoolLevel: initialLevel,
  });

  const childForm = useForm<ChildStepValues>({
    resolver: zodResolver(childStepSchema),
    defaultValues: childData,
  });

  const logisticsForm = useForm<LogisticsStepValues>({
    resolver: zodResolver(logisticsStepSchema),
    defaultValues: {
      address: user?.address || '',
      preferredSchedule: '',
      phone: user?.phone || '',
      email: user?.email || '',
    },
  });

  // Sync URL params and live Firestore courses
  useEffect(() => {
    if (paramCourse && courses.some((c) => c.id === paramCourse)) {
      setSelectedCourseId(paramCourse);
    } else if (!courses.some((c) => c.id === selectedCourseId) && courses[0]) {
      setSelectedCourseId(courses[0].id);
    }
  }, [paramCourse, courses, selectedCourseId]);

  // Sync URL ?level= or live Firestore levels
  useEffect(() => {
    const matched =
      (paramLevel && schoolLevels.find((l) => l.name === paramLevel)?.name) ||
      (schoolLevels.some((l) => l.name === childForm.getValues('schoolLevel'))
        ? undefined
        : schoolLevels[0]?.name);
    if (matched) {
      childForm.setValue('schoolLevel', matched);
      setChildData((prev) => ({ ...prev, schoolLevel: matched }));
    }
  }, [paramLevel, schoolLevels, childForm]);

  // Sync signed-in user fields if untouched
  useEffect(() => {
    if (!user) return;
    if (!logisticsForm.getValues('phone') && user.phone) {
      logisticsForm.setValue('phone', user.phone);
    }
    if (!logisticsForm.getValues('address') && user.address) {
      logisticsForm.setValue('address', user.address);
    }
    if (!logisticsForm.getValues('email') && user.email) {
      logisticsForm.setValue('email', user.email);
    }
  }, [user, logisticsForm]);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const filteredStepCourses = useMemo(() => {
    if (courseCatFilter === 'Toutes') return courses;
    return courses.filter((c) => c.category === courseCatFilter);
  }, [courses, courseCatFilter]);

  const scrollTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStep1 = (values: ChildStepValues) => {
    setChildData(values);
    setStep(2);
    scrollTop();
  };

  const handleSubmitFinal = async (values: LogisticsStepValues) => {
    if (!selectedCourse) return;
    setSubmitting(true);
    const enrollment = await createEnrollmentFlow({
      firstName: childData.firstName,
      lastName: childData.lastName,
      birthDate: childData.birthDate || '2005-01-01',
      schoolLevel: childData.schoolLevel,
      course: selectedCourse,
      address: values.address,
      preferredSchedule: values.preferredSchedule,
      phone: values.phone,
      contactEmail: values.email,
      paymentMethod: 'especes',
    });
    setSubmitting(false);
    if (enrollment) {
      setSubmittedEnrollment(enrollment);
      scrollTop();
    }
  };

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^0-9]/g, '');

  if (submittedEnrollment) {
    const waText = encodeURIComponent(
      `Bonjour, je viens d'envoyer ma demande d'inscription pour ${submittedEnrollment.childName} (${submittedEnrollment.courseTitle}). Mon numéro : ${submittedEnrollment.phone}.`
    );
    return (
      <MotionPage className="max-w-2xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6 shadow-sm text-center space-y-3">
          <MotionSuccessBadge>
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </MotionSuccessBadge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A8A]">
            Demande d’inscription envoyée !
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
            Merci <strong>{submittedEnrollment.childName}</strong>. Vous n’avez rien à payer sur le site : notre équipe a bien reçu vos informations et vous contactera très rapidement par téléphone ou WhatsApp au{' '}
            <strong>{submittedEnrollment.phone}</strong>.
          </p>

          <dl className="text-left rounded-2xl border border-slate-200 bg-slate-50/60 px-4 sm:px-5 divide-y divide-slate-100 text-sm">
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Référence dossier</dt>
              <dd className="font-mono text-xs sm:text-sm font-semibold text-slate-900 sm:text-right">
                {submittedEnrollment.id}
              </dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Formation choisie</dt>
              <dd className="font-semibold text-[#1E3A8A] sm:text-right">
                {submittedEnrollment.courseTitle}
              </dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Classe / Niveau</dt>
              <dd className="font-medium text-slate-900">{childData.schoolLevel}</dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Quartier / Adresse</dt>
              <dd className="font-medium text-slate-900 sm:text-right">
                {submittedEnrollment.address}
              </dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Disponibilités</dt>
              <dd className="font-medium text-slate-900 sm:text-right">
                {submittedEnrollment.preferredSchedule}
              </dd>
            </div>
          </dl>

          {!user && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-700">
                Vous souhaitez suivre l’avancement des séances et télécharger votre certificat en ligne ? Créez votre compte avec le même email.
              </p>
              <Link
                to="/connexion?mode=register"
                className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#1E3A8A] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white min-h-[38px]"
              >
                Créer un compte pour suivre mon dossier
              </Link>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pro w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white min-h-[48px]"
            >
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
              <span>Envoyer le récapitulatif WhatsApp</span>
            </a>
            <Link
              to="/catalogue"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 hover:bg-slate-50 px-6 py-3.5 text-sm font-semibold text-slate-700 min-h-[48px]"
            >
              Voir les formations
            </Link>
          </div>
        </div>
      </MotionPage>
    );
  }

  return (
    <MotionPage className="max-w-3xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
      <div className="mb-3.5">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
          S’inscrire à une formation
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
          Aucun paiement en ligne requis : laissez simplement vos informations et notre équipe vous contactera après validation.
        </p>

        {/* Animated GPU Progress Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-medium text-slate-600 mb-1.5">
            {STEPS.map((s) => (
              <span
                key={s.number}
                className={`transition-colors duration-200 ${
                  step >= s.number ? 'text-[#1E3A8A] font-semibold' : 'text-slate-400'
                }`}
              >
                {s.number}. {s.label}
              </span>
            ))}
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <motion.div
              className="h-full w-full bg-[#F97316] origin-left"
              initial={false}
              animate={{ scaleX: step / 3 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm overflow-hidden">
        <AnimatePresence mode="wait">
          {/* Step 1: Student / Applicant Info */}
          {step === 1 && (
            <motion.form
              key="step-1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: EASE_PRO }}
              onSubmit={childForm.handleSubmit(handleStep1)}
              className="space-y-3.5"
            >
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                Étape 1 : Informations de l’apprenant ou de l’élève
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label htmlFor="child-firstName" className="block text-sm font-medium text-slate-700 mb-1">
                    Prénom
                  </label>
                  <input
                    id="child-firstName"
                    type="text"
                    {...childForm.register('firstName')}
                    placeholder="Ex : Kofi"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {childForm.formState.errors.firstName && (
                    <p className="mt-1 text-xs text-red-600">
                      {childForm.formState.errors.firstName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="child-lastName" className="block text-sm font-medium text-slate-700 mb-1">
                    Nom de famille
                  </label>
                  <input
                    id="child-lastName"
                    type="text"
                    {...childForm.register('lastName')}
                    placeholder="Ex : Diallo"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {childForm.formState.errors.lastName && (
                    <p className="mt-1 text-xs text-red-600">
                      {childForm.formState.errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="child-schoolLevel" className="block text-sm font-medium text-slate-700 mb-1">
                  Classe / Niveau (ou Formation Pro)
                </label>
                <select
                  id="child-schoolLevel"
                  {...childForm.register('schoolLevel')}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                >
                  {schoolLevels.map((lvl) => (
                    <option key={lvl.id} value={lvl.name}>
                      {lvl.name}
                    </option>
                  ))}
                </select>
                {childForm.formState.errors.schoolLevel && (
                  <p className="mt-1 text-xs text-red-600">
                    {childForm.formState.errors.schoolLevel.message}
                  </p>
                )}
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="btn-pro inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-6 py-3 text-sm font-semibold text-white min-h-[48px]"
                >
                  <span>Continuer</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.form>
          )}

          {/* Step 2: Course Selection */}
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: EASE_PRO }}
              className="space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Étape 2 : Choisir la formation
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {['Toutes', ...categories.map((c) => c.name)].map((catName) => (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => setCourseCatFilter(catName)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        courseCatFilter === catName
                          ? 'bg-[#1E3A8A] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {catName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {filteredStepCourses.map((course) => {
                  const isSelected = selectedCourse?.id === course.id;
                  return (
                    <motion.button
                      key={course.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      transition={{ duration: 0.15 }}
                      onClick={() => setSelectedCourseId(course.id)}
                      className={`w-full text-left rounded-2xl border p-4 transition-colors flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'border-[#1E3A8A] bg-blue-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-medium text-[#F97316]">
                          {course.category} · {course.ageRange}
                        </p>
                        <p className="font-display text-base font-bold text-slate-900 mt-0.5">
                          {course.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {course.durationHours}h ({course.sessionsCount} séances)
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display text-base font-bold text-[#1E3A8A] tabular-nums">
                          {formatCurrency(course.price, settings.currency)}
                        </p>
                        {isSelected && (
                          <motion.span
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                            Sélectionnée
                          </motion.span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    scrollTop();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 sm:px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[46px]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Précédent</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep(3);
                    scrollTop();
                  }}
                  className="btn-pro inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-5 sm:px-6 py-3 text-sm font-semibold text-white min-h-[46px]"
                >
                  <span>Continuer</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Contact Details & Submit */}
          {step === 3 && selectedCourse && (
            <motion.form
              key="step-3"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: EASE_PRO }}
              onSubmit={logisticsForm.handleSubmit(handleSubmitFinal)}
              className="space-y-3.5"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">
                Étape 3 : Vos coordonnées pour être contacté
              </h2>

              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3">
                <PhoneCall className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs sm:text-sm text-slate-700">
                  <p className="font-semibold text-[#1E3A8A]">
                    Inscription sans paiement sur le site
                  </p>
                  <p className="mt-0.5">
                    Formation sélectionnée : <strong>{selectedCourse.title}</strong> ({childData.firstName} {childData.lastName} · {childData.schoolLevel}). Notre équipe vous contactera après validation.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wiz-phone" className="block text-sm font-medium text-slate-700 mb-1">
                    Téléphone / WhatsApp
                  </label>
                  <input
                    id="wiz-phone"
                    type="tel"
                    {...logisticsForm.register('phone')}
                    placeholder="+225 07 09 11 22 33"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                  {logisticsForm.formState.errors.phone && (
                    <p className="mt-1 text-xs text-red-600">
                      {logisticsForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="wiz-email" className="block text-sm font-medium text-slate-700 mb-1">
                    Email <span className="text-xs text-slate-400">(optionnel)</span>
                  </label>
                  <input
                    id="wiz-email"
                    type="email"
                    {...logisticsForm.register('email')}
                    placeholder="nom@exemple.fr"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wiz-address" className="block text-sm font-medium text-slate-700 mb-1">
                  Adresse ou Quartier
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" aria-hidden="true" />
                  <input
                    id="wiz-address"
                    type="text"
                    {...logisticsForm.register('address')}
                    placeholder="Ex : Cocody Riviera 3, Résidence Les Lauriers"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>
                {logisticsForm.formState.errors.address && (
                  <p className="mt-1 text-xs text-red-600">
                    {logisticsForm.formState.errors.address.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="wiz-schedule" className="block text-sm font-medium text-slate-700 mb-1">
                  Jours, horaires souhaités ou précisions
                </label>
                <input
                  id="wiz-schedule"
                  type="text"
                  {...logisticsForm.register('preferredSchedule')}
                  placeholder="Ex : Mercredi 15h et Samedi matin"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                />
                {logisticsForm.formState.errors.preferredSchedule && (
                  <p className="mt-1 text-xs text-red-600">
                    {logisticsForm.formState.errors.preferredSchedule.message}
                  </p>
                )}
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep(2);
                    scrollTop();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 sm:px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[46px]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Précédent</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-pro inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-5 sm:px-7 py-3 text-sm font-semibold text-white shadow-sm min-h-[46px]"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Envoi en cours...' : 'Envoyer ma demande'}</span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </MotionPage>
  );
}
