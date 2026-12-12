import type { Response } from 'express';
import { researchWithGoogleSearch } from '../services/geminiService.ts';
import type { AuthenticatedRequest } from '../types/index.ts';

const ALLOWED_CATEGORIES = [
  'organizations',
  'communities',
  'incubators',
  'training_programs',
  'scholarships',
  'courses',
  'competitions',
  'internships',
  'entrepreneurship',
];

export async function searchResearchHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const rawCategory =
    typeof req.body?.category === 'string' ? req.body.category.trim() : 'organizations';
  const rawLocation =
    typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 120) : '';

  if (rawQuery.length < 3 || rawQuery.length > 300) {
    res.status(400).json({
      error: 'Research query must be between 3 and 300 characters.',
    });
    return;
  }

  const category = ALLOWED_CATEGORIES.includes(rawCategory)
    ? rawCategory
    : 'organizations';

  try {
    const result = await researchWithGoogleSearch({
      query: rawQuery,
      category,
      location: rawLocation || undefined,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Google Search grounding failed.';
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
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error:
          'Google Search grounding quota reached on the current Gemini API key. Wait a moment and retry, or select a billing-enabled Gemini API key in Settings -> Secrets.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key is invalid or unauthorized. Please check Settings -> Secrets.',
        code: 'GEMINI_KEY_INVALID',
      });
      return;
    }
    res.status(502).json({ error: message, code: 'SEARCH_GROUNDING_ERROR' });
  }
}
