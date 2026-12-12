import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Compass,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { analyzeStudentProfileApi, generateRoadmapApi } from '../lib/api.ts';
import { OperationType, db, generateSafeId, handleFirestoreError } from '../lib/firebase.ts';
import type { PageRoute, Roadmap, RoadmapMilestone } from '../types/index.ts';

interface ProfileAnalysisPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function ProfileAnalysisPage({ onNavigate }: ProfileAnalysisPageProps) {
  const {
    firebaseUser,
    studentProfile,
    latestAnalysis,
    setLatestAnalysis,
    activeRoadmap,
    setActiveRoadmapData,
  } = useAuth();

  const [analyzing, setAnalyzing] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  if (!studentProfile) {
    return (
      <div className="stitch-panel rounded-2xl p-10 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Complete Student Onboarding First
        </h2>
        <p className="text-sm text-slate-300">
          Gemini needs your education stage, skills, weekly availability, and ambitions before running
          a personalized profile analysis.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
        >
          Start Onboarding
        </button>
      </div>
    );
  }

  const runAnalysis = async () => {
    setError(null);
    setStatusNote(null);
    setAnalyzing(true);
    try {
      const { analysis } = await analyzeStudentProfileApi(studentProfile);
      setLatestAnalysis(analysis);
      setStatusNote('Profile diagnostic completed by Gemini.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze profile.');
    } finally {
      setAnalyzing(false);
    }
  };

