import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Send } from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_COURSES } from '../data/demoCatalog.ts';
import { OperationType, db, handleFirestoreError, safeExternalHref } from '../lib/firebase.ts';
import type { Course, LearningProgressRecord, PageRoute } from '../types/index.ts';

interface LearningWorkspacePageProps {
  selectedCourse: Course | null;
  onSelectCourse: (course: Course) => void;
  onNavigate: (route: PageRoute) => void;
}

export function LearningWorkspacePage({
  selectedCourse,
  onSelectCourse,
  onNavigate,
}: LearningWorkspacePageProps) {
  const { firebaseUser } = useAuth();
  const course = selectedCourse || DEMO_COURSES[0];

  const allLessons = useMemo(
    () => course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title }))),
    [course]
  );

  const [activeLessonId, setActiveLessonId] = useState<string>(allLessons[0]?.id || '');
  const [progress, setProgress] = useState<LearningProgressRecord | null>(null);
  const [quizSelections, setQuizSelections] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [assignmentText, setAssignmentText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (allLessons.length > 0 && !allLessons.some((l) => l.id === activeLessonId)) {
      setActiveLessonId(allLessons[0].id);
    }
  }, [allLessons, activeLessonId]);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;
    const progressId = `${firebaseUser.uid}_${course.id}`;

    const loadProgress = async () => {
      try {
        const snap = await getDoc(doc(db, 'learningProgress', progressId));
        if (!mounted) return;
        if (snap.exists()) {
          setProgress(snap.data() as LearningProgressRecord);
        } else {
          setProgress({
            id: progressId,
            userId: firebaseUser.uid,
            courseId: course.id,
            completedLessonIds: [],
            quizScores: {},
            assignments: [],
            progressPercent: 0,
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `learningProgress/${progressId}`);
      }
    };
    void loadProgress();
    return () => {
      mounted = false;
    };
  }, [firebaseUser, course.id]);

  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0];

  const persistProgress = async (next: LearningProgressRecord) => {
    if (!firebaseUser) return;
    setSaving(true);
    const progressId = `${firebaseUser.uid}_${course.id}`;
    const ref = doc(db, 'learningProgress', progressId);
    const total = Math.max(1, allLessons.length);
    const pct = Math.min(
      100,
      Math.round((next.completedLessonIds.length / total) * 100)
    );

    const payload: LearningProgressRecord = {
      ...next,
      id: progressId,
      userId: firebaseUser.uid,
      courseId: course.id,
      progressPercent: pct,
      createdAt: next.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
      setProgress(payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `learningProgress/${progressId}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleLessonComplete = (lessonId: string) => {
    if (!progress) return;
    const exists = progress.completedLessonIds.includes(lessonId);
    const updated = exists
      ? progress.completedLessonIds.filter((id) => id !== lessonId)
      : [...progress.completedLessonIds, lessonId];
    void persistProgress({ ...progress, completedLessonIds: updated });
  };

  const submitQuiz = () => {
    if (!activeLesson?.quiz || !progress) return;
    let correct = 0;
    for (const q of activeLesson.quiz) {
      if (quizSelections[q.id] === q.correctIndex) correct += 1;
    }
    const scorePct = Math.round((correct / activeLesson.quiz.length) * 100);
    setQuizFeedback(
      `Score: ${correct}/${activeLesson.quiz.length} (${scorePct}%) saved to your progress record.`
    );
    const nextScores = { ...progress.quizScores, [activeLesson.id]: scorePct };
    const completedIds = progress.completedLessonIds.includes(activeLesson.id)
      ? progress.completedLessonIds
      : [...progress.completedLessonIds, activeLesson.id];

    void persistProgress({
      ...progress,
      quizScores: nextScores,
      completedLessonIds: completedIds,
    });
  };

  const submitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !progress || assignmentText.trim().length < 5) return;
    const nextAssignments = [
      ...progress.assignments.filter((a) => a.lessonId !== activeLesson.id),
      {
        lessonId: activeLesson.id,
        submissionText: assignmentText.trim().slice(0, 2000),
        submittedAt: new Date().toISOString(),
      },
    ];
    setAssignmentText('');
    void persistProgress({ ...progress, assignments: nextAssignments });
  };

  const safeExternalUrl = safeExternalHref(course.externalUrl);
  const existingSubmission = progress?.assignments.find(
    (a) => a.lessonId === activeLesson?.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          All Courses
        </button>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90">
          {DEMO_COURSES.map((dc) => (
            <button
              key={dc.id}
              type="button"
              onClick={() => onSelectCourse(dc)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
                course.id === dc.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {dc.title.replace(' (DEMO DATA)', '')}
            </button>
          ))}
        </div>
      </div>

      {/* Course Progress Header */}
      <div className="stitch-panel rounded-2xl p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-400">
              {course.provider} · {course.isDemo ? 'DEMO CONTENT' : course.category}
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-0.5">{course.title}</h2>
          </div>
          <div className="font-mono text-lg font-semibold text-blue-400 tabular-nums shrink-0">
            {progress?.progressPercent ?? 0}% Complete
          </div>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
            style={{ width: `${progress?.progressPercent ?? 0}%` }}
          />
        </div>
      </div>

      {!course.isInternal && safeExternalUrl ? (
        <div className="surface-card rounded-2xl p-8 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">External Course</h3>
          <p className="text-sm text-slate-300">{course.description}</p>
          <a
            href={safeExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
          >
            Launch Course Material <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Curriculum Sidebar */}
          <div className="lg:col-span-4 surface-card rounded-2xl p-4 space-y-4">
            {course.modules.map((mod) => (
              <div key={mod.id} className="space-y-2">
                <div className="text-xs font-semibold text-slate-300 px-2">{mod.title}</div>
                <div className="space-y-1">
                  {mod.lessons.map((lesson) => {
                    const isDone = progress?.completedLessonIds.includes(lesson.id);
                    const isActive = activeLesson?.id === lesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setActiveLessonId(lesson.id);
                          setQuizFeedback(null);
                        }}
                        className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg text-left transition-smooth ${
                          isActive
                            ? 'bg-blue-600/15 border border-blue-500/40 text-white'
                            : 'hover:bg-slate-800/60 border border-transparent text-slate-300'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-medium">{lesson.title}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {lesson.durationMinutes} min
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Active Lesson Viewer */}
          {activeLesson && (
            <div className="lg:col-span-8 space-y-6">
              <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-blue-400">{activeLesson.moduleTitle}</div>
                    <h3 className="font-display text-xl font-bold text-white mt-0.5">
                      {activeLesson.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => toggleLessonComplete(activeLesson.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-smooth whitespace-nowrap shrink-0 ${
                      progress?.completedLessonIds.includes(activeLesson.id)
                        ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {progress?.completedLessonIds.includes(activeLesson.id)
                      ? 'Lesson Completed'
                      : 'Mark Lesson Complete'}
                  </button>
                </div>

                <p className="text-sm text-slate-400">{activeLesson.summary}</p>
                <div className="p-5 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {activeLesson.content}
                </div>
              </div>

              {/* Interactive Quiz */}
              {activeLesson.quiz && activeLesson.quiz.length > 0 && (
                <div className="surface-card rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-base font-semibold text-white">
                      Knowledge Check Quiz
                    </h4>
                    {progress?.quizScores[activeLesson.id] !== undefined && (
                      <span className="font-mono text-xs text-emerald-400">
                        Best Score: {progress.quizScores[activeLesson.id]}%
                      </span>
                    )}
                  </div>
                  <div className="space-y-4">
                    {activeLesson.quiz.map((q, qIdx) => (
                      <div key={q.id} className="space-y-2">
                        <div className="text-sm font-medium text-slate-200">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => (
                            <label
                              key={optIdx}
                              className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#080D1C] border border-slate-800 cursor-pointer hover:border-slate-700 text-xs text-slate-300"
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={quizSelections[q.id] === optIdx}
                                onChange={() =>
                                  setQuizSelections((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {quizFeedback && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                      {quizFeedback}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={submitQuiz}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                  >
                    Check Answers
                  </button>
                </div>
              )}

              {/* Assignment Submission */}
              {activeLesson.assignmentPrompt && (
                <div className="surface-card rounded-2xl p-6 space-y-4">
                  <h4 className="font-display text-base font-semibold text-white">
                    Applied Assignment
                  </h4>
                  <p className="text-xs text-slate-300">{activeLesson.assignmentPrompt}</p>

                  {existingSubmission && (
                    <div className="p-4 rounded-lg bg-[#080D1C] border border-emerald-500/30 space-y-1">
                      <div className="text-xs text-emerald-400 font-medium">
                        Submitted · {new Date(existingSubmission.submittedAt).toLocaleDateString()}
                      </div>
                      <p className="text-xs text-slate-200">{existingSubmission.submissionText}</p>
                    </div>
                  )}

                  <form onSubmit={submitAssignment} className="space-y-3">
                    <textarea
                      rows={3}
                      value={assignmentText}
                      onChange={(e) => setAssignmentText(e.target.value)}
                      placeholder="Write your assignment response..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                    />
                    <button
                      type="submit"
                      disabled={saving || assignmentText.trim().length < 5}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-semibold text-white"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Submit Assignment
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
