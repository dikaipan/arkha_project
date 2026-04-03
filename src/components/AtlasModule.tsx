/**
 * AtlasModule v3 — ARKHA Smart Offline Map
 *
 * OFFLINE STRATEGY (3 layer):
 *  1. LOCAL TILE SERVER (utama) — tiles/ folder di server ARKHA
 *     → Jalankan download_tiles.py sebelum deployment
 *     → server.ts serve di /tiles/{layer}/{z}/{x}/{y}.png
 *  2. ONLINE FALLBACK — jika tile lokal tidak ada, fetch dari HOT OSM
 *  3. EMERGENCY SVG — peta vektor Indonesia sederhana, selalu tersedia
 *
 * NAVIGASI:
 *  - OSRM routing (kendaraan / motor / jalan kaki)
 *  - Multi-waypoint route dari marker
 *  - Radius ring (jangkauan radio/supply)
 *  - GPS track recording
 *  - Measure distance (klik multi-titik)
 *  - Bearing ke marker terpilih
 *  - Konversi koordinat DMS / Desimal
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Layers, Search, Plus, Minus, MapPin, Loader2, X,
  Users, Trash2, Save, Info, Ruler, LocateFixed, Navigation,
  Download, Route, Play, Square, RefreshCw, Compass,
  AlertTriangle, CheckCircle2, Wifi, WifiOff
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { db, getMarkers, addMarker, deleteMarker as removeMarker, Marker } from '../lib/db';
import { liveQuery } from 'dexie';

/* ═══════════════════════ TYPES ═══════════════════════ */
// Marker type is imported from lib/db
type MarkerType  = 'base' | 'danger' | 'supply' | 'medical' | 'relay' | 'recon' | 'pengungsian' | 'air';
type MarkerLocal = { id: string; lat: number; lng: number; label: string; type: MarkerType; note: string; createdAt?: number; };
type MapLayer    = 'local_hot' | 'local_osm' | 'local_topo' | 'online_hot' | 'satellite';
type NavMode     = 'none' | 'measure' | 'route' | 'radius' | 'track';
type RouteProfile= 'driving' | 'cycling' | 'foot';

/* ═══════════════════════ TILE CONFIG ═══════════════════════ */
// LOCAL = served by ARKHA server.ts dari folder tiles/
// Fallback ke online jika tile lokal tidak tersedia (server returns transparent PNG)
const TILE_LAYERS: Record<MapLayer, {
  url: string; fallbackUrl?: string; label: string;
  attribution: string; maxZoom: number; isLocal: boolean; description: string;
}> = {
  local_hot: {
    url:         '/tiles/hot/{z}/{x}/{y}.png',
    fallbackUrl: 'https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    label: 'HOT OSM (Offline)',
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> · <a href="https://hotosm.org">HOT</a>',
    maxZoom: 17, isLocal: true,
    description: 'Tile HOT OSM dari server lokal. Download dulu via download_tiles.py',
  },
  local_osm: {
    url:         '/tiles/osm/{z}/{x}/{y}.png',
    fallbackUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    label: 'OSM Standard (Offline)',
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
    maxZoom: 19, isLocal: true,
    description: 'Tile OSM standar dari server lokal',
  },
  local_topo: {
    url:         '/tiles/topo/{z}/{x}/{y}.png',
    fallbackUrl: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    label: 'Topografi (Offline)',
    attribution: '© <a href="https://opentopomap.org">OpenTopoMap</a>',
    maxZoom: 15, isLocal: true,
    description: 'Peta topografi dengan kontur elevasi',
  },
  online_hot: {
    url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    label: 'HOT OSM (Online)',
    attribution: '© OpenStreetMap · HOT',
    maxZoom: 19, isLocal: false,
    description: 'Langsung dari server HOT OSM — butuh internet',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    label: 'Satelit (Online)',
    attribution: '© Esri',
    maxZoom: 19, isLocal: false,
    description: 'Citra satelit Esri — butuh internet',
  },
};

/* ═══════════════════════ INDONESIA REGIONS ═══════════════════════ */
const ID_REGIONS = [
  { name: 'Indonesia',      lat: -2.5,   lng: 118,     zoom: 5  },
  { name: 'Jakarta',        lat: -6.208, lng: 106.845, zoom: 12 },
  { name: 'Jawa Barat',     lat: -7.0,   lng: 107.5,   zoom: 9  },
  { name: 'Jawa Tengah',    lat: -7.15,  lng: 110.14,  zoom: 9  },
  { name: 'Jawa Timur',     lat: -7.53,  lng: 112.23,  zoom: 9  },
  { name: 'Bali',           lat: -8.34,  lng: 115.09,  zoom: 10 },
  { name: 'Sumatera Utara', lat: 2.1,    lng: 99.0,    zoom: 9  },
  { name: 'Aceh',           lat: 4.7,    lng: 96.75,   zoom: 9  },
  { name: 'Kalimantan',     lat: 0.53,   lng: 114.42,  zoom: 8  },
  { name: 'Sulawesi Tengah',lat: -1.43,  lng: 121.44,  zoom: 9  },
  { name: 'NTT',            lat: -9.66,  lng: 124.17,  zoom: 9  },
  { name: 'Papua',          lat: -4.27,  lng: 138.08,  zoom: 8  },
];

/* ═══════════════════════ MARKER CONFIG ═══════════════════════ */
const MARKER_CONFIG: Record<MarkerType, { color: string; emoji: string; labelId: string }> = {
  base:        { color: '#00ff41', emoji: '⬡', labelId: 'Posko / Shelter'  },
  danger:      { color: '#ef4444', emoji: '▲', labelId: 'Zona Berbahaya'   },
  supply:      { color: '#f59e0b', emoji: '⬢', labelId: 'Titik Suplai'     },
  medical:     { color: '#ec4899', emoji: '✚', labelId: 'Medis / RS'       },
  relay:       { color: '#818cf8', emoji: '◉', labelId: 'Relay Radio'      },
  recon:       { color: '#22d3ee', emoji: '◆', labelId: 'Pos Pantau'       },
  pengungsian: { color: '#fb923c', emoji: '◎', labelId: 'Pengungsian'      },
  air:         { color: '#60a5fa', emoji: '●', labelId: 'Sumber Air'       },
};

