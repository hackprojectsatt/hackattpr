import type { Response } from 'express';
import { validateStudentProfileInput } from '../middleware/validate.ts';
import {
  analyzeStudentProfile,
  generatePersonalizedRoadmap,
} from '../services/geminiService.ts';
import type { AuthenticatedRequest, ProfileAnalysisResult } from '../types/index.ts';

function handleGeminiError(res: Response, err: unknown, fallbackMessage: string): void {
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (message.includes('GEMINI_API_KEY is not configured')) {
    res.status(503).json({ error: message, code: 'MISSING_GEMINI_KEY' });
    return;
  }
  if (
    message.includes('401') ||
    message.includes('UNAUTHENTICATED') ||
    message.includes('API key not valid') ||
    message.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED')
  ) {
    res.status(401).json({
      error:
        'Gemini API key is missing, expired, or invalid. Open AI Studio Settings -> Secrets, select a valid Gemini API key, and refresh the app.',
      code: 'GEMINI_KEY_INVALID',
    });
    return;
  }
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    res.status(403).json({
      error:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings -> Secrets.',
      code: 'GEMINI_KEY_INVALID',
    });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error:
        'Gemini API rate limit or free-tier quota exceeded. Please wait a minute and try again, or attach a billing-enabled Gemini API key in Settings -> Secrets.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  res.status(502).json({ error: message, code: 'GEMINI_UPSTREAM_ERROR' });
}

export async function analyzeProfileHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const validation = validateStudentProfileInput(req.body?.profile ?? req.body);
  if (!validation.valid || !validation.data) {
    res.status(400).json({ error: validation.error || 'Invalid profile data.' });
    return;
  }

  try {
    const analysis = await analyzeStudentProfile(validation.data);
    res.json({
      uid: req.user?.uid,
      analysis,
    });
  } catch (err) {
    handleGeminiError(res, err, 'Failed to analyze student profile.');
  }
}

export async function generateRoadmapHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const validation = validateStudentProfileInput(req.body?.profile);
  if (!validation.valid || !validation.data) {
    res.status(400).json({ error: validation.error || 'Invalid student profile.' });
    return;
  }

  const priorAnalysis = req.body?.analysis as Partial<ProfileAnalysisResult> | undefined;

  try {
    const roadmap = await generatePersonalizedRoadmap(validation.data, priorAnalysis);
    res.json({
      uid: req.user?.uid,
      roadmap,
    });
  } catch (err) {
    handleGeminiError(res, err, 'Failed to generate personalized roadmap.');
  }
}
