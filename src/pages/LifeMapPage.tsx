import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';
import type { PageRoute, RoadmapMilestone } from '../types/index.ts';

interface LifeMapPageProps {
  onNavigate: (route: PageRoute) => void;
}

const PHASE_LABELS: Record<RoadmapMilestone['phase'], string> = {
  current: 'Current Position',
  short_term: 'Short-Term Foundation',
  medium_term: 'Medium-Term Traction',
  long_term: 'Long-Term Launch',
};

export function LifeMapPage({ onNavigate }: LifeMapPageProps) {
  const { activeRoadmap, milestones, setActiveRoadmapData } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  if (!activeRoadmap || milestones.length === 0) {
    return (
      <div className="stitch-panel rounded-2xl p-10 max-w-xl mx-auto text-center space-y-4">
        <Compass className="w-8 h-8 text-blue-400 mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">
          Your Life Map Awaits Generation
        </h2>
        <p className="text-sm text-slate-300">
          Run Gemini AI Analysis on your student profile to generate an interactive Life Map with
          milestones, target dates, tasks, and connected organizations.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
        >
          Go to AI Profile Analysis <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const filteredMilestones =
    phaseFilter === 'all'
      ? milestones
      : milestones.filter((m) => m.phase === phaseFilter);

  const selectedMilestone =
    milestones.find((m) => m.id === selectedId) || filteredMilestones[0] || milestones[0];

  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const pct = Math.round((completedCount / milestones.length) * 100);

  const updateMilestone = async (
    ms: RoadmapMilestone,
    patch: Partial<Pick<RoadmapMilestone, 'status' | 'tasks'>>
  ) => {
    setUpdatingId(ms.id);
    const msRef = doc(db, 'roadmaps', activeRoadmap.id, 'milestones', ms.id);
    try {
      await updateDoc(msRef, {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      const nextList = milestones.map((item) =>
        item.id === ms.id ? { ...item, ...patch } : item
      );
      setActiveRoadmapData(activeRoadmap, nextList);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `roadmaps/${activeRoadmap.id}/milestones/${ms.id}`
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleMilestoneStatus = (ms: RoadmapMilestone) => {
    const nextStatus: RoadmapMilestone['status'] =
      ms.status === 'completed'
        ? 'in_progress'
        : ms.status === 'in_progress'
        ? 'completed'
        : 'in_progress';
    void updateMilestone(ms, { status: nextStatus });
  };

  const toggleSubTask = (ms: RoadmapMilestone, taskId: string) => {
    const nextTasks = ms.tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    const allDone = nextTasks.length > 0 && nextTasks.every((t) => t.completed);
    void updateMilestone(ms, {
      tasks: nextTasks,
      status: allDone ? 'completed' : ms.status === 'not_started' ? 'in_progress' : ms.status,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Progress Bar */}
      <div className="stitch-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-blue-400 font-medium">Interactive Life Map</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {activeRoadmap.title}
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {pct}% Complete
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                {completedCount} of {milestones.length} milestones
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap-details')}
              className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white transition-smooth whitespace-nowrap"
            >
              Roadmap Details
            </button>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Interactive Phase Filter Buttons */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90">
          {[
            { id: 'all', label: 'All Phases' },
            { id: 'current', label: 'Current Position' },
            { id: 'short_term', label: 'Short-Term' },
            { id: 'medium_term', label: 'Medium-Term' },
            { id: 'long_term', label: 'Long-Term' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPhaseFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
                phaseFilter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Split: Vertical Path Timeline + Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-2">
          {filteredMilestones.map((ms, index) => {
            const isSelected = selectedMilestone.id === ms.id;
            const isCompleted = ms.status === 'completed';
            const isInProgress = ms.status === 'in_progress';
            const tasksDone = ms.tasks.filter((t) => t.completed).length;

            return (
              <div key={ms.id} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setSelectedId(ms.id)}
                  className={`w-full text-left rounded-2xl p-5 border transition-smooth ${
                    isSelected
                      ? 'surface-elevated border-blue-500/65'
                      : 'surface-card hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs text-slate-400 flex items-center gap-2">
                        <span className="font-mono text-blue-400">
                          0{ms.orderIndex + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{PHASE_LABELS[ms.phase]}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isCompleted
                              ? 'text-emerald-400'
                              : isInProgress
                              ? 'text-blue-300'
                              : 'text-slate-500'
                          }
                        >
                          {isCompleted
                            ? 'Completed'
                            : isInProgress
                            ? 'In Progress'
                            : 'Not Started'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {ms.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{ms.description}</p>
                    </div>

                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMilestoneStatus(ms);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-800 shrink-0"
                      title="Toggle milestone status"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : isInProgress ? (
                        <Clock className="w-5 h-5 text-blue-400" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500" />
                      )}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t stitch-divider flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                    <span>Target: {ms.targetDate}</span>
                    <span>
                      Tasks: {tasksDone}/{ms.tasks.length}
                    </span>
                  </div>
                </button>

                {index < filteredMilestones.length - 1 && (
                  <div className="py-1.5 text-slate-600">
                    <ArrowDown className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Milestone Inspector */}
        <div className="lg:col-span-6 stitch-panel rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                {PHASE_LABELS[selectedMilestone.phase]} ·{' '}
                <span className="font-mono">{selectedMilestone.targetDate}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                {selectedMilestone.title}
              </h3>
            </div>

            <button
              type="button"
              disabled={updatingId === selectedMilestone.id}
              onClick={() => toggleMilestoneStatus(selectedMilestone)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-smooth whitespace-nowrap shrink-0 ${
                selectedMilestone.status === 'completed'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {selectedMilestone.status === 'completed'
                ? 'Completed'
                : 'Mark Milestone Complete'}
            </button>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {selectedMilestone.description}
          </p>

          <div className="pt-4 border-t stitch-divider space-y-1.5">
            <div className="text-xs font-medium text-violet-300">
              Why This Milestone Fits Your Profile
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedMilestone.whyRelevant}
            </p>
          </div>

          {/* Tasks */}
          <div className="pt-4 border-t stitch-divider space-y-2">
            <div className="text-xs font-medium text-slate-400">Milestone Action Tasks</div>
            <div className="divide-y divide-slate-800/70">
              {selectedMilestone.tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  disabled={updatingId === selectedMilestone.id}
                  onClick={() => toggleSubTask(selectedMilestone, task.id)}
                  className="w-full flex items-start gap-3 py-3 px-2 rounded-lg hover:bg-slate-800/35 text-left transition-smooth"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <span
                    className={`text-xs ${
                      task.completed ? 'line-through text-slate-500' : 'text-slate-200'
                    }`}
                  >
                    {task.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Connected Resources, Courses, Organizations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t stitch-divider">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">Related Courses</div>
              <ul className="space-y-1 text-xs text-slate-200">
                {selectedMilestone.relatedCourses.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="text-xs text-blue-400 hover:text-blue-300 pt-1 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Explore Courses <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">Related Organizations</div>
              <ul className="space-y-1 text-xs text-slate-200">
                {selectedMilestone.relatedOrgs.map((o, i) => (
                  <li key={i}>• {o}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onNavigate('organizations')}
                className="text-xs text-blue-400 hover:text-blue-300 pt-1 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Find on Map <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {selectedMilestone.resources.length > 0 && (
            <div className="pt-4 border-t stitch-divider space-y-1.5">
              <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Key Resources
              </div>
              <ul className="space-y-1 text-xs text-slate-300">
                {selectedMilestone.resources.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
