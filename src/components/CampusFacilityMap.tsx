import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  ExternalLink,
  Navigation,
  Loader2,
  Wrench,
  Zap,
  Droplets,
  Building,
  Hospital,
  AlertCircle,
  Box,
  MessageSquareQuote,
} from 'lucide-react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { GroundingMapPlace, Complaint } from '../types';
import { CampusHeatmapView } from './CampusHeatmapView';
import { Campus3DScene } from './Campus3DScene';

interface CampusFacilityMapProps {
  complaints?: Complaint[];
  onSelectComplaint?: (complaint: Complaint) => void;
  onFileIssueForBuilding?: (buildingName: string) => void;
}

interface CampusMapMarkerSpec {
  id: string;
  shortCode: string;
  name: string;
  department: string;
  offsetLat: number;
  offsetLng: number;
}

const CAMPUS_GEO_MARKERS: CampusMapMarkerSpec[] = [
  {
    id: 'science_block',
    shortCode: 'SCI-B',
    name: 'Science Block (Block B)',
    department: 'Electrical & Lab Wing',
    offsetLat: 0.0009,
    offsetLng: -0.0012,
  },
  {
    id: 'block_a',
    shortCode: 'ENG-A',
    name: 'Block A (Engineering & Tech)',
    department: 'Engineering & Network Core',
    offsetLat: 0.0011,
    offsetLng: 0.0011,
  },
  {
    id: 'central_library',
    shortCode: 'LIB',
    name: 'Central Library Complex',
    department: 'Academic Central Atrium',
    offsetLat: 0.0,
    offsetLng: 0.0,
  },
  {
    id: 'hostel_b',
    shortCode: 'HST-B',
    name: 'Hostel Block B (Boys)',
    department: 'Residential Wing West',
    offsetLat: -0.001,
    offsetLng: -0.0014,
  },
  {
    id: 'hostel_g',
    shortCode: 'HST-G',
    name: 'Hostel Block G (Girls)',
    department: 'Residential Wing East',
    offsetLat: -0.001,
    offsetLng: 0.0013,
  },
  {
    id: 'student_center',
    shortCode: 'STU-CTR',
    name: 'Student Center & Cafeteria',
    department: 'Amenities & Sanitation Hub',
    offsetLat: -0.0014,
    offsetLng: 0.0,
  },
];

const DEFAULT_CAMPUS_CENTER = { lat: 12.9716, lng: 77.5946 };

const MapCenterSync: React.FC<{ center: { lat: number; lng: number } }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (map) {
      map.panTo(center);
    }
  }, [map, center.lat, center.lng]);
  return null;
};

const MapStatusMonitor: React.FC = () => {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.LOADING) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f8faff]/80 backdrop-blur-[1px] pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#e5eeff] shadow-xs text-xs font-inter text-[#061343]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0051d5]" />
          <span>Loading Google Maps...</span>
        </div>
      </div>
    );
  }

  return null;
};

