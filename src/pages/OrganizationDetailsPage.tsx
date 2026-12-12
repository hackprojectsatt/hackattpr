import { useState } from 'react';
import { APIProvider, AdvancedMarker, Map as GoogleMap, Pin } from '@vis.gl/react-google-maps';
import { ArrowLeft, ExternalLink, Flag, Navigation, Send } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import {
  OperationType,
  db,
  generateSafeId,
  handleFirestoreError,
  safeExternalHref,
} from '../lib/firebase.ts';
import type { Organization, PageRoute } from '../types/index.ts';

interface OrganizationDetailsPageProps {
  organization: Organization | null;
  onNavigate: (route: PageRoute) => void;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export function OrganizationDetailsPage({
  organization,
  onNavigate,
}: OrganizationDetailsPageProps) {
  const { firebaseUser, studentProfile } = useAuth();
  const [message, setMessage] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [reportReason, setReportReason] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  if (!organization) {
    return (
      <div className="surface-card rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          No Organization Selected
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('organizations')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white"
        >
          Back to Organizations
        </button>
      </div>
    );
  }

  const safeWebsite = safeExternalHref(organization.website);
  const hasCoordinates =
    typeof organization.lat === 'number' && typeof organization.lng === 'number';
  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${organization.lat},${organization.lng}`
    : null;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (organization.isDemo || organization.ownerId === 'demo_system') {
      setSubmitError(
        'This is a sample DEMO DATA organization. Register a real organization in the Organization Portal or connect with live Google Search organizations.'
      );
      return;
    }
    if (message.trim().length < 5) {
      setSubmitError('Please write a short introduction (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    const appId = generateSafeId('app');
    try {
      await setDoc(doc(db, 'applications', appId), {
        id: appId,
        studentId: firebaseUser.uid,
        orgId: organization.id,
        orgOwnerId: organization.ownerId,
        opportunityId: '',
        applicantName: studentProfile?.fullName || firebaseUser.displayName || 'Student',
        message: message.trim().slice(0, 3000),
        portfolioUrl: portfolioUrl.trim().slice(0, 500),
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitSuccess('Your inquiry has been submitted to this organization.');
      setMessage('');
      setPortfolioUrl('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `applications/${appId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || reportReason.trim().length < 5) return;
    const reportId = generateSafeId('rep');
    try {
      await setDoc(doc(db, 'reports', reportId), {
        id: reportId,
        reporterId: firebaseUser.uid,
        targetType: 'organization',
        targetId: organization.id,
        reason: reportReason.trim().slice(0, 2000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportNotice('Report submitted for admin review.');
      setReportReason('');
      setShowReport(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('organizations')}
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Explore Organizations
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
              <span className="capitalize">{organization.category.replace('_', ' ')}</span>
              <span aria-hidden="true">·</span>
              <span>
                {organization.city}, {organization.country}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  organization.verificationStatus === 'verified'
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }
              >
                {organization.isDemo
                  ? 'DEMO DATA'
                  : organization.verificationStatus === 'verified'
                  ? 'Verified Organization'
                  : 'Pending Admin Verification'}
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold text-white">{organization.name}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{organization.description}</p>

            <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
              <div>
                <span className="text-slate-500">Address:</span>{' '}
                {organization.address || `${organization.city}, ${organization.country}`}
              </div>
              {organization.researchDate && (
                <div>
                  <span className="text-slate-500">Record Date:</span>{' '}
                  <span className="font-mono">{organization.researchDate}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                >
                  Official Website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white"
                >
                  <Navigation className="w-3.5 h-3.5" /> Google Maps Directions
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowReport(!showReport)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
              >
                <Flag className="w-3.5 h-3.5" /> Report Issue
              </button>
            </div>

            {reportNotice && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                {reportNotice}
              </div>
            )}

            {showReport && (
              <form onSubmit={(e) => void handleReportSubmit(e)} className="pt-3 space-y-3">
                <textarea
                  rows={2}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe inaccurate details or policy concern..."
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white"
                >
                  Submit Report
                </button>
              </form>
            )}
          </div>

          {hasCoordinates && MAPS_API_KEY && (
            <div className="surface-card rounded-2xl overflow-hidden">
              <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
                <div className="w-full h-[300px]">
                  <GoogleMap
                    defaultCenter={{ lat: organization.lat!, lng: organization.lng! }}
                    defaultZoom={13}
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <AdvancedMarker
                      position={{ lat: organization.lat!, lng: organization.lng! }}
                      title={organization.name}
                    >
                      <Pin background="#2563EB" borderColor="#060A16" glyphColor="#FFFFFF" />
                    </AdvancedMarker>
                  </GoogleMap>
                </div>
              </APIProvider>
            </div>
          )}
        </div>

        {/* Student Inquiry Form */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            Connect or Apply to Organization
          </h3>
          <p className="text-xs text-slate-400">
            Send a direct introduction or program inquiry to this organization&apos;s portal inbox.
          </p>

          <form onSubmit={(e) => void handleApply(e)} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">
                Message & Why You&apos;re Interested
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your background, current projects, and what you hope to learn..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">
                Portfolio / GitHub / LinkedIn URL (Optional)
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            {submitError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-200">
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
                {submitSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Inquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
