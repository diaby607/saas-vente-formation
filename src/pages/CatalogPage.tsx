import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Search } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { filterCourses, formatCurrency } from '../utils/businessRules';
import { SafeImage } from '../components/ui/SafeImage';
import {
  MotionCardItem,
  MotionPage,
  MotionStaggerList,
} from '../components/ui/MotionPrimitives';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'duration_desc';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const courses = useAppStore((s) => s.courses);
  const storeCategories = useAppStore((s) => s.categories).filter((c) => c.active);
  const settings = useAppStore((s) => s.settings);

  const [category, setCategory] = useState(searchParams.get('cat') || 'Toutes');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  useEffect(() => {
    const paramCat = searchParams.get('cat');
    const paramQuery = searchParams.get('q');
    if (paramCat) setCategory(paramCat);
    if (paramQuery !== null) setSearch(paramQuery);
  }, [searchParams]);

  const categoryOptions = useMemo(() => {
    const names = storeCategories.map((c) => c.name);
    const courseCats = courses.filter((c) => c.active).map((c) => c.category);
    return ['Toutes', ...Array.from(new Set([...names, ...courseCats]))];
  }, [storeCategories, courses]);

  const filtered = useMemo(() => {
    const base = filterCourses(courses, {
      onlyActive: true,
      category,
      search,
    });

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
  }, [courses, category, search, sortBy]);

  const hasActiveFilters = Boolean(category !== 'Toutes' || search);

  const resetFilters = () => {
    setCategory('Toutes');
    setSearch('');
    setSortBy('default');
    setSearchParams({});
  };

  return (
    <MotionPage className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
      {/* Header & Compact Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
            Catalogue des formations
          </h1>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            ({filtered.length})
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Rechercher une formation"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-[#1E3A8A] focus:outline-none min-h-[38px]"
            />
          </div>

          <select
            aria-label="Filtrer par catégorie"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none min-h-[38px]"
          >
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'Toutes' ? 'Toutes catégories' : cat}
              </option>
            ))}
          </select>

          <select
            id="catalog-sort"
            aria-label="Trier les formations"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none min-h-[38px]"
          >
            <option value="default">Recommandées</option>
            <option value="price_asc">Prix croissant</option>
            <option value="price_desc">Prix décroissant</option>
            <option value="duration_desc">Durée la plus longue</option>
          </select>
        </div>
      </div>

      {/* Uniform Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="font-display text-base font-semibold text-slate-900">
            Aucune formation trouvée
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-pro rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs sm:text-sm font-semibold text-white"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <MotionStaggerList
          key={`${category}-${search}-${sortBy}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
        >
          {filtered.map((course) => (
            <MotionCardItem
              key={course.id}
              className="card-pro group rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
            >
              <Link
                to={`/formations/${course.id}`}
                className="block aspect-[16/9] overflow-hidden bg-slate-100"
              >
                <SafeImage
                  src={course.imageUrl}
                  alt={course.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  fallbackTitle={course.title}
                />
              </Link>

              <div className="p-4 flex flex-col flex-1">
                <p className="text-xs text-slate-500 truncate">
                  <span className="font-semibold text-[#F97316]">{course.category}</span>
                  {' · '}
                  <span>{course.ageRange}</span>
                </p>

                <Link
                  to={`/formations/${course.id}`}
                  className="mt-1 inline-flex items-start justify-between gap-2 group/title"
                >
                  <h2 className="font-display text-base font-bold text-slate-900 leading-snug line-clamp-1 group-hover/title:text-[#1E3A8A] transition-colors">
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

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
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
                    className="btn-pro rounded-xl bg-[#F97316] hover:bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  >
                    S’inscrire
                  </Link>
                </div>
              </div>
            </MotionCardItem>
          ))}
        </MotionStaggerList>
      )}
    </MotionPage>
  );
}