interface BuildingMarkerProps {
  spec: CampusMapMarkerSpec;
  position: { lat: number; lng: number };
  buildingComplaints: Complaint[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelectComplaint?: (complaint: Complaint) => void;
  onFileIssueForBuilding?: (buildingName: string) => void;
}

const CampusBuildingMarker: React.FC<BuildingMarkerProps> = ({
  spec,
  position,
  buildingComplaints,
  isOpen,
  onOpen,
  onClose,
  onSelectComplaint,
  onFileIssueForBuilding,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const activeCount = buildingComplaints.filter((c) => c.status !== 'Resolved').length;
  const hasCritical = buildingComplaints.some(
    (c) => c.status !== 'Resolved' && (c.urgency === 'critical' || c.isDelayed || c.isEscalated)
  );
  const hasHigh = buildingComplaints.some((c) => c.status !== 'Resolved' && c.urgency === 'high');

  const pinColors = hasCritical
    ? { bg: '#dc2626', border: '#991b1b', glyph: '#ffffff' }
    : hasHigh || activeCount >= 2
    ? { bg: '#d97706', border: '#92400e', glyph: '#ffffff' }
    : activeCount === 1
    ? { bg: '#2563eb', border: '#1e40af', glyph: '#ffffff' }
    : { bg: '#059669', border: '#065f46', glyph: '#ffffff' };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        onClick={onOpen}
        title={`${spec.name} (${activeCount} active tickets)`}
      >
        <Pin
          background={pinColors.bg}
          borderColor={pinColors.border}
          glyphColor={pinColors.glyph}
          scale={1.15}
        >
          <span style={{ fontSize: '10px', fontWeight: 800 }}>
            {activeCount > 0 ? activeCount : spec.shortCode.slice(0, 3)}
          </span>
        </Pin>
      </AdvancedMarker>

      {isOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-1 font-inter text-[#061343] space-y-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#e5eeff] text-[#0051d5] font-mono text-[10px] font-bold">
                  {spec.shortCode}
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  {activeCount} Active {activeCount === 1 ? 'Issue' : 'Issues'}
                </span>
              </div>
              <h4 className="font-jakarta text-xs font-extrabold mt-1">{spec.name}</h4>
              <p className="text-[11px] text-slate-500">{spec.department}</p>
            </div>

            {buildingComplaints.length > 0 ? (
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {buildingComplaints.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectComplaint?.(c)}
                    className="w-full text-left p-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#0051d5]">
                      <span>{c.id}</span>
                      <span className="text-slate-600">{c.status}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-800 line-clamp-1">{c.title}</div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-emerald-700 font-medium">All facility systems nominal.</p>
            )}

            {onFileIssueForBuilding && (
              <button
                type="button"
                onClick={() => onFileIssueForBuilding(spec.name)}
                className="w-full py-1.5 px-2.5 rounded-lg bg-[#0051d5] hover:bg-[#316bf3] text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                Report Issue in {spec.shortCode}
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const CampusFacilityMap: React.FC<CampusFacilityMapProps> = ({
  complaints = [],
  onSelectComplaint,
  onFileIssueForBuilding,
}) => {
  const [viewMode, setViewMode] = useState<'map' | '3d' | 'heatmap'>('map');
  const [searchQuery, setSearchQuery] = useState('Hardware stores and electrical suppliers near campus');
  const [places, setPlaces] = useState<GroundingMapPlace[]>([
    {
      title: 'Central Electrical Maintenance Depot',
      uri: 'https://maps.google.com/?q=Campus+Electrical+Depot',
      address: 'Science Block B, Ground Floor (Depot #1)',
    },
    {
      title: 'University Health Centre & Urgent Care',
      uri: 'https://maps.google.com/?q=University+Health+Centre',
      address: 'North Gate Administration Wing',
    },
    {
      title: 'Central Engineering Tools & Supply Crib',
      uri: 'https://maps.google.com/?q=Campus+Hardware+Store',
      address: 'Workshop Block East, Bay 3',
    },
  ]);
  const [summaryText, setSummaryText] = useState(
    'Key campus facility support depots located on campus: Central Electrical Maintenance Workshop (Science Block Ground Floor), Campus Health Centre (North Gate), and Engineering Tool Crib (Workshop East).'
  );
  const [modelUsed, setModelUsed] = useState<string>('gemini-4-hydrogen');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || ''
  );
  const [isLoadingMapsKey, setIsLoadingMapsKey] = useState<boolean>(
    () => !(import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)
  );
  const [openMarkerId, setOpenMarkerId] = useState<string | null>('science_block');

  useEffect(() => {
    if (!mapsApiKey) {
      let active = true;
      fetch('/api/config/maps-key')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (active && d?.apiKey) setMapsApiKey(d.apiKey);
        })
        .catch(() => {
          // ignore
        })
        .finally(() => {
          if (active) setIsLoadingMapsKey(false);
        });
      return () => {
        active = false;
      };
    } else {
      setIsLoadingMapsKey(false);
    }
  }, [mapsApiKey]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          // Geolocation optional, silently continue
        }
      );
    }
  }, []);

  const handleSearch = async (queryToRun: string) => {
    if (!queryToRun.trim() || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryToRun,
          userLocation,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        if (res.status === 429 || errJson?.error?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        throw new Error(
          typeof errJson.error === 'string'
            ? errJson.error
            : errJson?.error?.message || 'Maps grounding query failed'
        );
      }

      const data = await res.json();
      setSummaryText(data.text || '');
      setPlaces(Array.isArray(data.places) ? data.places : []);
      if (data.modelUsed) setModelUsed(data.modelUsed);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not retrieve Google Maps facility data.');
    } finally {
      setIsLoading(false);
    }
  };

  const CATEGORY_CHIPS = [
    { label: 'Electrical Supplies', query: 'Electrical hardware and replacement parts near campus', icon: Zap },
    { label: 'Plumbing & Pipes', query: 'Plumbing suppliers and pipe fittings near university campus', icon: Droplets },
    { label: 'Emergency Clinics', query: 'Urgent care clinics and emergency hospital near campus', icon: Hospital },
    { label: 'Facility Hardware', query: 'General hardware store and tools rental nearby', icon: Wrench },
    { label: 'Campus Depots', query: 'University facility maintenance depots and municipal services', icon: Building },
  ];

