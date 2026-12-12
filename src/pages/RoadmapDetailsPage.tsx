import { ArrowRight, BookOpen, Building2, Code2, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { PageRoute } from '../types/index.ts';

interface RoadmapDetailsPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function RoadmapDetailsPage({ onNavigate }: RoadmapDetailsPageProps) {
  const { activeRoadmap } = useAuth();

  if (!activeRoadmap) {
    return (
      <div className="surface-card rounded-xl p-10 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-white">No Active Roadmap Found</h2>
        <p className="text-sm text-slate-300">
          Generate your personalized roadmap from AI Profile Analysis to view your structured goals,
          skills, projects, and recommended organizations.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-smooth"
        >
          Generate Roadmap
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Executive Overview */}
      <div className="surface-card rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-blue-400 font-medium">Personalized Strategy Brief</div>
            <h2 className="font-display text-2xl font-bold text-white">{activeRoadmap.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('life-map')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            Interactive Life Map <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">{activeRoadmap.executiveSummary}</p>
        <div className="pt-4 border-t border-slate-800/80">
          <div className="text-xs font-medium text-slate-400 mb-1.5">Situation Analysis</div>
          <p className="text-sm text-slate-300 leading-relaxed">{activeRoadmap.situationAnalysis}</p>
        </div>
      </div>

      {/* Horizon Goals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="text-xs font-mono text-blue-400">0–3 Months</div>
          <h3 className="font-display text-lg font-semibold text-white">Short-Term Goals</h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {activeRoadmap.shortTermGoals.map((goal, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-xs text-blue-400 mt-0.5">0{idx + 1}.</span>
                <span>{goal}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="text-xs font-mono text-violet-400">3–12 Months</div>
          <h3 className="font-display text-lg font-semibold text-white">Medium-Term Goals</h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {activeRoadmap.mediumTermGoals.map((goal, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-xs text-violet-400 mt-0.5">0{idx + 1}.</span>
                <span>{goal}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-3">
          <div className="text-xs font-mono text-emerald-400">1–3 Years</div>
          <h3 className="font-display text-lg font-semibold text-white">Long-Term Goals</h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {activeRoadmap.longTermGoals.map((goal, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-xs text-emerald-400 mt-0.5">0{idx + 1}.</span>
                <span>{goal}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Skills to Learn */}
      <div className="surface-card rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-white">Skills to Develop</h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {activeRoadmap.skillsToLearn.length} prioritized skills
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Skill</th>
                <th className="py-2.5 pr-4 font-medium">Category</th>
                <th className="py-2.5 pr-4 font-medium text-right">Est. Weeks</th>
                <th className="py-2.5 pl-4 font-medium">Profile Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {activeRoadmap.skillsToLearn.map((skill, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-4 font-medium text-white whitespace-nowrap">
                    {skill.name}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">
                    {skill.category}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-xs text-blue-300 tabular-nums whitespace-nowrap">
                    {skill.estimatedWeeks}w
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-300">{skill.whyRelevant}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Projects to Build */}
      <div className="surface-card rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-blue-400" />
          <h3 className="font-display text-lg font-semibold text-white">Projects to Build</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeRoadmap.projectsToBuild.map((proj, idx) => (
            <div key={idx} className="p-5 rounded-lg bg-[#080D1C] border border-slate-800 space-y-2.5">
              <h4 className="font-semibold text-white text-sm">{proj.title}</h4>
              <p className="text-xs text-slate-300 leading-relaxed">{proj.description}</p>
              <div className="text-xs text-slate-400">
                Skills Applied: <span className="text-slate-200">{proj.skillsApplied.join(' · ')}</span>
              </div>
              <div className="text-xs text-violet-300 pt-1">Why Relevant: {proj.whyRelevant}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Courses, Organizations & Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="surface-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-400" />
              <h3 className="font-display text-base font-semibold text-white">
                Courses to Complete
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
            >
              Browse
            </button>
          </div>
          <div className="space-y-3">
            {activeRoadmap.recommendedCourses.map((c, i) => (
              <div key={i} className="p-3.5 rounded-lg bg-[#080D1C] border border-slate-800 space-y-1">
                <div className="text-sm font-medium text-white">{c.title}</div>
                <div className="text-xs text-slate-400">
                  {c.provider} · {c.focusArea}
                </div>
                <p className="text-xs text-slate-300 pt-1">{c.whyRelevant}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-violet-400" />
              <h3 className="font-display text-base font-semibold text-white">
                Organizations to Contact
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('organizations')}
              className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
            >
              Explore Map
            </button>
          </div>
          <div className="space-y-3">
            {activeRoadmap.recommendedOrganizations.map((org, i) => (
              <div key={i} className="p-3.5 rounded-lg bg-[#080D1C] border border-slate-800 space-y-1">
                <div className="text-sm font-medium text-white">{org.name}</div>
                <div className="text-xs text-slate-400">{org.type}</div>
                <p className="text-xs text-slate-300 pt-1">{org.whyRelevant}</p>
                <div className="text-xs text-blue-300 pt-1">Outreach: {org.suggestedOutreach}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-base font-semibold text-white">
                Opportunities to Explore
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
            >
              Research Live
            </button>
          </div>
          <div className="space-y-3">
            {activeRoadmap.recommendedOpportunities.map((opp, i) => (
              <div key={i} className="p-3.5 rounded-lg bg-[#080D1C] border border-slate-800 space-y-1">
                <div className="text-sm font-medium text-white">{opp.title}</div>
                <div className="text-xs text-slate-400">{opp.category}</div>
                <p className="text-xs text-slate-300 pt-1">{opp.whyRelevant}</p>
                <div className="text-xs text-emerald-300 pt-1">Next: {opp.nextAction}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
