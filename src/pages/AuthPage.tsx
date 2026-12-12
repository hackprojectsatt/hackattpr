import { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Mail,
  Shield,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { db, isFirebaseConfigured } from '../lib/firebase.ts';
import type { PageRoute } from '../types/index.ts';

interface AuthPageProps {
  onNavigate: (route: PageRoute) => void;
}

function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console -> Authentication -> Sign-in method. Enable Email/Password there (or use Google Sign-In).';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please verify your credentials or reset your password.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with this email. Switch to Create Account to sign up.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  return raw;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    authError,
    firebaseUser,
    refreshUserData,
  } = useAuth();

  const [selectedRole, setSelectedRole] = useState<'student' | 'organization'>('student');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const finalizePostAuthRole = async () => {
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
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setStatusNotice(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      await finalizePostAuthRole();
    } catch (err) {
      setLocalError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setStatusNotice(null);

    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.');
      return;
    }

    if (authMode === 'signup' && fullName.trim().length < 2) {
      setLocalError('Please enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'signup') {
        await signUpWithEmail(email.trim(), password, fullName.trim());
        setStatusNotice(
          'Account created. A verification email has been sent—please verify your email address.'
        );
      } else {
        await signInWithEmail(email.trim(), password);
      }
      await finalizePostAuthRole();
    } catch (err) {
      setLocalError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setLocalError(null);
    setStatusNotice(null);
    if (!email.trim()) {
      setLocalError('Enter your email address first so we can send a password reset link.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email.trim());
      setStatusNotice(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setLocalError(formatFirebaseAuthError(err));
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
        <span className="font-display font-bold text-white whitespace-nowrap">SCALE MAP</span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 stitch-panel rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Access Your SCALE MAP Workspace
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Sign in with your email and password or Google account to save your student
                profile, generate personalized Gemini career paths, and track your learning progress.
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

            <div className="text-xs text-slate-500 leading-relaxed">
              Supports Google Sign-In and Email/Password authentication managed by Firebase Auth.
            </div>
          </div>

          <div className="lg:col-span-7 surface-card rounded-2xl p-8 space-y-5 flex flex-col justify-center">
            {!isFirebaseConfigured ? (
              <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-200 text-sm space-y-2">
                <div className="font-semibold">Firebase Configuration Required</div>
                <p>
                  `firebase-applet-config.json` does not yet contain a provisioned project ID.
                  Configure Firebase before signing in.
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
                  className={`p-3.5 rounded-xl border text-left transition-smooth ${
                    selectedRole === 'student'
                      ? 'border-blue-500 bg-blue-600/15 text-white'
                      : 'border-slate-800 bg-[#080D1C] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-blue-400 mb-1.5" />
                  <div className="text-sm font-semibold">Student</div>
                  <div className="text-xs text-slate-400 mt-0.5">Roadmaps & learning</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('organization')}
                  className={`p-3.5 rounded-xl border text-left transition-smooth ${
                    selectedRole === 'organization'
                      ? 'border-violet-500 bg-violet-600/15 text-white'
                      : 'border-slate-800 bg-[#080D1C] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-violet-400 mb-1.5" />
                  <div className="text-sm font-semibold">Organization</div>
                  <div className="text-xs text-slate-400 mt-0.5">Programs & opportunities</div>
                </button>
              </div>
            </div>

            {(authError || localError) && (
              <div className="p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-red-200 text-xs leading-relaxed">
                {localError || authError}
              </div>
            )}

            {statusNotice && (
              <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs leading-relaxed">
                {statusNotice}
              </div>
            )}

            {firebaseUser ? (
              <div className="space-y-3 pt-1">
                <div className="text-sm text-slate-300">
                  Signed in as <span className="font-medium text-white">{firebaseUser.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(selectedRole === 'organization' ? 'org-portal' : 'dashboard')}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-smooth"
                >
                  Continue to Workspace
                </button>
              </div>
            ) : (
              <>
                {/* Email / Password Tabs */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#080D1C] border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin');
                      setLocalError(null);
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-smooth whitespace-nowrap ${
                      authMode === 'signin'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Email Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setLocalError(null);
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-smooth whitespace-nowrap ${
                      authMode === 'signup'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={(e) => void handleEmailAuth(e)} className="space-y-3.5">
                  {authMode === 'signup' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300 block">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Ayesha Khan"
                        autoComplete="name"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300 block">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-300 block">
                        Password
                      </label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => void handlePasswordReset()}
                          className="text-xs text-blue-400 hover:text-blue-300"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                        required
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !isFirebaseConfigured}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition-smooth inline-flex items-center justify-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'Please wait...'
                        : authMode === 'signup'
                        ? 'Create Account with Email'
                        : 'Sign In with Email'}
                    </span>
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t stitch-divider" />
                  <span className="px-3 text-xs text-slate-500">or</span>
                  <div className="flex-grow border-t stitch-divider" />
                </div>

                <button
                  type="button"
                  disabled={submitting || !isFirebaseConfigured}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-700 hover:border-slate-500 bg-[#080D1C] hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium transition-smooth flex items-center justify-center gap-2"
                >
                  <span>{submitting ? 'Signing in...' : 'Continue with Google'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
