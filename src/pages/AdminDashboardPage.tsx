import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Flag,
  GraduationCap,
  ShieldCheck,
  Target,
  Users,
  XCircle,
} from 'lucide-react';
import { collection, doc, getDocs, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';
import type {
  Course,
  Opportunity,
  Organization,
  ReportRecord,
  StudentProfile,
  UserAccount,
} from '../types/index.ts';

export function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<
    'organizations' | 'opportunities' | 'courses' | 'students' | 'reports'
  >('organizations');

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [uSnap, sSnap, oSnap, oppSnap, cSnap, rSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'studentProfiles')),
        getDocs(collection(db, 'organizations')),
        getDocs(collection(db, 'opportunities')),
        getDocs(collection(db, 'courses')),
        getDocs(collection(db, 'reports')),
      ]);
      setUsers(uSnap.docs.map((d) => d.data() as UserAccount));
      setStudents(sSnap.docs.map((d) => d.data() as StudentProfile));
      setOrgs(oSnap.docs.map((d) => d.data() as Organization));
      setOpps(oppSnap.docs.map((d) => d.data() as Opportunity));
      setCourses(cSnap.docs.map((d) => d.data() as Course));
      setReports(rSnap.docs.map((d) => d.data() as ReportRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    void loadAdminData();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="stitch-panel rounded-2xl p-8 max-w-lg mx-auto text-center space-y-3">
        <ShieldCheck className="w-8 h-8 text-amber-400 mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="text-sm text-slate-400">
          This moderation console is restricted to verified SCALE MAP administrators.
        </p>
      </div>
    );
  }

  const updateOrgStatus = async (orgId: string, verificationStatus: 'verified' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'organizations', orgId), {
        verificationStatus,
        updatedAt: serverTimestamp(),
      });
      setOrgs((prev) =>
        prev.map((o) => (o.id === orgId ? { ...o, verificationStatus } : o))
      );
      setActionMsg(`Organization ${orgId} marked as ${verificationStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `organizations/${orgId}`);
    }
  };

  const updateOppStatus = async (oppId: string, verificationStatus: 'verified' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'opportunities', oppId), {
        verificationStatus,
        updatedAt: serverTimestamp(),
      });
      setOpps((prev) =>
        prev.map((o) => (o.id === oppId ? { ...o, verificationStatus } : o))
      );
      setActionMsg(`Opportunity ${oppId} marked as ${verificationStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `opportunities/${oppId}`);
    }
  };

  const updateCourseStatus = async (courseId: string, status: 'published' | 'archived') => {
    try {
      await updateDoc(doc(db, 'courses', courseId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setCourses((prev) => prev.map((c) => (c.id === courseId ? { ...c, status } : c)));
      setActionMsg(`Course ${courseId} updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `courses/${courseId}`);
    }
  };

  const updateReportStatus = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'reports', reportId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      setActionMsg(`Report ${reportId} marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="surface-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Accounts</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {users.length}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Student Profiles</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {students.length}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Pending Orgs</div>
          <div className="font-mono text-2xl font-semibold text-amber-300 tabular-nums">
            {orgs.filter((o) => o.verificationStatus === 'pending').length}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Opportunities</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums">
            {opps.length}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Open Reports</div>
          <div className="font-mono text-2xl font-semibold text-red-300 tabular-nums">
            {reports.filter((r) => r.status === 'open').length}
          </div>
        </div>
      </div>

      <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90">
        {[
          { id: 'organizations', label: 'Organizations', icon: Building2 },
          { id: 'opportunities', label: 'Opportunities', icon: Target },
          { id: 'courses', label: 'Courses', icon: GraduationCap },
          { id: 'students', label: 'Registered Students', icon: Users },
          { id: 'reports', label: 'Reports', icon: Flag },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {actionMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <div className="surface-card rounded-2xl p-8 text-sm text-slate-400">
          Loading platform moderation records...
        </div>
      ) : (
        <div className="space-y-3">
          {activeTab === 'organizations' &&
            (orgs.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No registered organizations in Firestore yet.
              </div>
            ) : (
              orgs.map((org) => (
                <div
                  key={org.id}
                  className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">
                      {org.category} · {org.city}, {org.country} ·{' '}
                      <span
                        className={
                          org.verificationStatus === 'verified'
                            ? 'text-emerald-400'
                            : org.verificationStatus === 'rejected'
                            ? 'text-red-400'
                            : 'text-amber-300'
                        }
                      >
                        {org.verificationStatus}
                      </span>
                    </div>
                    <div className="font-semibold text-white">{org.name}</div>
                    <p className="text-xs text-slate-300 max-w-2xl">{org.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateOrgStatus(org.id, 'verified')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateOrgStatus(org.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-xs text-red-200"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))
            ))}

          {activeTab === 'opportunities' &&
            (opps.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No opportunities in Firestore yet.
              </div>
            ) : (
              opps.map((opp) => (
                <div
                  key={opp.id}
                  className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">
                      {opp.type} · {opp.organizationName} · {opp.verificationStatus}
                    </div>
                    <div className="font-semibold text-white">{opp.title}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateOppStatus(opp.id, 'verified')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateOppStatus(opp.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-xs text-red-200"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            ))}

          {activeTab === 'courses' &&
            (courses.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No custom courses submitted yet.
              </div>
            ) : (
              courses.map((c) => (
                <div
                  key={c.id}
                  className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">
                      {c.provider} · {c.level} · {c.status}
                    </div>
                    <div className="font-semibold text-white">{c.title}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateCourseStatus(c.id, 'published')}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateCourseStatus(c.id, 'archived')}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                    >
                      Archive
                    </button>
                  </div>
                </div>
              ))
            ))}

          {activeTab === 'students' &&
            (students.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No student profiles created yet.
              </div>
            ) : (
              students.map((st) => (
                <div key={st.uid} className="surface-card rounded-2xl p-5 space-y-1">
                  <div className="font-semibold text-white text-sm">{st.fullName}</div>
                  <div className="text-xs text-slate-400">
                    {st.educationLevel} · {st.institution} · {st.city}, {st.country} ·{' '}
                    <span className="font-mono">{st.weeklyHours} hrs/wk</span>
                  </div>
                  <div className="text-xs text-slate-300">
                    Interests: {st.interests.join(', ')}
                  </div>
                </div>
              ))
            ))}

          {activeTab === 'reports' &&
            (reports.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No content reports submitted.
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">
                      {rep.targetType} ({rep.targetId}) · {rep.status}
                    </div>
                    <p className="text-xs text-slate-200">{rep.reason}</p>
                  </div>
                  {rep.status === 'open' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void updateReportStatus(rep.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateReportStatus(rep.id, 'dismissed')}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))
            ))}
        </div>
      )}
    </div>
  );
}
