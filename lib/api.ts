import { CACHE_TTL } from './constants';

const PEXELS_API_KEY = process.env.NEXT_PUBLIC_PEXELS_API_KEY ?? '';
import type {
  CitySearchResult,
  CityLocation,
  CountryScores,
  CostData,
  SalaryData,
  WhereNextData,
  MonthlyClimate,
  CurrentWeather,
  CountryData,
  ExchangeRates,
  Holiday,
  DaylightData,
  CityImage,
} from './types';

// ─── Cache helpers ───────────────────────────────────────────────
const EXCHANGE_RATE_TTL = 6 * 60 * 60 * 1000; // 6 hours
const WHERENEXT_TTL = 24 * 60 * 60 * 1000; // 24 hours (data updates quarterly)

function getCacheKey(url: string): string {
  return `relocate_${btoa(unescape(encodeURIComponent(url))).slice(0, 80)}`;
}

export async function cachedFetch<T>(
  url: string,
  cacheKey?: string,
  ttlMs: number = CACHE_TTL,
  options?: RequestInit,
  maxRetries: number = 3,
  signal?: AbortSignal
): Promise<T | null> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const key = cacheKey || getCacheKey(url);

  // Check sessionStorage cache
  if (typeof window !== 'undefined') {
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < ttlMs) return data as T;
      }
    } catch { /* ignore */ }
  }

  const fetchOptions: RequestInit = { ...options };
  if (signal) fetchOptions.signal = signal;

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    try {
      const res = await fetch(url, fetchOptions);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
      const data = await res.json();
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
        } catch { /* storage full */ }
      }
      return data as T;
    } catch (e: any) {
      if (e?.name === 'AbortError') throw e;
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < maxRetries - 1) {
        await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 500));
      }
    }
  }
  console.warn(`[API] Failed after ${maxRetries} retries: ${url}`, lastError);
  return null;
}

// ─── Rate limiter for Nominatim ──────────────────────────────────
let lastNominatimCall = 0;
async function nominatimThrottle(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastNominatimCall;
  if (elapsed < 1100) {
    await new Promise(r => setTimeout(r, 1100 - elapsed));
  }
  lastNominatimCall = Date.now();
}

// ─── WhereNext API (preload datasets) ────────────────────────────
let _wnDataPromise: Promise<WhereNextData> | null = null;

export function preloadWhereNextData(): Promise<WhereNextData> {
  if (_wnDataPromise) return _wnDataPromise;

  _wnDataPromise = (async (): Promise<WhereNextData> => {
    const [relocationRaw, costRaw, salaryRaw] = await Promise.all([
      cachedFetch<any>(
        'https://getwherenext.com/api/data/relocation-index',
        'wn_relocation_2026', WHERENEXT_TTL
      ),
      cachedFetch<any>(
        'https://getwherenext.com/api/data/cost-of-living',
        'wn_cost_2026', WHERENEXT_TTL
      ),
      cachedFetch<any>(
        'https://getwherenext.com/api/data/median-salaries',
        'wn_salaries_2026', WHERENEXT_TTL
      ),
    ]);

    // Parse relocation index
    const relocationArr: any[] = relocationRaw?.data || [];
    const relocation: CountryScores[] = relocationArr.map((r: any) => ({
      countryCode: (r.country_code || '').toUpperCase(),
      countryName: r.country || '',
      rank: r.rank || 0,
      overall: r.composite_score || 0,
      confidence: r.confidence || 0,
      dimensions: {
        cost: r.cost || 0,
        safety: r.safety || 0,
        healthcare: r.healthcare || 0,
        education: r.education || 0,
        career: r.career || 0,
        lifestyle: r.lifestyle || 0,
        infrastructure: r.infrastructure || 0,
      },
    }));

    // Parse cost of living
    const costArr: any[] = costRaw?.data || [];
    const costOfLiving: CostData[] = costArr.map((r: any) => ({
      countryCode: (r.country_code || '').toUpperCase(),
      monthlyEstimateUSD: r.monthly_estimate_usd || 0,
      costIndex: r.cost_index || 0,
      rank: r.rank || 0,
      subIndices: {
        grocery: r.grocery_index || 0,
        rent: r.rent_index || 0,
        utilities: r.utilities_index || 0,
        transport: r.transport_index || 0,
      },
    }));

    // Parse salaries
    const salaryArr: any[] = salaryRaw?.countries || [];
    const salaries: SalaryData[] = salaryArr.map((r: any) => ({
      countryCode: (r.code || '').toUpperCase(),
      countryName: r.name || '',
      currency: r.currency || '',
      medianGrossUSD: r.medianGrossUSD || 0,
      medianNetUSD: r.medianNetUSD || 0,
      medianNetPPP: r.medianNetUSDPPP || 0,
      monthsCovered: r.monthsCovered || 0,
      notes: r.notes || '',
    }));

    return { relocation, costOfLiving, salaries };
  })();

  return _wnDataPromise;
}

