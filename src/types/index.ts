export type PageRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'analysis'
  | 'dashboard'
  | 'life-map'
  | 'roadmap-details'
  | 'organizations'
  | 'organization-details'
  | 'org-portal'
  | 'courses'
  | 'learning-workspace'
  | 'opportunities'
  | 'progress'
  | 'profile'
  | 'settings'
  | 'admin';

export interface UserAccount {
  uid: string;
  displayName: string;
  accountType: 'student' | 'organization';
  onboardingCompleted: boolean;
  preferredTheme: 'dark' | 'midnight';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  emailNotifications: boolean;
  weeklyDigest: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProfile {
  uid: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProfileAnalysis {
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
    priority: string;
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

export interface RoadmapMilestone {
  id: string;
  roadmapId: string;
  ownerId: string;
  orderIndex: number;
  phase: 'current' | 'short_term' | 'medium_term' | 'long_term';
  title: string;
  description: string;
  whyRelevant: string;
  targetDate: string;
  status: 'not_started' | 'in_progress' | 'completed';
  tasks: Array<{ id: string; label: string; completed: boolean }>;
  resources: string[];
  relatedOrgs: string[];
  relatedCourses: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Roadmap {
  id: string;
  ownerId: string;
  title: string;
  executiveSummary: string;
  situationAnalysis: string;
  careerDirections: string[];
  missingSkills: string[];
  shortTermGoals: string[];
  mediumTermGoals: string[];
  longTermGoals: string[];
  weeklyTasks: Array<{
    id: string;
    week: number;
    task: string;
    estimatedHours: number;
    completed: boolean;
  }>;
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
  recommendedCourses: Array<{
    title: string;
    provider: string;
    whyRelevant: string;
    focusArea: string;
  }>;
  status: 'active' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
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

export interface Organization {
  id: string;
  ownerId: string;
  name: string;
  category:
    | 'incubator'
    | 'community'
    | 'university'
    | 'nonprofit'
    | 'accelerator'
    | 'training_center';
  description: string;
  country: string;
  city: string;
  address: string;
  website: string;
  placeId: string;
  lat?: number;
  lng?: number;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  isDemo: boolean;
  sourceLinks: string[];
  researchDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface CourseLesson {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  content: string;
  quiz?: CourseQuizQuestion[];
  assignmentPrompt?: string;
}

export interface Course {
  id: string;
  ownerId: string;
  orgId: string;
  title: string;
  provider: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationHours: number;
  description: string;
  externalUrl: string;
  isInternal: boolean;
  isDemo: boolean;
  status: 'pending' | 'published' | 'archived';
  modules: Array<{
    id: string;
    title: string;
    lessons: CourseLesson[];
  }>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Opportunity {
  id: string;
  ownerId: string;
  orgId: string;
  organizationName: string;
  title: string;
  type: 'internship' | 'scholarship' | 'competition' | 'incubator' | 'fellowship' | 'grant';
  description: string;
  location: string;
  eligibility: string;
  deadline: string;
  applicationInstructions: string;
  officialUrl: string;
  sourceLinks: string[];
  researchDate: string;
  isDemo: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicationRecord {
  id: string;
  studentId: string;
  orgId: string;
  orgOwnerId: string;
  opportunityId: string;
  applicantName: string;
  message: string;
  portfolioUrl: string;
  status: 'submitted' | 'reviewing' | 'accepted' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningProgressRecord {
  id: string;
  userId: string;
  courseId: string;
  completedLessonIds: string[];
  quizScores: Record<string, number>;
  assignments: Array<{
    lessonId: string;
    submissionText: string;
    submittedAt: string;
  }>;
  progressPercent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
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

export interface PlaceSearchResult {
  placeId: string;
  name: string;
  formattedAddress: string;
  lat: number | null;
  lng: number | null;
  primaryType: string;
  websiteUri: string;
  googleMapsUri: string;
  directionsUri: string;
  rating: number | null;
  userRatingCount: number | null;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: 'organization' | 'course' | 'opportunity' | 'other';
  targetId: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: unknown;
  updatedAt?: unknown;
}