  const mapCenter = userLocation
    ? { lat: userLocation.latitude, lng: userLocation.longitude }
    : DEFAULT_CAMPUS_CENTER;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5 p-4 sm:p-6 animate-in fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#061343] to-[#0c247b] text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <MapPin className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-jakarta text-xl font-extrabold">Campus & Regional Facility Locator</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 font-mono text-[10px] font-bold">
                Maps Platform + Gemini Grounding
              </span>
            </div>
            <p className="font-inter text-xs text-[#b9c4fc] mt-1 max-w-xl">
              Live Google Maps Platform campus facility markers, Gemini 4 Hydrogen Maps Grounding for nearby repair vendors, and an interactive Three.js 3D Digital Twin.
            </p>
          </div>
        </div>

        {userLocation && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-inter text-white self-start md:self-auto shrink-0">
            <Navigation className="w-3.5 h-3.5 text-emerald-300" />
            <span>GPS Active</span>
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-[#e5eeff] shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#061343] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Google Map & Grounding</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              viewMode === '3d'
                ? 'bg-[#0051d5] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>3D Campus Twin</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('heatmap')}
            className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              viewMode === 'heatmap'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">heat_pump</span>
            <span>Incident Heatmap</span>
            {complaints.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
                {complaints.length}
              </span>
            )}
          </button>
        </div>

        <span className="hidden md:inline font-inter text-[11px] text-[#767680] pr-3">
          {viewMode === 'map'
            ? 'Google Maps Platform + Gemini 4 Hydrogen'
            : viewMode === '3d'
            ? 'Interactive Three.js WebGL'
            : '2D Spatial Density Grid'}
        </span>
      </div>

      {viewMode === '3d' ? (
        <Campus3DScene
          complaints={complaints}
          onSelectComplaint={onSelectComplaint}
          onFileIssueForBuilding={onFileIssueForBuilding}
        />
      ) : viewMode === 'heatmap' ? (
        <CampusHeatmapView complaints={complaints} onSelectComplaint={onSelectComplaint} />
      ) : (
        <>
          {/* Interactive Google Maps Platform Map */}
          <div className="bg-white rounded-2xl border border-[#e5eeff] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-[#e5eeff] flex flex-wrap items-center justify-between gap-2 bg-[#f8faff]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0051d5]" />
                <span className="font-jakarta text-sm font-extrabold text-[#061343]">
                  Live Campus Infrastructure Map
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-inter text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626]"></span> Critical/SLA
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d97706]"></span> High
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]"></span> Active
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#059669]"></span> Nominal
                </span>
              </div>
            </div>

            {mapsApiKey ? (
              <div className="relative w-full h-[380px] sm:h-[420px]">
                <APIProvider apiKey={mapsApiKey} libraries={['marker']} language="en">
                  <MapStatusMonitor />
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={mapCenter}
                    defaultZoom={16}
                    gestureHandling="greedy"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    className="w-full h-full"
                  >
                    <MapCenterSync center={mapCenter} />
                    {CAMPUS_GEO_MARKERS.map((spec) => {
                      const buildingComplaints = complaints.filter((c) => {
                        const b = c.building.toLowerCase();
                        return (
                          b.includes(spec.shortCode.toLowerCase()) ||
                          b.includes(spec.name.toLowerCase()) ||
                          spec.name.toLowerCase().includes(b)
                        );
                      });
                      const pos = {
                        lat: mapCenter.lat + spec.offsetLat,
                        lng: mapCenter.lng + spec.offsetLng,
                      };
                      return (
                        <CampusBuildingMarker
                          key={spec.id}
                          spec={spec}
                          position={pos}
                          buildingComplaints={buildingComplaints}
                          isOpen={openMarkerId === spec.id}
                          onOpen={() => setOpenMarkerId(spec.id)}
                          onClose={() => setOpenMarkerId(null)}
                          onSelectComplaint={onSelectComplaint}
                          onFileIssueForBuilding={onFileIssueForBuilding}
                        />
                      );
                    })}
                  </GoogleMap>
                </APIProvider>
              </div>
            ) : isLoadingMapsKey ? (
              <div className="w-full h-[260px] flex flex-col items-center justify-center gap-2 bg-[#f8faff] text-slate-600 p-6 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#0051d5]" />
                <span className="font-jakarta text-sm font-bold text-[#061343]">
                  Initializing Google Maps Platform...
                </span>
              </div>
            ) : (
              <div className="w-full h-[260px] flex flex-col items-center justify-center gap-2 bg-[#f8faff] text-slate-600 p-6 text-center">
                <MapPin className="w-7 h-7 text-[#0051d5]" />
                <span className="font-jakarta text-sm font-bold text-[#061343]">
                  Google Maps Platform API Key Not Configured
                </span>
                <p className="font-inter text-xs text-slate-500 max-w-md">
                  Configure VITE_GOOGLE_MAPS_API_KEY in environment secrets to enable interactive Google Maps tile & marker rendering.
                </p>
              </div>
            )}
          </div>

