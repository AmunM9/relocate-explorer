export const CACHE_TTL = 3600000; // 1 hour in ms

// WhereNext 7 dimensions
export const SCORE_DIMENSIONS = [
  'cost',
  'safety',
  'healthcare',
  'education',
  'career',
  'lifestyle',
  'infrastructure',
] as const;

export type ScoreDimension = typeof SCORE_DIMENSIONS[number];

// Full labels (used by CityBottomSheet until fully migrated to i18n)
export const DIMENSION_FULL_LABELS: Record<ScoreDimension, string> = {
  cost: 'Cost of Living',
  safety: 'Safety',
  healthcare: 'Healthcare',
  education: 'Education',
  career: 'Career',
  lifestyle: 'Lifestyle',
  infrastructure: 'Infrastructure',
};

export const WEATHER_CODES: Record<number, { icon: string; label: string }> = {
  0: { icon: '☀️', label: 'Clear' },
  1: { icon: '🌤️', label: 'Mostly Clear' },
  2: { icon: '⛅', label: 'Partly Cloudy' },
  3: { icon: '☁️', label: 'Overcast' },
  45: { icon: '🌫️', label: 'Fog' },
  48: { icon: '🌫️', label: 'Fog' },
  51: { icon: '🌦️', label: 'Light Drizzle' },
  53: { icon: '🌦️', label: 'Drizzle' },
  55: { icon: '🌧️', label: 'Heavy Drizzle' },
  61: { icon: '🌧️', label: 'Light Rain' },
  63: { icon: '🌧️', label: 'Rain' },
  65: { icon: '🌧️', label: 'Heavy Rain' },
  71: { icon: '🌨️', label: 'Light Snow' },
  73: { icon: '🌨️', label: 'Snow' },
  75: { icon: '❄️', label: 'Heavy Snow' },
  80: { icon: '🌦️', label: 'Showers' },
  81: { icon: '🌧️', label: 'Showers' },
  82: { icon: '⛈️', label: 'Heavy Showers' },
  95: { icon: '⛈️', label: 'Thunderstorm' },
  96: { icon: '⛈️', label: 'Thunderstorm' },
  99: { icon: '⛈️', label: 'Thunderstorm' },
};

export const MONTH_LABELS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
