'use client';
import { useEffect, useRef } from 'react';
import type { CityData } from '@/lib/types';
import { scoreColor } from '@/lib/scoreColor';
import { getDarkMapStyle, getLightMapStyle } from '@/lib/mapStyles';

interface MapProps {
  cities: CityData[];
  activeCity: CityData | null;
  theme: 'dark' | 'light';
  onCityClick: (slug: string) => void;
  onMapClick?: (lat: number, lng: number, placeName?: string) => void;
  onRemoveCity?: (slug: string) => void;
}

// Force-apply fill colors via setPaintProperty (overrides expressions in the base style)
function applyFillColors(map: any, isDark: boolean) {
  const land = isDark ? '#212130' : '#EDE8DF';
  const water = isDark ? '#080e1c' : '#D4CFC8';

  // Background = base land color so it matches all fill polygons exactly
  try { map.setPaintProperty('background', 'background-color', land); } catch { /* ignore */ }

  const layers: any[] = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    if (layer.type !== 'fill') continue;
    const src: string = layer['source-layer'] ?? '';
    try {
      if (src === 'water' || (layer.id as string)?.includes('water')) {
        map.setPaintProperty(layer.id, 'fill-color', water);
        map.setPaintProperty(layer.id, 'fill-opacity', 1);
      } else {
        map.setPaintProperty(layer.id, 'fill-color', land);
        map.setPaintProperty(layer.id, 'fill-opacity', 1);
      }
    } catch { /* ignore layers that don't support these properties */ }
  }
}

// Derive initial map center from the user's timezone region (no GPS needed)
function getInitialRegion(): { center: [number, number]; zoom: number } {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    const region = tz.split('/')[0];
    switch (region) {
      case 'America':  return { center: [-80, 32],  zoom: 2.0 };
      case 'Europe':   return { center: [15,  50],  zoom: 2.8 };
      case 'Asia':     return { center: [90,  32],  zoom: 2.0 };
      case 'Africa':   return { center: [20,   5],  zoom: 2.0 };
      case 'Australia':return { center: [134, -26], zoom: 2.5 };
      case 'Pacific':  return { center: [155, -18], zoom: 2.5 };
      case 'Atlantic': return { center: [-25,  15], zoom: 2.0 };
      case 'Indian':   return { center: [75,   10], zoom: 2.5 };
      default:         return { center: [10,   25], zoom: 2.0 };
    }
  } catch {
    return { center: [10, 25], zoom: 2.0 };
  }
}

