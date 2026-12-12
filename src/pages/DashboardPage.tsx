import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  MapPin,
  Sparkles,
  Target,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchBackendHealth } from '../lib/api.ts';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';
import type { PageRoute } from '../types/index.ts';

interface DashboardPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const {
    firebaseUser,
    studentProfile,
    activeRoadmap,
    milestones,
    setActiveRoadmapData,
  } = useAuth();
  const [health, setHealth] = useState<{
    geminiConfigured: boolean;
    firebaseConfigured: boolean;
    placesConfigured: boolean;
  } | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  useEffect(() => {
    fetchBackendHealth()
      .then((res) => setHealth(res.integrations))
      .catch(() => {});
  }, []);

  const completedMilestones = milestones.filter((m) => m.status === 'completed').length;
  const milestoneCompletionPct =
    milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

  const weeklyTasks = activeRoadmap?.weeklyTasks || [];
  const completedTasksCount = weeklyTasks.filter((t) => t.completed).length;

  const toggleWeeklyTask = async (taskId: string) => {
    if (!activeRoadmap || !firebaseUser) return;
    setUpdatingTaskId(taskId);
    const updatedTasks = weeklyTasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );

    try {
      await updateDoc(doc(db, 'roadmaps', activeRoadmap.id), {
        weeklyTasks: updatedTasks,
        updatedAt: serverTimestamp(),
      });
      setActiveRoadmapData({ ...activeRoadmap, weeklyTasks: updatedTasks }, milestones);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `roadmaps/${activeRoadmap.id}`);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Onboarding Prompt if incomplete */}
      {!studentProfile && (
        <div className="stitch-panel rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              Complete Your Student Profile to Generate Your Life Map
            </h2>
            <p className="text-sm text-slate-300">
              Tell SCALE MAP your education, skills, weekly hours, and ambitions so Gemini can build
              a tailored roadmap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap shrink-0"
          >
            Start Onboarding <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Roadmap Progress</span>
            <span className="font-mono tabular-nums text-blue-400">
              {completedMilestones}/{milestones.length}
            </span>
          </div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {milestoneCompletionPct}%
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
              style={{ width: `${milestoneCompletionPct}%` }}
            />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="text-xs text-slate-400">Weekly Action Tasks</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {completedTasksCount}/{weeklyTasks.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            Calibrated to {studentProfile?.weeklyHours ?? 0} hrs/week
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="text-xs text-slate-400">Target Skills Tracked</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {activeRoadmap?.skillsToLearn.length ?? 0}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {studentProfile?.skills.length ?? 0} existing skills logged
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="text-xs text-slate-400">Connected Location</div>
          <div className="font-display text-lg font-semibold text-white truncate">
            {studentProfile ? `${studentProfile.city}, ${studentProfile.country}` : 'Not set'}
          </div>
          <div className="text-xs text-slate-400 truncate">
            {studentProfile?.educationLevel || 'Awaiting onboarding'}
          </div>
        </div>
      </div>

      {/* Main Split: Active Roadmap Summary + Weekly Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 stitch-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="text-xs text-blue-400 font-medium">Active Life Roadmap</div>
              <h2 className="font-display text-xl font-bold text-white truncate">
                {activeRoadmap ? activeRoadmap.title : 'No Roadmap Generated Yet'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(activeRoadmap ? 'life-map' : 'analysis')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/35 text-xs font-medium text-blue-300 transition-smooth whitespace-nowrap shrink-0"
            >
              {activeRoadmap ? 'Open Life Map' : 'Generate Roadmap'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeRoadmap ? (
            <>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeRoadmap.executiveSummary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t stitch-divider">
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2.5">Short-Term Goals</div>
                  <ul className="space-y-2 text-xs text-slate-200">
                    {activeRoadmap.shortTermGoals.slice(0, 3).map((g, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="font-mono text-blue-400 tabular-nums">0{i + 1}.</span>
                        <span className="leading-relaxed">{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2.5">
                    Priority Career Directions
                  </div>
                  <ul className="space-y-2 text-xs text-slate-200">
                    {activeRoadmap.careerDirections.slice(0, 3).map((d, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="font-mono text-violet-400 tabular-nums">0{i + 1}.</span>
                        <span className="leading-relaxed">{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 text-sm text-slate-400">
              Complete onboarding and run Gemini Profile Analysis to generate your personalized goals,
              milestones, and local action steps.
            </div>
          )}
        </div>

        {/* Actionable Weekly Tasks */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-white">
              Actionable Weekly Tasks
            </h3>
            {activeRoadmap && (
              <button
                type="button"
                onClick={() => onNavigate('roadmap-details')}
                className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
              >
                Full Details
              </button>
            )}
          </div>

          {weeklyTasks.length === 0 ? (
            <p className="text-sm text-slate-400 py-6">
              Your weekly task breakdown will appear here once your roadmap is generated.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-[340px] overflow-y-auto pr-1">
              {weeklyTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  disabled={updatingTaskId === task.id}
                  onClick={() => void toggleWeeklyTask(task.id)}
                  className="w-full flex items-start gap-3 py-3 text-left hover:bg-slate-800/30 px-2 rounded-lg transition-smooth"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-xs font-medium leading-relaxed ${
                        task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {task.task}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
                      Week {task.week} · {task.estimatedHours} hrs
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('life-map')}
          className="surface-card rounded-2xl p-5 text-left hover:border-blue-500/45 transition-smooth space-y-2.5 group"
        >
          <div className="flex items-center justify-between">
            <Compass className="w-5 h-5 text-blue-400" />
            <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition-smooth" />
          </div>
          <div className="font-display font-semibold text-sm text-white">My Life Map</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Interactive node progression from current position to launch
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('organizations')}
          className="surface-card rounded-2xl p-5 text-left hover:border-blue-500/45 transition-smooth space-y-2.5 group"
        >
          <div className="flex items-center justify-between">
            <MapPin className="w-5 h-5 text-violet-400" />
            <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-violet-400 transition-smooth" />
          </div>
          <div className="font-display font-semibold text-sm text-white">
            Explore Organizations
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Live Google Maps & Places discovery + Grounded Search research
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('learning-workspace')}
          className="surface-card rounded-2xl p-5 text-left hover:border-blue-500/45 transition-smooth space-y-2.5 group"
        >
          <div className="flex items-center justify-between">
            <BookOpen className="w-5 h-5 text-blue-400" />
            <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition-smooth" />
          </div>
          <div className="font-display font-semibold text-sm text-white">Learning Workspace</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Complete lessons, quizzes, and assignments with progress tracking
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="surface-card rounded-2xl p-5 text-left hover:border-blue-500/45 transition-smooth space-y-2.5 group"
        >
          <div className="flex items-center justify-between">
            <Target className="w-5 h-5 text-violet-400" />
            <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-violet-400 transition-smooth" />
          </div>
          <div className="font-display font-semibold text-sm text-white">Opportunities</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Research real scholarships, internships, and competitions
          </p>
        </button>
      </div>

      {/* Real Integration Configuration Summary */}
      {health && (!health.geminiConfigured || !health.placesConfigured || !health.firebaseConfigured) && (
        <div className="surface-card rounded-2xl p-5 flex items-start gap-3 border-amber-500/35">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-amber-300">
              Platform Secret Configuration Notice
            </div>
            <p>
              Gemini AI: {health.geminiConfigured ? 'Configured' : 'Awaiting GEMINI_API_KEY'} ·
              Firebase: {health.firebaseConfigured ? 'Configured' : 'Awaiting Firebase setup'} ·
              Google Places: {health.placesConfigured ? 'Configured' : 'Awaiting Maps key'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
