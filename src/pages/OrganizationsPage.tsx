import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  InfoWindow,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpRight,
  Building2,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { collection, doc, getDocs, limit, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { DEMO_ORGANIZATIONS } from '../data/demoCatalog.ts';
import { runGroundedResearchApi, searchPlacesApi } from '../lib/api.ts';
import { OperationType, db, generateSafeId, handleFirestoreError, safeExternalHref } from '../lib/firebase.ts';
import type {
  GroundedResearchResponse,
  Organization,
  PageRoute,
  PlaceSearchResult,
} from '../types/index.ts';

interface OrganizationsPageProps {
  onNavigate: (route: PageRoute) => void;
  onSelectOrganization: (org: Organization) => void;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface MarkerPinItem {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  kind: 'place' | 'verified' | 'demo';
  directionsUrl?: string;
  websiteUrl?: string;
  orgRef?: Organization;
}

type MarkerAnchor = ReturnType<typeof useAdvancedMarkerRef>[1];

function InteractiveMapMarker({
  item,
  isSelected,
  onSelect,
}: {
  item: MarkerPinItem;
  isSelected: boolean;
  onSelect: (id: string, marker: MarkerAnchor) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const pinBg =
    item.kind === 'place' ? '#2563EB' : item.kind === 'verified' ? '#10B981' : '#7C3AED';

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: item.lat, lng: item.lng }}
      onClick={() => onSelect(item.id, marker)}
      title={item.title}
    >
      <Pin
        background={isSelected ? '#F59E0B' : pinBg}
        borderColor="#060A16"
        glyphColor="#FFFFFF"
      />
    </AdvancedMarker>
  );
}