          {/* Search Input and Categories (Gemini 4 Hydrogen Maps Grounding) */}
          <div className="bg-white rounded-2xl p-4 border border-[#e5eeff] shadow-xs flex flex-col gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch(searchQuery);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search facilities, parts vendors, emergency services..."
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#f8faff] border border-[#dbe1ff] focus:border-[#0051d5] focus:bg-white focus:outline-none text-sm text-[#061343] font-inter"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="h-11 px-5 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] disabled:opacity-50 text-white font-inter font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Search Maps</span>
              </button>
            </form>

            {/* Categories */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORY_CHIPS.map((chip, idx) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSearchQuery(chip.query);
                      handleSearch(chip.query);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#f0f4ff] hover:bg-[#e0eaff] border border-[#dbe1ff] text-[#0051d5] font-inter text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-inter">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Results Content */}
          {isLoading ? (
            <div className="p-12 bg-white rounded-2xl border border-[#e5eeff] flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#0051d5]" />
              <span className="font-jakarta font-bold text-sm text-[#061343]">
                Querying Google Maps Grounding Service...
              </span>
              <p className="font-inter text-xs text-gray-500 max-w-sm">
                Retrieving verified places, addresses, and Google Maps links via Gemini 4 Hydrogen.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Summary Column */}
              <div className="md:col-span-1 bg-white rounded-2xl p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-3">
                <h3 className="font-jakarta text-sm font-extrabold text-[#061343] flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-[#0051d5]" />
                  AI Geographic Analysis
                </h3>
                <div className="font-inter text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {summaryText || 'Search for any campus infrastructure or parts supplier to see AI recommendations.'}
                </div>

                <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                  <span>Grounding: Google Maps</span>
                  <span className="font-mono text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                    {modelUsed}
                  </span>
                </div>
              </div>

              {/* Place Cards Column */}
              <div className="md:col-span-2 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-jakarta text-sm font-extrabold text-[#061343] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    Verified Google Maps Locations ({places.length})
                  </h3>
                  <span className="font-inter text-xs text-gray-500">
                    Click any card to open in Google Maps
                  </span>
                </div>

                {places.length === 0 ? (
                  <div className="p-8 bg-white rounded-2xl border border-dashed border-gray-200 text-center flex flex-col items-center justify-center gap-2 text-gray-500">
                    <MapPin className="w-6 h-6 text-gray-400" />
                    <span className="font-inter text-xs">
                      No place links returned for this query. Try a specific query like "Electrical store near university".
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {places.map((place, idx) => (
                      <a
                        key={idx}
                        href={place.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="group bg-white rounded-xl p-4 border border-[#e5eeff] hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between gap-3 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 group-hover:bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 transition-colors">
                              <MapPin className="w-4 h-4" />
                            </div>
                            <div className="flex flex-col">
                              <span className="font-jakarta font-extrabold text-sm text-[#061343] group-hover:text-emerald-700 transition-colors line-clamp-2">
                                {place.title}
                              </span>
                              {place.address && (
                                <span className="font-inter text-[11px] text-gray-500 mt-1 line-clamp-2">
                                  {place.address}
                                </span>
                              )}
                            </div>
                          </div>
                          <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 shrink-0 transition-colors" />
                        </div>

                        {place.reviewSnippets && place.reviewSnippets.length > 0 && place.reviewSnippets[0].content && (
                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-1.5 text-[11px] text-slate-600 italic">
                            <MessageSquareQuote className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">&ldquo;{place.reviewSnippets[0].content}&rdquo;</span>
                          </div>
                        )}

                        <div className="pt-2 border-t border-gray-50 flex items-center justify-between text-[11px] text-emerald-700 font-semibold font-inter">
                          <span>Get Directions & Details</span>
                          <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
