import type { StudentProfileInput } from '../types/index.ts';

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function validateStudentProfileInput(body: unknown): {
  valid: boolean;
  error?: string;
  data?: StudentProfileInput;
} {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Profile payload must be a JSON object.' };
  }

  const raw = body as Record<string, unknown>;
  const fullName = sanitizeString(raw.fullName, 120);
  const country = sanitizeString(raw.country, 100);
  const city = sanitizeString(raw.city, 100);
  const educationLevel = sanitizeString(raw.educationLevel, 100);
  const institution = sanitizeString(raw.institution, 160);
  const careerAmbitions = sanitizeString(raw.careerAmbitions, 1500);
  const longTermGoals = sanitizeString(raw.longTermGoals, 1500);

  if (fullName.length < 2) return { valid: false, error: 'Full name is required.' };
  if (country.length < 2) return { valid: false, error: 'Country is required.' };
  if (city.length < 1) return { valid: false, error: 'City is required.' };
  if (educationLevel.length < 2) return { valid: false, error: 'Education level is required.' };
  if (careerAmbitions.length < 2) return { valid: false, error: 'Career ambitions are required.' };

  const age = Number(raw.age);
  if (!Number.isFinite(age) || age < 12 || age > 100) {
    return { valid: false, error: 'Age must be between 12 and 100.' };
  }

  const weeklyHours = Number(raw.weeklyHours);
  if (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 100) {
    return { valid: false, error: 'Weekly available hours must be between 1 and 100.' };
  }

  return {
    valid: true,
    data: {
      fullName,
      age: Math.round(age),
      country,
      city,
      educationLevel,
      institution: institution || 'Independent Learner',
      interests: sanitizeStringArray(raw.interests, 20, 80),
      skills: sanitizeStringArray(raw.skills, 25, 80),
      experienceProjects: sanitizeString(raw.experienceProjects, 3000),
      careerAmbitions,
      longTermGoals: longTermGoals || careerAmbitions,
      weeklyHours: Math.round(weeklyHours),
      budget: sanitizeString(raw.budget, 120) || 'Free / Low-cost',
      learningStyle: sanitizeString(raw.learningStyle, 120) || 'Project-based',
      challenges: sanitizeString(raw.challenges, 2000),
      resourcesAvailable: sanitizeString(raw.resourcesAvailable, 2000),
    },
  };
}

export function sanitizeSafeHttpUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}