export function getCountryScores(countryCode: string, data: WhereNextData): CountryScores | null {
  if (!countryCode) return null;
  const cc = countryCode.toUpperCase();
  return data.relocation.find(r => r.countryCode === cc) || null;
}

export function getCostOfLiving(countryCode: string, data: WhereNextData): CostData | null {
  if (!countryCode) return null;
  const cc = countryCode.toUpperCase();
  return data.costOfLiving.find(r => r.countryCode === cc) || null;
}

export function getMedianSalary(countryCode: string, data: WhereNextData): SalaryData | null {
  if (!countryCode) return null;
  const cc = countryCode.toUpperCase();
  return data.salaries.find(r => r.countryCode === cc) || null;
}

// ─── Nominatim Search (PRIMARY and ONLY search) ─────────────────
export async function searchCities(query: string, signal?: AbortSignal): Promise<CitySearchResult[]> {
  if (!query.trim()) return [];
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  await nominatimThrottle();
  const data = await cachedFetch<any[]>(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=8&addressdetails=1&featuretype=city&accept-language=en`,
    `relocate_nom_search_${query.toLowerCase().trim()}`,
    CACHE_TTL,
    { headers: { 'User-Agent': 'RelocateMap/1.0 (relocatemap@app.com)', 'Accept-Language': 'en' } },
    3,
    signal
  );

  if (!data || data.length === 0) return [];

  return data
    .filter((r: any) => r.type === 'city' || r.type === 'administrative' || r.class === 'place' || r.class === 'boundary')
    .map((r: any) => {
      const city = r.address?.city || r.address?.town || r.address?.village || r.display_name?.split(',')[0] || '';
      const state = r.address?.state || '';
      const country = r.address?.country || '';
      const cc = (r.address?.country_code || '').toUpperCase();
      const displayName = [city, state, country].filter(Boolean).join(', ');
      return {
        name: displayName,
        cityHref: `nominatim://${r.lat}/${r.lon}/${encodeURIComponent(city)}/${encodeURIComponent(country)}/${cc}`,
      };
    })
    .filter((r: CitySearchResult) => r.name);
}

export function getCityDetails(cityHref: string): CityLocation | null {
  if (!cityHref.startsWith('nominatim://')) return null;
  const parts = cityHref.replace('nominatim://', '').split('/');
  const lat = parseFloat(parts[0]);
  const lon = parseFloat(parts[1]);
  const countryName = decodeURIComponent(parts[3] || '');
  const cc = parts[4] || '';
  return { latitude: lat, longitude: lon, countryName, countryCode: cc };
}

// ─── Reverse geocode (for map click) ─────────────────────────────
const VALID_PLACE_TYPES = new Set([
  'city', 'town', 'village', 'municipality',
  'administrative', 'suburb', 'borough', 'district',
]);

