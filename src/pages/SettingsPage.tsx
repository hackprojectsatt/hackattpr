import { useEffect, useState } from 'react';
import { Check, LogOut, Save } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchBackendHealth } from '../lib/api.ts';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';

export function SettingsPage() {
  const { firebaseUser, userAccount, privateInfo, isAdmin, refreshUserData, logout } = useAuth();
  const [displayName, setDisplayName] = useState(userAccount?.displayName || '');
  const [accountType, setAccountType] = useState<'student' | 'organization'>(
    userAccount?.accountType || 'student'
  );
  const [preferredTheme, setPreferredTheme] = useState<'dark' | 'midnight'>(
    userAccount?.preferredTheme || 'dark'
  );
  const [emailNotifications, setEmailNotifications] = useState(
    privateInfo?.emailNotifications ?? true
  );
  const [weeklyDigest, setWeeklyDigest] = useState(privateInfo?.weeklyDigest ?? true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<{
    geminiConfigured: boolean;
    firebaseConfigured: boolean;
    placesConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    if (userAccount) {
      setDisplayName(userAccount.displayName);
      setAccountType(userAccount.accountType);
      setPreferredTheme(userAccount.preferredTheme);
    }
    if (privateInfo) {
      setEmailNotifications(privateInfo.emailNotifications);
      setWeeklyDigest(privateInfo.weeklyDigest);
    }
  }, [userAccount, privateInfo]);

  useEffect(() => {
    fetchBackendHealth()
      .then((res) => setIntegrations(res.integrations))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    setSavedNotice(null);

    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName: displayName.trim().slice(0, 120) || 'SCALE MAP Learner',
        accountType,
        preferredTheme,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setSaving(false);
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }

    if (privateInfo) {
      try {
        await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
          emailNotifications,
          weeklyDigest,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setSaving(false);
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
      }
    }

    await refreshUserData();
    setSaving(false);
    setSavedNotice('Settings saved to Firestore.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="stitch-panel rounded-2xl p-6 space-y-1">
        <h2 className="font-display text-2xl font-bold text-white">Workspace Settings</h2>
        <p className="text-sm text-slate-400">
          Manage your account role mode, notification preferences, and platform integration status.
        </p>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="surface-card rounded-2xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Workspace Mode
            </label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as 'student' | 'organization')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
            >
              <option value="student">Student</option>
              <option value="organization">Organization</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Canvas Theme
            </label>
            <select
              value={preferredTheme}
              onChange={(e) => setPreferredTheme(e.target.value as 'dark' | 'midnight')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
            >
              <option value="dark">Obsidian Dark</option>
              <option value="midnight">Midnight Slate</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 space-y-3">
          <label className="flex items-center justify-between gap-4 text-sm text-slate-200 cursor-pointer">
            <span>Email Notifications for Application Updates</span>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm text-slate-200 cursor-pointer">
            <span>Weekly Roadmap Progress Digest</span>
            <input
              type="checkbox"
              checked={weeklyDigest}
              onChange={(e) => setWeeklyDigest(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
          </label>
        </div>

        {savedNotice && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4" /> {savedNotice}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </form>

      <div className="surface-card rounded-2xl p-6 space-y-3">
        <h3 className="font-display text-base font-semibold text-white">Account & Services</h3>
        <div className="text-xs text-slate-400 space-y-1.5">
          <div>
            Email: <span className="text-slate-200">{firebaseUser?.email}</span>
          </div>
          <div>
            Role Privilege:{' '}
            <span className="text-slate-200">
              {isAdmin ? 'Platform Administrator' : accountType}
            </span>
          </div>
          {integrations && (
            <div className="pt-2 border-t border-slate-800/80">
              Backend Integrations — Gemini AI:{' '}
              <span className="text-slate-200">
                {integrations.geminiConfigured ? 'Ready' : 'Missing Key'}
              </span>{' '}
              · Google Places:{' '}
              <span className="text-slate-200">
                {integrations.placesConfigured ? 'Ready' : 'Missing Key'}
              </span>{' '}
              · Firebase:{' '}
              <span className="text-slate-200">
                {integrations.firebaseConfigured ? 'Ready' : 'Missing Config'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
