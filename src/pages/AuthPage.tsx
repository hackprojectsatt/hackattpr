import { useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, GraduationCap, Shield } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { db, isFirebaseConfigured } from '../lib/firebase.ts';
import type { PageRoute } from '../types/index.ts';

interface AuthPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { signInWithGoogle, authError, firebaseUser, refreshUserData } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'student' | 'organization'>('student');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      // Role selection update happens right after auth if user chose organization
      const { auth } = await import('../lib/firebase.ts');
      if (auth.currentUser && selectedRole === 'organization') {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          accountType: 'organization',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        await refreshUserData();
        onNavigate('org-portal');
        return;
      }
      onNavigate('dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060A16] text-slate-100 flex flex-col">
      <div className="max-w-[1200px] w-full mx-auto px-6 py-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-smooth whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to SCALE MAP
        </button>
        <span className="font-display font-bold text-white">SCALE MAP</span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 surface-card rounded-xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Access Your SCALE MAP Workspace
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Sign in with your Google account to save your student onboarding profile, generate
                personalized Gemini roadmaps, run Google Search grounded research, and track your
                learning progress.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Protected by Firebase Authentication and Firestore security rules</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Server-side token verification for all AI and Places API requests</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-slate-300">
                  <Shield className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                  <span>Role-isolated access for Students, Organizations, and Admins</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-500">
              Note: Firebase Authentication is configured with Google Sign-In.
            </div>
          </div>

          <div className="lg:col-span-6 surface-card rounded-xl p-8 space-y-6 flex flex-col justify-center">
            {!isFirebaseConfigured ? (
              <div className="p-4 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-200 text-sm space-y-2">
                <div className="font-semibold">Firebase Configuration Required</div>
                <p>
                  `firebase-applet-config.json` does not yet contain a provisioned project ID.
                  Configure Firebase in AI Studio or update the config file before signing in.
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-400 block">
                Select Workspace Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRole('student')}
                  className={`p-3.5 rounded-lg border text-left transition-smooth ${
                    selectedRole === 'student'
                      ? 'border-blue-500 bg-blue-600/15 text-white'
                      : 'border-slate-800 bg-[#080D1C] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-blue-400 mb-2" />
                  <div className="text-sm font-semibold">Student</div>
                  <div className="text-xs text-slate-400 mt-0.5">Roadmaps & learning</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('organization')}
                  className={`p-3.5 rounded-lg border text-left transition-smooth ${
                    selectedRole === 'organization'
                      ? 'border-violet-500 bg-violet-600/15 text-white'
                      : 'border-slate-800 bg-[#080D1C] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-violet-400 mb-2" />
                  <div className="text-sm font-semibold">Organization</div>
                  <div className="text-xs text-slate-400 mt-0.5">Programs & opportunities</div>
                </button>
              </div>
            </div>

            {(authError || localError) && (
              <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 text-xs">
                {localError || authError}
              </div>
            )}

            {firebaseUser ? (
              <div className="space-y-3">
                <div className="text-sm text-slate-300">
                  Signed in as <span className="font-medium text-white">{firebaseUser.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(selectedRole === 'organization' ? 'org-portal' : 'dashboard')}
                  className="w-full py-3 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-smooth"
                >
                  Continue to Workspace
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting || !isFirebaseConfigured}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-3 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition-smooth flex items-center justify-center gap-2.5"
              >
                <span>{submitting ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
