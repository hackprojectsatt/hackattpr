import { env } from '../config/env.ts';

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

const PLACES_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.primaryTypeDisplayName',
  'places.websiteUri',
  'places.googleMapsUri',
  'places.googleMapsLinks',
  'places.rating',
  'places.userRatingCount',
].join(',');

export async function searchPlacesByText(params: {
  textQuery: string;
  locationBias?: { lat: number; lng: number; radiusMeters?: number };
  pageSize?: number;
}): Promise<{
  places: PlaceSearchResult[];
  status: number;
  errorStatus?: string;
}> {
  if (!env.googleMapsApiKey) {
    const error = new Error(
      'Google Maps API key is not configured on the server.'
    ) as Error & { statusCode?: number };
    error.statusCode = 503;
    throw error;
  }

  const body: Record<string, unknown> = {
    textQuery: params.textQuery,
    pageSize: Math.min(Math.max(params.pageSize || 12, 1), 20),
    languageCode: 'en',
  };

  if (
    params.locationBias &&
    Number.isFinite(params.locationBias.lat) &&
    Number.isFinite(params.locationBias.lng)
  ) {
    body.locationBias = {
      circle: {
        center: {
          latitude: params.locationBias.lat,
          longitude: params.locationBias.lng,
        },
        radius: Math.min(Math.max(params.locationBias.radiusMeters || 25000, 500), 50000),
      },
    };
  }

  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env.googleMapsApiKey,
      'X-Goog-FieldMask': PLACES_FIELD_MASK,
      'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as {
    places?: Array<{
      id?: string;
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
      primaryTypeDisplayName?: { text?: string };
      websiteUri?: string;
      googleMapsUri?: string;
      googleMapsLinks?: { directionsUri?: string };
      rating?: number;
      userRatingCount?: number;
    }>;
    error?: {
      code?: number;
      status?: string;
      message?: string;
    };
  };

  if (!response.ok) {
    const errMsg = payload.error?.message || `Places API error (${response.status})`;
    const err = new Error(errMsg) as Error & {
      statusCode?: number;
      errorStatus?: string;
    };
    err.statusCode = response.status;
    err.errorStatus = payload.error?.status;
    throw err;
  }

  const places: PlaceSearchResult[] = (payload.places || []).map((p) => ({
    placeId: p.id || '',
    name: p.displayName?.text || 'Unnamed Place',
    formattedAddress: p.formattedAddress || '',
    lat: typeof p.location?.latitude === 'number' ? p.location.latitude : null,
    lng: typeof p.location?.longitude === 'number' ? p.location.longitude : null,
    primaryType: p.primaryTypeDisplayName?.text || 'Organization',
    websiteUri: p.websiteUri || '',
    googleMapsUri: p.googleMapsUri || '',
    directionsUri:
      p.googleMapsLinks?.directionsUri ||
      (p.id
        ? `https://www.google.com/maps/dir/?api=1&destination_place_id=${encodeURIComponent(p.id)}&destination=${encodeURIComponent(p.displayName?.text || '')}`
        : ''),
    rating: typeof p.rating === 'number' ? p.rating : null,
    userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
  }));

  return { places, status: response.status };
}
