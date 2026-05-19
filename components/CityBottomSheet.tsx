'use client';
import { useRef, useState } from 'react';
import { X, Thermometer, Sun, CloudRain, DollarSign, Users, Clock, Calendar, Globe, TrendingUp, Plus, Trash2 } from 'lucide-react';
import type { CityData } from '@/lib/types';
import { scoreColor } from '@/lib/scoreColor';
import { SCORE_DIMENSIONS, WEATHER_CODES } from '@/lib/constants';
import { useI18n } from '@/lib/i18nContext';
import RadarChart from './RadarChart';
import ScoreBar from './ScoreBar';
import ClimateChart from './ClimateChart';

interface CityBottomSheetProps {
  city: CityData;
  theme: 'dark' | 'light';
  isInCompare: boolean;
  loading: boolean;
  onClose: () => void;
  onAddToCompare: (city: CityData) => void;
  onRemoveFromCompare: (slug: string) => void;
}

type SheetState = 'half' | 'expanded';

export default function CityBottomSheet({
  city, theme, isInCompare, loading,
  onClose, onAddToCompare, onRemoveFromCompare,
}: CityBottomSheetProps) {
  const { t } = useI18n();
  const [sheetState, setSheetState] = useState<SheetState>('half');
  const startY = useRef(0);
  const startState = useRef<SheetState>('half');

  const dark = theme === 'dark';
  const bg = dark ? 'rgba(8,8,14,0.97)' : 'rgba(255,255,255,0.97)';
  const border = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  const text = dark ? 'rgba(255,255,255,0.9)' : '#111827';
  const textSec = dark ? 'rgba(255,255,255,0.45)' : '#6b7280';
  const cardBg = dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';

  const heightMap: Record<SheetState, string> = { half: '55%', expanded: '92%' };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInCompare) onRemoveFromCompare(city.slug);
    else onAddToCompare(city);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
    startState.current = sheetState;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientY - startY.current;
    if (diff < -50) {
      if (startState.current === 'half') setSheetState('expanded');
    } else if (diff > 50) {
      if (startState.current === 'expanded') setSheetState('half');
      else onClose();
    }
  };

  const cs = city.countryScores;
  const overallScore = cs ? cs.overall / 10 : null;
  const radarScores: Record<string, number> = {};
  if (cs) for (const dim of SCORE_DIMENSIONS) radarScores[dim] = (cs.dimensions[dim] || 0) / 10;

  const weatherInfo = city.currentWeather
    ? WEATHER_CODES[city.currentWeather.weathercode] || { icon: '🌡️', label: '—' } : null;
  const exchangeRate = city.countryData?.currency?.code && city.exchangeRates?.rates
    ? city.exchangeRates.rates[city.countryData.currency.code] : null;
  const nextHoliday = city.holidays?.length ? city.holidays[0] : null;
  const annualAvgTemp = city.climate?.length
    ? city.climate.reduce((s, m) => s + m.avgTemp, 0) / city.climate.length : null;
  const annualPrecip = city.climate?.length
    ? city.climate.reduce((s, m) => s + m.totalPrecip, 0) : null;
  const cost = city.costOfLiving;
  const salary = city.salary;

  return (
    <div
        className="fixed bottom-0 left-0 right-0 z-40 rounded-t-2xl transition-all duration-300 ease-out flex flex-col"
        style={{
          height: heightMap[sheetState],
          background: bg,
          borderTop: `1px solid ${border}`,
          borderLeft: `1px solid ${border}`,
          borderRight: `1px solid ${border}`,
          backdropFilter: 'blur(32px)',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.4)',
        }}
      >
        {/* Drag handle + header */}
        <div
          className="flex flex-col items-center pt-2.5 shrink-0 cursor-grab"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={() => setSheetState(sheetState === 'half' ? 'expanded' : 'half')}
        >
          <div className="w-10 h-1 rounded-full mb-3" style={{ background: dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)' }} />

          <div className="flex items-center justify-between w-full px-4 pb-3" style={{ borderBottom: `1px solid ${border}` }}>
            {/* Left: thumbnail + name */}
            <div className="flex items-center gap-3 min-w-0">
              {city.image?.small && (
                <img src={city.image.small} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
              )}
              <div className="min-w-0">
                <h2 className="font-bold text-sm truncate" style={{ color: text }}>{city.name}</h2>
                <p className="text-xs truncate" style={{ color: textSec }}>
                  {city.country}
                  {weatherInfo && <span className="ml-2">{weatherInfo.icon} {city.currentWeather?.temperature.toFixed(0)}°C</span>}
                </p>
              </div>
            </div>

            {/* Right: score + compare toggle + close */}
            <div className="flex items-center gap-2 shrink-0 ml-3">
              {overallScore !== null && (
                <span className="text-base font-extrabold" style={{ color: scoreColor(overallScore) }}>
                  {overallScore.toFixed(1)}
                </span>
              )}

              {/* Compare toggle pill */}
              <button
                onClick={handleToggleCompare}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all active:scale-95"
                style={isInCompare ? {
                  background: dark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.25)',
                  color: '#ef4444',
                } : {
                  background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
                  border: '1px solid transparent',
                  color: '#fff',
                  boxShadow: '0 2px 10px rgba(139,92,246,0.35)',
                }}
              >
                {isInCompare
                  ? <><Trash2 size={12} /><span>Quitar</span></>
                  : <><Plus size={12} /><span>Comparar</span></>}
              </button>

              {/* Close */}
              <button
                onClick={(e) => { e.stopPropagation(); onClose(); }}
                className="w-7 h-7 flex items-center justify-center rounded-lg shrink-0"
                style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }}
              >
                <X size={14} style={{ color: textSec }} />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-5">
          {loading ? (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-44 h-44 rounded-full animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
              </div>
              {[1,2,3,4,5,6,7].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-24 h-3 rounded-full animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
                  <div className="flex-1 h-1.5 rounded-full animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
                  <div className="w-8 h-3 rounded-full animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
                </div>
              ))}
              <div className="h-28 rounded-xl animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
              <div className="h-24 rounded-xl animate-pulse" style={{ background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
            </div>
          ) : (
            <>
              {cs && (
                <div className="flex justify-center pt-1">
                  <RadarChart scores={radarScores} size={190} theme={theme} />
                </div>
              )}

              {cs && (
                <div className="space-y-2">
                  {SCORE_DIMENSIONS.map(dim => (
                    <ScoreBar key={dim} label={t.dimensions[dim as keyof typeof t.dimensions]} score={radarScores[dim] || 0} theme={theme} />
                  ))}
                </div>
              )}

              {city.climate && city.climate.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-3" style={{ color: textSec }}>{t.panel.climateAnnual}</p>
                  <ClimateChart climate={city.climate} theme={theme} />
                  <div className="flex gap-2 mt-3">
                    {annualAvgTemp !== null && (
                      <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                        <Thermometer size={12} className="mx-auto mb-1" style={{ color: '#f97316' }} />
                        <p className="text-sm font-bold" style={{ color: text }}>{annualAvgTemp.toFixed(0)}°C</p>
                        <p className="text-[9px]" style={{ color: textSec }}>{t.panel.avgTemp}</p>
                      </div>
                    )}
                    {annualPrecip !== null && (
                      <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                        <CloudRain size={12} className="mx-auto mb-1" style={{ color: '#3b82f6' }} />
                        <p className="text-sm font-bold" style={{ color: text }}>{Math.round(annualPrecip)}mm</p>
                        <p className="text-[9px]" style={{ color: textSec }}>{t.panel.rainYear}</p>
                      </div>
                    )}
                    {city.daylight && (
                      <div className="flex-1 rounded-xl p-3 text-center" style={{ background: cardBg }}>
                        <Sun size={12} className="mx-auto mb-1" style={{ color: '#eab308' }} />
                        <p className="text-sm font-bold" style={{ color: text }}>{city.daylight.dayLengthHours.toFixed(1)}h</p>
                        <p className="text-[9px]" style={{ color: textSec }}>{t.panel.daylightLabel}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {cost && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.monthlyBudget}</p>
                  <div className="rounded-xl p-4" style={{ background: cardBg }}>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-xl font-extrabold"><span className="gradient-text">${cost.monthlyEstimateUSD.toLocaleString()}</span></p>
                        <p className="text-[11px] mt-0.5" style={{ color: textSec }}>{t.panel.perMonthEst}</p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ background: scoreColor((100 - cost.costIndex) / 10) + '18', color: scoreColor((100 - cost.costIndex) / 10) }}>
                        {t.panel.cheapest(cost.rank)}
                      </span>
                    </div>
                    <div className="space-y-2 pt-3" style={{ borderTop: `1px solid ${border}` }}>
                      {([
                        { key: 'grocery',   label: t.panel.groceries, val: cost.subIndices.grocery },
                        { key: 'rent',      label: t.panel.rent,      val: cost.subIndices.rent },
                        { key: 'utilities', label: t.panel.utilities,  val: cost.subIndices.utilities },
                        { key: 'transport', label: t.panel.transport,  val: cost.subIndices.transport },
                      ] as const).map(item => (
                        <div key={item.key}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium" style={{ color: textSec }}>{item.label}</span>
                            <span className="text-[11px] font-semibold" style={{ color: item.val > 60 ? '#22c55e' : item.val > 30 ? '#eab308' : '#f43f5e' }}>
                              {item.val > 60 ? t.panel.affordable : item.val > 30 ? t.panel.ratingModerate : t.panel.expensive}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                            <div className="h-full rounded-full" style={{ width: `${Math.max(5, item.val)}%`, background: item.val > 60 ? '#22c55e' : item.val > 30 ? '#eab308' : '#f43f5e' }} />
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

              {salary && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.medianSalary}</p>
                  <div className="rounded-xl p-4" style={{ background: cardBg }}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xl font-extrabold"><span className="gradient-text">${Math.round(salary.medianNetUSD / 12).toLocaleString()}</span></p>
                        <p className="text-[11px] mt-0.5" style={{ color: textSec }}>{t.panel.perMonthNet}</p>
                      </div>
                      <TrendingUp size={18} style={{ color: '#22c55e', opacity: 0.6 }} />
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

              {city.countryData && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-2" style={{ color: textSec }}>{t.panel.countryInfo}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { icon: <Globe size={12} />,    label: t.panel.capital,     value: city.countryData.capital || '—' },
                      { icon: <DollarSign size={12} />, label: t.panel.currency,  value: city.countryData.currency.code ? `${city.countryData.currency.symbol} ${city.countryData.currency.code}` : '—' },
                      { icon: <Users size={12} />,    label: t.panel.language,    value: city.countryData.languages[0] || '—' },
                      { icon: <Clock size={12} />,    label: t.panel.timezone,    value: city.countryData.timezones[0] || '—' },
                      { icon: <Sun size={12} />,      label: t.panel.sunrise,     value: city.daylight ? `${city.daylight.sunrise} — ${city.daylight.sunset}` : '—' },
                      { icon: <Calendar size={12} />, label: t.panel.nextHoliday, value: nextHoliday ? nextHoliday.localName : '—' },
                    ]).map(item => (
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

              {city.image?.photographer && (
                <p className="text-[10px] text-center pb-2" style={{ color: textSec }}>
                  📸 {t.panel.photoBy}{' '}
                  <a href={city.image.photographerUrl} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{city.image.photographer}</a>
                  {' · '}
                  <a href={city.image.pexelsUrl} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>Pexels</a>
                </p>
              )}
            </>
          )}
        </div>
      </div>
  );
}
