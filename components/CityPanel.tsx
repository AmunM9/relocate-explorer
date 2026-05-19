'use client';
import { X, Plus, BarChart2, MapPin, Thermometer, Sun, CloudRain, DollarSign, Users, Clock, Calendar, Globe, TrendingUp } from 'lucide-react';
import type { CityData } from '@/lib/types';
import { scoreColor } from '@/lib/scoreColor';
import { SCORE_DIMENSIONS, WEATHER_CODES } from '@/lib/constants';
import { useI18n } from '@/lib/i18nContext';
import RadarChart from './RadarChart';
import ClimateChart from './ClimateChart';
import ScoreBar from './ScoreBar';

interface CityPanelProps {
  city: CityData;
  theme: 'dark' | 'light';
  isInCompare: boolean;
  loading: boolean;
  onClose: () => void;
  onAddToCompare: (city: CityData) => void;
}


export default function CityPanel({ city, theme, isInCompare, loading, onClose, onAddToCompare }: CityPanelProps) {
  const { t } = useI18n();
  const dark = theme === 'dark';
  const bg = dark ? 'rgba(8, 8, 14, 0.92)' : 'rgba(255, 255, 255, 0.92)';
  const border = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  const text = dark ? 'rgba(255,255,255,0.9)' : '#111827';
  const textSec = dark ? 'rgba(255,255,255,0.45)' : '#6b7280';
  const cardBg = dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';

  const cs = city.countryScores;
  const overallScore = cs ? cs.overall / 10 : null;
  const radarScores: Record<string, number> = {};
  if (cs) {
    for (const dim of SCORE_DIMENSIONS) {
      radarScores[dim] = (cs.dimensions[dim] || 0) / 10;
    }
  }

  const weatherInfo = city.currentWeather
    ? WEATHER_CODES[city.currentWeather.weathercode] || { icon: '🌡️', label: '—' }
    : null;

  const exchangeRate = city.countryData?.currency?.code && city.exchangeRates?.rates
    ? city.exchangeRates.rates[city.countryData.currency.code]
    : null;

  const nextHoliday = city.holidays?.length ? city.holidays[0] : null;

  const annualAvgTemp = city.climate?.length
    ? city.climate.reduce((s, m) => s + m.avgTemp, 0) / city.climate.length : null;
  const annualPrecip = city.climate?.length
    ? city.climate.reduce((s, m) => s + m.totalPrecip, 0) : null;

  const cost = city.costOfLiving;
  const salary = city.salary;

  const bannerUrl = city.image?.landscape || city.image?.large || null;
  const bannerBg = city.image?.avgColor || (dark ? '#0f172a' : '#e2e8f0');

  return (
    <div
      className="fixed right-4 top-4 bottom-4 z-40 rounded-2xl flex flex-col overflow-hidden"
      style={{
        width: '420px', background: bg, border: `1px solid ${border}`,
        backdropFilter: 'blur(32px)', WebkitBackdropFilter: 'blur(32px)',
        boxShadow: dark ? '0 8px 48px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.03)' : '0 8px 48px rgba(0,0,0,0.12)',
        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <button onClick={onClose}
        className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:scale-110"
        style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(12px)' }}>
        <X size={14} color="rgba(255,255,255,0.8)" />
      </button>

      <div className="flex-1 overflow-y-auto">
        {/* Banner */}
        <div className="relative h-52 shrink-0" style={{ background: bannerBg }}>
          {bannerUrl ? (
            <img src={bannerUrl} alt={city.name} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${bannerBg} 0%, #1e1b4b 50%, #0c1a35 100%)` }} />
          )}
          <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${dark ? 'rgba(8,8,14,1)' : 'rgba(255,255,255,1)'} 0%, ${dark ? 'rgba(8,8,14,0.5)' : 'rgba(255,255,255,0.3)'} 50%, transparent 100%)` }} />
          <div className="absolute bottom-4 left-5 right-16">
            <h1 className="text-xl font-bold leading-tight" style={{ color: dark ? '#fff' : '#111827' }}>{city.name}</h1>
            <div className="flex items-center gap-1.5 mt-1">
              <MapPin size={11} style={{ color: dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }} />
              <p className="text-xs font-medium" style={{ color: dark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)' }}>
                {city.country}{city.countryData ? ` • ${city.countryData.region}` : ''}
              </p>
            </div>
          </div>
          {overallScore !== null && (
            <div className="absolute bottom-4 right-5 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center"
                style={{ background: `${scoreColor(overallScore)}18`, border: `1px solid ${scoreColor(overallScore)}33`, backdropFilter: 'blur(12px)' }}>
                <span className="text-xl font-extrabold leading-none" style={{ color: scoreColor(overallScore) }}>{overallScore.toFixed(1)}</span>
                <span className="text-[8px] font-semibold mt-0.5" style={{ color: `${scoreColor(overallScore)}99` }}>/10</span>
              </div>
            </div>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="p-5 space-y-5">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: cardBg }}>
              <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 12 }} />
              <div className="flex-1 space-y-2">
                <div className="skeleton" style={{ width: '70%', height: 14, borderRadius: 6 }} />
                <div className="skeleton" style={{ width: '40%', height: 10, borderRadius: 4 }} />
              </div>
            </div>
            <div className="skeleton" style={{ width: 120, height: 10, borderRadius: 4 }} />
            <div className="flex items-end justify-between gap-1.5" style={{ height: 130 }}>
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="skeleton flex-1 rounded-t-md" style={{ height: `${40 + Math.sin(i * 0.8) * 35 + 25}%`, animationDelay: `${i * 80}ms` }} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl" style={{ background: cardBg }}>
                  <div className="skeleton" style={{ width: 14, height: 14, borderRadius: 4 }} />
                  <div className="skeleton" style={{ width: 48, height: 16, borderRadius: 6 }} />
                  <div className="skeleton" style={{ width: 36, height: 8, borderRadius: 4 }} />
                </div>
              ))}
            </div>
            <div className="skeleton" style={{ width: 100, height: 10, borderRadius: 4 }} />
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-2 py-3 px-3 rounded-xl" style={{ background: cardBg }}>
                  <div className="skeleton" style={{ width: 14, height: 14, borderRadius: 4, flexShrink: 0 }} />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton" style={{ width: '55%', height: 8, borderRadius: 3 }} />
                    <div className="skeleton" style={{ width: '75%', height: 12, borderRadius: 5 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content */}
        {!loading && (
          <div className="p-5 space-y-6">
            {/* Current Weather */}
            {city.currentWeather && weatherInfo && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: cardBg }}>
                <span className="text-2xl">{weatherInfo.icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold" style={{ color: text }}>{city.currentWeather.temperature.toFixed(0)}°C — {weatherInfo.label}</p>
                  <p className="text-[11px]" style={{ color: textSec }}>{t.panel.wind(city.currentWeather.windspeed)}</p>
                </div>
                {city.daylight && (
                  <div className="text-right">
                    <p className="text-xs font-medium" style={{ color: text }}>{city.daylight.dayLengthHours.toFixed(1)}h</p>
                    <p className="text-[10px]" style={{ color: textSec }}>{t.panel.daylightLabel}</p>
                  </div>
                )}
              </div>
            )}

            {/* Quality of Life Radar */}
            {cs && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] uppercase tracking-[0.15em] font-semibold" style={{ color: textSec }}>{t.panel.qualityOfLife}</p>
                  <span className="text-[9px] px-2 py-0.5 rounded-md" style={{ background: cardBg, color: textSec }}>
                    {t.panel.countryLevel} · {t.panel.confidence(cs.confidence * 100)}
                  </span>
                </div>
                <div className="flex justify-center mb-4">
                  <RadarChart scores={radarScores} size={220} theme={theme} />
                </div>
                <div className="flex gap-2 flex-wrap">
                  {SCORE_DIMENSIONS
                    .map(dim => ({ dim, score: radarScores[dim] || 0 }))
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 4)
                    .map(({ dim, score }) => (
                      <div key={dim} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                        style={{ background: scoreColor(score) + '15', color: scoreColor(score), border: `1px solid ${scoreColor(score)}30` }}>
                        {t.dimensions[dim as keyof typeof t.dimensions]} {score.toFixed(1)}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Score Bars */}
            {cs && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-3" style={{ color: textSec }}>{t.panel.detailedScores}</p>
                <div className="space-y-2.5">
                  {SCORE_DIMENSIONS.map(dim => (
                    <ScoreBar key={dim} label={t.dimensions[dim as keyof typeof t.dimensions]} score={radarScores[dim] || 0} theme={theme} />
                  ))}
                </div>
              </div>
            )}

            {/* Climate */}
            {city.climate && city.climate.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-3" style={{ color: textSec }}>{t.panel.climateAnnual}</p>
                <ClimateChart climate={city.climate} theme={theme} />
                <div className="flex gap-2 mt-3">
                  {annualAvgTemp !== null && (
                    <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                      <div className="flex items-center justify-center gap-1.5 mb-1"><Thermometer size={12} style={{ color: '#f97316' }} /></div>
                      <p className="text-base font-bold" style={{ color: text }}>{annualAvgTemp.toFixed(0)}°C</p>
                      <p className="text-[10px]" style={{ color: textSec }}>{t.panel.avgTemp}</p>
                    </div>
                  )}
                  {annualPrecip !== null && (
                    <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                      <div className="flex items-center justify-center gap-1.5 mb-1"><CloudRain size={12} style={{ color: '#3b82f6' }} /></div>
                      <p className="text-base font-bold" style={{ color: text }}>{Math.round(annualPrecip)}mm</p>
                      <p className="text-[10px]" style={{ color: textSec }}>{t.panel.rainYear}</p>
                    </div>
                  )}
                  {city.daylight && (
                    <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                      <div className="flex items-center justify-center gap-1.5 mb-1"><Sun size={12} style={{ color: '#eab308' }} /></div>
                      <p className="text-base font-bold" style={{ color: text }}>{city.daylight.dayLengthHours.toFixed(1)}h</p>
                      <p className="text-[10px]" style={{ color: textSec }}>{t.panel.daylightLabel}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Monthly Budget Estimate */}
            {cost && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.monthlyBudget}</p>
                <div className="rounded-xl p-4" style={{ background: cardBg }}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-2xl font-extrabold" style={{ color: text }}>
                        <span className="gradient-text">${cost.monthlyEstimateUSD.toLocaleString()}</span>
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: textSec }}>{t.panel.perMonthEst}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ background: scoreColor((100 - cost.costIndex) / 10) + '18', color: scoreColor((100 - cost.costIndex) / 10) }}>
                        {t.panel.cheapest(cost.rank)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 mt-3 pt-3" style={{ borderTop: `1px solid ${border}` }}>
                    {([
                      { key: 'grocery', label: t.panel.groceries, val: cost.subIndices.grocery },
                      { key: 'rent', label: t.panel.rent, val: cost.subIndices.rent },
                      { key: 'utilities', label: t.panel.utilities, val: cost.subIndices.utilities },
                      { key: 'transport', label: t.panel.transport, val: cost.subIndices.transport },
                    ] as const).map(item => (
                      <div key={item.key}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-medium" style={{ color: textSec }}>{item.label}</span>
                          <span className="text-[11px] font-semibold" style={{ color: item.val > 60 ? '#22c55e' : item.val > 30 ? '#eab308' : '#f43f5e' }}>
                            {item.val > 60 ? t.panel.affordable : item.val > 30 ? t.panel.ratingModerate : t.panel.expensive}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                          <div className="h-full rounded-full transition-all duration-700" style={{
                            width: `${Math.max(5, item.val)}%`,
                            background: item.val > 60 ? '#22c55e' : item.val > 30 ? '#eab308' : '#f43f5e',
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  {exchangeRate && city.countryData?.currency && (
                    <div className="mt-3 pt-3 flex items-center justify-between" style={{ borderTop: `1px solid ${border}` }}>
                      <span className="text-xs" style={{ color: textSec }}>{t.panel.exchangeRate}</span>
                      <span className="text-xs font-semibold" style={{ color: text }}>1 USD = {exchangeRate.toFixed(2)} {city.countryData.currency.code}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Median Salary */}
            {salary && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.medianSalary}</p>
                <div className="rounded-xl p-4" style={{ background: cardBg }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-extrabold" style={{ color: text }}>
                        <span className="gradient-text">${Math.round(salary.medianNetUSD / 12).toLocaleString()}</span>
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: textSec }}>{t.panel.perMonthNet}</p>
                    </div>
                    <div className="text-right">
                      <TrendingUp size={20} style={{ color: '#22c55e', opacity: 0.6 }} />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 space-y-2" style={{ borderTop: `1px solid ${border}` }}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: textSec }}>{t.panel.grossAnnual}</span>
                      <span className="text-xs font-semibold" style={{ color: '#06b6d4' }}>${salary.medianGrossUSD.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: textSec }}>{t.panel.netAnnual}</span>
                      <span className="text-xs font-semibold" style={{ color: '#06b6d4' }}>${salary.medianNetUSD.toLocaleString()}</span>
                    </div>
                    {salary.monthsCovered > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: textSec }}>{t.panel.coversLocalCosts}</span>
                        <span className="text-xs font-bold" style={{ color: salary.monthsCovered >= 12 ? '#22c55e' : salary.monthsCovered >= 6 ? '#eab308' : '#f43f5e' }}>
                          {t.panel.monthsCovered(salary.monthsCovered)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Country Info */}
            {city.countryData && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.countryInfo}</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: <Globe size={12} />, label: t.panel.capital, value: city.countryData.capital || '—' },
                    { icon: <DollarSign size={12} />, label: t.panel.currency, value: city.countryData.currency.code ? `${city.countryData.currency.symbol} ${city.countryData.currency.code}` : '—' },
                    { icon: <Users size={12} />, label: t.panel.language, value: city.countryData.languages[0] || '—' },
                    { icon: <Clock size={12} />, label: t.panel.timezone, value: city.countryData.timezones[0] || '—' },
                    { icon: <Sun size={12} />, label: t.panel.sunrise, value: city.daylight ? `${city.daylight.sunrise} — ${city.daylight.sunset}` : '—' },
                    { icon: <Calendar size={12} />, label: t.panel.nextHoliday, value: nextHoliday ? nextHoliday.localName : '—' },
                  ].map(item => (
                    <div key={item.label} className="rounded-xl p-3" style={{ background: cardBg }}>
                      <div className="flex items-center gap-1.5 mb-1.5" style={{ color: textSec }}>
                        {item.icon}
                        <span className="text-[9px] uppercase tracking-wider font-medium">{item.label}</span>
                      </div>
                      <p className="text-xs font-semibold truncate" style={{ color: text }}>{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Photo credit */}
            {city.image?.photographer && (
              <p className="text-[10px] text-center" style={{ color: textSec }}>
                📸 {t.panel.photoBy}{' '}
                <a href={city.image.photographerUrl} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{city.image.photographer}</a>
                {' · '}
                <a href={city.image.pexelsUrl} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>Pexels</a>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 shrink-0" style={{ borderTop: `1px solid ${border}` }}>
        <button onClick={() => !isInCompare && onAddToCompare(city)} disabled={isInCompare}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all"
          style={{
            background: isInCompare ? (dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)') : 'linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%)',
            color: isInCompare ? textSec : '#fff',
            cursor: isInCompare ? 'default' : 'pointer',
            boxShadow: isInCompare ? 'none' : '0 4px 16px rgba(139,92,246,0.3)',
          }}>
          {isInCompare ? <><BarChart2 size={14} /> {t.panel.inCompare}</> : <><Plus size={14} /> {t.panel.addCompare}</>}
        </button>
      </div>
    </div>
  );
}
