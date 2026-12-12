import { useEffect, useState } from 'react';
import { Building2, GraduationCap, Inbox, Plus, Target } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { OperationType, db, generateSafeId, handleFirestoreError } from '../lib/firebase.ts';
import type { ApplicationRecord, Course, Opportunity, Organization } from '../types/index.ts';

export function OrgPortalPage() {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'orgs' | 'opps' | 'courses' | 'inbox'>('orgs');

  const [myOrgs, setMyOrgs] = useState<Organization[]>([]);
  const [myOpps, setMyOpps] = useState<Opportunity[]>([]);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Register Organization Form
  const [orgName, setOrgName] = useState('');
  const [orgCategory, setOrgCategory] = useState<Organization['category']>('incubator');
  const [orgDescription, setOrgDescription] = useState('');
  const [orgCountry, setOrgCountry] = useState('');
  const [orgCity, setOrgCity] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [orgLat, setOrgLat] = useState('');
  const [orgLng, setOrgLng] = useState('');

  // Publish Opportunity Form
  const [oppOrgId, setOppOrgId] = useState('');
  const [oppTitle, setOppTitle] = useState('');
  const [oppType, setOppType] = useState<Opportunity['type']>('internship');
  const [oppDescription, setOppDescription] = useState('');
  const [oppLocation, setOppLocation] = useState('');
  const [oppEligibility, setOppEligibility] = useState('');
  const [oppDeadline, setOppDeadline] = useState('');
  const [oppInstructions, setOppInstructions] = useState('');
  const [oppUrl, setOppUrl] = useState('');

  // Publish Course Form
  const [courseOrgId, setCourseOrgId] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Software Engineering');
  const [courseLevel, setCourseLevel] = useState<Course['level']>('Beginner');
  const [courseHours, setCourseHours] = useState('6');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseUrl, setCourseUrl] = useState('');

  const loadPortalData = async (uid: string) => {
    try {
      const [orgSnap, oppSnap, courseSnap, appSnap] = await Promise.all([
        getDocs(query(collection(db, 'organizations'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'opportunities'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'courses'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'applications'), where('orgOwnerId', '==', uid))),
      ]);
      const orgRows = orgSnap.docs.map((d) => d.data() as Organization);
      setMyOrgs(orgRows);
      if (orgRows.length > 0 && !oppOrgId) {
        setOppOrgId(orgRows[0].id);
        setCourseOrgId(orgRows[0].id);
      }
      setMyOpps(oppSnap.docs.map((d) => d.data() as Opportunity));
      setMyCourses(courseSnap.docs.map((d) => d.data() as Course));
      setApplications(appSnap.docs.map((d) => d.data() as ApplicationRecord));
    } catch (err) {
      if (err instanceof Error && err.message.includes('permission')) {
        handleFirestoreError(err, OperationType.LIST, 'organizations');
      }
    }
  };

  useEffect(() => {
    if (!firebaseUser) return;
    void loadPortalData(firebaseUser.uid);
  }, [firebaseUser]);

  const handleRegisterOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    setNotice(null);

    if (orgName.trim().length < 2 || orgDescription.trim().length < 10) {
      setErrorMsg('Please provide an organization name and a description (min 10 characters).');
      return;
    }
    if (orgCountry.trim().length < 2 || orgCity.trim().length < 1) {
      setErrorMsg('Country and city are required.');
      return;
    }

    const orgId = generateSafeId('org');
    const parsedLat = orgLat.trim() !== '' ? Number(orgLat) : undefined;
    const parsedLng = orgLng.trim() !== '' ? Number(orgLng) : undefined;

    const payload: Record<string, unknown> = {
      id: orgId,
      ownerId: firebaseUser.uid,
      name: orgName.trim().slice(0, 180),
      category: orgCategory,
      description: orgDescription.trim().slice(0, 3000),
      country: orgCountry.trim().slice(0, 100),
      city: orgCity.trim().slice(0, 100),
      address: orgAddress.trim().slice(0, 300),
      website: orgWebsite.trim().slice(0, 500),
      placeId: '',
      verificationStatus: 'pending',
      isDemo: false,
      sourceLinks: [],
      researchDate: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (parsedLat !== undefined && Number.isFinite(parsedLat)) {
      payload.lat = parsedLat;
    }
    if (parsedLng !== undefined && Number.isFinite(parsedLng)) {
      payload.lng = parsedLng;
    }

    try {
      await setDoc(doc(db, 'organizations', orgId), payload);
      setNotice(
        'Organization registered with status "Pending Verification". An administrator must review before it is marked verified.'
      );
      setOrgName('');
      setOrgDescription('');
      setOrgAddress('');
      setOrgWebsite('');
      setOrgLat('');
      setOrgLng('');
      await loadPortalData(firebaseUser.uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `organizations/${orgId}`);
    }
  };

  const handlePublishOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    setNotice(null);

    const selectedOrg = myOrgs.find((o) => o.id === oppOrgId) || myOrgs[0];
    if (!selectedOrg) {
      setErrorMsg('Register an organization first before publishing an opportunity.');
      return;
    }
    if (oppTitle.trim().length < 2) {
      setErrorMsg('Opportunity title must be at least 2 characters.');
      return;
    }

    const oppId = generateSafeId('opp');
    try {
      await setDoc(doc(db, 'opportunities', oppId), {
        id: oppId,
        ownerId: firebaseUser.uid,
        orgId: selectedOrg.id,
        organizationName: selectedOrg.name,
        title: oppTitle.trim().slice(0, 180),
        type: oppType,
        description: oppDescription.trim().slice(0, 3000),
        location: oppLocation.trim().slice(0, 200) || `${selectedOrg.city}, ${selectedOrg.country}`,
        eligibility: oppEligibility.trim().slice(0, 1500),
        deadline: oppDeadline.trim().slice(0, 80) || 'Rolling',
        applicationInstructions: oppInstructions.trim().slice(0, 2000),
        officialUrl: oppUrl.trim().slice(0, 500),
        sourceLinks: [],
        researchDate: new Date().toISOString().slice(0, 10),
        isDemo: false,
        verificationStatus: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNotice('Opportunity submitted and queued for admin verification.');
      setOppTitle('');
      setOppDescription('');
      setOppEligibility('');
      setOppInstructions('');
      setOppUrl('');
      await loadPortalData(firebaseUser.uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `opportunities/${oppId}`);
    }
  };

  const handlePublishCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    setNotice(null);

    const selectedOrg = myOrgs.find((o) => o.id === courseOrgId) || myOrgs[0];
    if (!selectedOrg) {
      setErrorMsg('Register an organization first before adding a course or program.');
      return;
    }
    if (courseTitle.trim().length < 2) {
      setErrorMsg('Course title is required.');
      return;
    }

    const courseId = generateSafeId('crs');
    const parsedHours = Math.max(0, Math.min(2000, Number(courseHours) || 4));
    try {
      await setDoc(doc(db, 'courses', courseId), {
        id: courseId,
        ownerId: firebaseUser.uid,
        orgId: selectedOrg.id,
        title: courseTitle.trim().slice(0, 180),
        provider: selectedOrg.name,
        category: courseCategory.trim().slice(0, 100) || 'General',
        level: courseLevel,
        durationHours: parsedHours,
        description: courseDescription.trim().slice(0, 3000),
        externalUrl: courseUrl.trim().slice(0, 500),
        isInternal: false,
        isDemo: false,
        status: 'pending',
        modules: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNotice('Course submitted with status "Pending". An admin can publish it to the catalog.');
      setCourseTitle('');
      setCourseDescription('');
      setCourseUrl('');
      await loadPortalData(firebaseUser.uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `courses/${courseId}`);
    }
  };

  const handleUpdateApplicationStatus = async (
    appId: string,
    status: 'reviewing' | 'accepted' | 'declined'
  ) => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'applications', appId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${appId}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="stitch-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-white">Organization Portal</h2>
          <p className="text-sm text-slate-400">
            Register your organization, publish opportunities or courses, and manage student
            applications. Newly submitted entities start in pending review and are never
            auto-verified.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90">
          {[
            { id: 'orgs', label: `Organizations (${myOrgs.length})`, icon: Building2 },
            { id: 'opps', label: `Opportunities (${myOpps.length})`, icon: Target },
            { id: 'courses', label: `Courses (${myCourses.length})`, icon: GraduationCap },
            { id: 'inbox', label: `Applications (${applications.length})`, icon: Inbox },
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
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      {activeTab === 'orgs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleRegisterOrg(e)}
            className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Register New Organization
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Category</label>
                <select
                  value={orgCategory}
                  onChange={(e) => setOrgCategory(e.target.value as Organization['category'])}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                >
                  <option value="incubator">Incubator</option>
                  <option value="community">Student Community</option>
                  <option value="university">University Program</option>
                  <option value="nonprofit">Nonprofit</option>
                  <option value="accelerator">Accelerator</option>
                  <option value="training_center">Training Center</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Official Website</label>
                <input
                  type="url"
                  value={orgWebsite}
                  onChange={(e) => setOrgWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Country</label>
                <input
                  type="text"
                  value={orgCountry}
                  onChange={(e) => setOrgCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">City</label>
                <input
                  type="text"
                  value={orgCity}
                  onChange={(e) => setOrgCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Street Address</label>
                <input
                  type="text"
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Latitude (Optional)</label>
                <input
                  type="text"
                  value={orgLat}
                  onChange={(e) => setOrgLat(e.target.value)}
                  placeholder="e.g., 42.3601"
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Longitude (Optional)</label>
                <input
                  type="text"
                  value={orgLng}
                  onChange={(e) => setOrgLng(e.target.value)}
                  placeholder="e.g., -71.0942"
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={orgDescription}
                  onChange={(e) => setOrgDescription(e.target.value)}
                  placeholder="Mission, student programs, and how students collaborate with your organization..."
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
            >
              <Plus className="w-4 h-4" /> Submit Organization for Review
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Your Organizations</h3>
            {myOrgs.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
                No organizations registered under your account yet.
              </div>
            ) : (
              myOrgs.map((org) => (
                <div key={org.id} className="surface-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="capitalize text-slate-400">
                      {org.category.replace('_', ' ')} · {org.city}, {org.country}
                    </span>
                    <span
                      className={
                        org.verificationStatus === 'verified'
                          ? 'text-emerald-400 font-medium'
                          : org.verificationStatus === 'rejected'
                          ? 'text-red-400 font-medium'
                          : 'text-amber-300 font-medium'
                      }
                    >
                      {org.verificationStatus === 'verified'
                        ? 'Verified'
                        : org.verificationStatus === 'rejected'
                        ? 'Rejected'
                        : 'Pending Admin Verification'}
                    </span>
                  </div>
                  <div className="font-display font-semibold text-base text-white">{org.name}</div>
                  <p className="text-xs text-slate-300">{org.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'opps' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handlePublishOpportunity(e)}
            className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">Publish Opportunity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Organization</label>
                <select
                  value={oppOrgId}
                  onChange={(e) => setOppOrgId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                >
                  {myOrgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Title</label>
                <input
                  type="text"
                  value={oppTitle}
                  onChange={(e) => setOppTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Type</label>
                <select
                  value={oppType}
                  onChange={(e) => setOppType(e.target.value as Opportunity['type'])}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                >
                  <option value="internship">Internship</option>
                  <option value="scholarship">Scholarship</option>
                  <option value="fellowship">Fellowship</option>
                  <option value="incubator">Incubator</option>
                  <option value="competition">Competition</option>
                  <option value="grant">Grant</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Deadline</label>
                <input
                  type="text"
                  value={oppDeadline}
                  onChange={(e) => setOppDeadline(e.target.value)}
                  placeholder="e.g., 2026-06-30"
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Location</label>
                <input
                  type="text"
                  value={oppLocation}
                  onChange={(e) => setOppLocation(e.target.value)}
                  placeholder="Remote / City"
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Official Application URL</label>
                <input
                  type="url"
                  value={oppUrl}
                  onChange={(e) => setOppUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Eligibility</label>
                <input
                  type="text"
                  value={oppEligibility}
                  onChange={(e) => setOppEligibility(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={oppDescription}
                  onChange={(e) => setOppDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Application Instructions</label>
                <textarea
                  rows={2}
                  value={oppInstructions}
                  onChange={(e) => setOppInstructions(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
            >
              <Plus className="w-4 h-4" /> Submit Opportunity
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Your Opportunities</h3>
            {myOpps.map((o) => (
              <div key={o.id} className="surface-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize text-blue-400">{o.type}</span>
                  <span className="text-amber-300 capitalize">{o.verificationStatus}</span>
                </div>
                <div className="font-semibold text-white text-sm">{o.title}</div>
                <p className="text-xs text-slate-300">{o.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handlePublishCourse(e)}
            className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">Add Course or Program</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Organization</label>
                <select
                  value={courseOrgId}
                  onChange={(e) => setCourseOrgId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                >
                  {myOrgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Course Title</label>
                <input
                  type="text"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Category</label>
                <input
                  type="text"
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Level</label>
                <select
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value as Course['level'])}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  value={courseHours}
                  onChange={(e) => setCourseHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">External Course URL</label>
                <input
                  type="url"
                  value={courseUrl}
                  onChange={(e) => setCourseUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={courseDescription}
                  onChange={(e) => setCourseDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080D1C] border border-slate-800 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
            >
              <Plus className="w-4 h-4" /> Submit Course
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Submitted Courses</h3>
            {myCourses.map((c) => (
              <div key={c.id} className="surface-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {c.category} · {c.level}
                  </span>
                  <span className="capitalize text-amber-300">{c.status}</span>
                </div>
                <div className="font-semibold text-white text-sm">{c.title}</div>
                <p className="text-xs text-slate-300">{c.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'inbox' && (
        <div className="space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Incoming Student Applications & Inquiries
          </h3>
          {applications.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-slate-400">
              No student inquiries received yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map((app) => (
                <div key={app.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm text-white">{app.applicantName}</div>
                    <span className="text-xs capitalize text-blue-400">{app.status}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{app.message}</p>
                  {app.portfolioUrl && (
                    <div className="text-xs text-slate-400 truncate">
                      Portfolio: {app.portfolioUrl}
                    </div>
                  )}
                  {app.status !== 'accepted' && app.status !== 'declined' && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => void handleUpdateApplicationStatus(app.id, 'reviewing')}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:border-slate-500"
                      >
                        Mark Reviewing
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateApplicationStatus(app.id, 'accepted')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateApplicationStatus(app.id, 'declined')}
                        className="px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-xs text-red-200"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
