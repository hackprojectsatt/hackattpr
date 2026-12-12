import { auth } from './firebase.ts';
import type {
  GroundedResearchResponse,
  PlaceSearchResult,
  ProfileAnalysis,
  RoadmapGenerationResult,
  StudentProfile,
} from '../types/index.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to access SCALE MAP AI and research services.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    status?: string;
  } & T;

  if (!res.ok) {
    if (
      path.includes('/places') &&
      (res.status === 429 || payload.status === 'RESOURCE_EXHAUSTED')
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    throw new Error(payload.error || `Request failed with status ${res.status}`);
  }
  return payload;
}

async function apiGet<T>(path: string, requireAuthHeader = false): Promise<T> {
  const headers = requireAuthHeader ? await getAuthHeaders() : {};
  const res = await fetch(apiUrl(path), { headers });
  const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with status ${res.status}`);
  }
  return payload;
}

export async function fetchBackendHealth(): Promise<{
  status: string;
  integrations: {
    geminiConfigured: boolean;
    firebaseConfigured: boolean;
    placesConfigured: boolean;
  };
}> {
  return apiGet('/api/health', false);
}

export async function verifyBackendAuth(): Promise<{
  authenticated: boolean;
  user: {
    uid: string;
    email: string | null;
    emailVerified: boolean;
    isAdmin: boolean;
  };
}> {
  return apiPost('/api/auth/verify', {});
}

export async function analyzeStudentProfileApi(
  profile: Omit<StudentProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<{ analysis: ProfileAnalysis }> {
  return apiPost('/api/ai/analyze-profile', { profile });
}

export async function generateRoadmapApi(
  profile: Omit<StudentProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  analysis?: Partial<ProfileAnalysis>
): Promise<{ roadmap: RoadmapGenerationResult }> {
  return apiPost('/api/ai/generate-roadmap', { profile, analysis });
}

export async function runGroundedResearchApi(params: {
  query: string;
  category: string;
  location?: string;
}): Promise<GroundedResearchResponse> {
  return apiPost('/api/research/search', params);
}

export async function searchPlacesApi(params: {
  query: string;
  lat?: number;
  lng?: number;
  radiusMeters?: number;
}): Promise<{ places: PlaceSearchResult[] }> {
  return apiPost('/api/places/search', params);
}
