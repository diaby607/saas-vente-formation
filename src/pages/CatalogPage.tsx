import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Clock, Search, SlidersHorizontal } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { filterCourses, formatCurrency } from '../utils/businessRules';
import { SafeImage } from '../components/ui/SafeImage';
import {
  EASE_PRO,
  MotionCardItem,
  MotionPage,
  MotionStaggerList,
  SPRING_TAB,
} from '../components/ui/MotionPrimitives';
import type { CourseLevel } from '../types/domain';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'duration_desc';

export function CatalogPage() {
  const [searchParams] = useSearchParams();
  const courses = useAppStore((s) => s.courses);
  const storeCategories = useAppStore((s) => s.categories);
  const settings = useAppStore((s) => s.settings);

  const [category, setCategory] = useState(searchParams.get('cat') || 'Toutes');
  const [levelFilter, setLevelFilter] = useState<CourseLevel | ''>('');
  const [ageFilter, setAgeFilter] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get('cat');
    const paramQuery = searchParams.get('q');
    if (paramCat) setCategory(paramCat);
    if (paramQuery !== null) setSearch(paramQuery);
  }, [searchParams]);

  const categories = useMemo(() => {
    const activeConfigured = storeCategories.filter((c) => c.active).map((c) => c.name);
    const fromCourses = courses.filter((c) => c.active).map((c) => c.category);
    const set = new Set([...activeConfigured, ...fromCourses]);
    return ['Toutes', ...Array.from(set)];
  }, [courses, storeCategories]);

  const filtered = useMemo(() => {
    const base = filterCourses(courses, {
      onlyActive: true,
      category,
      age: ageFilter ? Number(ageFilter) : null,
      maxPrice: maxPrice ? Number(maxPrice) : null,
      search,
    }).filter((c) => (levelFilter ? c.level === levelFilter : true));

    const sorted = [...base];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'duration_desc':
        sorted.sort((a, b) => b.durationHours - a.durationHours);
        break;
      default:
        break;
    }
    return sorted;
  }, [courses, category, ageFilter, maxPrice, search, levelFilter, sortBy]);

  const hasActiveFilters = Boolean(
    category !== 'Toutes' || ageFilter || maxPrice || search || levelFilter
  );

  const resetFilters = () => {
    setCategory('Toutes');
    setLevelFilter('');
    setAgeFilter('');
    setMaxPrice('');
    setSearch('');
    setSortBy('default');
  };

  const renderFiltersContent = () => (
    <div className="space-y-3">
      <div>
        <label htmlFor="catalog-search" className="block text-xs font-semibold text-slate-700 mb-1">
          Rechercher une formation
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maths, physique, web..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[40px]"
          />
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <p className="text-xs font-semibold text-slate-700 mb-1.5">Catégorie</p>
        <div className="space-y-1">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative w-full text-left px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between min-h-[38px] ${
                  active ? 'text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-cat-pill"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-lg bg-[#1E3A8A]"
                  />
                )}
                <span className="relative z-10 truncate">{cat}</span>
                {active && <Check className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <label htmlFor="catalog-level" className="block text-xs font-semibold text-slate-700 mb-1">
          Niveau
        </label>
        <select
          id="catalog-level"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as CourseLevel | '')}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[40px]"
        >
          <option value="">Tous les niveaux</option>
          <option value="Débutant">Débutant</option>
          <option value="Intermédiaire">Intermédiaire</option>
          <option value="Avancé">Avancé</option>
        </select>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <label htmlFor="catalog-age" className="block text-xs font-semibold text-slate-700 mb-1">
          Âge scolaire (ans)
        </label>
        <select
          id="catalog-age"
          value={ageFilter}
          onChange={(e) => setAgeFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[40px]"
        >
          <option value="">Tous les publics</option>
          <option value="10">Collège 5ème - 7ème (10 - 12 ans)</option>
          <option value="14">Collège 8ème - 9ème (13 - 15 ans)</option>
          <option value="17">Lycée 10ème - Terminale (16 - 18 ans)</option>
          <option value="19">Adultes & Pro (18 ans et +)</option>
        </select>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <label htmlFor="catalog-price" className="block text-xs font-semibold text-slate-700 mb-1">
          Budget indicatif max
        </label>
        <select
          id="catalog-price"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[40px]"
        >
          <option value="">Tous les tarifs</option>
          <option value="50000">Jusqu’à 50 000 {settings.currency}</option>
          <option value="70000">Jusqu’à 70 000 {settings.currency}</option>
          <option value="95000">Jusqu’à 95 000 {settings.currency}</option>
        </select>
      </div>
    </div>
  );

  return (
    <MotionPage className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 space-y-3.5">
      {/* Header & Sort */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
              Catalogue des formations
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 leading-snug">
              Parcours Pédagogiques (5ème à Terminale Sciences Expérimentales & Exactes : Maths, Physique, Chimie, Anglais) et Formations Professionnelles. Inscription sans paiement en ligne.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 min-h-[38px]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
              <span>{mobileFiltersOpen ? 'Masquer filtres' : 'Filtres'}</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-slate-600 hidden sm:inline">
                Trier :
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none min-h-[38px]"
              >
                <option value="default">Recommandées</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
                <option value="duration_desc">Durée la plus longue</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4">
          {renderFiltersContent()}
        </aside>

        {/* Animated Mobile Filters Drawer */}
        <AnimatePresence>
          {mobileFiltersOpen && (
            <motion.aside
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: EASE_PRO }}
              className="lg:hidden col-span-1 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5"
            >
              {renderFiltersContent()}
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Right Course List */}
        <div className="lg:col-span-9 space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <p className="font-medium tabular-nums">
              {filtered.length} formation(s) disponible(s)
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#1E3A8A] hover:text-[#F97316] transition-colors"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl border border-slate-200 bg-white p-12 text-center"
            >
              <p className="font-display text-lg font-semibold text-slate-900">
                Aucune formation ne correspond à ces critères
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Essayez d’élargir la catégorie, le niveau ou la recherche.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-pro mt-5 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Afficher toutes les formations
              </button>
            </motion.div>
          ) : (
            <MotionStaggerList
              key={`${category}-${levelFilter}-${ageFilter}-${maxPrice}-${sortBy}`}
              className="space-y-3"
            >
              {filtered.map((course) => (
                <MotionCardItem
                  key={course.id}
                  className="card-pro group rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col md:flex-row"
                >
                  <Link
                    to={`/formations/${course.id}`}
                    className="md:w-60 lg:w-64 aspect-[16/10] md:aspect-auto shrink-0 overflow-hidden bg-slate-100 block"
                  >
                    <SafeImage
                      src={course.imageUrl}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      fallbackTitle={course.title}
                    />
                  </Link>

                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#F97316]">{course.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.ageRange}</span>
                        <span aria-hidden="true">·</span>
                        <span>Niveau {course.level}</span>
                      </div>

                      <Link
                        to={`/formations/${course.id}`}
                        className="mt-1 inline-flex items-start gap-2 group/title"
                      >
                        <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 group-hover/title:text-[#1E3A8A] leading-snug transition-colors">
                          {course.title}
                        </h2>
                        <ArrowRight
                          className="w-4 h-4 text-slate-400 shrink-0 mt-1 opacity-0 -translate-x-1 group-hover/title:opacity-100 group-hover/title:translate-x-0 group-hover/title:text-[#1E3A8A] transition-all duration-200"
                          aria-hidden="true"
                        />
                      </Link>

                      <p className="mt-1 text-xs sm:text-sm text-slate-600 line-clamp-2">
                        {course.shortDescription}
                      </p>

                      {course.objectives.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
                          {course.objectives.slice(0, 2).map((obj) => (
                            <li key={obj} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div>
                        <p className="font-display text-lg sm:text-xl font-bold text-[#1E3A8A] tabular-nums">
                          {formatCurrency(course.price, settings.currency)}
                        </p>
                        <p className="text-xs text-slate-500 inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {course.durationHours}h · {course.sessionsCount} séances · 0 FCFA en ligne
                          </span>
                        </p>
                      </div>

                      <Link
                        to={`/inscrire?course=${course.id}`}
                        className="btn-pro rounded-xl bg-[#F97316] hover:bg-orange-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
                      >
                        S’inscrire
                      </Link>
                    </div>
                  </div>
                </MotionCardItem>
              ))}
            </MotionStaggerList>
          )}
        </div>
      </div>
    </MotionPage>
  );
}