export async function reverseGeocode(lat: number, lon: number): Promise<CitySearchResult | null> {
  await nominatimThrottle();
  const data = await cachedFetch<any>(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=10&accept-language=en`,
    `relocate_reverse_${lat.toFixed(3)}_${lon.toFixed(3)}`,
    CACHE_TTL,
    { headers: { 'User-Agent': 'RelocateMap/1.0 (relocatemap@app.com)', 'Accept-Language': 'en' } }
  );

  if (!data || data.error) return null;

  const addr = data.address || {};
  const cityName = addr.city || addr.town || addr.village || addr.municipality || '';
  if (!cityName) return null;

  const placeType = data.type || '';
  const placeClass = data.class || '';
  const addressType = data.addresstype || '';
  const isValidType = VALID_PLACE_TYPES.has(placeType) ||
    VALID_PLACE_TYPES.has(addressType) ||
    placeClass === 'place' ||
    placeClass === 'boundary';

  if (!isValidType && !cityName) return null;

  const state = addr.state || '';
  const country = addr.country || '';
  const cc = (addr.country_code || '').toUpperCase();
  const displayName = [cityName, state, country].filter(Boolean).join(', ');
  const finalLat = data.lat ? parseFloat(data.lat) : lat;
  const finalLon = data.lon ? parseFloat(data.lon) : lon;

  return {
    name: displayName,
    cityHref: `nominatim://${finalLat}/${finalLon}/${encodeURIComponent(cityName)}/${encodeURIComponent(country)}/${cc}`,
  };
}

// ─── Pexels API (city images) ────────────────────────────────────
export async function getCityImage(cityName: string, countryName?: string): Promise<CityImage | null> {
  const cacheKey = `pexels_${cityName.toLowerCase().replace(/\s+/g, '_')}`;

  // Check sessionStorage
  if (typeof window !== 'undefined') {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch { /* ignore */ }
  }

  const queries = [
    `${cityName} city skyline`,
    `${cityName} city`,
    countryName ? `${countryName} landscape` : `${cityName}`,
  ];

  for (const q of queries) {
    try {
      const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=1&orientation=landscape`;
      const res = await fetch(url, {
        headers: { 'Authorization': PEXELS_API_KEY },
      });
      if (!res.ok) continue;
      const data = await res.json();

      if (data.photos && data.photos.length > 0) {
        const photo = data.photos[0];
        const result: CityImage = {
          landscape: photo.src?.landscape || photo.src?.large || '',
          large: photo.src?.large || '',
          small: photo.src?.small || '',
          avgColor: photo.avg_color || '#1a1a2e',
          photographer: photo.photographer || '',
          photographerUrl: photo.photographer_url || '',
          pexelsUrl: photo.url || '',
        };
        if (typeof window !== 'undefined') {
          try { sessionStorage.setItem(cacheKey, JSON.stringify(result)); } catch { /* ignore */ }
        }
        return result;
      }
    } catch { /* try next query */ }
  }
  return null;
}

// ─── Open-Meteo ──────────────────────────────────────────────────
export async function getHistoricalClimate(lat: number, lon: number): Promise<MonthlyClimate[]> {
  const year = new Date().getFullYear() - 1;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&start_date=${year}-01-01&end_date=${year}-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto`;
  const data = await cachedFetch<any>(url, `relocate_climate_${lat.toFixed(2)}_${lon.toFixed(2)}`);
  if (!data?.daily) return [];

  const temps: number[] = data.daily.temperature_2m_mean || [];
  const precips: number[] = data.daily.precipitation_sum || [];
  const dates: string[] = data.daily.time || [];

  const monthTemps: number[][] = Array.from({ length: 12 }, () => []);
  const monthPrecip: number[] = new Array(12).fill(0);

  dates.forEach((d, i) => {
    const m = parseInt(d.split('-')[1], 10) - 1;
    if (temps[i] != null && !isNaN(temps[i])) monthTemps[m].push(temps[i]);
    if (precips[i] != null && !isNaN(precips[i])) monthPrecip[m] += precips[i];
  });

  return Array.from({ length: 12 }, (_, i): MonthlyClimate => ({
    month: i + 1,
    avgTemp: monthTemps[i].length
      ? monthTemps[i].reduce((a, b) => a + b, 0) / monthTemps[i].length
      : 0,
    totalPrecip: monthPrecip[i],
  }));
}

export async function getCurrentWeather(lat: number, lon: number): Promise<CurrentWeather | null> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,weathercode,windspeed_10m&timezone=auto`;
  const data = await cachedFetch<any>(url, `relocate_weather_${lat.toFixed(2)}_${lon.toFixed(2)}`);
  if (!data?.current) return null;
  return {
    temperature: data.current.temperature_2m,
    weathercode: data.current.weathercode,
    windspeed: data.current.windspeed_10m,
  };
}

// ─── REST Countries ──────────────────────────────────────────────
export async function getCountryData(countryCode: string): Promise<CountryData | null> {
  if (!countryCode) return null;
  const data = await cachedFetch<any[]>(
    `https://restcountries.com/v3.1/alpha/${countryCode}`,
    `relocate_country_${countryCode}`
  );
  if (!data) return null;
  const c = Array.isArray(data) ? data[0] : data;
  const currencies = Object.entries(c.currencies || {});
  const curr = currencies[0] as [string, any] | undefined;
  const languages = Object.values(c.languages || {}) as string[];
  return {
    name: c.name?.common || '',
    flag: c.flag || '',
    flagSvg: c.flags?.svg || '',
    currency: curr
      ? { code: curr[0], name: curr[1].name || '', symbol: curr[1].symbol || '' }
      : { code: '', name: '', symbol: '' },
    languages,
    population: c.population || 0,
    region: c.region || '',
    timezones: c.timezones || [],
    capital: (c.capital || [])[0] || '',
    countryCode: countryCode.toUpperCase(),
  };
}

