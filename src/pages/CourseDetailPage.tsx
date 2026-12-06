import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatCurrency } from '../utils/businessRules';
import { SafeImage } from '../components/ui/SafeImage';
import { EASE_PRO, MotionPage } from '../components/ui/MotionPrimitives';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const courses = useAppStore((s) => s.courses);
  const settings = useAppStore((s) => s.settings);

  const course = courses.find((c) => c.id === id);

  if (!course) {
    return (
      <MotionPage className="max-w-2xl mx-auto px-4 py-8 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Formation introuvable</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Cette formation n’est plus disponible dans notre catalogue.
        </p>
        <Link
          to="/catalogue"
          className="btn-pro mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Retour aux formations</span>
        </Link>
      </MotionPage>
    );
  }

  const programSteps = course.program.length > 0 ? course.program : course.objectives;

  return (
    <MotionPage className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-3">
      <Link
        to="/catalogue"
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#1E3A8A] transition-colors min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Retour aux formations</span>
      </Link>

      <motion.article
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE_PRO }}
        className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Course Essentials */}
        <div className="lg:col-span-7 p-4 sm:p-6 space-y-3.5 order-2 lg:order-1">
          <div>
            <p className="text-xs font-semibold text-[#F97316]">
              {course.category} · {course.ageRange}
            </p>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#1E3A8A] leading-tight">
              {course.title}
            </h1>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {course.description || course.shortDescription}
          </p>

          {programSteps.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                Au programme
              </h2>
              <ul className="space-y-1.5">
                {programSteps.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-snug"
                  >
                    <span className="font-mono text-xs font-bold text-[#F97316] tabular-nums mt-0.5 shrink-0">
                      0{index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Media, Price & Direct Enrollment CTA */}
        <aside className="lg:col-span-5 bg-slate-50/70 border-b lg:border-b-0 lg:border-l border-slate-200 flex flex-col order-1 lg:order-2">
          <div className="aspect-[16/9] max-h-52 sm:max-h-56 lg:max-h-none bg-slate-100 border-b border-slate-200 overflow-hidden">
            <SafeImage
              src={course.imageUrl}
              alt={course.title}
              className="w-full h-full object-cover"
              fallbackTitle={course.title}
            />
          </div>

          <div className="p-4 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-1.5">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A8A] tabular-nums leading-none">
                {formatCurrency(course.price, settings.currency)}
              </p>
              <p className="text-xs font-semibold text-emerald-700">
                Sans paiement sur le site · L’équipe vous contacte
              </p>
              <p className="pt-1 text-xs sm:text-sm text-slate-600 inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#F97316] shrink-0" aria-hidden="true" />
                <span>
                  {course.durationHours}h · {course.sessionsCount} séances · {course.level}
                </span>
              </p>
            </div>

            <Link
              to={`/inscrire?course=${course.id}`}
              className="btn-pro w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-orange-600 px-4 py-3 text-sm font-semibold text-white min-h-[44px]"
            >
              <span>S’inscrire</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </motion.article>
    </MotionPage>
  );
}
