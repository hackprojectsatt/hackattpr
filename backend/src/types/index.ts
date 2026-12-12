import type { Request } from 'express';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface StudentProfileInput {
  fullName: string;
  age: number;
  country: string;
  city: string;
  educationLevel: string;
  institution: string;
  interests: string[];
  skills: string[];
  experienceProjects: string;
  careerAmbitions: string;
  longTermGoals: string;
  weeklyHours: number;
  budget: string;
  learningStyle: string;
  challenges: string;
  resourcesAvailable: string;
}

export interface ProfileAnalysisResult {
  situationSummary: string;
  strengths: string[];
  interestAlignment: string;
  potentialCareerDirections: Array<{
    title: string;
    fitScoreLabel: string;
    whyItFits: string;
    entryPath: string;
  }>;
  missingSkills: Array<{
    skill: string;
    priority: 'High' | 'Medium' | 'Foundational';
    reason: string;
  }>;
  resourceAssessment: string;
  immediateNextSteps: string[];
  recommendedActionPlan?: {
    placesToGo: Array<{
      placeName: string;
      placeType: string;
      cityOrArea: string;
      whyGoHere: string;
      howToEngage: string;
    }>;
    coursesToTake: Array<{
      courseTitle: string;
      provider: string;
      costType: string;
      whyTakeThis: string;
      gettingStarted: string;
    }>;
    eventsToAttend: Array<{
      eventName: string;
      eventType: string;
      cadenceOrTiming: string;
      whyAttend: string;
      howToJoin: string;
    }>;
  };
  generatedAt: string;
}

export interface RoadmapGenerationResult {
  title: string;
  executiveSummary: string;
  situationAnalysis: string;
  careerDirections: string[];
  missingSkills: string[];
  shortTermGoals: string[];
  mediumTermGoals: string[];
  longTermGoals: string[];
  skillsToLearn: Array<{
    name: string;
    category: string;
    whyRelevant: string;
    estimatedWeeks: number;
  }>;
  projectsToBuild: Array<{
    title: string;
    description: string;
    skillsApplied: string[];
    whyRelevant: string;
  }>;
  recommendedCourses: Array<{
    title: string;
    provider: string;
    whyRelevant: string;
    focusArea: string;
  }>;
  recommendedOrganizations: Array<{
    name: string;
    type: string;
    whyRelevant: string;
    suggestedOutreach: string;
  }>;
  recommendedOpportunities: Array<{
    title: string;
    category: string;
    whyRelevant: string;
    nextAction: string;
  }>;
  weeklyTasks: Array<{
    id: string;
    week: number;
    task: string;
    estimatedHours: number;
    completed: boolean;
  }>;
  milestones: Array<{
    orderIndex: number;
    phase: 'current' | 'short_term' | 'medium_term' | 'long_term';
    title: string;
    description: string;
    whyRelevant: string;
    targetDate: string;
    tasks: Array<{ id: string; label: string; completed: boolean }>;
    resources: string[];
    relatedOrgs: string[];
    relatedCourses: string[];
  }>;
}

export interface GroundedResearchItem {
  name: string;
  category: string;
  description: string;
  officialWebsite: string;
  sourceLinks: string[];
  location: string;
  eligibility: string;
  applicationInstructions: string;
  deadline: string;
  researchDate: string;
}

export interface GroundedResearchResponse {
  query: string;
  category: string;
  summary: string;
  items: GroundedResearchItem[];
  groundingChunks: Array<{ title: string; uri: string }>;
  researchDate: string;
}
