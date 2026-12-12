import type { Response } from 'express';
import { searchPlacesByText } from '../services/placesService.ts';
import type { AuthenticatedRequest } from '../types/index.ts';

export async function placesSearchHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (query.length < 2 || query.length > 200) {
    res.status(400).json({ error: 'Search query must be between 2 and 200 characters.' });
    return;
  }

  const lat = req.body?.lat !== undefined ? Number(req.body.lat) : undefined;
  const lng = req.body?.lng !== undefined ? Number(req.body.lng) : undefined;
  const radiusMeters =
    req.body?.radiusMeters !== undefined ? Number(req.body.radiusMeters) : undefined;

  const locationBias =
    lat !== undefined && lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng, radiusMeters }
      : undefined;

  try {
    const result = await searchPlacesByText({
      textQuery: query,
      locationBias,
      pageSize: 12,
    });
    res.json({ places: result.places });
  } catch (err) {
    const e = err as Error & { statusCode?: number; errorStatus?: string };
    const statusCode = e.statusCode || 502;
    res.status(statusCode).json({
      error: e.message || 'Places search failed.',
      status: e.errorStatus || (statusCode === 429 ? 'RESOURCE_EXHAUSTED' : 'PLACES_ERROR'),
    });
  }
}