export default function Map({ cities, activeCity, theme, onCityClick, onMapClick, onRemoveCity }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<{ map: any; maplibregl: any } | null>(null);
  const markersRef = useRef<globalThis.Map<string, any>>(new globalThis.Map());
  const onCityClickRef = useRef(onCityClick);
  const onMapClickRef = useRef(onMapClick);
  const onRemoveCityRef = useRef(onRemoveCity);
  const themeRef = useRef(theme);

  useEffect(() => { onCityClickRef.current = onCityClick; }, [onCityClick]);
  useEffect(() => { onMapClickRef.current = onMapClick; }, [onMapClick]);
  useEffect(() => { onRemoveCityRef.current = onRemoveCity; }, [onRemoveCity]);
  useEffect(() => { themeRef.current = theme; }, [theme]);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    import('maplibre-gl').then(async ({ default: maplibregl }) => {
      if (!containerRef.current) return;

      const style = themeRef.current === 'dark'
        ? await getDarkMapStyle()
        : await getLightMapStyle();

      const { center, zoom } = getInitialRegion();

      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center,
        zoom,
        minZoom: zoom,
        maxZoom: 18,
        pitch: 0,
        maxPitch: 85,
        attributionControl: false,
        // Prevent world copies in flat fallback mode; globe handles its own wrapping
        renderWorldCopies: false,
      });

      map.on('style.load', () => {
        try { map.setProjection({ type: 'globe' }); } catch { /* ignore */ }
        applyFillColors(map, themeRef.current === 'dark');
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: true, showZoom: true }),
        'bottom-right'
      );

      // ── Click: detect place labels at any zoom, then reverse-geocode ──
      map.on('click', (e: any) => {
        const target = e.originalEvent?.target;
        if (target && target.closest && target.closest('[data-marker]')) return;

        // Query a wider bbox to catch globe-projected text labels reliably
        const zoom = map.getZoom();
        const bboxSize = zoom < 3 ? 22 : 15;
        const bbox: [any, any] = [
          [e.point.x - bboxSize, e.point.y - bboxSize],
          [e.point.x + bboxSize, e.point.y + bboxSize],
        ];
        const features = map.queryRenderedFeatures(bbox);
        let placeName: string | undefined;
        let placeCoords: [number, number] | undefined;

        if (features && features.length > 0) {
          for (const f of features) {
            if (f.layer && f.layer.type === 'symbol') {
              const name =
                f.properties?.name_en ||
                f.properties?.name ||
                f.properties?.['name:en'] ||
                '';
              if (name && name.length > 1) {
                placeName = name;
                if (f.geometry?.type === 'Point' && f.geometry.coordinates) {
                  placeCoords = f.geometry.coordinates as [number, number];
                }
                break;
              }
            }
          }
        }

        if (onMapClickRef.current) {
          if (placeCoords) {
            onMapClickRef.current(placeCoords[1], placeCoords[0], placeName);
          } else {
            onMapClickRef.current(e.lngLat.lat, e.lngLat.lng, placeName || undefined);
          }
        }
      });

      // ── Cursor: pointer over any symbol label ──
      map.on('mousemove', (e: any) => {
        const bboxSize = map.getZoom() < 3 ? 14 : 8;
        const bbox: [any, any] = [
          [e.point.x - bboxSize, e.point.y - bboxSize],
          [e.point.x + bboxSize, e.point.y + bboxSize],
        ];
        const features = map.queryRenderedFeatures(bbox);
        let overLabel = false;
        if (features) {
          for (const f of features) {
            if (f.layer && f.layer.type === 'symbol') {
              const name =
                f.properties?.name_en ||
                f.properties?.name ||
                f.properties?.['name:en'] ||
                '';
              if (name && name.length > 1) { overLabel = true; break; }
            }
          }
        }
        map.getCanvas().style.cursor = overLabel ? 'pointer' : 'crosshair';
      });

      mapRef.current = { map, maplibregl };
    });

    return () => {
      if (mapRef.current?.map) {
        markersRef.current.forEach(m => m.remove());
        markersRef.current.clear();
        mapRef.current.map.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Theme change
  useEffect(() => {
    if (!mapRef.current?.map) return;
    const { map } = mapRef.current;
    (async () => {
      const style = theme === 'dark'
        ? await getDarkMapStyle()
        : await getLightMapStyle();
      map.setStyle(style);
      map.once('style.load', () => {
        try { map.setProjection({ type: 'globe' }); } catch { /* ignore */ }
        applyFillColors(map, theme === 'dark');
      });
    })();
  }, [theme]);

  // Update markers
  useEffect(() => {
    if (!mapRef.current) return;
    const { map, maplibregl } = mapRef.current;
    const dark = themeRef.current === 'dark';

    const slugSet = new Set(cities.map(c => c.slug));

    markersRef.current.forEach((marker, slug) => {
      if (!slugSet.has(slug)) {
        marker.remove();
        markersRef.current.delete(slug);
      }
    });

    cities.forEach(city => {
      if (markersRef.current.has(city.slug)) return;
      const score = city.countryScores ? city.countryScores.overall / 10 : 5;
      const color = scoreColor(score);

      const el = document.createElement('div');
      el.setAttribute('data-marker', 'true');
      el.style.cssText = 'position:relative;width:0;height:0;cursor:pointer;';

      const dotWrap = document.createElement('div');
      dotWrap.className = 'marker-dot-wrap';
      dotWrap.style.cssText =
        'position:absolute;width:18px;height:18px;left:-9px;top:-9px;';
      dotWrap.innerHTML = `
        <div class="marker-dot" style="
          width:18px;height:18px;
          background:radial-gradient(circle,${color} 40%,transparent 70%);
          border-radius:50%;
          box-shadow:0 0 16px ${color}80,0 0 4px ${color};
          position:relative;z-index:1;
          display:flex;align-items:center;justify-content:center;
          transition:transform 0.15s ease;
        ">
          <div style="width:8px;height:8px;background:${color};border-radius:50%;border:1.5px solid rgba(255,255,255,0.6);"></div>
          <div style="
            position:absolute;inset:-6px;
            border:1.5px solid ${color};border-radius:50%;
            opacity:0;animation:relocate-pulse 2s ease-out infinite;
          "></div>
        </div>`;
      el.appendChild(dotWrap);

      const tooltipBg     = dark ? 'rgba(14,14,20,0.97)' : 'rgba(248,245,240,0.97)';
      const tooltipColor  = dark ? 'rgba(245,245,245,0.9)' : '#1a1a1a';
      const tooltipBorder = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
      const deleteBg      = dark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)';

      const tooltip = document.createElement('div');
      tooltip.className = 'marker-tooltip';
      tooltip.style.cssText =
        'position:absolute;bottom:3px;left:50%;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;z-index:10;padding-bottom:6px;';
      tooltip.innerHTML = `
        <div style="
          background:${tooltipBg};color:${tooltipColor};
          font-size:11px;font-weight:600;font-family:Inter,system-ui,sans-serif;
          padding:5px 8px 5px 10px;border-radius:8px;white-space:nowrap;
          border:1px solid ${tooltipBorder};
          box-shadow:0 4px 16px rgba(0,0,0,0.3);backdrop-filter:blur(12px);
          display:flex;align-items:center;gap:6px;
        ">
          <span>${city.name}, ${city.country}</span>
          <button class="del-btn" title="Remove" style="
            width:20px;height:20px;
            background:${deleteBg};border:1px solid rgba(239,68,68,0.2);
            border-radius:6px;display:flex;align-items:center;justify-content:center;
            cursor:pointer;color:#ef4444;flex-shrink:0;transition:background 0.15s ease;
          ">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
        <div style="
          width:0;height:0;
          border-left:5px solid transparent;border-right:5px solid transparent;
          border-top:5px solid ${tooltipBg};
        "></div>`;
      el.appendChild(tooltip);

      const delBtn = tooltip.querySelector('.del-btn');
      if (delBtn) {
        delBtn.addEventListener('mouseenter', () => { (delBtn as HTMLElement).style.background = 'rgba(239,68,68,0.3)'; });
        delBtn.addEventListener('mouseleave', () => { (delBtn as HTMLElement).style.background = deleteBg; });
        delBtn.addEventListener('click', evt => {
          evt.stopPropagation();
          evt.preventDefault();
          onRemoveCityRef.current?.(city.slug);
        });
      }

      let hideTimer: ReturnType<typeof setTimeout> | null = null;
      const showTooltip = () => {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
        tooltip.style.display = 'flex';
        const dot = el.querySelector('.marker-dot') as HTMLElement;
        if (dot) dot.style.transform = 'scale(1.3)';
      };
      const scheduleHide = () => {
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          tooltip.style.display = 'none';
          const dot = el.querySelector('.marker-dot') as HTMLElement;
          if (dot) dot.style.transform = 'scale(1)';
        }, 200);
      };
      dotWrap.addEventListener('mouseenter', showTooltip);
      dotWrap.addEventListener('mouseleave', scheduleHide);
      tooltip.addEventListener('mouseenter', showTooltip);
      tooltip.addEventListener('mouseleave', scheduleHide);

      el.addEventListener('click', evt => {
        evt.stopPropagation();
        onCityClickRef.current(city.slug);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([city.longitude, city.latitude])
        .addTo(map);

      markersRef.current.set(city.slug, marker);
    });
  }, [cities]);

  // Fly to active city
  useEffect(() => {
    if (!mapRef.current?.map || !activeCity) return;
    mapRef.current.map.flyTo({
      center: [activeCity.longitude, activeCity.latitude],
      zoom: 5,
      duration: 2000,
      essential: true,
    });
  }, [activeCity?.slug]);

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0, zIndex: 0 }} />;
}
