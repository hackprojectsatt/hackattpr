import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Loader2, Search } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_COURSES } from '../data/demoCatalog.ts';
import { runGroundedResearchApi } from '../lib/api.ts';
import { OperationType, db, handleFirestoreError, safeExternalHref } from '../lib/firebase.ts';
import type { Course, GroundedResearchResponse, PageRoute } from '../types/index.ts';

interface CoursesPageProps {
  onNavigate: (route: PageRoute) => void;
  onOpenCourse: (course: Course) => void;
}

export function CoursesPage({ onNavigate, onOpenCourse }: CoursesPageProps) {
  const { studentProfile } = useAuth();
  const [firestoreCourses, setFirestoreCourses] = useState<Course[]>([]);
  const [filterMode, setFilterMode] = useState<'all' | 'internal' | 'external'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [liveQuery, setLiveQuery] = useState(
    studentProfile?.interests?.[0]
      ? `free or affordable ${studentProfile.interests[0]} online courses`
      : 'computer science and entrepreneurship online courses'
  );
  const [liveResults, setLiveResults] = useState<GroundedResearchResponse | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadCourses = async () => {
      try {
        const snap = await getDocs(collection(db, 'courses'));
        if (!mounted) return;
        setFirestoreCourses(snap.docs.slice(0, 50).map((d) => d.data() as Course));
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'courses');
        }
      }
    };
    void loadCourses();
    return () => {
      mounted = false;
    };
  }, []);

  const combinedCourses = useMemo(() => {
    const all = [...firestoreCourses, ...DEMO_COURSES];
    return all.filter((c) => {
      if (filterMode === 'internal' && !c.isInternal) return false;
      if (filterMode === 'external' && c.isInternal) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.provider.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [firestoreCourses, filterMode, searchTerm]);

  const handleSearchRealCourses = async (e: React.FormEvent) => {
    e.preventDefault();
    if (liveQuery.trim().length < 3) return;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await runGroundedResearchApi({
        query: liveQuery.trim(),
        category: 'courses',
      });
      setLiveResults(res);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Failed to research courses.');
    } finally {
      setLiveLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="surface-card rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 space-y-3 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-bold text-white">Course Discovery</h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Follow SCALE MAP internal demo modules inside the Learning Workspace, or search Google
            for verified external university and industry courses aligned with your budget.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D1C] border border-slate-800">
              {(['all', 'internal', 'external'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-smooth capitalize ${
                    filterMode === m ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m === 'all' ? 'All Courses' : m === 'internal' ? 'Internal Modules' : 'External'}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter catalog..."
              className="px-3.5 py-2 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-xs text-white"
            />
          </div>
        </div>
        <div className="lg:col-span-4 h-44 lg:h-auto bg-slate-900">
          <img
            src="/src/assets/images/course_systems_cover_1797066784827.jpg"
            alt="Modular systems and navigation compass illustration"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {combinedCourses.map((course) => {
          const safeExt = safeExternalHref(course.externalUrl);
          return (
            <div
              key={course.id}
              className="surface-card rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>{course.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{course.durationHours}h</span>
                  {course.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">DEMO DATA</span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{course.title}</h3>
                <div className="text-xs text-slate-400">{course.provider}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{course.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                {course.isInternal ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCourse(course);
                      onNavigate('learning-workspace');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Open in Workspace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : safeExt ? (
                  <a
                    href={safeExt}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
                  >
                    Open External Course <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">Course link pending</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Google Search Course Discovery */}
      <div className="surface-card rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-white">
            Discover Real External Courses (Google Search Grounded)
          </h3>
          <p className="text-xs text-slate-400">
            Find real current university MOOCs, certifications, and workshops with verified links.
          </p>
        </div>

        <form onSubmit={(e) => void handleSearchRealCourses(e)} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={liveQuery}
            onChange={(e) => setLiveQuery(e.target.value)}
            placeholder="e.g., Stanford CS229 machine learning course or Google Cloud Skills Boost"
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
          />
          <button
            type="submit"
            disabled={liveLoading}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {liveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search Courses
          </button>
        </form>

        {liveError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-200">
            {liveError}
          </div>
        )}

        {liveResults && (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">{liveResults.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveResults.items.map((item, idx) => {
                const href = safeExternalHref(item.officialWebsite);
                return (
                  <div key={idx} className="p-4 rounded-lg bg-[#080D1C] border border-slate-800 space-y-2">
                    <div className="text-xs text-blue-400 font-mono">
                      Researched {item.researchDate}
                    </div>
                    <h4 className="font-semibold text-sm text-white">{item.name}</h4>
                    <p className="text-xs text-slate-300">{item.description}</p>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 pt-1"
                      >
                        Visit Course Page <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