// ─── Exchange Rate ───────────────────────────────────────────────
export async function getExchangeRates(baseCurrency: string = 'USD'): Promise<ExchangeRates | null> {
  const data = await cachedFetch<any>(
    `https://open.er-api.com/v6/latest/${baseCurrency}`,
    `relocate_exchange_${baseCurrency}`,
    EXCHANGE_RATE_TTL
  );
  if (!data || data.result !== 'success') return null;
  return {
    base: data.base_code || baseCurrency,
    rates: data.rates || {},
  };
}

// ─── Nager.Date (Holidays) ───────────────────────────────────────
export async function getHolidays(year: number, countryCode: string): Promise<Holiday[]> {
  if (!countryCode) return [];
  const data = await cachedFetch<any[]>(
    `https://date.nager.at/api/v3/publicholidays/${year}/${countryCode}`,
    `relocate_holidays_${year}_${countryCode}`
  );
  if (!data || !Array.isArray(data)) return [];
  const today = new Date().toISOString().split('T')[0];
  return data
    .filter(h => h.date >= today)
    .map(h => ({ date: h.date, localName: h.localName, name: h.name }));
}

// ─── Sunrise-Sunset ──────────────────────────────────────────────
export async function getDaylight(lat: number, lon: number): Promise<DaylightData | null> {
  const data = await cachedFetch<any>(
    `https://api.sunrise-sunset.org/json?lat=${lat.toFixed(4)}&lng=${lon.toFixed(4)}&formatted=0`,
    `relocate_daylight_${lat.toFixed(2)}_${lon.toFixed(2)}`
  );
  if (!data || data.status !== 'OK') return null;
  const r = data.results;
  return {
    sunrise: new Date(r.sunrise).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    sunset: new Date(r.sunset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    dayLengthHours: (r.day_length || 0) / 3600,
  };
}