  const generateAndSaveRoadmap = async () => {
    if (!firebaseUser) return;
    setError(null);
    setStatusNote(null);
    setGeneratingRoadmap(true);

    try {
      const { roadmap: generated } = await generateRoadmapApi(
        studentProfile,
        latestAnalysis || undefined
      );

      const roadmapId = generateSafeId('rm');
      const uid = firebaseUser.uid;

      const safeTitle =
        generated.title && generated.title.trim().length >= 2
          ? generated.title.trim().slice(0, 180)
          : `${studentProfile.fullName} Career Roadmap`.slice(0, 180);

      const roadmapDoc: Roadmap = {
        id: roadmapId,
        ownerId: uid,
        title: safeTitle,
        executiveSummary: String(generated.executiveSummary || '').slice(0, 4000),
        situationAnalysis: String(generated.situationAnalysis || '').slice(0, 4000),
        careerDirections: (generated.careerDirections || []).slice(0, 10).map((d) => String(d)),
        missingSkills: (generated.missingSkills || []).slice(0, 20).map((s) => String(s)),
        shortTermGoals: (generated.shortTermGoals || []).slice(0, 12).map((g) => String(g)),
        mediumTermGoals: (generated.mediumTermGoals || []).slice(0, 12).map((g) => String(g)),
        longTermGoals: (generated.longTermGoals || []).slice(0, 12).map((g) => String(g)),
        weeklyTasks: (generated.weeklyTasks || []).slice(0, 20).map((t, i) => ({
          id: String(t.id || `wt_${i + 1}`),
          week: Math.max(1, Math.round(Number(t.week || 1))),
          task: String(t.task || '').slice(0, 300),
          estimatedHours: Math.max(1, Math.round(Number(t.estimatedHours || 2))),
          completed: false,
        })),
        skillsToLearn: (generated.skillsToLearn || []).slice(0, 20),
        projectsToBuild: (generated.projectsToBuild || []).slice(0, 10),
        recommendedOrganizations: (generated.recommendedOrganizations || []).slice(0, 12),
        recommendedOpportunities: (generated.recommendedOpportunities || []).slice(0, 12),
        recommendedCourses: (generated.recommendedCourses || []).slice(0, 12),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Step 1: Archive previous roadmap if present
      if (activeRoadmap) {
        try {
          await updateDoc(doc(db, 'roadmaps', activeRoadmap.id), {
            status: 'archived',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Ignore if previous roadmap document no longer exists
        }
      }

      // Step 2: Create parent roadmap document first so milestone rules' exists(parentRoadmap) succeeds
      try {
        await setDoc(doc(db, 'roadmaps', roadmapId), roadmapDoc);
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, `roadmaps/${roadmapId}`);
      }

      // Step 3: Batch-write milestones now that parent roadmap exists in Firestore
      const validPhases = new Set(['current', 'short_term', 'medium_term', 'long_term']);
      const msBatch = writeBatch(db);
      const savedMilestones: RoadmapMilestone[] = (generated.milestones || [])
        .slice(0, 10)
        .map((m, idx) => {
          const msId = generateSafeId(`ms${idx}`);
          const phase = validPhases.has(m.phase)
            ? m.phase
            : idx === 0
            ? 'current'
            : idx < 3
            ? 'short_term'
            : idx < 5
            ? 'medium_term'
            : 'long_term';

          const rawTitle = String(m.title || '').trim();
          const milestoneTitle =
            rawTitle.length >= 2 ? rawTitle.slice(0, 180) : `Milestone ${idx + 1}`;
          const orderIndex = Math.min(
            100,
            Math.max(0, Math.round(typeof m.orderIndex === 'number' ? m.orderIndex : idx))
          );

          const milestoneObj: RoadmapMilestone = {
            id: msId,
            roadmapId,
            ownerId: uid,
            orderIndex,
            phase,
            title: milestoneTitle,
            description: String(m.description || '').slice(0, 2000),
            whyRelevant: String(m.whyRelevant || '').slice(0, 1500),
            targetDate: String(m.targetDate || 'Upcoming').slice(0, 64),
            status: idx === 0 ? 'in_progress' : 'not_started',
            tasks: (m.tasks || []).slice(0, 12).map((t, tIdx) => ({
              id: String(t.id || `task_${tIdx + 1}`),
              label: String(t.label || '').slice(0, 250),
              completed: Boolean(t.completed),
            })),
            resources: (m.resources || [])
              .slice(0, 15)
              .map((r) => String(r).slice(0, 200))
              .filter(Boolean),
            relatedOrgs: (m.relatedOrgs || [])
              .slice(0, 10)
              .map((o) => String(o).slice(0, 150))
              .filter(Boolean),
            relatedCourses: (m.relatedCourses || [])
              .slice(0, 10)
              .map((c) => String(c).slice(0, 150))
              .filter(Boolean),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          msBatch.set(doc(db, 'roadmaps', roadmapId, 'milestones', msId), milestoneObj);
          return milestoneObj;
        });

      if (savedMilestones.length > 0) {
        try {
          await msBatch.commit();
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.WRITE,
            `roadmaps/${roadmapId}/milestones`
          );
        }
      }

      setActiveRoadmapData(roadmapDoc, savedMilestones);
      setStatusNote('Personalized Life Map and milestones saved to Firestore.');
      onNavigate('life-map');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Action Panel */}
      <div className="stitch-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-white">
            Gemini Career & Profile Analysis
          </h2>
          <p className="text-sm text-slate-400">
            {studentProfile.fullName} · {studentProfile.city}, {studentProfile.country} ·{' '}
            <span className="tabular-nums">{studentProfile.weeklyHours} hrs/week</span> ·{' '}
            {studentProfile.budget}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={analyzing || generatingRoadmap}
            onClick={() => void runAnalysis()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 disabled:opacity-50 text-sm font-medium text-white transition-smooth whitespace-nowrap"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-blue-400" />
            )}
            {analyzing
              ? 'Analyzing Profile...'
              : latestAnalysis
              ? 'Re-run Profile Analysis'
              : 'Analyze My Profile'}
          </button>

          <button
            type="button"
            disabled={analyzing || generatingRoadmap}
            onClick={() => void generateAndSaveRoadmap()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
          >
            {generatingRoadmap ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Compass className="w-4 h-4" />
            )}
            {generatingRoadmap ? 'Building Roadmap...' : 'Generate Personalized Roadmap'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-200 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            disabled={analyzing || generatingRoadmap}
            onClick={() => void runAnalysis()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-400/40 hover:bg-red-500/20 text-xs font-medium text-red-100 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Analysis
          </button>
        </div>
      )}

      {statusNote && (
        <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-sm">
          {statusNote}
        </div>
      )}

      {(analyzing || generatingRoadmap) && (
        <div className="surface-card rounded-2xl p-6 flex items-center gap-4">
          <Loader2 className="w-5 h-5 text-blue-400 animate-spin shrink-0" />
          <div className="space-y-0.5 text-sm">
            <div className="font-medium text-white">
              {generatingRoadmap
                ? 'Generating personalized milestones and weekly tasks with Gemini...'
                : 'Analyzing student profile, skill gaps, and local context with Gemini...'}
            </div>
            <div className="text-xs text-slate-400">
              Typically completes within 10–15 seconds.
            </div>
          </div>
        </div>
      )}

      {!latestAnalysis && !analyzing ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-4">
          <Sparkles className="w-8 h-8 text-blue-400 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            Ready to Analyze Your Profile
          </h3>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Run Gemini analysis to inspect your strengths, best-fit career directions, missing skills,
            and immediate next steps—or jump straight to generating your interactive Life Map.
          </p>
        </div>
      ) : latestAnalysis ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 surface-card rounded-2xl p-6 space-y-5">
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  Current Situation Assessment
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {latestAnalysis.situationSummary}
                </p>
              </div>
              <div className="pt-4 border-t stitch-divider space-y-2">
                <div className="text-xs font-medium text-slate-400">Interest Alignment</div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {latestAnalysis.interestAlignment}
                </p>
              </div>
              <div className="pt-4 border-t stitch-divider space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  Resource & Capacity Calibration
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {latestAnalysis.resourceAssessment}
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 surface-card rounded-2xl p-6 space-y-5">
              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold text-white">
                  Existing Strengths
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-300">
                  {latestAnalysis.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-blue-400 tabular-nums mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t stitch-divider space-y-3">
                <h4 className="text-xs font-medium text-slate-400">Immediate Next Steps</h4>
                <ul className="space-y-2.5 text-sm text-slate-200">
                  {latestAnalysis.immediateNextSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Target className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-1" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Personalized Action Path: Where to Go, Courses to Take, Events to Attend */}
          {latestAnalysis.recommendedActionPlan && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold text-white">
                    Your Concrete Action Path: Where to Go, Courses & Events
                  </h3>
                  <p className="text-xs text-slate-400">
                    Step-by-step hubs to visit, free and targeted courses to enroll in, and events
                    to attend based on your city, goals, and budget.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* 1. Places to Go */}
                <div className="surface-card rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                      <h4 className="font-display text-base font-semibold text-white">
                        Places to Go
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('organizations')}
                      className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
                    >
                      Explore Map
                    </button>
                  </div>

                  {latestAnalysis.recommendedActionPlan.placesToGo.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Re-run profile analysis to load recommended campuses, incubators, and local hubs.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/70">
                      {latestAnalysis.recommendedActionPlan.placesToGo.map((place, idx) => (
                        <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="font-semibold text-sm text-white">{place.placeName}</div>
                          <div className="text-xs text-slate-400">
                            {place.placeType} <span aria-hidden="true">·</span> {place.cityOrArea}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{place.whyGoHere}</p>
                          <div className="text-xs text-blue-300 leading-relaxed">
                            Next step: <span className="text-slate-200">{place.howToEngage}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Courses to Take (highlighting Bano Qabil Pakistan) */}
                <div className="surface-card rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-emerald-400 shrink-0" />
                      <h4 className="font-display text-base font-semibold text-white">
                        Courses to Take
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('courses')}
                      className="text-xs text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0"
                    >
                      Course Discovery
                    </button>
                  </div>

                  {/* Highlighted Bano Qabil Free Program Callout */}
                  <div className="pb-3.5 border-b stitch-divider space-y-1.5">
                    <div className="text-xs font-medium text-emerald-300">
                      Featured Free Track · Bano Qabil Pakistan
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Looking for 100% free IT, Web/App Dev, Freelancing, or Digital Skills training
                      in Pakistan? Check Bano Qabil by Alkhidmat Foundation.
                    </p>
                    <a
                      href="https://banoqabil.pk"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 whitespace-nowrap"
                    >
                      Visit banoqabil.pk <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {latestAnalysis.recommendedActionPlan.coursesToTake.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Re-run profile analysis to load course recommendations tailored to your goals.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/70">
                      {latestAnalysis.recommendedActionPlan.coursesToTake.map((course, idx) => {
                        const isBanoQabil =
                          course.courseTitle.toLowerCase().includes('bano qabil') ||
                          course.provider.toLowerCase().includes('bano qabil') ||
                          course.provider.toLowerCase().includes('alkhidmat');
                        return (
                          <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                            <div className="font-semibold text-sm text-white">
                              {course.courseTitle}
                            </div>
                            <div className="text-xs text-slate-400">
                              <span className={isBanoQabil ? 'text-emerald-300 font-medium' : ''}>
                                {course.provider}
                              </span>{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className={isBanoQabil ? 'text-emerald-300 font-medium' : 'text-slate-300'}>
                                {course.costType}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {course.whyTakeThis}
                            </p>
                            <div className="text-xs text-blue-300 leading-relaxed">
                              How to start: <span className="text-slate-200">{course.gettingStarted}</span>
                            </div>
                            {isBanoQabil && (
                              <a
                                href="https://banoqabil.pk"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200 pt-0.5 whitespace-nowrap"
                              >
                                Apply via Bano Qabil Pakistan <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Events to Attend */}
                <div className="surface-card rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-violet-400 shrink-0" />
                      <h4 className="font-display text-base font-semibold text-white">
                        Events to Attend
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('opportunities')}
                      className="text-xs text-violet-300 hover:text-violet-200 whitespace-nowrap shrink-0"
                    >
                      Opportunities
                    </button>
                  </div>

                  {latestAnalysis.recommendedActionPlan.eventsToAttend.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Re-run profile analysis to load hackathons, workshops, and networking events.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/70">
                      {latestAnalysis.recommendedActionPlan.eventsToAttend.map((ev, idx) => (
                        <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="font-semibold text-sm text-white">{ev.eventName}</div>
                          <div className="text-xs text-slate-400">
                            {ev.eventType} <span aria-hidden="true">·</span> {ev.cadenceOrTiming}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{ev.whyAttend}</p>
                          <div className="text-xs text-violet-300 leading-relaxed">
                            How to join: <span className="text-slate-200">{ev.howToJoin}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Career Directions */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              Recommended Career Directions
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {latestAnalysis.potentialCareerDirections.map((dir, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#080E1F] border border-slate-800/80 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-white text-sm">{dir.title}</h4>
                    <span className="text-xs text-blue-400 font-medium whitespace-nowrap">
                      {dir.fitScoreLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{dir.whyItFits}</p>
                  <div className="text-xs text-slate-400 pt-1">
                    Entry Path: <span className="text-slate-200">{dir.entryPath}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing Skills */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-base font-semibold text-white">
                Priority Skill Gaps to Close
              </h3>
              <button
                type="button"
                onClick={() => void generateAndSaveRoadmap()}
                disabled={generatingRoadmap}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
              >
                Convert to Life Map <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b stitch-divider text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Skill</th>
                    <th className="py-2.5 pr-4 font-medium">Priority</th>
                    <th className="py-2.5 font-medium">Why It Matters for Your Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {latestAnalysis.missingSkills.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-4 font-medium text-white whitespace-nowrap">
                        {item.skill}
                      </td>
                      <td className="py-3 pr-4 text-xs text-violet-300 whitespace-nowrap">
                        {item.priority}
                      </td>
                      <td className="py-3 text-xs text-slate-300">{item.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
