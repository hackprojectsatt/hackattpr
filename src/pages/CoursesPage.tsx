import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Loader2, Search, Sparkles } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_COURSES, FEATURED_PARTNER_COURSES } from '../data/demoCatalog.ts';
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
      ? `Bano Qabil Pakistan free ${studentProfile.interests[0]} courses and online learning`
      : 'Bano Qabil Pakistan free IT courses and campuses'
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
    const all = [...FEATURED_PARTNER_COURSES, ...firestoreCourses, ...DEMO_COURSES];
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

  const executeCourseSearch = async (queryText: string) => {
    if (queryText.trim().length < 3) return;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await runGroundedResearchApi({
        query: queryText.trim(),
        category: 'courses',
        location: studentProfile?.country || 'Pakistan',
      });
      setLiveResults(res);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Failed to research courses.');
    } finally {
      setLiveLoading(false);
    }
  };

  const handleSearchRealCourses = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeCourseSearch(liveQuery);
  };

  const handleBanoQabilLiveSearch = () => {
    const citySuffix = studentProfile?.city ? ` in ${studentProfile.city}` : '';
    const q = `Bano Qabil Pakistan free IT courses registration campuses${citySuffix}`;
    setLiveQuery(q);
    void executeCourseSearch(q);
  };

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="surface-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 space-y-3 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-bold text-white">Course Discovery</h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Follow SCALE MAP internal demo modules inside the Learning Workspace, apply to top free
            programs like Bano Qabil Pakistan, or search Google for verified university and
            industry courses.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D1C] border border-slate-800">
              {(['all', 'internal', 'external'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-smooth capitalize whitespace-nowrap ${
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

      {/* Prominent Bano Qabil Pakistan Free Courses Highlight */}
      <div className="stitch-panel rounded-2xl p-6 sm:p-8 border-emerald-500/35 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Featured Free Tech Education Spotlight</span>
              <span aria-hidden="true">·</span>
              <span>100% Free Courses Across Pakistan</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Bano Qabil Pakistan — Free IT & Digital Skills Program
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              An initiative by Alkhidmat Foundation Pakistan empowering students across Karachi,
              Lahore, Islamabad/Rawalpindi, Peshawar, and chapters nationwide with completely free
              hands-on training in Web & App Development, Graphic Design, Digital Marketing,
              E-Commerce, Freelancing, Python, and Cybersecurity.
            </p>
            <div className="text-xs text-slate-300 pt-1">
              Cost: <span className="text-emerald-300 font-semibold">100% Free</span> · Formats:{' '}
              <span className="text-white">In-Person Campuses & Online Tracks</span> · Portal:{' '}
              <span className="font-mono text-blue-300">banoqabil.pk</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <a
              href="https://banoqabil.pk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
            >
              Visit Bano Qabil Official Site
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              disabled={liveLoading}
              onClick={handleBanoQabilLiveSearch}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 bg-[#080D1C] text-xs font-medium text-white transition-smooth whitespace-nowrap"
            >
              {liveLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5 text-blue-400" />
              )}
              Research Live Batches & Campuses
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {combinedCourses.map((course) => {
          const safeExt = safeExternalHref(course.externalUrl);
          const isBanoQabil = course.id === 'featured_banoqabil_pakistan';
          return (
            <div
              key={course.id}
              className={`surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4 ${
                isBanoQabil ? 'border-emerald-500/40 bg-[#0B1826]' : ''
              }`}
            >
              <div className="space-y-2">
                <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>{course.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{course.durationHours}h</span>
                  {isBanoQabil && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-medium">FREE PROGRAM</span>
                    </>
                  )}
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

              <div className="pt-3 border-t stitch-divider flex items-center justify-between gap-2">
                {course.isInternal ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCourse(course);
                      onNavigate('learning-workspace');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Open in Workspace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : safeExt ? (
                  <a
                    href={safeExt}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                      isBanoQabil
                        ? 'text-emerald-300 hover:text-emerald-200'
                        : 'text-blue-400 hover:text-blue-300'
                    }`}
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
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-white">
            Discover Real External Courses (Google Search Grounded)
          </h3>
          <p className="text-xs text-slate-400">
            Find real current free initiatives (like Bano Qabil Pakistan), university MOOCs,
            certifications, and workshops with verified links.
          </p>
        </div>

        <form onSubmit={(e) => void handleSearchRealCourses(e)} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={liveQuery}
            onChange={(e) => setLiveQuery(e.target.value)}
            placeholder="e.g., Bano Qabil Pakistan courses or Google Cloud Skills Boost"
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
                  <div key={idx} className="p-4 rounded-xl bg-[#080D1C] border border-slate-800 space-y-2">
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
