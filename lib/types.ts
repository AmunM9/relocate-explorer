// ─── Search ──────────────────────────────────────────────────────
export interface CitySearchResult {
  name: string;           // "Bogotá, Capital District, Colombia"
  cityHref: string;       // nominatim://lat/lon/city/country
}

export interface CityLocation {
  latitude: number;
  longitude: number;
  countryName: string;
  countryCode: string;
}

// ─── WhereNext Country Scores ────────────────────────────────────
export interface CountryScores {
  countryCode: string;
  countryName: string;
  rank: number;
  overall: number;          // 0-100 composite score
  confidence: number;       // 0-1
  dimensions: {
    cost: number;           // 0-100
    safety: number;
    healthcare: number;
    education: number;
    career: number;
    lifestyle: number;
    infrastructure: number;
  };
}

// ─── WhereNext Cost of Living ────────────────────────────────────
export interface CostData {
  countryCode: string;
  monthlyEstimateUSD: number;
  costIndex: number;        // 0-100+
  rank: number;
  subIndices: {
    grocery: number;
    rent: number;
    utilities: number;
    transport: number;
  };
}

// ─── WhereNext Median Salary ─────────────────────────────────────
export interface SalaryData {
  countryCode: string;
  countryName: string;
  currency: string;
  medianGrossUSD: number;
  medianNetUSD: number;
  medianNetPPP: number;
  monthsCovered: number;    // How many months of local cost of living the net salary covers
  notes: string;
}

// ─── Preloaded WhereNext Data ────────────────────────────────────
export interface WhereNextData {
  relocation: CountryScores[];
  costOfLiving: CostData[];
  salaries: SalaryData[];
}

// ─── Climate ─────────────────────────────────────────────────────
export interface MonthlyClimate {
  month: number;            // 1-12
  avgTemp: number;          // °C
  totalPrecip: number;      // mm
}

export interface CurrentWeather {
  temperature: number;
  weathercode: number;
  windspeed: number;
}

// ─── Country ─────────────────────────────────────────────────────
export interface CountryData {
  name: string;
  flag: string;             // emoji
  flagSvg: string;          // URL
  currency: { code: string; name: string; symbol: string };
  languages: string[];
  population: number;
  region: string;
  timezones: string[];
  capital: string;
  countryCode: string;      // "BR"
}

// ─── Holidays ────────────────────────────────────────────────────
export interface Holiday {
  date: string;             // "2026-06-19"
  localName: string;
  name: string;
}

// ─── Daylight ────────────────────────────────────────────────────
export interface DaylightData {
  sunrise: string;
  sunset: string;
  dayLengthHours: number;
}

// ─── Exchange Rates ──────────────────────────────────────────────
export interface ExchangeRates {
  base: string;
  rates: Record<string, number>;
}

// ─── City Image (Pexels) ─────────────────────────────────────────
export interface CityImage {
  landscape: string;        // URL
  large: string;
  small: string;
  avgColor: string;         // hex for placeholder bg
  photographer: string;
  photographerUrl: string;
  pexelsUrl: string;
}

// ─── Aggregate City Data ─────────────────────────────────────────
export interface CityData {
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  countryScores: CountryScores | null;
  costOfLiving: CostData | null;
  salary: SalaryData | null;
  climate: MonthlyClimate[] | null;
  currentWeather: CurrentWeather | null;
  countryData: CountryData | null;
  exchangeRates: ExchangeRates | null;
  holidays: Holiday[] | null;
  daylight: DaylightData | null;
  image: CityImage | null;
}
