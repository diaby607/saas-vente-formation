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
  { number: 1, label: 'Apprenant' },
  { number: 2, label: 'Formation' },
  { number: 3, label: 'Contact' },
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
  const initialCourseId =
    (paramCourse && courses.find((c) => c.id === paramCourse)?.id) || courses[0]?.id || '';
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

  useEffect(() => {
    if (paramCourse && courses.some((c) => c.id === paramCourse)) {
      setSelectedCourseId(paramCourse);
    } else if (!courses.some((c) => c.id === selectedCourseId) && courses[0]) {
      setSelectedCourseId(courses[0].id);
    }
  }, [paramCourse, courses, selectedCourseId]);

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
      <MotionPage className="max-w-2xl mx-auto px-4 sm:px-6 py-5">
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-sm text-center space-y-4">
          <MotionSuccessBadge>
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </MotionSuccessBadge>
          <h1 className="font-display text-2xl font-bold text-[#1E3A8A]">
            Demande d’inscription envoyée
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Merci <strong>{submittedEnrollment.childName}</strong>. Notre équipe vous contactera au{' '}
            <strong>{submittedEnrollment.phone}</strong>.
          </p>

          <dl className="text-left rounded-xl border border-slate-200 bg-slate-50/60 px-4 divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Formation</dt>
              <dd className="font-semibold text-[#1E3A8A] text-right">
                {submittedEnrollment.courseTitle}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Niveau</dt>
              <dd className="font-medium text-slate-900">{childData.schoolLevel}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Téléphone</dt>
              <dd className="font-mono font-semibold text-[#1E3A8A]">
                {submittedEnrollment.phone}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Adresse</dt>
              <dd className="font-medium text-slate-900 text-right">
                {submittedEnrollment.address}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Disponibilités</dt>
              <dd className="font-medium text-slate-900 text-right">
                {submittedEnrollment.preferredSchedule}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pro w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Confirmer sur WhatsApp</span>
            </a>
            <Link
              to="/catalogue"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-700 min-h-[44px]"
            >
              Voir les formations
            </Link>
          </div>
        </div>
      </MotionPage>
    );
  }

  return (
    <MotionPage className="max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
      <div className="mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
            Inscription à une formation
          </h1>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
            {STEPS.map((s) => (
              <span
                key={s.number}
                className={step >= s.number ? 'text-[#1E3A8A] font-semibold' : 'text-slate-400'}
              >
                {s.number}. {s.label}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <motion.div
            className="h-full w-full bg-[#F97316] origin-left"
            initial={false}
            animate={{ scaleX: step / 3 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm overflow-hidden">
        <AnimatePresence mode="wait">
          {/* Step 1: Student Info */}
          {step === 1 && (
            <motion.form
              key="step-1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22, ease: EASE_PRO }}
              onSubmit={childForm.handleSubmit(handleStep1)}
              className="space-y-4"
            >
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                1. Informations de l’apprenant
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="child-firstName" className="block text-sm font-medium text-slate-700 mb-1">
                    Prénom
                  </label>
                  <input
                    id="child-firstName"
                    type="text"
                    {...childForm.register('firstName')}
                    placeholder="Ex : Kofi"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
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
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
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
                  Classe ou niveau
                </label>
                <select
                  id="child-schoolLevel"
                  {...childForm.register('schoolLevel')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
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

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="btn-pro inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white min-h-[44px]"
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
              transition={{ duration: 0.22, ease: EASE_PRO }}
              className="space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  2. Choisir la formation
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

              <div className="grid grid-cols-1 gap-2.5">
                {filteredStepCourses.map((course) => {
                  const isSelected = selectedCourse?.id === course.id;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => setSelectedCourseId(course.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'border-[#1E3A8A] bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F97316]">
                          {course.category} · {course.ageRange}
                        </p>
                        <p className="font-display text-sm sm:text-base font-bold text-slate-900 mt-0.5 truncate">
                          {course.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {course.durationHours}h · {course.sessionsCount} séances
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display text-sm sm:text-base font-bold text-[#1E3A8A] tabular-nums">
                          {formatCurrency(course.price, settings.currency)}
                        </p>
                        {isSelected && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Choisie
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    scrollTop();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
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
                  className="btn-pro inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white min-h-[44px]"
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
              transition={{ duration: 0.22, ease: EASE_PRO }}
              onSubmit={logisticsForm.handleSubmit(handleSubmitFinal)}
              className="space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2.5 border-b border-slate-100">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  3. Vos coordonnées
                </h2>
                <p className="text-xs font-semibold text-[#1E3A8A] tabular-nums">
                  {selectedCourse.title} · {formatCurrency(selectedCourse.price, settings.currency)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="wiz-phone" className="block text-sm font-medium text-slate-700 mb-1">
                    Téléphone / WhatsApp <span className="text-red-600">* (obligatoire)</span>
                  </label>
                  <input
                    id="wiz-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    {...logisticsForm.register('phone')}
                    placeholder="+223 70 00 00 00"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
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
                    placeholder="nom@exemple.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="wiz-address" className="block text-sm font-medium text-slate-700 mb-1">
                    Adresse ou Quartier
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="wiz-address"
                      type="text"
                      {...logisticsForm.register('address')}
                      placeholder="Ex : ACI 2000, Badalabougou"
                      className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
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
                    Horaires souhaités
                  </label>
                  <input
                    id="wiz-schedule"
                    type="text"
                    {...logisticsForm.register('preferredSchedule')}
                    placeholder="Ex : Mercredi 15h et Samedi matin"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
                  />
                  {logisticsForm.formState.errors.preferredSchedule && (
                    <p className="mt-1 text-xs text-red-600">
                      {logisticsForm.formState.errors.preferredSchedule.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep(2);
                    scrollTop();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Précédent</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-pro inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm min-h-[44px]"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Envoi...' : 'Envoyer la demande'}</span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </MotionPage>
  );
}