export function OrganizationsPage({
  onNavigate,
  onSelectOrganization,
}: OrganizationsPageProps) {
  const { firebaseUser, studentProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'places' | 'directory' | 'research'>('places');
  const [cityQuery, setCityQuery] = useState(
    studentProfile ? `${studentProfile.city}, ${studentProfile.country}` : 'Boston, USA'
  );
  const [keywordQuery, setKeywordQuery] = useState('startup incubator university innovation hub');

  const [places, setPlaces] = useState<PlaceSearchResult[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  const [firestoreOrgs, setFirestoreOrgs] = useState<Organization[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [researchQuery, setResearchQuery] = useState(
    'student startup incubators and developer communities'
  );
  const [researchResult, setResearchResult] = useState<GroundedResearchResponse | null>(null);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchSavedMsg, setResearchSavedMsg] = useState<string | null>(null);

  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [selectedMarkerEl, setSelectedMarkerEl] = useState<MarkerAnchor>(null);

  useEffect(() => {
    let mounted = true;
    const loadOrgs = async () => {
      try {
        const snap = await getDocs(collection(db, 'organizations'));
        if (!mounted) return;
        const rows = snap.docs.slice(0, 50).map((d) => d.data() as Organization);
        setFirestoreOrgs(rows);
      } catch (err) {
        // Non-fatal if empty or filtered; surface only unexpected permission issues
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'organizations');
        }
      }
    };
    void loadOrgs();
    return () => {
      mounted = false;
    };
  }, []);

  const handlePlacesSearch = async () => {
    const combined = `${keywordQuery.trim()} in ${cityQuery.trim()}`.trim();
    if (combined.length < 3) return;
    setPlacesLoading(true);
    setPlacesError(null);
    try {
      const res = await searchPlacesApi({ query: combined });
      setPlaces(res.places);
      setSelectedPinId(null);
      setSelectedMarkerEl(null);
    } catch (err) {
      setPlacesError(err instanceof Error ? err.message : 'Unable to search Google Places.');
    } finally {
      setPlacesLoading(false);
    }
  };

  const handleGroundedResearch = async () => {
    if (researchQuery.trim().length < 3) return;
    setResearchLoading(true);
    setResearchError(null);
    setResearchSavedMsg(null);
    try {
      const res = await runGroundedResearchApi({
        query: researchQuery.trim(),
        category: 'organizations',
        location: cityQuery.trim(),
      });
      setResearchResult(res);
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : 'Google Search grounded research failed.'
      );
    } finally {
      setResearchLoading(false);
    }
  };

  const saveResearchSnapshot = async () => {
    if (!firebaseUser || !researchResult) return;
    const id = generateSafeId('res');
    try {
      await setDoc(doc(db, 'savedResearch', id), {
        id,
        userId: firebaseUser.uid,
        query: researchResult.query.slice(0, 300),
        category: researchResult.category.slice(0, 80),
        results: researchResult.items.slice(0, 20),
        groundingSources: researchResult.groundingChunks.slice(0, 25),
        researchDate: researchResult.researchDate,
        createdAt: serverTimestamp(),
      });
      setResearchSavedMsg('Research snapshot saved to your Firestore workspace.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `savedResearch/${id}`);
    }
  };

  const allDirectoryOrgs = useMemo(() => {
    const combined = [...firestoreOrgs, ...DEMO_ORGANIZATIONS];
    if (categoryFilter === 'all') return combined;
    return combined.filter((o) => o.category === categoryFilter);
  }, [firestoreOrgs, categoryFilter]);

  const mapPins = useMemo<MarkerPinItem[]>(() => {
    const pins: MarkerPinItem[] = [];
    for (const p of places) {
      if (typeof p.lat === 'number' && typeof p.lng === 'number') {
        pins.push({
          id: `place_${p.placeId}`,
          title: p.name,
          subtitle: p.formattedAddress,
          lat: p.lat,
          lng: p.lng,
          kind: 'place',
          directionsUrl: p.directionsUri,
          websiteUrl: p.websiteUri,
        });
      }
    }
    for (const org of allDirectoryOrgs) {
      if (typeof org.lat === 'number' && typeof org.lng === 'number') {
        pins.push({
          id: `org_${org.id}`,
          title: org.name,
          subtitle: `${org.city}, ${org.country}`,
          lat: org.lat,
          lng: org.lng,
          kind: org.verificationStatus === 'verified' ? 'verified' : 'demo',
          directionsUrl: `https://www.google.com/maps/search/?api=1&query=${org.lat},${org.lng}`,
          websiteUrl: org.website,
          orgRef: org,
        });
      }
    }
    return pins;
  }, [places, allDirectoryOrgs]);

  const mapCenter = useMemo(() => {
    if (places.length > 0 && typeof places[0].lat === 'number' && typeof places[0].lng === 'number') {
      return { lat: places[0].lat, lng: places[0].lng };
    }
    if (mapPins.length > 0) {
      return { lat: mapPins[0].lat, lng: mapPins[0].lng };
    }
    return { lat: 42.3601, lng: -71.0942 };
  }, [places, mapPins]);

  const selectedPin = mapPins.find((p) => p.id === selectedPinId) || null;

  const handleMarkerSelect = useCallback((id: string, marker: MarkerAnchor) => {
    setSelectedPinId(id);
    setSelectedMarkerEl(marker);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="stitch-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-white">
            Explore Organizations & Local Hubs
          </h2>
          <p className="text-sm text-slate-400">
            Discover real hubs via Google Places, inspect Google Search grounded organizations, or
            browse verified directory entries.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#070B17] border border-slate-800/90 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('places')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
              activeTab === 'places'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Google Maps & Places
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('research')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
              activeTab === 'research'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Live Search Research
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-smooth whitespace-nowrap ${
              activeTab === 'directory'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Organization Directory
          </button>
        </div>
      </div>

      {/* Interactive Google Map + Places Search */}
      {activeTab === 'places' && (
        <div className="space-y-6">
          <div className="surface-card rounded-2xl p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handlePlacesSearch();
              }}
              className="grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-400 mb-1">
                  Organization Type or Keyword
                </label>
                <input
                  type="text"
                  value={keywordQuery}
                  onChange={(e) => setKeywordQuery(e.target.value)}
                  placeholder="e.g., startup incubator, coding bootcamp, university lab"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-400 mb-1">City or Country</label>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="e.g., Berlin, Germany"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={placesLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {placesLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  Search
                </button>
              </div>
            </form>

            {placesError && (
              <div className="mt-4 p-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 text-xs">
                {placesError}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Map Viewport */}
            <div className="lg:col-span-7 surface-card rounded-2xl overflow-hidden">
              {MAPS_API_KEY ? (
                <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
                  <div className="w-full h-[460px]">
                    <GoogleMap
                      defaultCenter={mapCenter}
                      center={mapCenter}
                      defaultZoom={11}
                      mapId="DEMO_MAP_ID"
                      gestureHandling="greedy"
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      style={{ width: '100%', height: '100%' }}
                    >
                      {mapPins.map((pin) => (
                        <InteractiveMapMarker
                          key={pin.id}
                          item={pin}
                          isSelected={selectedPinId === pin.id}
                          onSelect={handleMarkerSelect}
                        />
                      ))}

                      {selectedPin && selectedMarkerEl && (
                        <InfoWindow
                          anchor={selectedMarkerEl}
                          onCloseClick={() => {
                            setSelectedPinId(null);
                            setSelectedMarkerEl(null);
                          }}
                        >
                          <div className="text-slate-900 max-w-xs space-y-1.5 p-1">
                            <div className="font-semibold text-sm">{selectedPin.title}</div>
                            <div className="text-xs text-slate-600">{selectedPin.subtitle}</div>
                            <div className="flex items-center gap-3 pt-1 text-xs">
                              {safeExternalHref(selectedPin.directionsUrl) && (
                                <a
                                  href={safeExternalHref(selectedPin.directionsUrl)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 font-medium underline"
                                >
                                  Directions
                                </a>
                              )}
                              {safeExternalHref(selectedPin.websiteUrl) && (
                                <a
                                  href={safeExternalHref(selectedPin.websiteUrl)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-slate-700 font-medium underline"
                                >
                                  Website
                                </a>
                              )}
                            </div>
                          </div>
                        </InfoWindow>
                      )}
                    </GoogleMap>
                  </div>
                </APIProvider>
              ) : (
                <div className="h-[460px] flex flex-col items-center justify-center p-8 text-center space-y-3 bg-[#080D1C]">
                  <MapPin className="w-8 h-8 text-amber-400" />
                  <h3 className="font-display text-base font-semibold text-white">
                    Google Maps Browser Key Not Configured
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md">
                    Add <code className="font-mono text-slate-200">VITE_GOOGLE_MAPS_API_KEY</code>{' '}
                    to your environment secrets to render the interactive Google Map.
                  </p>
                </div>
              )}
              <div className="px-4 py-3 border-t border-slate-800/80 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Blue pins: Live Google Places · Green: Verified Orgs · Violet: Demo Sample Coordinates
                </span>
                <span className="font-mono tabular-nums">{mapPins.length} pins</span>
              </div>
            </div>

            {/* Results List */}
            <div className="lg:col-span-5 space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {places.length === 0 ? (
                <div className="surface-card rounded-2xl p-6 text-sm text-slate-400 space-y-2">
                  <div className="font-medium text-white">Search Real Places in Your City</div>
                  <p className="text-xs leading-relaxed">
                    Enter a keyword (like &ldquo;startup incubator&rdquo; or &ldquo;university innovation
                    lab&rdquo;) and a city above to query the Google Places API (New) and plot real
                    coordinates on the map.
                  </p>
                </div>
              ) : (
                places.map((p) => {
                  const safeWeb = safeExternalHref(p.websiteUri);
                  const safeDir = safeExternalHref(p.directionsUri || p.googleMapsUri);
                  return (
                    <div
                      key={p.placeId}
                      className="surface-card rounded-2xl p-4 space-y-2 hover:border-blue-500/40 transition-smooth"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-blue-400">{p.primaryType}</div>
                          <h4 className="font-semibold text-sm text-white">{p.name}</h4>
                        </div>
                        {p.rating !== null && (
                          <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                            {p.rating.toFixed(1)} ({p.userRatingCount || 0})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{p.formattedAddress}</p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        {safeDir && (
                          <a
                            href={safeDir}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                          >
                            <Navigation className="w-3.5 h-3.5" /> Directions
                          </a>
                        )}
                        {safeWeb && (
                          <a
                            href={safeWeb}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                          >
                            <Globe className="w-3.5 h-3.5" /> Official Site
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Google Search Grounded Research */}
      {activeTab === 'research' && (
        <div className="space-y-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleGroundedResearch();
              }}
              className="grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <div className="md:col-span-6">
                <label className="block text-xs text-slate-400 mb-1">
                  Research Query (Google Search Grounded)
                </label>
                <input
                  type="text"
                  value={researchQuery}
                  onChange={(e) => setResearchQuery(e.target.value)}
                  placeholder="e.g., AI student incubators and fellowships"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs text-slate-400 mb-1">Location Focus</label>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="e.g., Toronto, Canada"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080D1C] border border-slate-800 focus:border-blue-500 focus:outline-none text-sm text-white"
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={researchLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {researchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  Research
                </button>
              </div>
            </form>

            {researchError && (
              <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 text-xs">
                {researchError}
              </div>
            )}
            {researchSavedMsg && (
              <div className="p-3.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs">
                {researchSavedMsg}
              </div>
            )}
          </div>

          {researchResult && (
            <div className="space-y-4">
              <div className="surface-card rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-400 font-mono">
                    Google Search Grounded · Researched {researchResult.researchDate}
                  </div>
                  <button
                    type="button"
                    onClick={() => void saveResearchSnapshot()}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white"
                  >
                    Save Research Snapshot
                  </button>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{researchResult.summary}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {researchResult.items.map((item, idx) => {
                  const safeUrl = safeExternalHref(item.officialWebsite);
                  return (
                    <div key={idx} className="surface-card rounded-2xl p-5 space-y-3">
                      <div className="space-y-1">
                        <div className="text-xs text-blue-400">
                          {item.location} · Researched {item.researchDate}
                        </div>
                        <h4 className="font-display font-semibold text-base text-white">
                          {item.name}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                      <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-slate-800/70">
                        <div>
                          <span className="text-slate-500">Eligibility:</span> {item.eligibility}
                        </div>
                        <div>
                          <span className="text-slate-500">How to Apply:</span>{' '}
                          {item.applicationInstructions}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                          >
                            Official Website <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {researchResult.groundingChunks.length > 0 && (
                <div className="surface-card rounded-2xl p-5 space-y-2">
                  <div className="text-xs font-medium text-slate-400">
                    Verified Google Search Sources
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {researchResult.groundingChunks.map((src, i) => {
                      const href = safeExternalHref(src.uri);
                      if (!href) return null;
                      return (
                        <a
                          key={i}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          {src.title} <ArrowUpRight className="w-3 h-3" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Directory Tab */}
      {activeTab === 'directory' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'incubator', label: 'Incubators' },
                { id: 'community', label: 'Communities' },
                { id: 'training_center', label: 'Training' },
                { id: 'university', label: 'Universities' },
                { id: 'nonprofit', label: 'Nonprofits' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-smooth ${
                    categoryFilter === cat.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#0D1426] border border-slate-800 text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('org-portal')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" /> Register Organization
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {allDirectoryOrgs.map((org) => (
              <div
                key={org.id}
                className="surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span className="capitalize">{org.category.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {org.city}, {org.country}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        org.verificationStatus === 'verified'
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }
                    >
                      {org.isDemo
                        ? 'DEMO DATA'
                        : org.verificationStatus === 'verified'
                        ? 'Verified'
                        : 'Pending Verification'}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">{org.name}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                    {org.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectOrganization(org);
                      onNavigate('organization-details');
                    }}
                    className="text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
                  >
                    View Details & Apply <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
