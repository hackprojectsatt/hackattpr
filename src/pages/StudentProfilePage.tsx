import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, FileText, Loader2, Upload } from 'lucide-react';
import { getDownloadURL, listAll, ref, uploadBytes } from 'firebase/storage';
import { useAuth } from '../context/AuthContext.tsx';
import { safeExternalHref, storage } from '../lib/firebase.ts';
import type { PageRoute } from '../types/index.ts';

interface StudentProfilePageProps {
  onNavigate: (route: PageRoute) => void;
}

interface StoredDocumentItem {
  name: string;
  url: string;
}

export function StudentProfilePage({ onNavigate }: StudentProfilePageProps) {
  const { firebaseUser, userAccount, studentProfile } = useAuth();
  const [documents, setDocuments] = useState<StoredDocumentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;
    const loadDocs = async () => {
      try {
        const folderRef = ref(storage, `users/${firebaseUser.uid}/documents`);
        const res = await listAll(folderRef);
        const items = await Promise.all(
          res.items.slice(0, 10).map(async (itemRef) => ({
            name: itemRef.name,
            url: await getDownloadURL(itemRef),
          }))
        );
        if (mounted) setDocuments(items);
      } catch {
        // Storage bucket may not yet have files or optional Storage rules configured
      }
    };
    void loadDocs();
    return () => {
      mounted = false;
    };
  }, [firebaseUser]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    if (file.size > 5 * 1024 * 1024) {
      setStorageError('Maximum document size is 5 MB.');
      return;
    }

    setUploading(true);
    setStorageError(null);
    setStorageNotice(null);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const fileRef = ref(storage, `users/${firebaseUser.uid}/documents/${Date.now()}_${safeName}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setDocuments((prev) => [{ name: safeName, url }, ...prev]);
      setStorageNotice(`Uploaded ${safeName} to Firebase Storage.`);
    } catch (err) {
      setStorageError(
        err instanceof Error
          ? `Firebase Storage upload unavailable: ${err.message}`
          : 'Unable to upload file to Firebase Storage.'
      );
    } finally {
      setUploading(false);
    }
  };

  if (!studentProfile) {
    return (
      <div className="stitch-panel rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Student Profile Incomplete</h2>
        <p className="text-sm text-slate-300">
          Complete the multi-step onboarding form to save your background, interests, skills, and
          career goals.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white whitespace-nowrap"
        >
          Complete Onboarding <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="stitch-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {userAccount?.accountType === 'organization' ? 'Organization Account' : 'Student Profile'} ·{' '}
            {studentProfile.city}, {studentProfile.country}
          </div>
          <h2 className="font-display text-2xl font-bold text-white">{studentProfile.fullName}</h2>
          <div className="text-xs text-slate-300">
            {studentProfile.educationLevel} · {studentProfile.institution} ·{' '}
            <span className="font-mono tabular-nums">Age {studentProfile.age}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-smooth whitespace-nowrap shrink-0"
        >
          Edit Profile Answers
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-white">Interests & Skills</h3>
          <div>
            <div className="text-xs text-slate-400 mb-1">Areas of Interest</div>
            <p className="text-sm text-slate-200">{studentProfile.interests.join(' · ')}</p>
          </div>
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-xs text-slate-400 mb-1">Current Skills</div>
            <p className="text-sm text-slate-200">
              {studentProfile.skills.length > 0
                ? studentProfile.skills.join(' · ')
                : 'None listed yet'}
            </p>
          </div>
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-xs text-slate-400 mb-1">Experience & Projects</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {studentProfile.experienceProjects || 'No projects documented yet.'}
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-white">
            Ambitions & Capacity
          </h3>
          <div>
            <div className="text-xs text-slate-400 mb-1">Career Ambitions</div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {studentProfile.careerAmbitions}
            </p>
          </div>
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-xs text-slate-400 mb-1">Long-Term Goals</div>
            <p className="text-xs text-slate-200 leading-relaxed">{studentProfile.longTermGoals}</p>
          </div>
          <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block">Weekly Availability</span>
              <span className="font-mono text-white tabular-nums">
                {studentProfile.weeklyHours} hrs/week
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Budget</span>
              <span className="text-white">{studentProfile.budget}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block">Learning Style</span>
              <span className="text-white">{studentProfile.learningStyle}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Firebase Storage Documents */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Portfolio Documents & Resume (Firebase Storage)
            </h3>
            <p className="text-xs text-slate-400">
              Upload your CV, transcript, or project brief (PDF, PNG, JPG up to 5 MB).
            </p>
          </div>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0">
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploading ? 'Uploading...' : 'Upload Document'}
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              disabled={uploading}
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>
        </div>

        {storageNotice && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
            {storageNotice}
          </div>
        )}
        {storageError && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
            {storageError}
          </div>
        )}

        {documents.length === 0 ? (
          <p className="text-xs text-slate-500">No documents uploaded yet.</p>
        ) : (
          <div className="space-y-2">
            {documents.map((docItem, idx) => {
              const safeHref = safeExternalHref(docItem.url);
              return (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#080D1C] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-200 truncate">
                    <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">{docItem.name}</span>
                  </div>
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
