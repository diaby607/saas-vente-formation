import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useAppStore } from '../store/useAppStore';
import { formatCurrency, sortSchoolLevels } from '../utils/businessRules';
import { SafeImage } from '../components/ui/SafeImage';
import {
  MotionCardItem,
  MotionPage,
  MotionStaggerList,
  SPRING_TAB,
} from '../components/ui/MotionPrimitives';

export function HomePage() {
  const courses = useAppStore((s) => s.courses).filter((c) => c.active);
  const storeCategories = useAppStore((s) => s.categories).filter((c) => c.active);
  const allLevels = useAppStore((s) => s.schoolLevels);
  const settings = useAppStore((s) => s.settings);

  const [activeTab, setActiveTab] = useState<string>('Toutes');

  const pedagogicalLevels = useMemo(
    () =>
      sortSchoolLevels(allLevels, true).filter(
        (l) => !l.name.toLowerCase().includes('professionnel')
      ),
    [allLevels]
  );

  const categoryTabs = useMemo(() => {
    const names = storeCategories.map((c) => c.name);
    const courseCats = courses.map((c) => c.category);
    return ['Toutes', ...Array.from(new Set([...names, ...courseCats]))];
  }, [storeCategories, courses]);

  useEffect(() => {
    if (!categoryTabs.includes(activeTab)) {
      setActiveTab('Toutes');
    }
  }, [categoryTabs, activeTab]);

  const displayedCourses = useMemo(() => {
    const byCategory =
      activeTab === 'Toutes' ? courses : courses.filter((c) => c.category === activeTab);
    return byCategory.slice(0, 6);
  }, [courses, activeTab]);

  return (
    <MotionPage className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 space-y-3.5">
      {/* Streamlined Page Header (search & full filtering live uniquely on Formations /catalogue) */}
      <div className="pb-2.5 border-b border-slate-200">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A] leading-tight">
          Nos formations disponibles
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
          Pédagogique (5ème à Terminale) · Formation Professionnelle · Inscription sans paiement en ligne
        </p>
      </div>

      {/* Category Filter Tabs with Sliding Spring Indicator */}
      <div
        role="tablist"
        aria-label="Filtrer les formations"
        className="flex items-center gap-5 sm:gap-7 border-b border-slate-200 overflow-x-auto no-scrollbar"
      >
        {categoryTabs.map((cat) => {
          const active = activeTab === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(cat)}
              className={`relative pb-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[38px] ${
                active ? 'text-[#1E3A8A]' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>{cat}</span>
              {active && (
                <motion.span
                  layoutId="home-category-underline"
                  transition={SPRING_TAB}
                  className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#1E3A8A]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Animated Course Showcase Grid (Single primary CTA per card; click card image/title for details) */}
      {displayedCourses.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Aucune formation active dans cette catégorie pour le moment.
        </div>
      ) : (
      <MotionStaggerList
        key={activeTab}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4"
      >
        {displayedCourses.map((course) => (
          <MotionCardItem
            key={course.id}
            className="card-pro group rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
          >
            <Link
              to={`/formations/${course.id}`}
              className="block aspect-[16/9] overflow-hidden bg-slate-100 relative"
            >
              <SafeImage
                src={course.imageUrl}
                alt={course.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                fallbackTitle={course.title}
              />
            </Link>

            <div className="p-3.5 sm:p-4 flex flex-col flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className="font-semibold text-[#F97316]">{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.ageRange}</span>
              </div>

              <Link
                to={`/formations/${course.id}`}
                className="mt-1 inline-flex items-start justify-between gap-2 group/title"
              >
                <h2 className="font-display text-base font-bold text-slate-900 leading-snug group-hover/title:text-[#1E3A8A] transition-colors">
                  {course.title}
                </h2>
                <ArrowRight
                  className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 opacity-0 -translate-x-1 group-hover/title:opacity-100 group-hover/title:translate-x-0 group-hover/title:text-[#1E3A8A] transition-all duration-200"
                  aria-hidden="true"
                />
              </Link>

              <p className="mt-1 text-xs text-slate-600 line-clamp-2 flex-1 leading-relaxed">
                {course.shortDescription}
              </p>

              <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-bold text-[#1E3A8A] tabular-nums">
                    {formatCurrency(course.price, settings.currency)}
                  </p>
                  <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {course.durationHours}h · {course.sessionsCount} séances
                    </span>
                  </p>
                </div>

                <Link
                  to={`/inscrire?course=${course.id}`}
                  className="btn-pro rounded-xl bg-[#F97316] hover:bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
                >
                  S’inscrire
                </Link>
              </div>
            </div>
          </MotionCardItem>
        ))}
      </MotionStaggerList>
      )}

      {/* Unique Quick Enrollment by Class Bar */}
      {pedagogicalLevels.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
        >
          <p className="text-sm font-semibold text-[#1E3A8A] shrink-0">
            Inscription rapide par classe :
          </p>
          <div className="flex flex-wrap gap-2">
            {pedagogicalLevels.map((lvl) => (
              <motion.div
                key={lvl.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.15 }}
              >
                <Link
                  to={`/inscrire?level=${encodeURIComponent(lvl.name)}`}
                  className="inline-block rounded-lg border border-slate-200 bg-[#F8FAFC] hover:border-[#1E3A8A] hover:bg-blue-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:text-[#1E3A8A] transition-colors whitespace-nowrap"
                >
                  {lvl.name}
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </MotionPage>
  );
}
