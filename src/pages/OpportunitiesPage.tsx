import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Flag,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_OPPORTUNITIES } from '../data/demoCatalog.ts';
import { runGroundedResearchApi } from '../lib/api.ts';
import {
  OperationType,
  db,
  generateSafeId,
  handleFirestoreError,
  safeExternalHref,
} from '../lib/firebase.ts';
import type { GroundedResearchResponse, Opportunity, PageRoute } from '../types/index.ts';

interface OpportunitiesPageProps {
  onNavigate: (route: PageRoute) => void;
}

const OPPORTUNITY_TYPES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'internship', label: 'Internships' },
  { id: 'scholarship', label: 'Scholarships' },
  { id: 'fellowship', label: 'Fellowships' },
  { id: 'incubator', label: 'Incubators' },
  { id: 'competition', label: 'Competitions' },
  { id: 'grant', label: 'Grants' },
];

export function OpportunitiesPage({ onNavigate }: OpportunitiesPageProps) {
  const { firebaseUser, studentProfile } = useAuth();
  const [firestoreOpps, setFirestoreOpps] = useState<Opportunity[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');

  const [researchQuery, setResearchQuery] = useState(
    studentProfile?.interests?.[0]
      ? `student ${studentProfile.interests[0]} internships scholarships fellowships`
      : 'undergraduate tech internships scholarships and startup fellowships'
  );
  const [researchLocation, setResearchLocation] = useState(
    studentProfile ? `${studentProfile.city}, ${studentProfile.country}` : ''
  );
  const [researchCategory, setResearchCategory] = useState('scholarships & internships');
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchData, setResearchData] = useState<GroundedResearchResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadOpps = async () => {
      try {
        const snap = await getDocs(collection(db, 'opportunities'));
        if (!mounted) return;
        setFirestoreOpps(snap.docs.slice(0, 60).map((d) => d.data() as Opportunity));
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'opportunities');
        }
      }
    };
    void loadOpps();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredOpps = useMemo(() => {
    const all = [...firestoreOpps, ...DEMO_OPPORTUNITIES];
    return all.filter((opp) => {
      if (typeFilter !== 'all' && opp.type !== typeFilter) return false;
      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        return (
          opp.title.toLowerCase().includes(q) ||
          opp.organizationName.toLowerCase().includes(q) ||
          opp.location.toLowerCase().includes(q) ||
          opp.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [firestoreOpps, typeFilter, searchFilter]);

  const handleResearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (researchQuery.trim().length < 3) return;
    setResearchLoading(true);
    setResearchError(null);
    setSavedNotice(null);
    try {
      const res = await runGroundedResearchApi({
        query: researchQuery.trim(),
        category: researchCategory,
        location: researchLocation.trim() || undefined,
      });
      setResearchData(res);
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : 'Unable to complete grounded opportunity search.'
      );
    } finally {
      setResearchLoading(false);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!firebaseUser || !researchData) return;
    const id = generateSafeId('res');
    try {
      await setDoc(doc(db, 'savedResearch', id), {
        id,
        userId: firebaseUser.uid,
        query: researchData.query.slice(0, 300),
        category: researchData.category.slice(0, 80),
        results: researchData.items.slice(0, 20),
        groundingSources: researchData.groundingChunks.slice(0, 25),
        researchDate: researchData.researchDate,
        createdAt: serverTimestamp(),
      });
      setSavedNotice('Opportunity research saved to your Progress & Research history.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `savedResearch/${id}`);
    }
  };

  const handleReportOpportunity = async (oppId: string) => {
    if (!firebaseUser || reportReason.trim().length < 5) return;
    const reportId = generateSafeId('rep');
    try {
      await setDoc(doc(db, 'reports', reportId), {
        id: reportId,
        reporterId: firebaseUser.uid,
        targetType: 'opportunity',
        targetId: oppId,
        reason: reportReason.trim().slice(0, 2000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportNotice('Report logged for administrator review.');
      setReportingId(null);
      setReportReason('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Grounded Live Research Console */}
      <div className="stitch-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-white">
              Live Opportunity Research (Google Search Grounded)
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Discover real scholarships, internships, competitions, grants, and incubators with
              verified source URLs, eligibility details, and research dates. Unknown deadlines or
              rules are never fabricated.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('org-portal')}
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-smooth whitespace-nowrap shrink-0"
          >
            Publish via Organization Portal
          </button>
        </div>

        <form
          onSubmit={(e) => void handleResearchSubmit(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="md:col-span-5">
            <label className="block text-xs text-slate-400 mb-1">Opportunity Topic</label>
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              placeholder="e.g., renewable energy undergraduate scholarships"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-400 mb-1">Category</label>
            <select
              value={researchCategory}
              onChange={(e) => setResearchCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
            >
              <option value="scholarships & internships">Scholarships & Internships</option>
              <option value="competitions & hackathons">Competitions & Hackathons</option>
              <option value="startup incubators & grants">Incubators & Grants</option>
              <option value="training programs & fellowships">Training & Fellowships</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Location (Optional)</label>
            <input
              type="text"
              value={researchLocation}
              onChange={(e) => setResearchLocation(e.target.value)}
              placeholder="e.g., Global or Berlin"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
            />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={researchLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {researchLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Research
            </button>
          </div>
        </form>

        {researchError && (
          <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-200">
            {researchError}
          </div>
        )}
        {savedNotice && (
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
            {savedNotice}
          </div>
        )}

        {researchData && (
          <div className="space-y-4 pt-3 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400 font-mono">
                Google Search Grounded · Researched {researchData.researchDate}
              </div>
              <button
                type="button"
                onClick={() => void handleSaveSnapshot()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white"
              >
                <BookmarkCheck className="w-3.5 h-3.5" /> Save Research Snapshot
              </button>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{researchData.summary}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {researchData.items.map((item, idx) => {
                const safeUrl = safeExternalHref(item.officialWebsite);
                return (
                  <div
                    key={idx}
                    className="p-5 rounded-xl bg-[#080D1C] border border-slate-800 space-y-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-blue-400">
                        {item.category} · {item.location} · Researched {item.researchDate}
                      </div>
                      <h3 className="font-display font-semibold text-base text-white">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                    <div className="space-y-1.5 text-xs text-slate-400 pt-2 border-t border-slate-800/70">
                      <div>
                        <span className="text-slate-500">Eligibility:</span> {item.eligibility}
                      </div>
                      <div>
                        <span className="text-slate-500">Deadline:</span> {item.deadline}
                      </div>
                      <div>
                        <span className="text-slate-500">How to Apply:</span>{' '}
                        {item.applicationInstructions}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          Official Website <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {item.sourceLinks.slice(0, 2).map((src, sIdx) => {
                        const safeSrc = safeExternalHref(src);
                        if (!safeSrc) return null;
                        return (
                          <a
                            key={sIdx}
                            href={safeSrc}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
                          >
                            Source {sIdx + 1} <ArrowUpRight className="w-3 h-3" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Directory & Demo Listings */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90">
            {OPPORTUNITY_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
                  typeFilter === t.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filter opportunities..."
            className="px-3.5 py-2 rounded-xl bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-xs text-white w-full md:w-64"
          />
        </div>

        {reportNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
            {reportNotice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredOpps.map((opp) => {
            const safeOfficial = safeExternalHref(opp.officialUrl);
            return (
              <div
                key={opp.id}
                className="surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span className="capitalize text-blue-400">{opp.type}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        opp.isDemo
                          ? 'text-amber-300'
                          : opp.verificationStatus === 'verified'
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                      }
                    >
                      {opp.isDemo
                        ? 'DEMO DATA'
                        : opp.verificationStatus === 'verified'
                        ? 'Verified Listing'
                        : 'Pending Verification'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{opp.researchDate}</span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">{opp.title}</h3>
                    <div className="text-xs text-slate-400 mt-0.5">{opp.organizationName}</div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{opp.description}</p>

                  <div className="space-y-1.5 text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{opp.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>Deadline: {opp.deadline || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Eligibility:</span> {opp.eligibility}
                    </div>
                    <div>
                      <span className="text-slate-500">Application Steps:</span>{' '}
                      {opp.applicationInstructions}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  {safeOfficial ? (
                    <a
                      href={safeOfficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      Apply on Official Website <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {opp.isDemo ? 'Sample listing — use Live Research above' : 'See application steps'}
                    </span>
                  )}

                  {!opp.isDemo && (
                    <button
                      type="button"
                      onClick={() => setReportingId(reportingId === opp.id ? null : opp.id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
                    >
                      <Flag className="w-3 h-3" /> Report
                    </button>
                  )}
                </div>

                {reportingId === opp.id && (
                  <div className="pt-2 space-y-2">
                    <textarea
                      rows={2}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe issue with this opportunity..."
                      className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReportOpportunity(opp.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white"
                    >
                      Submit Report
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
