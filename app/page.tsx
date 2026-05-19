'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { CityData, CitySearchResult, WhereNextData } from '@/lib/types';
import {
  preloadWhereNextData,
  getCountryScores,
  getCostOfLiving,
  getMedianSalary,
  getCityDetails,
  getCityImage,
  getHistoricalClimate,
  getCurrentWeather,
  getCountryData,
  getExchangeRates,
  getHolidays,
  getDaylight,
  reverseGeocode,
} from '@/lib/api';
import SearchBar from '@/components/SearchBar';
import CityPanel from '@/components/CityPanel';
import CityBottomSheet from '@/components/CityBottomSheet';
import CompareModal from '@/components/CompareModal';
import ThemeToggle from '@/components/ThemeToggle';
import Landing from '@/components/Landing';
import { I18nProvider, useI18n } from '@/lib/i18nContext';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);
  return matches;
}

function generateUniqueSlug(name: string, countryCode: string, lat: number, lon: number): string {
  const base = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const cc = countryCode.toLowerCase() || 'xx';
  return `${base}-${cc}-${lat.toFixed(1)}_${lon.toFixed(1)}`;
}

type Phase = 'landing' | 'exiting' | 'map' | 'returning';

// ── Inner app (needs i18n context) ──────────────────────────────────────────
function AppInner() {
  const { t, lang, toggleLang } = useI18n();
  const [phase, setPhase] = useState<Phase>('landing');

  // ── Theme ──────────────────────────────────────────────────────────────
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    const saved = localStorage.getItem('relocate_theme') as 'dark' | 'light' | null;
    if (saved) setTheme(saved);
  }, []);
  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('relocate_theme', next);
      return next;
    });
  }, []);

  // ── Toast ──────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, visible: true });
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 3000);
  }, []);

  // ── Map state ──────────────────────────────────────────────────────────
  const [activeCity, setActiveCity] = useState<CityData | null>(null);
  const [compareCities, setCompareCities] = useState<CityData[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [loading, setLoading] = useState(false);
  const mapClickLock = useRef(false);
  const wnDataRef = useRef<WhereNextData | null>(null);

  const visibleCities = (() => {
    const map = new globalThis.Map<string, CityData>();
    for (const c of compareCities) map.set(c.slug, c);
    if (activeCity) map.set(activeCity.slug, activeCity);
    return Array.from(map.values());
  })();

  const isDesktop = useMediaQuery('(min-width: 1024px)');

  useEffect(() => {
    preloadWhereNextData().then(data => { wnDataRef.current = data; });
  }, []);

  // ── Landing → Map transition ───────────────────────────────────────────
  const handleEnterMap = useCallback(() => {
    setPhase('exiting');
    setTimeout(() => setPhase('map'), 700);
  }, []);

  // ── Map → Landing transition ───────────────────────────────────────────
  const handleGoHome = useCallback(() => {
    setActiveCity(null);
    setShowCompare(false);
    setPhase('returning');
    setTimeout(() => setPhase('landing'), 500);
  }, []);

  // ── City resolution ────────────────────────────────────────────────────
  const handleCitySelect = useCallback(async (result: CitySearchResult) => {
    setLoading(true);
    const location = getCityDetails(result.cityHref);
    if (!location) { setLoading(false); return; }

    const parts = result.name.split(', ');
    const cityName = parts[0] || '';
    const countryName = location.countryName || parts[parts.length - 1] || '';
    const cc = location.countryCode;
    const uniqueSlug = generateUniqueSlug(cityName, cc, location.latitude, location.longitude);

    const wn = wnDataRef.current;
    const cityBase: CityData = {
      slug: uniqueSlug, name: cityName, country: countryName,
      countryCode: cc, latitude: location.latitude, longitude: location.longitude,
      countryScores: wn ? getCountryScores(cc, wn) : null,
      costOfLiving: wn ? getCostOfLiving(cc, wn) : null,
      salary: wn ? getMedianSalary(cc, wn) : null,
      climate: null, currentWeather: null, countryData: null,
      exchangeRates: null, holidays: null, daylight: null, image: null,
    };
    setActiveCity(cityBase);

    const lat = location.latitude;
    const lon = location.longitude;
    const year = new Date().getFullYear();

    const [image, climate, currentWeather, countryData, exchangeRates, holidays, daylight] =
      await Promise.all([
        getCityImage(cityName, countryName),
        getHistoricalClimate(lat, lon),
        getCurrentWeather(lat, lon),
        cc ? getCountryData(cc) : Promise.resolve(null),
        getExchangeRates('USD'),
        cc ? getHolidays(year, cc) : Promise.resolve([]),
        getDaylight(lat, lon),
      ]);

    const fullCity: CityData = {
      ...cityBase,
      climate: climate && climate.length > 0 ? climate : null,
      currentWeather, countryData, exchangeRates,
      holidays: holidays && holidays.length > 0 ? holidays : null,
      daylight, image,
    };
    setActiveCity(fullCity);
    setCompareCities(prev => prev.map(c => c.slug === fullCity.slug ? fullCity : c));
    setLoading(false);
  }, []);

  const handleMapClick = useCallback(async (lat: number, lng: number, placeName?: string) => {
    if (mapClickLock.current || loading) return;
    mapClickLock.current = true;
    try {
      setLoading(true);
      const result = await reverseGeocode(lat, lng);
      if (result) {
        if (placeName?.trim()) {
          const parts = result.name.split(', ');
          parts[0] = placeName.trim();
          result.name = parts.join(', ');
        }
        await handleCitySelect(result);
      } else { setLoading(false); }
    } catch { setLoading(false); }
    finally { mapClickLock.current = false; }
  }, [handleCitySelect, loading]);

  const handleCityClick = useCallback((slug: string) => {
    setCompareCities(prev => {
      const city = prev.find(c => c.slug === slug);
      if (city) setActiveCity(city);
      return prev;
    });
  }, []);

  const handleRemoveCity = useCallback((slug: string) => {
    setActiveCity(cur => cur?.slug === slug ? null : cur);
    setCompareCities(prev => {
      const next = prev.filter(c => c.slug !== slug);
      if (next.length < 2) setShowCompare(false);
      return next;
    });
  }, []);

  const handleAddToCompare = useCallback((city: CityData) => {
    setCompareCities(prev => {
      if (prev.find(c => c.slug === city.slug)) return prev;
      if (prev.length >= 5) {
        showToast('Límite de 5 ciudades alcanzado');
        return prev;
      }
      const next = [...prev, city];
      if (next.length >= 2) setShowCompare(true);
      showToast(prev.length === 0
        ? `${city.name} agregada · selecciona otra ciudad para comparar`
        : `${city.name} agregada a la comparación`);
      return next;
    });
  }, [showToast]);

  const handleRemoveFromCompare = useCallback((slug: string) => {
    setCompareCities(prev => {
      const city = prev.find(c => c.slug === slug);
      if (city) showToast(`${city.name} eliminada de la comparación`);
      const next = prev.filter(c => c.slug !== slug);
      if (next.length < 2) setShowCompare(false);
      return next;
    });
  }, [showToast]);

  const handleClosePanel = useCallback(() => setActiveCity(null), []);

  const isInCompare = activeCity ? compareCities.some(c => c.slug === activeCity.slug) : false;
  const dark = theme === 'dark';
  const panelOpen = !!activeCity;

  // Cosmos-aligned surface colours for each theme
  const navBg     = dark ? 'rgba(14,14,20,0.88)'      : 'rgba(248,245,240,0.88)';
  const navBorder = dark ? 'rgba(255,255,255,0.07)'    : 'rgba(0,0,0,0.07)';
  const navText   = dark ? '#F5F5F5'                   : '#1a1a1a';
  const mutedText = dark ? '#888888'                   : '#888888';

  return (
    <main style={{ background: dark ? '#0A0A0A' : '#EDE8DF', width: '100vw', height: '100dvh', overflow: 'hidden' }}>

      {/* ── Map layer — pre-rendered, fades in when landing exits ── */}
      <div
        style={{
          position: 'absolute', inset: 0,
          opacity: phase === 'map' ? 1 : 0,
          transition: phase === 'map'
            ? 'opacity 0.6s ease 0.15s'
            : phase === 'returning'
            ? 'opacity 0.5s ease'
            : 'none',
          pointerEvents: phase === 'map' ? 'auto' : 'none',
        }}
      >
        <Map
          cities={visibleCities}
          activeCity={activeCity}
          theme={theme}
          onCityClick={handleCityClick}
          onMapClick={handleMapClick}
          onRemoveCity={handleRemoveCity}
        />

        {/* Toast */}
        <div
          className="fixed left-1/2 z-[60] px-4 py-2.5 rounded-xl text-xs font-medium pointer-events-none transition-all duration-300"
          style={{
            top: '5rem',
            transform: `translateX(-50%) translateY(${toast.visible ? '0' : '-8px'})`,
            opacity: toast.visible ? 1 : 0,
            background: dark ? 'rgba(22,22,32,0.97)' : 'rgba(250,248,244,0.97)',
            border: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)'}`,
            backdropFilter: 'blur(20px)',
            boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
            color: dark ? 'rgba(255,255,255,0.9)' : '#111827',
            whiteSpace: 'nowrap',
            maxWidth: 'calc(100vw - 2rem)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {toast.message}
        </div>

        {/* Top bar */}
        <div
          className="fixed top-4 left-4 z-50 flex items-center gap-2.5"
          style={{
            pointerEvents: 'none',
            right: panelOpen && isDesktop ? 'calc(420px + 2rem)' : '1rem',
            transition: 'right 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Logo pill — click to return to landing */}
          <button
            onClick={handleGoHome}
            className="flex items-center px-4 shrink-0 rounded-xl"
            style={{
              height: '48px',
              background: navBg,
              border: `1px solid ${navBorder}`,
              backdropFilter: 'blur(28px)',
              boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
              pointerEvents: 'auto',
              cursor: 'pointer',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: navText, textTransform: 'uppercase' }}>
              {t.nav.logo}
            </span>
          </button>

          {/* Search */}
          <div style={{ pointerEvents: 'auto', flex: 1, minWidth: 0, maxWidth: '460px' }}>
            <SearchBar theme={theme} onCitySelect={handleCitySelect} isLoading={loading} />
          </div>

          {/* Language toggle */}
          <button
            onClick={toggleLang}
            style={{
              pointerEvents: 'auto',
              height: '48px',
              padding: '0 14px',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '10px',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: mutedText,
              background: navBg,
              border: `1px solid ${navBorder}`,
              borderRadius: '12px',
              backdropFilter: 'blur(28px)',
              cursor: 'pointer',
              transition: 'color 0.2s, border-color 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = navText; e.currentTarget.style.borderColor = dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = mutedText; e.currentTarget.style.borderColor = navBorder; }}
          >
            {lang === 'en' ? 'ES' : 'EN'}
          </button>

          {/* Theme toggle */}
          <div style={{ pointerEvents: 'auto' }}>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>

        {/* City Panel (desktop) */}
        {activeCity && isDesktop && (
          <CityPanel
            city={activeCity} theme={theme} isInCompare={isInCompare}
            loading={loading} onClose={handleClosePanel} onAddToCompare={handleAddToCompare}
          />
        )}

        {/* City Bottom Sheet (mobile) */}
        {activeCity && !isDesktop && (
          <CityBottomSheet
            city={activeCity} theme={theme} isInCompare={isInCompare}
            loading={loading} onClose={handleClosePanel}
            onAddToCompare={handleAddToCompare}
            onRemoveFromCompare={handleRemoveFromCompare}
          />
        )}

        {/* Compare Modal */}
        {showCompare && compareCities.length >= 2 && (
          <CompareModal
            cities={compareCities} theme={theme}
            onClose={() => setShowCompare(false)} onRemove={handleRemoveFromCompare}
          />
        )}

        {/* Compare FAB */}
        {compareCities.length >= 2 && !showCompare && (
          <button
            onClick={() => setShowCompare(true)}
            className="fixed z-50 rounded-xl text-sm font-bold transition-all hover:scale-105 active:scale-95"
            style={{
              bottom: '1.5rem', left: '1.5rem',
              padding: '12px 20px',
              fontFamily: 'Inter, sans-serif',
              fontSize: '12px',
              letterSpacing: '0.06em',
              background: navBg,
              color: navText,
              border: `1px solid ${navBorder}`,
              backdropFilter: 'blur(20px)',
              boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
              animation: 'fadeIn 0.3s ease-out',
            }}
          >
            {t.compare.compareCities(compareCities.length)}
          </button>
        )}

        {/* Loading indicator */}
        {loading && !activeCity && (
          <div
            className="fixed left-1/2 bottom-8 z-50 -translate-x-1/2 flex items-center gap-2 px-5 py-2.5 rounded-xl"
            style={{
              background: navBg,
              border: `1px solid ${navBorder}`,
              backdropFilter: 'blur(20px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            <div
              className="w-4 h-4 border-2 rounded-full animate-spin"
              style={{ borderColor: dark ? 'rgba(245,245,245,0.2)' : 'rgba(0,0,0,0.15)', borderTopColor: navText }}
            />
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', letterSpacing: '0.1em', color: mutedText, textTransform: 'uppercase' }}>
              {t.map.identifyingLocation}
            </span>
          </div>
        )}

        {/* Attribution */}
        <div className="fixed bottom-2 left-2 z-10" style={{ pointerEvents: 'none' }}>
          <span
            className="text-[9px] px-2 py-0.5 rounded"
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              letterSpacing: '0.08em',
              background: dark ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.6)',
              color: dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.25)',
              pointerEvents: 'auto',
            }}
          >
            Data by <a href="https://getwherenext.com" target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>WhereNext</a>
            {' '}· Photos by <a href="https://pexels.com" target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>Pexels</a>
          </span>
        </div>
      </div>

      {/* ── Landing overlay ── */}
      {phase !== 'map' && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 100,
            animation: phase === 'exiting'
              ? 'cosmosExit 0.7s cubic-bezier(0.4,0,0.2,1) forwards'
              : phase === 'returning'
              ? 'fadeIn 0.5s ease-out forwards'
              : 'none',
          }}
        >
          <Landing onEnter={handleEnterMap} />
        </div>
      )}
    </main>
  );
}

// ── Root: wrap everything in the i18n provider ───────────────────────────────
export default function HomePage() {
  return (
    <I18nProvider>
      <AppInner />
    </I18nProvider>
  );
}