/* ═══════════════════════ HELPERS ═══════════════════════ */
function makeIcon(L: any, type: MarkerType, active = false) {
  const { color } = MARKER_CONFIG[type];
  const s = active ? 38 : 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s+8}" viewBox="0 0 ${s} ${s+8}">
    <path d="M${s/2} 0C${s*.23} 0 0 ${s*.23} 0 ${s/2}c0 ${s*.31} ${s/2} ${s*.5+8} ${s/2} ${s*.5+8}S${s} ${s*.81} ${s} ${s/2}C${s} ${s*.23} ${s*.77} 0 ${s/2} 0z" fill="${color}" opacity="${active?1:.9}"/>
    <circle cx="${s/2}" cy="${s/2}" r="${s*.28}" fill="rgba(0,0,0,.35)"/>
    <circle cx="${s/2}" cy="${s/2}" r="${s*.15}" fill="${color}"/>
    ${active ? `<circle cx="${s/2}" cy="${s/2}" r="${s*.22}" fill="none" stroke="${color}" stroke-width="1.5" opacity=".5"/>` : ''}
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [s, s+8], iconAnchor: [s/2, s+8], popupAnchor: [0, -(s+8)] });
}

function haversine(a: {lat:number;lng:number}, b: {lat:number;lng:number}) {
  const R = 6371000, d1 = (b.lat-a.lat)*Math.PI/180, d2 = (b.lng-a.lng)*Math.PI/180;
  const h = Math.sin(d1/2)**2 + Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(d2/2)**2;
  return R*2*Math.atan2(Math.sqrt(h), Math.sqrt(1-h));
}

