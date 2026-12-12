import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';
import type { PageRoute } from '../types/index.ts';

interface OnboardingPageProps {
  onNavigate: (route: PageRoute) => void;
}

const STEPS = [
  'Background & Location',
  'Interests & Skills',
  'Ambitions & Goals',
  'Capacity & Resources',
];

const SUGGESTED_INTERESTS = [
  'Artificial Intelligence',
  'Software Engineering',
  'Climate Tech',
  'Biotechnology',
  'Product Design',
  'Entrepreneurship',
  'Fintech',
  'Data Science',
  'Robotics',
  'Civic Policy',
];

const SUGGESTED_SKILLS = [
  'Python',
  'TypeScript / React',
  'SQL & Data Analysis',
  'UI/UX Prototyping',
  'Technical Writing',
  'Public Speaking',
  'Financial Modeling',
  'Machine Learning',
];

export function OnboardingPage({ onNavigate }: OnboardingPageProps) {
  const { firebaseUser, studentProfile, refreshUserData } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('20');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [educationLevel, setEducationLevel] = useState('Undergraduate');
  const [institution, setInstitution] = useState('');

  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [experienceProjects, setExperienceProjects] = useState('');

  const [careerAmbitions, setCareerAmbitions] = useState('');
  const [longTermGoals, setLongTermGoals] = useState('');

  const [weeklyHours, setWeeklyHours] = useState('12');
  const [budget, setBudget] = useState('Free / Under $50/month');
  const [learningStyle, setLearningStyle] = useState('Project-based & interactive');
  const [challenges, setChallenges] = useState('');
  const [resourcesAvailable, setResourcesAvailable] = useState('');

  useEffect(() => {
    if (studentProfile) {
      setFullName(studentProfile.fullName || '');
      setAge(String(studentProfile.age || 20));
      setCountry(studentProfile.country || '');
      setCity(studentProfile.city || '');
      setEducationLevel(studentProfile.educationLevel || 'Undergraduate');
      setInstitution(studentProfile.institution || '');
      setInterests(studentProfile.interests || []);
      setSkills(studentProfile.skills || []);
      setExperienceProjects(studentProfile.experienceProjects || '');
      setCareerAmbitions(studentProfile.careerAmbitions || '');
      setLongTermGoals(studentProfile.longTermGoals || '');
      setWeeklyHours(String(studentProfile.weeklyHours || 12));
      setBudget(studentProfile.budget || 'Free / Under $50/month');
      setLearningStyle(studentProfile.learningStyle || 'Project-based & interactive');
      setChallenges(studentProfile.challenges || '');
      setResourcesAvailable(studentProfile.resourcesAvailable || '');
    } else if (firebaseUser?.displayName) {
      setFullName(firebaseUser.displayName);
    }
  }, [studentProfile, firebaseUser]);

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string, max: number) => {
    if (list.includes(value)) {
      setList(list.filter((i) => i !== value));
    } else if (list.length < max) {
      setList([...list, value]);
    }
  };

  const addCustomTag = (
    input: string,
    setInput: (v: string) => void,
    list: string[],
    setList: (v: string[]) => void,
    max: number
  ) => {
    const clean = input.trim().slice(0, 60);
    if (!clean || list.includes(clean) || list.length >= max) return;
    setList([...list, clean]);
    setInput('');
  };

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 0) {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return false;
      }
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 12 || parsedAge > 100) {
        setError('Please enter a valid age between 12 and 100.');
        return false;
      }
      if (country.trim().length < 2 || city.trim().length < 1) {
        setError('Please enter both your country and city.');
        return false;
      }
      if (institution.trim().length < 1) {
        setError('Please enter your school, college, university, or "Independent".');
        return false;
      }
    }
    if (step === 1) {
      if (interests.length === 0) {
        setError('Select or add at least one area of interest.');
        return false;
      }
    }
    if (step === 2) {
      if (careerAmbitions.trim().length < 5) {
        setError('Please describe your career ambitions.');
        return false;
      }
      if (longTermGoals.trim().length < 5) {
        setError('Please describe your long-term goals.');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!firebaseUser) {
      setError('You must be signed in to save your profile.');
      return;
    }
    if (!validateCurrentStep()) return;

    const parsedAge = Math.min(100, Math.max(12, Math.round(Number(age) || 20)));
    const parsedHours = Math.min(100, Math.max(1, Math.round(Number(weeklyHours) || 10)));

    setSaving(true);
    setError(null);
    const uid = firebaseUser.uid;
    const profileRef = doc(db, 'studentProfiles', uid);
    const userRef = doc(db, 'users', uid);

    const payload = {
      uid,
      fullName: fullName.trim().slice(0, 120),
      age: parsedAge,
      country: country.trim().slice(0, 100),
      city: city.trim().slice(0, 100),
      educationLevel: educationLevel.trim().slice(0, 100),
      institution: institution.trim().slice(0, 160),
      interests: interests.slice(0, 20),
      skills: skills.slice(0, 25),
      experienceProjects: experienceProjects.trim().slice(0, 3000),
      careerAmbitions: careerAmbitions.trim().slice(0, 1500),
      longTermGoals: longTermGoals.trim().slice(0, 1500),
      weeklyHours: parsedHours,
      budget: budget.trim().slice(0, 120),
      learningStyle: learningStyle.trim().slice(0, 120),
      challenges: challenges.trim().slice(0, 2000),
      resourcesAvailable: resourcesAvailable.trim().slice(0, 2000),
      createdAt: studentProfile?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(profileRef, payload);
    } catch (err) {
      setSaving(false);
      handleFirestoreError(err, OperationType.WRITE, `studentProfiles/${uid}`);
    }

    try {
      await updateDoc(userRef, {
        displayName: payload.fullName,
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setSaving(false);
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }

    await refreshUserData();
    setSaving(false);
    onNavigate('analysis');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="stitch-panel rounded-2xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-white">Student Onboarding</h2>
          <p className="text-sm text-slate-400">
            Your answers shape every skill recommendation, project scope, and local organization match.
          </p>
        </div>

        {/* Progress Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {STEPS.map((label, idx) => {
            const active = idx === step;
            const done = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (idx <= step) setStep(idx);
                }}
                className={`p-3 rounded-xl border text-left transition-smooth ${
                  active
                    ? 'border-blue-500 bg-blue-600/15'
                    : done
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-800 bg-[#080D1C]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={active ? 'text-blue-400' : done ? 'text-emerald-400' : 'text-slate-500'}>
                    0{idx + 1}
                  </span>
                  {done && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="text-xs font-medium text-white mt-1 truncate">{label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Card */}
      <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Maya Lin"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Age</label>
              <input
                type="number"
                min={12}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Education Level
              </label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              >
                <option value="High School">High School</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Graduate / Master's">Graduate / Master's</option>
                <option value="PhD / Researcher">PhD / Researcher</option>
                <option value="Bootcamp / Self-Taught">Bootcamp / Self-Taught</option>
                <option value="Recent Graduate">Recent Graduate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g., Canada"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Toronto"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                School, College, or University
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g., University of Toronto or Independent"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Interests (Select or add up to 20)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {SUGGESTED_INTERESTS.map((item) => {
                  const selected = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, item, 20)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-smooth ${
                        selected
                          ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                          : 'bg-[#080D1C] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInterest}
                  onChange={(e) => setCustomInterest(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomTag(customInterest, setCustomInterest, interests, setInterests, 20);
                    }
                  }}
                  placeholder="Add custom interest..."
                  className="flex-1 px-3.5 py-2 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    addCustomTag(customInterest, setCustomInterest, interests, setInterests, 20)
                  }
                  className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {interests.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                  {interests.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 text-blue-300">
                      {tag}
                      <button
                        type="button"
                        onClick={() => setInterests(interests.filter((i) => i !== tag))}
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Current Skills (Select or add up to 25)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {SUGGESTED_SKILLS.map((item) => {
                  const selected = skills.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(skills, setSkills, item, 25)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-smooth ${
                        selected
                          ? 'bg-violet-600/20 border-violet-500 text-violet-200'
                          : 'bg-[#080D1C] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomTag(customSkill, setCustomSkill, skills, setSkills, 25);
                    }
                  }}
                  placeholder="Add custom skill..."
                  className="flex-1 px-3.5 py-2 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    addCustomTag(customSkill, setCustomSkill, skills, setSkills, 25)
                  }
                  className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                  {skills.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 text-violet-300">
                      {tag}
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((s) => s !== tag))}
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Experience & Projects Completed
              </label>
              <textarea
                rows={3}
                value={experienceProjects}
                onChange={(e) => setExperienceProjects(e.target.value)}
                placeholder="Describe coursework projects, hackathons, internships, clubs, or independent builds..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Career Ambitions (Near-Term Direction)
              </label>
              <textarea
                rows={3}
                value={careerAmbitions}
                onChange={(e) => setCareerAmbitions(e.target.value)}
                placeholder="What roles, industries, or problems do you want to work on over the next 12–24 months?"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Long-Term Goals (3–5 Year Vision)
              </label>
              <textarea
                rows={3}
                value={longTermGoals}
                onChange={(e) => setLongTermGoals(e.target.value)}
                placeholder="e.g., Launch a climate hardware startup, join an applied research lab, or lead product engineering..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Available Weekly Time (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Learning & Program Budget
              </label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              >
                <option value="Free resources only ($0)">Free resources only ($0)</option>
                <option value="Free / Under $50/month">Free / Under $50/month</option>
                <option value="$50 - $200/month">$50 - $200/month</option>
                <option value="$200+/month or university funding">$200+/month or university funding</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Learning Style
              </label>
              <select
                value={learningStyle}
                onChange={(e) => setLearningStyle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              >
                <option value="Project-based & interactive">Project-based & interactive</option>
                <option value="Structured video courses + exercises">Structured video courses + exercises</option>
                <option value="Reading documentation & research papers">Reading documentation & research papers</option>
                <option value="Cohort / community peer learning">Cohort / community peer learning</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Challenges
              </label>
              <textarea
                rows={2}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="e.g., Unsure which projects matter, limited local network, balancing classes..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Resources Available
              </label>
              <textarea
                rows={2}
                value={resourcesAvailable}
                onChange={(e) => setResourcesAvailable(e.target.value)}
                placeholder="e.g., Laptop, campus makerspace, student cloud credits, faculty advisor..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 text-xs">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-800 hover:border-slate-700 disabled:opacity-40 text-sm font-medium text-slate-300 transition-smooth whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                if (validateCurrentStep()) setStep((s) => s + 1);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white transition-smooth whitespace-nowrap"
            >
              {saving ? 'Saving Profile...' : 'Save & Run AI Analysis'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
