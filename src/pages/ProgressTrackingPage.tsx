import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Compass, ExternalLink, Search } from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_COURSES } from '../data/demoCatalog.ts';
import { OperationType, db, handleFirestoreError, safeExternalHref } from '../lib/firebase.ts';
import type {
  ApplicationRecord,
  GroundedResearchItem,
  LearningProgressRecord,
  PageRoute,
} from '../types/index.ts';

interface ProgressTrackingPageProps {
  onNavigate: (route: PageRoute) => void;
}

interface SavedResearchDoc {
  id: string;
  userId: string;
  query: string;
  category: string;
  results: GroundedResearchItem[];
  groundingSources: Array<{ title: string; uri: string }>;
  researchDate: string;
}

export function ProgressTrackingPage({ onNavigate }: ProgressTrackingPageProps) {
  const { firebaseUser, studentProfile, activeRoadmap, milestones } = useAuth();
  const [courseProgress, setCourseProgress] = useState<LearningProgressRecord[]>([]);
  const [savedResearch, setSavedResearch] = useState<SavedResearchDoc[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;

    const loadAllProgress = async () => {
      try {
        const lpSnap = await getDocs(
          query(collection(db, 'learningProgress'), where('userId', '==', firebaseUser.uid))
        );
        if (mounted) {
          setCourseProgress(lpSnap.docs.map((d) => d.data() as LearningProgressRecord));
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'learningProgress');
        }
      }

      try {
        const srSnap = await getDocs(
          query(collection(db, 'savedResearch'), where('userId', '==', firebaseUser.uid))
        );
        if (mounted) {
          setSavedResearch(srSnap.docs.map((d) => d.data() as SavedResearchDoc));
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'savedResearch');
        }
      }

      try {
        const appSnap = await getDocs(
          query(collection(db, 'applications'), where('studentId', '==', firebaseUser.uid))
        );
        if (mounted) {
          setApplications(appSnap.docs.map((d) => d.data() as ApplicationRecord));
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'applications');
        }
      }
    };

    void loadAllProgress();
    return () => {
      mounted = false;
    };
  }, [firebaseUser]);

  const completedMilestones = milestones.filter((m) => m.status === 'completed').length;
  const milestonePct =
    milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

  const weeklyTasks = activeRoadmap?.weeklyTasks || [];
  const completedTasks = weeklyTasks.filter((t) => t.completed).length;
  const tasksPct =
    weeklyTasks.length > 0 ? Math.round((completedTasks / weeklyTasks.length) * 100) : 0;

  const totalWeeklyHoursPlanned = weeklyTasks.reduce((acc, t) => acc + (t.estimatedHours || 0), 0);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold text-white">Progress Tracking</h2>
        <p className="text-sm text-slate-400">
          Consolidated completion across your Life Map milestones, weekly schedule, Learning
          Workspace courses, saved research, and organization inquiries.
        </p>
      </div>

      {/* Summary Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Life Map Milestones</span>
            <span className="font-mono text-white tabular-nums">
              {completedMilestones}/{milestones.length}
            </span>
          </div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {milestonePct}%
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-blue-600" style={{ width: `${milestonePct}%` }} />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('life-map')}
            className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 pt-1"
          >
            Update Milestones <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Weekly Task Velocity</span>
            <span className="font-mono text-white tabular-nums">
              {completedTasks}/{weeklyTasks.length}
            </span>
          </div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">{tasksPct}%</div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-violet-500" style={{ width: `${tasksPct}%` }} />
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {totalWeeklyHoursPlanned} hrs planned · {studentProfile?.weeklyHours ?? 0} hrs/wk capacity
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Workspace Activity</span>
            <Compass className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {courseProgress.length} Courses · {applications.length} Inquiries
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {savedResearch.length} saved Google Search research snapshots
          </div>
          <button
            type="button"
            onClick={() => onNavigate('learning-workspace')}
            className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 pt-1"
          >
            Open Learning Workspace <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Course Progress Table */}
      <div className="surface-card rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-400" /> Course & Lesson Progress
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs text-blue-400 hover:text-blue-300"
          >
            Browse Courses
          </button>
        </div>

        {courseProgress.length === 0 ? (
          <p className="text-sm text-slate-400">
            No course progress recorded yet. Open a course inside Learning Workspace and mark a
            lesson complete or take a quiz.
          </p>
        ) : (
          <div className="space-y-3">
            {courseProgress.map((lp) => {
              const matchedDemo = DEMO_COURSES.find((c) => c.id === lp.courseId);
              const title = matchedDemo?.title || lp.courseId;
              return (
                <div
                  key={lp.id}
                  className="p-4 rounded-lg bg-[#080D1C] border border-slate-800 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-sm text-white">{title}</div>
                    <div className="font-mono text-xs text-blue-400 tabular-nums">
                      {lp.progressPercent}% · {lp.completedLessonIds.length} lessons ·{' '}
                      {lp.assignments.length} assignments
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${lp.progressPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Organization Applications & Saved Research */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Submitted Organization Inquiries
          </h3>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-400">
              You have not sent any organization inquiries yet.
            </p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-lg bg-[#080D1C] border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400">{app.orgId}</span>
                    <span className="capitalize text-blue-400 font-medium">{app.status}</span>
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2">{app.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Search className="w-4 h-4 text-violet-400" /> Saved Research History
          </h3>
          {savedResearch.length === 0 ? (
            <p className="text-sm text-slate-400">
              Save results from Live Search Research in Explore Organizations or Opportunities to
              revisit them here.
            </p>
          ) : (
            <div className="space-y-3">
              {savedResearch.map((sr) => (
                <div
                  key={sr.id}
                  className="p-4 rounded-lg bg-[#080D1C] border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white">{sr.query}</span>
                    <span className="font-mono text-[11px] text-slate-500">{sr.researchDate}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {sr.category} · {sr.results.length} results
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {sr.groundingSources.slice(0, 3).map((src, i) => {
                      const href = safeExternalHref(src.uri);
                      if (!href) return null;
                      return (
                        <a
                          key={i}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
                        >
                          {src.title} <ExternalLink className="w-3 h-3" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