function bearing(a: {lat:number;lng:number}, b: {lat:number;lng:number}) {
  const y = Math.sin((b.lng-a.lng)*Math.PI/180)*Math.cos(b.lat*Math.PI/180);
  const x = Math.cos(a.lat*Math.PI/180)*Math.sin(b.lat*Math.PI/180) -
            Math.sin(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.cos((b.lng-a.lng)*Math.PI/180);
  return ((Math.atan2(y,x)*180/Math.PI)+360)%360;
}

function fmtDist(m: number) { return m >= 1000 ? `${(m/1000).toFixed(2)} km` : `${Math.round(m)} m`; }
function fmtTime(secs: number) {
  const h = Math.floor(secs/3600), m = Math.floor((secs%3600)/60);
  return h > 0 ? `${h}j ${m}m` : `${m}m`;
}

function toDMS(deg: number, posChar: string, negChar: string) {
  const d = Math.abs(deg), dir = deg >= 0 ? posChar : negChar;
  const deg_ = Math.floor(d), min_ = Math.floor((d-deg_)*60);
  const sec_ = ((d-deg_)*60-min_)*60;
  return `${deg_}°${min_}'${sec_.toFixed(1)}"${dir}`;
}

/* ═══════════════════════ COMPONENT ═══════════════════════ */
export default function AtlasModule() {
  const mapElRef   = useRef<HTMLDivElement>(null);
  const mapRef     = useRef<any>(null);
  const Lref       = useRef<any>(null);
  const tileRef    = useRef<any>(null);
  const mkRefs     = useRef<Record<string,any>>({});
  const overlayRef = useRef<any[]>([]);     // measure/route/radius layers
  const trackRef   = useRef<any>(null);     // GPS track polyline
  const trackPtsRef= useRef<any[]>([]);
  const gpsWatchRef= useRef<number|null>(null);
  const clickDispatchRef = useRef<(ll:{lat:number;lng:number})=>void>(()=>{});

  const [loading,    setLoading]    = useState(true);
  const [online,     setOnline]     = useState(navigator.onLine);
  const [tileStatus, setTileStatus] = useState<'local'|'online'|'unknown'>('unknown');
  const [coords,     setCoords]     = useState({ lat:-2.5, lng:118, zoom:5, alt:0 });
  const [activeLayer,setActiveLayer]= useState<MapLayer>('online_hot');
  const [showLayers, setShowLayers] = useState(false);
  const [showRegions,setShowRegions]= useState(false);
  const [showInfo,   setShowInfo]   = useState(false);
  const [searchQ,    setSearchQ]    = useState('');
  const [searching,  setSearching]  = useState(false);
  const [results,    setResults]    = useState<any[]>([]);
  const [markers,    setMarkers]    = useState<MarkerLocal[]>([]);
  const [showAdd,    setShowAdd]    = useState(false);
  const [pendingLL,  setPendingLL]  = useState<{lat:number;lng:number}|null>(null);
  const [newMk, setNewMk] = useState<{type:MarkerType;label:string;note:string}>({type:'base',label:'',note:''});
  const [saving,     setSaving]     = useState(false);
  const [navMode,    setNavMode]    = useState<NavMode>('none');
  const [measurePts, setMeasurePts] = useState<{lat:number;lng:number}[]>([]);
  const [measureDist,setMeasureDist]= useState(0);
  const [routePts,   setRoutePts]   = useState<{lat:number;lng:number}[]>([]);
  const [routeResult,setRouteResult]= useState<{dist:number;time:number}|null>(null);
  const [routeProfile,setRouteProfile]=useState<RouteProfile>('foot');
  const [routeLoading,setRouteLoading]=useState(false);
  const [radiusKm,   setRadiusKm]   = useState(5);
  const [radiusCenter,setRadiusCenter]=useState<{lat:number;lng:number}|null>(null);
  const [tracking,   setTracking]   = useState(false);
  const [trackDist,  setTrackDist]  = useState(0);
  const [selectedMk, setSelectedMk] = useState<string|null>(null);
  const [showCoordConv,setShowCoordConv]=useState(false);
  const [tileCount,  setTileCount]  = useState<Record<string,number>>({});

  /* ── Online status ── */
  useEffect(() => {
    const on = () => setOnline(true);
    const off= () => setOnline(false);
    window.addEventListener('online',  on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online',on); window.removeEventListener('offline',off); };
  }, []);

  /* ── Init Leaflet ── */
  useEffect(() => {
    if (mapRef.current) return;
    let dead = false;

    (async () => {
      // Load Leaflet CSS
      if (!document.getElementById('lf-css')) {
        document.head.appendChild(Object.assign(document.createElement('link'), {
          id:'lf-css', rel:'stylesheet', href:'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        }));
      }
      // Load Leaflet JS
      if (!(window as any).L) {
        await new Promise<void>((res, rej) => {
          const s = Object.assign(document.createElement('script'), {
            src:'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
            onload: res, onerror: rej,
          });
          document.body.appendChild(s);
        });
      }
      if (dead || !mapElRef.current) return;

      const L = (window as any).L;
      Lref.current = L;

      const map = L.map(mapElRef.current, {
        center:[-6.2, 106.85], // Jakarta center
        zoom:11,
        zoomControl:false,
        attributionControl:true,
        minZoom:3,
        maxZoom:19
      });
      mapRef.current = map;

      // ── Load default layer (online_hot since local tiles may not exist) ──
      await loadLayer('online_hot', map, L);

      // ── Probe local tiles status ──
      probeLocalTiles();

      // ── Map style ──
      injectStyle();

      // ── Force map to recalculate size ──
      setTimeout(() => map.invalidateSize(), 100);

      map.on('moveend', () => {
        const c = map.getCenter();
        setCoords(p => ({...p, lat:+c.lat.toFixed(6), lng:+c.lng.toFixed(6), zoom:map.getZoom()}));
      });

      // Use ref for click handler to avoid stale closure
      map.on('click', (e: any) => {
        const ll = {lat: e.latlng.lat, lng: e.latlng.lng};
        clickDispatchRef.current(ll);
      });

      setLoading(false);

      // ── Geolocation ──
      navigator.geolocation?.getCurrentPosition(pos => {
        const {latitude:lat, longitude:lng, altitude, accuracy} = pos.coords;
        map.flyTo([lat,lng], 13, {duration:1.5});
        setCoords(p => ({...p, lat:+lat.toFixed(6), lng:+lng.toFixed(6), alt:altitude?Math.round(altitude):0, zoom:13}));
        L.circle([lat,lng], {radius:accuracy||20, color:'#00ff41', fillColor:'#00ff41', fillOpacity:.04, weight:1, dashArray:'4 4'}).addTo(map);
        L.circleMarker([lat,lng], {radius:8, color:'#00ff41', fillColor:'#00ff41', fillOpacity:1, weight:2, className:'arkha-me'})
          .addTo(map).bindPopup('<span style="font-family:monospace;color:#00ff41;font-weight:700">◉ POSISI ANDA</span>');
      }, ()=>{}, {enableHighAccuracy:true});

    })().catch(console.error);

    return () => {
      dead = true;
      // Stop GPS watch if active
      if (gpsWatchRef.current !== null) {
        navigator.geolocation?.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, []);

  /* ── Probe local tile availability ── */
  const probeLocalTiles = async () => {
    try {
      // Try to fetch a known tile that should exist if tiles are downloaded
      const res = await fetch('/tiles/hot/5/26/16.png');
      if (res.ok) {
        const blob = await res.blob();
        // Real tile > 500 bytes; transparent placeholder = ~85 bytes
        setTileStatus(blob.size > 500 ? 'local' : 'online');
      } else {
        setTileStatus('online');
      }
    } catch { setTileStatus('online'); }

    // Also get tile counts from server
    try {
      const r = await fetch('/api/tiles/stats');
      if (r.ok) { const d = await r.json(); setTileCount(d.stats || {}); }
    } catch {}
  };

  /* ── Load tile layer ── */
  const loadLayer = async (layer: MapLayer, map: any, L: any) => {
    if (tileRef.current) map.removeLayer(tileRef.current);
    const cfg = TILE_LAYERS[layer];

    // For local layers, first check if tiles exist; if not, use online fallback
    let tileUrl = cfg.url;
    let subdomains = layer === 'online_hot' ? 'abc' : '';

    if (cfg.isLocal && cfg.fallbackUrl) {
      // Try to load a test tile to check if local tiles exist
      try {
        const testRes = await fetch(cfg.url.replace('{z}', '5').replace('{x}', '26').replace('{y}', '16'));
        if (!testRes.ok || (await testRes.blob()).size < 500) {
          // Local tiles not available, use online fallback
          tileUrl = cfg.fallbackUrl;
          subdomains = 'abc';
          setTileStatus('online');
        }
      } catch {
        // Network error or tiles not found, use online fallback
        tileUrl = cfg.fallbackUrl || '';
        subdomains = 'abc';
        setTileStatus('online');
      }
    }

    tileRef.current = L.tileLayer(tileUrl, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      subdomains: subdomains || undefined,
      errorTileUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAABjkB6QAAAABJRU5ErkJggg==',
    }).addTo(map);
  };

  const switchLayer = useCallback((layer: MapLayer) => {
    const L = Lref.current; const map = mapRef.current;
    if (!L || !map) return;
    loadLayer(layer, map, L);
    setActiveLayer(layer);
    setShowLayers(false);
    setShowRegions(false);
  }, []);

  /* ── Map style ── */
  function injectStyle() {
    let el = document.getElementById('arkha-map-style');
    if (!el) { el = document.createElement('style'); el.id = 'arkha-map-style'; document.head.appendChild(el); }
    el.textContent = `
      .leaflet-container{background:#0d1117}
      .leaflet-control-attribution{background:rgba(5,5,5,.85)!important;color:#444!important;font-size:9px!important}
      .leaflet-control-attribution a{color:#666!important}
      .leaflet-popup-content-wrapper{background:#0a0a0a;border:1px solid #222;border-radius:0;color:#e5e5e5;font-family:monospace;font-size:12px;box-shadow:none}
      .leaflet-popup-tip{background:#0a0a0a}
      .leaflet-popup-close-button{color:#555!important}
      @keyframes arkha-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.7;transform:scale(1.3)}}
      .arkha-me{animation:arkha-pulse 2s ease-in-out infinite}
    `;
  }

  /* ── Map click dispatcher ── */
  const navModeRef = useRef<NavMode>('none');
  navModeRef.current = navMode;
  const measurePtsRef = useRef<{lat:number;lng:number}[]>([]);
  const routePtsRef   = useRef<{lat:number;lng:number}[]>([]);

  const handleMapClick = useCallback((ll: {lat:number;lng:number}) => {
    const mode = navModeRef.current;
    if (mode === 'measure') {
      setMeasurePts(prev => {
        const next = [...prev, ll];
        measurePtsRef.current = next;
        if (next.length >= 2) {
          const total = next.reduce((a,p,i) => i===0 ? a : a+haversine(next[i-1],p), 0);
          setMeasureDist(total);
          const L = Lref.current; const map = mapRef.current;
          if (L && map) {
            overlayRef.current.forEach(l=>map.removeLayer(l));
            overlayRef.current = [];
            const line = L.polyline(next.map(p=>[p.lat,p.lng]),{color:'#facc15',weight:2.5,dashArray:'6 4',opacity:.9}).addTo(map);
            overlayRef.current.push(line);
          }
        }
        return next;
      });
    } else if (mode === 'route') {
      setRoutePts(prev => {
        const next = [...prev, ll];
        routePtsRef.current = next;
        const L = Lref.current; const map = mapRef.current;
        if (L && map) {
          const dot = L.circleMarker([ll.lat,ll.lng],{radius:6,color:'#a78bfa',fillColor:'#a78bfa',fillOpacity:.9,weight:2}).addTo(map);
          overlayRef.current.push(dot);
          if (next.length >= 1) {
            const idx = next.length;
            L.tooltip({permanent:true,direction:'top',className:'',offset:[0,-6]})
              .setContent(`<span style="font-family:monospace;font-size:9px;color:#a78bfa;font-weight:700">${idx}</span>`)
              .setLatLng([ll.lat,ll.lng]).addTo(map);
          }
        }
        return next;
      });
    } else if (mode === 'radius') {
      setRadiusCenter(ll);
      const L = Lref.current; const map = mapRef.current;
      if (L && map) {
        overlayRef.current.forEach(l=>map.removeLayer(l));
        overlayRef.current = [];
        const ring = L.circle([ll.lat,ll.lng],{
          radius: radiusKm*1000,
          color:'#34d399', fillColor:'#34d399', fillOpacity:.07, weight:1.5, dashArray:'8 5'
        }).addTo(map);
        const center = L.circleMarker([ll.lat,ll.lng],{radius:5,color:'#34d399',fillColor:'#34d399',fillOpacity:1}).addTo(map);
        overlayRef.current = [ring, center];
      }
    } else if (mode === 'none') {
      setPendingLL(ll);
      setShowAdd(true);
    }
  }, [radiusKm]);

  // Keep clickDispatchRef always pointing to latest handleMapClick
  useEffect(() => { clickDispatchRef.current = handleMapClick; }, [handleMapClick]);

  /* ── OSRM Routing ── */
  const fetchRoute = async () => {
    if (routePtsRef.current.length < 2) return;
    setRouteLoading(true);
    try {
      const coords = routePtsRef.current.map(p => `${p.lng},${p.lat}`).join(';');
      const url = `https://router.project-osrm.org/route/v1/${routeProfile}/${coords}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.routes && data.routes[0]) {
        const route = data.routes[0];
        setRouteResult({ dist: route.distance, time: route.duration });
        const L = Lref.current; const map = mapRef.current;
        if (L && map) {
          // Remove old route line but keep dots
          const oldLine = overlayRef.current.find((l:any) => l._type === 'route');
          if (oldLine) { map.removeLayer(oldLine); overlayRef.current = overlayRef.current.filter((l:any)=>l._type!=='route'); }
          const coords = route.geometry.coordinates.map((c:number[]) => [c[1],c[0]]);
          const line: any = L.polyline(coords, {color:'#a78bfa', weight:4, opacity:.85}).addTo(map);
          line._type = 'route';
          overlayRef.current.push(line);
          map.fitBounds(L.latLngBounds(coords), {padding:[40,40]});
        }
      }
    } catch (err) {
      alert('Routing membutuhkan koneksi internet (OSRM). Gunakan mode offline untuk estimasi lurus.');
    }
    setRouteLoading(false);
  };

  /* ── Straight-line route estimate (offline) ── */
  const straightLineRoute = () => {
    const pts = routePtsRef.current;
    if (pts.length < 2) return;
    const dist = pts.reduce((a,p,i) => i===0 ? a : a+haversine(pts[i-1],p), 0);
    const speed = routeProfile==='driving' ? 40000/3600 : routeProfile==='cycling' ? 15000/3600 : 5000/3600;
    setRouteResult({ dist, time: dist/speed });
    const L = Lref.current; const map = mapRef.current;
    if (L && map) {
      overlayRef.current.forEach(l=>map.removeLayer(l));
      overlayRef.current = [];
      const line = L.polyline(pts.map(p=>[p.lat,p.lng]),{color:'#a78bfa',weight:3,dashArray:'8 6',opacity:.8}).addTo(map);
      overlayRef.current.push(line);
    }
  };

  /* ── GPS Track ── */
  const startTrack = () => {
    const L = Lref.current; const map = mapRef.current;
    if (!L || !map || !navigator.geolocation) return;
    trackPtsRef.current = [];
    setTrackDist(0);
    setTracking(true);
    if (trackRef.current) { map.removeLayer(trackRef.current); }
    trackRef.current = L.polyline([], {color:'#f97316', weight:3, opacity:.85}).addTo(map);
    gpsWatchRef.current = navigator.geolocation.watchPosition(pos => {
      const pt = {lat: pos.coords.latitude, lng: pos.coords.longitude};
      const prev = trackPtsRef.current;
      trackPtsRef.current = [...prev, pt];
      if (trackRef.current) trackRef.current.addLatLng([pt.lat, pt.lng]);
      if (prev.length > 0) {
        const d = haversine(prev[prev.length-1], pt);
        setTrackDist(x => x+d);
      }
      map.panTo([pt.lat, pt.lng]);
    }, ()=>{}, {enableHighAccuracy:true, maximumAge:5000});
  };

  const stopTrack = () => {
    if (gpsWatchRef.current !== null) {
      navigator.geolocation?.clearWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
    }
    setTracking(false);
  };

  const exportTrack = () => {
    const pts = trackPtsRef.current;
    if (pts.length === 0) return;
    const gpx = `<?xml version="1.0"?>
<gpx version="1.1" creator="ARKHA-ResOS">
  <trk><name>ARKHA Track ${new Date().toISOString()}</name><trkseg>
${pts.map(p=>`    <trkpt lat="${p.lat}" lon="${p.lng}"/>`).join('\n')}
  </trkseg></trk>
</gpx>`;
    const blob = new Blob([gpx], {type:'application/gpx+xml'});
    const a = Object.assign(document.createElement('a'), {href:URL.createObjectURL(blob), download:`arkha-track-${Date.now()}.gpx`});
    a.click();
  };

  /* ── Clear overlays ── */
  const clearNav = () => {
    const map = mapRef.current;
    overlayRef.current.forEach(l=>map?.removeLayer(l));
    overlayRef.current = [];
    setMeasurePts([]); measurePtsRef.current = [];
    setMeasureDist(0);
    setRoutePts([]); routePtsRef.current = [];
    setRouteResult(null);
    setRadiusCenter(null);
    setNavMode('none');
  };

  /* ── Nominatim search (Indonesia-scoped) ── */
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    setSearching(true); setResults([]);
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQ)}&format=json&limit=5&countrycodes=id&accept-language=id`,
        {headers:{'User-Agent':'ARKHA-ResOS/3.0'}}
      );
      setResults(await r.json());
    } catch { setResults([]); }
    finally { setSearching(false); }
  };

  const flyTo = (r: any) => {
    mapRef.current?.flyTo([+r.lat, +r.lon], 14, {duration:1.2});
    setResults([]); setSearchQ(r.display_name.split(',')[0]);
  };

  const flyToRegion = (reg: typeof ID_REGIONS[0]) => {
    mapRef.current?.flyTo([reg.lat, reg.lng], reg.zoom, {duration:1.5});
    setShowRegions(false); setShowLayers(false);
  };


  const centerOnMe = () => {
    navigator.geolocation?.getCurrentPosition(pos => {
      mapRef.current?.flyTo([pos.coords.latitude, pos.coords.longitude], 15, {duration:1});
    });
  };

  /* ── Load/sync markers ── */
  useEffect(() => {
    // Load from IndexedDB
    const subscription = liveQuery(() => getMarkers()).subscribe({
      next: (data) => setMarkers(data.map(m => ({ ...m, type: m.type as MarkerType }))),
      error: (err) => {
        console.error('Failed to load markers:', err);
        // Fallback to localStorage
        const s = localStorage.getItem('arkha_markers');
        if (s) setMarkers(JSON.parse(s));
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const L = Lref.current; const map = mapRef.current;
    if (!L || !map) return;
    Object.values(mkRefs.current).forEach((m:any) => map.removeLayer(m));
    mkRefs.current = {};
    markers.forEach(mk => {
      const cfg = MARKER_CONFIG[mk.type] || MARKER_CONFIG.base;
      const icon = makeIcon(L, mk.type, mk.id===selectedMk);
      mkRefs.current[mk.id] = L.marker([mk.lat,mk.lng],{icon}).addTo(map).bindPopup(`
        <div style="min-width:160px">
          <div style="color:${cfg.color};font-weight:700;text-transform:uppercase;letter-spacing:.1em;font-size:9px;margin-bottom:4px">${cfg.labelId}</div>
          <div style="font-size:13px;font-weight:700;text-transform:uppercase;margin-bottom:6px">${mk.label}</div>
          ${mk.note?`<div style="font-size:11px;color:#888;margin-bottom:6px;line-height:1.4">${mk.note}</div>`:''}
          <div style="font-size:9px;color:#444;border-top:1px solid #222;padding-top:5px">
            ${mk.lat.toFixed(5)}, ${mk.lng.toFixed(5)}
            <br>${toDMS(mk.lat,'N','S')} ${toDMS(mk.lng,'E','W')}
          </div>
        </div>`, {maxWidth:220});
    });
  }, [markers, selectedMk]);

  /* ── Save marker ── */
  const saveMarker = async () => {
    if (!pendingLL || !newMk.label.trim()) return;
    setSaving(true);
    try {
      await addMarker({
        lat: pendingLL.lat,
        lng: pendingLL.lng,
        label: newMk.label,
        type: newMk.type,
        note: newMk.note
      });
    } catch (err) {
      console.error('Failed to save marker:', err);
    }
    setSaving(false);
    setShowAdd(false);
    setNewMk({ type: 'base', label: '', note: '' });
    setPendingLL(null);
  };

  const handleDeleteMarker = async (id: string) => {
    try {
      await removeMarker(id);
    } catch (err) {
      console.error('Failed to delete marker:', err);
      // Remove from local state anyway
      const upd = markers.filter(m => m.id !== id);
      setMarkers(upd);
      localStorage.setItem('arkha_markers', JSON.stringify(upd));
    }
  };

  /* ── Selected marker bearing ── */
  const selMk = markers.find(m=>m.id===selectedMk);
  const bearingToSelected = selMk ? bearing(coords, selMk) : null;
  const distToSelected    = selMk ? haversine(coords, selMk) : null;

  /* ═══════════ RENDER ═══════════ */
  return (
    <div className="flex flex-col space-y-3 pb-6" style={{minHeight:'90vh'}}>

      {/* ── Status bar ── */}
      <div className="flex items-center gap-3 px-4 py-2 border border-arkha-border bg-arkha-surface text-[9px] font-mono flex-wrap">
        <div className={cn("flex items-center gap-1.5 font-black uppercase tracking-widest",
          tileStatus==='local' ? "text-arkha-accent" : tileStatus==='online' ? "text-yellow-400" : "text-arkha-muted")}>
          {tileStatus==='local'
            ? <><CheckCircle2 className="w-3 h-3"/>Tile lokal aktif</>
            : tileStatus==='online'
            ? <><Wifi className="w-3 h-3"/>Mode online (download tile dulu!)</>
            : <><Loader2 className="w-3 h-3 animate-spin"/>Memeriksa tile...</>}
        </div>
        {Object.entries(tileCount).filter(([,v])=>v>0).map(([k,v])=>(
          <span key={k} className="text-arkha-muted">{k}: {v.toLocaleString()} tile</span>
        ))}
        <div className="ml-auto flex items-center gap-1.5">
          {online
            ? <><Wifi className="w-3 h-3 text-arkha-accent"/>Online</>
            : <><WifiOff className="w-3 h-3 text-red-400"/>Offline</>}
        </div>
        {tileStatus !== 'local' && (
          <a href="#" onClick={e=>{e.preventDefault(); setShowInfo(true);}}
            className="text-yellow-400 underline underline-offset-2">Cara download tile offline</a>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap gap-2 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <form onSubmit={handleSearch}>
            <Search className="w-4 h-4 text-arkha-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={searchQ} onChange={e=>setSearchQ(e.target.value)}
              placeholder="Cari kota/desa/kecamatan Indonesia..."
              className="w-full bg-arkha-surface border border-arkha-border py-2.5 pl-10 pr-4 text-xs font-mono focus:outline-none focus:border-indigo-500/50 transition-all"/>
            {searching && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2"/>}
          </form>
          <AnimatePresence>
            {results.length > 0 && (
              <motion.div initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                className="absolute top-full left-0 right-0 mt-1 bg-arkha-surface border border-arkha-border z-50 shadow-2xl max-h-56 overflow-y-auto">
                {results.map((r,i)=>(
                  <button key={i} onClick={()=>flyTo(r)} className="w-full text-left px-4 py-2.5 hover:bg-indigo-500/10 border-b border-arkha-border/40 last:border-0 transition-colors">
                    <div className="text-[11px] font-black text-arkha-ink truncate">{r.display_name.split(',')[0]}</div>
                    <div className="text-[9px] text-arkha-muted truncate">{r.display_name.split(',').slice(1,3).join(',')}</div>
                  </button>
                ))}
                <button onClick={()=>setResults([])} className="w-full py-2 text-[9px] text-arkha-muted uppercase tracking-widest hover:text-arkha-ink">✕ Tutup</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Region quick-jump */}
        <div className="relative">
          <button onClick={()=>{setShowRegions(!showRegions);setShowLayers(false);}}
            className={cn("px-4 py-2.5 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all",
              showRegions?"border-indigo-500/50 text-indigo-400 bg-indigo-500/5":"border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
            <MapPin className="w-3.5 h-3.5"/>Wilayah
          </button>
          <AnimatePresence>
            {showRegions && (
              <motion.div initial={{opacity:0,y:-4}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                className="absolute top-full left-0 mt-1 bg-arkha-surface border border-arkha-border z-50 shadow-xl w-44">
                {ID_REGIONS.map(r=>(
                  <button key={r.name} onClick={()=>flyToRegion(r)}
                    className="w-full text-left px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-arkha-muted hover:text-indigo-400 hover:bg-indigo-500/5 transition-colors border-b border-arkha-border/30 last:border-0">
                    {r.name}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Layer switcher */}
        <div className="relative">
          <button onClick={()=>{setShowLayers(!showLayers);setShowRegions(false);}}
            className={cn("px-4 py-2.5 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all",
              showLayers?"border-indigo-500/50 text-indigo-400 bg-indigo-500/5":"border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
            <Layers className="w-3.5 h-3.5"/>
            {TILE_LAYERS[activeLayer].label.split(' ')[0]}
          </button>
          <AnimatePresence>
            {showLayers && (
              <motion.div initial={{opacity:0,y:-4}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                className="absolute top-full right-0 mt-1 bg-arkha-surface border border-arkha-border z-50 shadow-xl w-64">
                {(Object.entries(TILE_LAYERS) as [MapLayer,any][]).map(([key,cfg])=>(
                  <button key={key} onClick={()=>switchLayer(key)}
                    className={cn("w-full text-left px-4 py-3 border-b border-arkha-border/30 last:border-0 transition-colors",
                      activeLayer===key?"bg-indigo-500/10":"hover:bg-arkha-bg/50")}>
                    <div className={cn("text-[10px] font-black uppercase tracking-widest flex items-center gap-2",activeLayer===key?"text-indigo-400":"text-arkha-muted")}>
                      {cfg.isLocal
                        ? <span className="text-[7px] px-1.5 py-0.5 bg-arkha-accent/10 border border-arkha-accent/20 text-arkha-accent">OFFLINE</span>
                        : <span className="text-[7px] px-1.5 py-0.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500">ONLINE</span>}
                      {cfg.label}
                    </div>
                    <div className="text-[8px] text-arkha-muted/60 mt-0.5">{cfg.description}</div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav tools */}
        <button onClick={()=>centerOnMe()} className="px-3 py-2.5 border border-arkha-border text-arkha-muted hover:text-arkha-accent transition-all" title="Ke posisi saya">
          <LocateFixed className="w-4 h-4"/>
        </button>
        <button onClick={()=>setShowInfo(true)} className="px-3 py-2.5 border border-arkha-border text-arkha-muted hover:text-yellow-400 transition-all" title="Info download offline">
          <Download className="w-4 h-4"/>
        </button>
      </div>

      {/* ── Navigation mode bar ── */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-[9px] font-black text-arkha-muted uppercase tracking-widest mr-1">Navigasi:</span>

        {[
          {mode:'measure' as NavMode, icon:<Ruler className="w-3.5 h-3.5"/>, label:'Ukur Jarak', color:'text-yellow-400 border-yellow-500/40 bg-yellow-500/5'},
          {mode:'route'   as NavMode, icon:<Route className="w-3.5 h-3.5"/>,  label:'Buat Rute',   color:'text-purple-400 border-purple-500/40 bg-purple-500/5'},
          {mode:'radius'  as NavMode, icon:<Compass className="w-3.5 h-3.5"/>,label:'Radius Ring', color:'text-emerald-400 border-emerald-500/40 bg-emerald-500/5'},
          {mode:'track'   as NavMode, icon:<Play className="w-3.5 h-3.5"/>,   label:'GPS Track',  color:'text-orange-400 border-orange-500/40 bg-orange-500/5'},
        ].map(({mode:m, icon, label, color})=>(
          <button key={m} onClick={()=>{if(navMode===m){clearNav();}else{clearNav();setNavMode(m);if(m==='track')startTrack();}}}
            className={cn("px-3 py-2 border text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all",
              navMode===m ? color : "border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
            {icon}{label}
          </button>
        ))}

        {navMode!=='none' && (
          <button onClick={clearNav} className="px-3 py-2 border border-red-500/30 text-red-400 text-[9px] font-black uppercase tracking-widest hover:bg-red-500/5 transition-all flex items-center gap-1.5">
            <X className="w-3.5 h-3.5"/>Clear
          </button>
        )}

        {/* Nav mode context info */}
        {navMode==='measure' && measureDist>0 && (
          <span className="text-[10px] font-black text-yellow-400 font-mono ml-2">= {fmtDist(measureDist)} ({measurePts.length} titik)</span>
        )}
        {navMode==='route' && routePts.length > 0 && (
          <div className="flex items-center gap-2 ml-2">
            <span className="text-[9px] text-purple-400 font-mono">{routePts.length} waypoint</span>
            <select value={routeProfile} onChange={e=>setRouteProfile(e.target.value as RouteProfile)}
              className="bg-arkha-bg border border-arkha-border px-2 py-1 text-[9px] font-mono text-arkha-muted focus:outline-none">
              <option value="foot">Jalan Kaki</option>
              <option value="cycling">Motor/Sepeda</option>
              <option value="driving">Kendaraan</option>
            </select>
            <button onClick={fetchRoute} disabled={routeLoading||routePts.length<2}
              className="px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 text-purple-400 text-[9px] font-black uppercase tracking-widest hover:bg-purple-500/30 transition-all disabled:opacity-40">
              {routeLoading?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:'OSRM'}
            </button>
            <button onClick={straightLineRoute} className="px-3 py-1.5 bg-arkha-bg border border-arkha-border text-arkha-muted text-[9px] font-black uppercase tracking-widest hover:text-arkha-ink transition-all">
              Lurus
            </button>
            {routeResult && (
              <span className="text-[9px] font-mono text-purple-300">
                {fmtDist(routeResult.dist)} · {fmtTime(routeResult.time)}
              </span>
            )}
          </div>
        )}
        {navMode==='radius' && (
          <div className="flex items-center gap-2 ml-2">
            <span className="text-[9px] text-emerald-400 font-mono">Radius:</span>
            <input type="number" value={radiusKm} min={0.5} max={500} step={0.5}
              onChange={e=>setRadiusKm(+e.target.value)}
              className="w-20 bg-arkha-bg border border-arkha-border px-2 py-1 text-xs font-mono text-arkha-ink focus:outline-none focus:border-emerald-500/50" />
            <span className="text-[9px] text-arkha-muted">km · Klik peta</span>
          </div>
        )}
        {navMode==='track' && (
          <div className="flex items-center gap-2 ml-2">
            <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"/>
            <span className="text-[9px] font-mono text-orange-400">REC · {fmtDist(trackDist)}</span>
            <button onClick={stopTrack} className="px-2 py-1 border border-orange-500/30 text-orange-400 text-[8px] font-black uppercase hover:bg-orange-500/10">
              <Square className="w-3 h-3"/>
            </button>
            <button onClick={exportTrack} className="px-2 py-1 border border-arkha-border text-arkha-muted text-[8px] font-black uppercase hover:text-arkha-ink">
              GPX
            </button>
          </div>
        )}
      </div>

      {/* ── Map ── */}
      <div className="relative border border-arkha-border overflow-hidden" style={{height:'520px'}}>
        <div ref={mapElRef} style={{width:'100%', height:'100%', background:'#0d1117'}}/>

        {loading && (
          <div className="absolute inset-0 bg-arkha-bg flex flex-col items-center justify-center gap-4 z-30">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin"/>
            <div className="text-center">
              <p className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.3em]">Memuat Atlas...</p>
              <p className="text-[9px] text-arkha-muted/60 mt-1 font-mono">Mencoba tile server lokal</p>
            </div>
          </div>
        )}

        {/* Zoom controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
          <div className="flex flex-col border border-arkha-border/80 overflow-hidden">
            <button onClick={()=>mapRef.current?.zoomIn()} className="p-2.5 bg-arkha-bg/90 backdrop-blur-sm text-arkha-muted hover:text-indigo-400 transition-all border-b border-arkha-border/60"><Plus className="w-4 h-4"/></button>
            <button onClick={()=>mapRef.current?.zoomOut()} className="p-2.5 bg-arkha-bg/90 backdrop-blur-sm text-arkha-muted hover:text-indigo-400 transition-all"><Minus className="w-4 h-4"/></button>
          </div>
        </div>

        {/* Coordinate + bearing panel */}
        <div className="absolute bottom-3 left-3 z-20 p-3 bg-arkha-bg/90 backdrop-blur-sm border border-arkha-border/80 font-mono text-[9px] space-y-1.5 min-w-[170px]">
          <div className="flex justify-between gap-6"><span className="text-arkha-muted">LAT</span><span className="text-arkha-ink font-black">{coords.lat.toFixed(5)}°</span></div>
          <div className="flex justify-between gap-6"><span className="text-arkha-muted">LNG</span><span className="text-arkha-ink font-black">{coords.lng.toFixed(5)}°</span></div>
          <div className="flex justify-between gap-6"><span className="text-arkha-muted">Z</span><span className="text-arkha-ink font-black">{coords.zoom}</span></div>
          {bearingToSelected !== null && (
            <div className="pt-1.5 border-t border-arkha-border/50 space-y-1">
              <div className="flex justify-between gap-4"><span className="text-arkha-muted">BRG</span><span className="text-indigo-400 font-black">{bearingToSelected.toFixed(0)}°</span></div>
              <div className="flex justify-between gap-4"><span className="text-arkha-muted">DST</span><span className="text-indigo-400 font-black">{fmtDist(distToSelected!)}</span></div>
            </div>
          )}
          <div className="pt-1 border-t border-arkha-border/50 flex items-center gap-1.5">
            <div className={cn("w-1.5 h-1.5 rounded-full", tileStatus==='local'?"bg-arkha-accent animate-pulse":"bg-yellow-400")}/>
            <span className={cn("font-black uppercase", tileStatus==='local'?"text-arkha-accent":"text-yellow-400")}>
              {tileStatus==='local'?'OFFLINE':'ONLINE'}
            </span>
          </div>
        </div>

        {/* Mode hint */}
        {!loading && navMode==='none' && (
          <div className="absolute bottom-3 right-3 z-20 px-3 py-1.5 bg-arkha-bg/80 border border-arkha-border/60 text-[8px] font-black text-arkha-muted uppercase tracking-widest">
            Klik → tambah marker
          </div>
        )}
        {navMode==='measure' && <div className="absolute top-3 left-3 z-20 px-3 py-2 bg-yellow-500/15 border border-yellow-500/40 text-[9px] font-black text-yellow-400 uppercase tracking-widest"><Ruler className="w-3.5 h-3.5 inline mr-1.5"/>Klik titik-titik untuk mengukur</div>}
        {navMode==='route'   && <div className="absolute top-3 left-3 z-20 px-3 py-2 bg-purple-500/15 border border-purple-500/40 text-[9px] font-black text-purple-400 uppercase tracking-widest"><Route className="w-3.5 h-3.5 inline mr-1.5"/>Klik waypoint rute (min 2)</div>}
        {navMode==='radius'  && <div className="absolute top-3 left-3 z-20 px-3 py-2 bg-emerald-500/15 border border-emerald-500/40 text-[9px] font-black text-emerald-400 uppercase tracking-widest"><Compass className="w-3.5 h-3.5 inline mr-1.5"/>Klik titik pusat radius</div>}
      </div>

      {/* ── Bottom: markers ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Legend */}
        <div className="p-4 resilient-card space-y-2">
          <h4 className="text-[9px] font-black text-arkha-muted uppercase tracking-widest mb-3">Tipe Marker</h4>
          {(Object.entries(MARKER_CONFIG) as [MarkerType,any][]).map(([k,v])=>(
            <div key={k} className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background:v.color}}/>
              <span className="text-[9px] text-arkha-muted uppercase tracking-tight">{v.labelId}</span>
            </div>
          ))}
        </div>

        {/* Marker list */}
        <div className="lg:col-span-3 p-4 resilient-card space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[9px] font-black text-arkha-muted uppercase tracking-widest flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-indigo-400"/>Marker Komunitas
              <span className="px-1.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px]">{markers.length}</span>
            </h4>
            {selectedMk && (
              <button onClick={()=>setSelectedMk(null)} className="text-[8px] font-black text-arkha-muted hover:text-arkha-ink uppercase tracking-widest">✕ Deselect</button>
            )}
          </div>
          {markers.length===0
            ? <p className="text-[9px] text-arkha-muted font-mono">Belum ada marker. Klik peta untuk menambahkan.</p>
            : <div className="grid grid-cols-1 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                {markers.map(mk=>{
                  const cfg=MARKER_CONFIG[mk.type]||MARKER_CONFIG.base;
                  return (
                    <div key={mk.id} onClick={()=>{
                      setSelectedMk(mk.id===selectedMk?null:mk.id);
                      mapRef.current?.flyTo([mk.lat,mk.lng],15,{duration:.8});
                      setTimeout(()=>mkRefs.current[mk.id]?.openPopup(), 900);
                    }} className={cn("flex items-center gap-2 p-2.5 border cursor-pointer group transition-all",
                      selectedMk===mk.id?"border-indigo-500/40 bg-indigo-500/5":"border-arkha-border hover:border-indigo-500/20")}>
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background:cfg.color}}/>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-black text-arkha-ink uppercase truncate">{mk.label}</div>
                        <div className="text-[8px] text-arkha-muted truncate">{cfg.labelId}</div>
                      </div>
                      <button onClick={e=>{e.stopPropagation();handleDeleteMarker(mk.id);}}
                        className="p-1 text-arkha-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 className="w-3 h-3"/>
                      </button>
                    </div>
                  );
                })}
              </div>
          }
        </div>
      </div>

      {/* ══ Add Marker Modal ══ */}
      <AnimatePresence>
        {showAdd && pendingLL && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{scale:.95,y:16}} animate={{scale:1,y:0}} exit={{scale:.95}}
              className="w-full max-w-sm bg-arkha-surface border border-arkha-border p-7 space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">Tambah Marker</h3>
                <button onClick={()=>{setShowAdd(false);setPendingLL(null);}} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5"/></button>
              </div>
              <div className="font-mono text-[9px] text-arkha-muted bg-arkha-bg/50 px-3 py-2 border border-arkha-border space-y-0.5">
                <div>{pendingLL.lat.toFixed(6)}°, {pendingLL.lng.toFixed(6)}°</div>
                <div className="text-arkha-muted/60">{toDMS(pendingLL.lat,'N','S')} {toDMS(pendingLL.lng,'E','W')}</div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Tipe</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(Object.entries(MARKER_CONFIG) as [MarkerType,any][]).map(([k,v])=>(
                    <button key={k} onClick={()=>setNewMk(p=>({...p,type:k}))}
                      className={cn("py-2 px-1 border text-[8px] font-black uppercase flex flex-col items-center gap-1 transition-all",
                        newMk.type===k?"text-black border-transparent":"border-arkha-border text-arkha-muted")}
                      style={newMk.type===k?{background:v.color}:{}}>
                      <span style={{fontSize:13}}>{v.emoji}</span>
                      <span className="truncate w-full text-center">{v.labelId.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
              {[{l:'Label *',k:'label',ph:'Nama lokasi...'},{l:'Catatan',k:'note',ph:'Kondisi, kapasitas...'}].map(f=>(
                <div key={f.k} className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">{f.l}</label>
                  <input value={(newMk as any)[f.k]} onChange={e=>setNewMk(p=>({...p,[f.k]:e.target.value}))}
                    placeholder={f.ph} onKeyDown={e=>e.key==='Enter'&&f.k==='label'&&saveMarker()}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-indigo-500/50 transition-all"/>
                </div>
              ))}
              <button onClick={saveMarker} disabled={saving||!newMk.label.trim()}
                className="w-full py-3.5 bg-indigo-500 text-white font-black uppercase tracking-[0.3em] text-[10px] hover:bg-indigo-400 transition-all flex items-center justify-center gap-2 disabled:opacity-40">
                {saving?<Loader2 className="w-4 h-4 animate-spin"/>:<Save className="w-4 h-4"/>}
                {saving?'Menyimpan...':'Simpan Marker'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ Offline Setup Info Modal ══ */}
      <AnimatePresence>
        {showInfo && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{scale:.95,y:16}} animate={{scale:1,y:0}} exit={{scale:.95}}
              className="w-full max-w-lg bg-arkha-surface border border-arkha-border p-8 space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                  <Download className="w-5 h-5 text-yellow-400"/>Download Tile Offline
                </h3>
                <button onClick={()=>setShowInfo(false)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5"/></button>
              </div>

              <div className="p-4 bg-yellow-500/5 border border-yellow-500/20 text-[10px] font-mono text-yellow-400 space-y-1">
                <div className="font-black uppercase tracking-widest">Status: Tile lokal belum tersedia</div>
                <div className="text-yellow-400/70">Peta sedang menggunakan server online. Untuk 100% offline, jalankan langkah berikut.</div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Langkah 1 — Jalankan downloader</div>
                  <div className="bg-black/60 border border-arkha-border p-4 font-mono text-[11px] text-arkha-accent space-y-1">
                    <div className="text-arkha-muted"># Dari folder project ARKHA:</div>
                    <div>python3 download_tiles.py</div>
                    <div className="text-arkha-muted mt-2"># Atau download wilayah spesifik:</div>
                    <div>python3 download_tiles.py --region jawa --zoom 5-14</div>
                    <div>python3 download_tiles.py --region indonesia --zoom 0-8</div>
                    <div>python3 download_tiles.py --list  <span className="text-arkha-muted"># lihat semua region</span></div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Langkah 2 — Restart ARKHA server</div>
                  <div className="bg-black/60 border border-arkha-border p-4 font-mono text-[11px] text-arkha-accent">
                    npm run dev
                  </div>
                  <div className="text-[9px] text-arkha-muted font-mono">server.ts otomatis melayani tile dari folder tiles/ di /tiles/hot/{'{z}/{x}/{y}'}.png</div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Perkiraan ukuran download</div>
                  <div className="space-y-1.5">
                    {[
                      ['Indonesia zoom 0-8', '~15 MB', 'Overview nasional'],
                      ['Jawa + Bali zoom 0-12', '~180 MB', 'Detail kota besar'],
                      ['1 Provinsi zoom 0-14', '~50-300 MB', 'Detail jalan & desa'],
                      ['Indonesia zoom 0-12', '~600 MB', 'Lengkap nasional'],
                    ].map(([a,b,c],i)=>(
                      <div key={i} className="flex items-center justify-between p-3 bg-arkha-bg/30 border border-arkha-border">
                        <div>
                          <div className="text-[10px] font-black text-arkha-ink">{a}</div>
                          <div className="text-[8px] text-arkha-muted">{c}</div>
                        </div>
                        <span className="text-[10px] font-black text-arkha-accent font-mono">{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-arkha-accent/5 border border-arkha-accent/20 text-[9px] font-mono text-arkha-muted space-y-1">
                  <div className="text-arkha-accent font-black uppercase">Tips deployment lapangan:</div>
                  <div>• Download area yang akan dioperasikan SEBELUM berangkat</div>
                  <div>• ARKHA bisa berjalan di Raspberry Pi + laptop tua</div>
                  <div>• Tile HOT OSM = terbaik untuk area bencana Indonesia</div>
                  <div>• 1 SD Card 32GB cukup untuk seluruh Indonesia zoom 0-12</div>
                </div>
              </div>

              <button onClick={()=>setShowInfo(false)}
                className="w-full py-3 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-arkha-accent/90 transition-all">
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
