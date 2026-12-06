import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  GraduationCap,
  MapPin,
  MessageCircle,
  PhoneCall,
  Send,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { teacherApplicationSchema } from '../utils/validation';
import { MotionPage, MotionSuccessBadge } from '../components/ui/MotionPrimitives';
import type { z } from 'zod';
import type { TeacherApplication } from '../types/domain';

type TeacherFormValues = z.infer<typeof teacherApplicationSchema>;

const SPECIALTY_PRESETS = [
  'Mathématiques',
  'Physique',
  'Chimie',
  'Anglais',
  'Informatique & Bureautique',
  'Développement Web',
  'Infographie & Design',
  'Comptabilité & Gestion',
];

const TRACK_OPTIONS = [
  'Pédagogique (5ème à Terminale)',
  'Formation Professionnelle',
  'Pédagogique & Professionnelle',
];

export function TeacherApplyPage() {
  const settings = useAppStore((s) => s.settings);
  const submitTeacherApplication = useAppStore((s) => s.submitTeacherApplication);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<TeacherApplication | null>(null);

  const form = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherApplicationSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      specialty: '',
      teachingTracks: TRACK_OPTIONS[0],
      cityZone: '',
      experience: '',
      availability: '',
    },
  });

  const currentSpecialty = form.watch('specialty');

  const togglePreset = (preset: string) => {
    const parts = (currentSpecialty || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.includes(preset);
    const next = exists ? parts.filter((p) => p !== preset) : [...parts, preset];
    form.setValue('specialty', next.join(', '), { shouldValidate: true });
  };

  const onSubmit = async (values: TeacherFormValues) => {
    setSubmitting(true);
    const created = await submitTeacherApplication(values);
    setSubmitting(false);
    if (created) {
      setSubmitted(created);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^0-9]/g, '');

  if (submitted) {
    const waText = encodeURIComponent(
      `Bonjour, je viens d’envoyer ma candidature d’enseignant (${submitted.fullName} — ${submitted.specialty}). Mon numéro : ${submitted.phone}.`
    );

    return (
      <MotionPage className="max-w-2xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-4 sm:p-6 shadow-sm text-center space-y-3">
          <MotionSuccessBadge>
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </MotionSuccessBadge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A8A]">
            Demande enseignant envoyée !
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
            Merci <strong>{submitted.fullName}</strong>. Votre candidature a bien été transmise à l’administration qui prendra contact avec vous au{' '}
            <strong>{submitted.phone}</strong> pour valider votre profil.
          </p>

          <dl className="text-left rounded-2xl border border-slate-200 bg-slate-50/60 px-4 sm:px-5 divide-y divide-slate-100 text-sm">
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Spécialité</dt>
              <dd className="font-semibold text-[#1E3A8A] sm:text-right">{submitted.specialty}</dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Parcours</dt>
              <dd className="font-medium text-slate-900 sm:text-right">{submitted.teachingTracks}</dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Zone</dt>
              <dd className="font-medium text-slate-900 sm:text-right">{submitted.cityZone}</dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="text-slate-500">Disponibilités</dt>
              <dd className="font-medium text-slate-900 sm:text-right">{submitted.availability}</dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pro w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white min-h-[48px]"
            >
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
              <span>Transmettre sur WhatsApp</span>
            </a>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 hover:bg-slate-50 px-6 py-3.5 text-sm font-semibold text-slate-700 min-h-[48px]"
            >
              Retour à l’accueil
            </Link>
          </div>
        </div>
      </MotionPage>
    );
  }

  return (
    <MotionPage className="max-w-3xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
      <div className="mb-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F97316] mb-0.5">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          <span>Recrutement Enseignants & Formateurs</span>
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
          S’inscrire comme enseignant
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
          Remplissez ce formulaire rapide. L’administration vous contactera et validera votre demande.
        </p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3.5"
      >
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3 flex items-start gap-2.5">
          <PhoneCall className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-slate-700">
            Une fois votre inscription envoyée, notre équipe vous contacte par téléphone ou WhatsApp pour échanger et accepter votre profil.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <div>
            <label htmlFor="teacher-name" className="block text-sm font-medium text-slate-700 mb-1">
              Nom complet
            </label>
            <input
              id="teacher-name"
              type="text"
              {...form.register('fullName')}
              placeholder="Ex : Ibrahim Ouattara"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
            />
            {form.formState.errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="teacher-phone" className="block text-sm font-medium text-slate-700 mb-1">
              Téléphone / WhatsApp
            </label>
            <input
              id="teacher-phone"
              type="tel"
              {...form.register('phone')}
              placeholder="+225 07 58 19 42 10"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
            />
            {form.formState.errors.phone && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.phone.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="teacher-tracks" className="block text-sm font-medium text-slate-700 mb-1">
              Type de formation enseignée
            </label>
            <select
              id="teacher-tracks"
              {...form.register('teachingTracks')}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
            >
              {TRACK_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {form.formState.errors.teachingTracks && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.teachingTracks.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="teacher-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email <span className="text-xs text-slate-400">(optionnel)</span>
            </label>
            <input
              id="teacher-email"
              type="email"
              {...form.register('email')}
              placeholder="enseignant@exemple.fr"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="teacher-specialty" className="block text-sm font-medium text-slate-700 mb-1">
            Matières ou domaines enseignés
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {SPECIALTY_PRESETS.map((preset) => {
              const selected = (currentSpecialty || '').includes(preset);
              return (
                <motion.button
                  key={preset}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => togglePreset(preset)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    selected
                      ? 'border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </motion.button>
              );
            })}
          </div>
          <input
            id="teacher-specialty"
            type="text"
            {...form.register('specialty')}
            placeholder="Ex : Mathématiques, Physique (5ème à Terminale)"
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
          />
          {form.formState.errors.specialty && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.specialty.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="teacher-zone" className="block text-sm font-medium text-slate-700 mb-1">
              Ville / Quartiers d’intervention
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" aria-hidden="true" />
              <input
                id="teacher-zone"
                type="text"
                {...form.register('cityZone')}
                placeholder="Ex : Cocody Angré, Deux-Plateaux"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              />
            </div>
            {form.formState.errors.cityZone && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.cityZone.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="teacher-availability" className="block text-sm font-medium text-slate-700 mb-1">
              Vos disponibilités
            </label>
            <input
              id="teacher-availability"
              type="text"
              {...form.register('availability')}
              placeholder="Ex : Mercredi après-midi et Samedi"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
            />
            {form.formState.errors.availability && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.availability.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="teacher-exp" className="block text-sm font-medium text-slate-700 mb-1">
            Expérience & diplôme
          </label>
          <textarea
            id="teacher-exp"
            rows={2}
            {...form.register('experience')}
            placeholder="Ex : Licence en Mathématiques, 4 ans de cours particuliers et préparation Bac..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
          />
          {form.formState.errors.experience && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.experience.message}</p>
          )}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-[#1E3A8A]">
            Retour à l’accueil
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="btn-pro w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-7 py-3.5 text-sm font-semibold text-white shadow-sm min-h-[48px]"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Envoi en cours...' : 'Envoyer ma candidature'}</span>
          </button>
        </div>
      </form>
    </MotionPage>
  );
}
