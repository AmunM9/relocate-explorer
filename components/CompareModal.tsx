'use client';
import { useState, useEffect } from 'react';
import type { CityData } from '@/lib/types';
import { SCORE_DIMENSIONS } from '@/lib/constants';
import { scoreColor } from '@/lib/scoreColor';
import { useI18n } from '@/lib/i18nContext';
import {
  X, Trophy, Thermometer, CloudRain, Sun, DollarSign,
  Clock, Globe, Briefcase,
} from 'lucide-react';

interface CompareModalProps {
  cities: CityData[];
  theme: 'dark' | 'light';
  onClose: () => void;
  onRemove: (slug: string) => void;
}

// ── Metrics with objective winners ──────────────────────────────────────────
interface ObjectiveMetric {
  key: string;
  icon: React.ReactNode;
  getValue: (city: CityData) => string | null;
  getRawValue: (city: CityData) => number | null;
  higherIsBetter: boolean;
}

const OBJECTIVE_METRICS: ObjectiveMetric[] = [
  {
    key: 'monthlyCost',
    icon: <DollarSign size={12} />,
    getValue: c => c.costOfLiving ? `$${c.costOfLiving.monthlyEstimateUSD.toLocaleString()}/mo` : null,
    getRawValue: c => c.costOfLiving?.monthlyEstimateUSD ?? null,
    higherIsBetter: false,
  },
  {
    key: 'salary',
    icon: <Briefcase size={12} />,
    getValue: c => c.salary ? `$${Math.round(c.salary.medianNetUSD / 12).toLocaleString()}/mo` : null,
    getRawValue: c => c.salary ? c.salary.medianNetUSD / 12 : null,
    higherIsBetter: true,
  },
  {
    key: 'holidays',
    icon: <Sun size={12} />,
    getValue: c => c.holidays?.length ? `${c.holidays.length}` : null,
    getRawValue: c => c.holidays?.length ?? null,
    higherIsBetter: true,
  },
];

// ── Informational-only metrics (no winner) ──────────────────────────────────
interface InfoMetric {
  key: string;
  icon: React.ReactNode;
  getValue: (city: CityData) => string | null;
}

function tempRange(avg: number | null, t: any): string | null {
  if (avg === null) return null;
  if (avg < 5)  return t.compare.cold;
  if (avg < 15) return t.compare.cool;
  if (avg < 25) return t.compare.moderate;
  if (avg < 33) return t.compare.warm;
  return t.compare.hot;
}

function rainRange(mm: number | null, t: any): string | null {
  if (mm === null) return null;
  if (mm < 300)  return t.compare.dry;
  if (mm < 600)  return t.compare.semidry;
  if (mm < 1200) return t.compare.wetModerate;
  if (mm < 2000) return t.compare.wet;
  return t.compare.veryWet;
}

function tempColor(temp: number): string {
  const hue = temp < 10 ? 210 : temp < 20 ? 180 : temp < 30 ? 40 : 10;
  return `hsl(${hue},65%,55%)`;
}

// ── Divider helper ────────────────────────────────────────────────────────
function SectionDivider({ label, border, textSec }: { label: string; border: string; textSec: string }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-2">
      <div className="h-px flex-1" style={{ background: border }} />
      <span
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '9px',
          letterSpacing: '0.18em',
          textTransform: 'uppercase' as const,
          color: textSec,
        }}
      >
        {label}
      </span>
      <div className="h-px flex-1" style={{ background: border }} />
    </div>
  );
}

export default function CompareModal({ cities, theme, onClose, onRemove }: CompareModalProps) {
  const { t } = useI18n();
  const dark = theme === 'dark';

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const bg      = dark ? 'rgba(14,14,20,0.97)' : 'rgba(248,245,240,0.97)';
  const border  = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  const text    = dark ? '#F5F5F5' : '#1a1a1a';
  const textSec = dark ? '#888888' : '#666666';
  const cardBg  = dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
  const green   = '#22c55e';
  const cyan    = '#06b6d4';

  // Column sizing — mobile: no bars so values are compact, no forced min-width so 2 cities fit
  const LABEL_W  = isMobile ? 90  : 160;
  const CITY_W   = isMobile ? 105 : 130;
  // Mobile: 'max-content' so the inner wrapper expands to exactly fit all city columns,
  // making section divs and card backgrounds cover the full grid width (including 3+ city overflow).
  // For 2 cities, max-content < modal width so no scroll. For 3+, max-content > modal → scrolls.
  // Desktop: explicit numeric px so 1fr resolves correctly inside overflow-x.
  const innerMinW: string | number = isMobile
    ? 'max-content'
    : LABEL_W + cities.length * CITY_W + 40;
  const colTpl = `${LABEL_W}px repeat(${cities.length}, minmax(${CITY_W}px, 1fr))`;

  // Label style — truncate on mobile to prevent overflow
  const labelStyle: React.CSSProperties = {
    fontFamily: 'Inter, sans-serif',
    fontSize: isMobile ? '11px' : '12px',
    color: textSec,
    ...(isMobile ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : {}),
  };

  // ── QoL scores ──────────────────────────────────────────────────────────
  const hasAnyScores = cities.some(c => c.countryScores != null);

  const getScore = (city: CityData, dim: string) =>
    city.countryScores
      ? (city.countryScores.dimensions[dim as keyof typeof city.countryScores.dimensions] || 0) / 10
      : 0;

  const scoreWinner = (dim: string) => {
    if (!hasAnyScores) return null;
    let best = cities[0];
    for (const c of cities) if (getScore(c, dim) > getScore(best, dim)) best = c;
    const bestScore = getScore(best, dim);
    if (bestScore === 0) return null;
    const tied = cities.filter(c => getScore(c, dim) === bestScore);
    return tied.length > 1 ? null : best.slug;
  };

  // ── Objective metric winner ────────────────────────────────────────────
  const metricWinner = (m: ObjectiveMetric): string | null => {
    const vals = cities
      .map(c => ({ slug: c.slug, val: m.getRawValue(c) }))
      .filter(v => v.val !== null);
    if (vals.length < 2) return null;
    vals.sort((a, b) => m.higherIsBetter ? b.val! - a.val! : a.val! - b.val!);
    if (vals[0].val === vals[1].val) return null;
    return vals[0].slug;
  };

  // ── Overall winner ─────────────────────────────────────────────────────
  const cityWins: Record<string, number> = {};
  cities.forEach(c => { cityWins[c.slug] = 0; });

  if (hasAnyScores) {
    SCORE_DIMENSIONS.forEach(dim => {
      const w = scoreWinner(dim);
      if (w) cityWins[w]++;
    });
  }

  const availableObjective = OBJECTIVE_METRICS.filter(m =>
    cities.filter(c => m.getValue(c) !== null).length >= 2
  );
  availableObjective.forEach(m => {
    const w = metricWinner(m);
    if (w) cityWins[w]++;
  });

  const totalCategories =
    (hasAnyScores ? SCORE_DIMENSIONS.length : 0) + availableObjective.length;

  const sortedWins = cities
    .map(c => ({ city: c, wins: cityWins[c.slug] || 0 }))
    .sort((a, b) => b.wins - a.wins);
  const overallWinner = sortedWins[0];

  // ── Climate helpers ────────────────────────────────────────────────────
  const getAvgTemp = (c: CityData) =>
    c.climate?.length
      ? c.climate.reduce((s, m) => s + m.avgTemp, 0) / c.climate.length
      : null;
  const getTotalRain = (c: CityData) =>
    c.climate?.length
      ? c.climate.reduce((s, m) => s + m.totalPrecip, 0)
      : null;

  const hasClimate   = cities.some(c => c.climate && c.climate.length > 0);
  const hasTempChart = cities.every(c => c.climate && c.climate.length > 0);

  // ── Country info ───────────────────────────────────────────────────────
  const INFO_METRICS: InfoMetric[] = [
    {
      key: 'currentTemp',
      icon: <Thermometer size={12} />,
      getValue: c => c.currentWeather ? `${c.currentWeather.temperature.toFixed(0)}°C` : null,
    },
    {
      key: 'daylight',
      icon: <Sun size={12} />,
      getValue: c => c.daylight ? `${c.daylight.dayLengthHours.toFixed(1)}h` : null,
    },
    {
      key: 'timezone',
      icon: <Clock size={12} />,
      getValue: c => c.countryData?.timezones?.[0] ?? null,
    },
    {
      key: 'currency',
      icon: <DollarSign size={12} />,
      getValue: c =>
        c.countryData?.currency?.code
          ? `${c.countryData.currency.symbol} ${c.countryData.currency.code}`
          : null,
    },
    {
      key: 'languages',
      icon: <Globe size={12} />,
      getValue: c => c.countryData?.languages?.[0] ?? null,
    },
    {
      key: 'exchangeRate',
      icon: <DollarSign size={12} />,
      getValue: c => {
        if (!c.exchangeRates?.rates || !c.countryData?.currency?.code) return null;
        const rate = c.exchangeRates.rates[c.countryData.currency.code];
        return rate ? `1 USD = ${rate.toFixed(2)} ${c.countryData.currency.code}` : null;
      },
    },
  ];

  const availableInfo = INFO_METRICS.filter(m =>
    cities.some(c => m.getValue(c) !== null)
  );

  const cityImage = (c: CityData) =>
    c.image?.large || c.image?.landscape || c.image?.small || null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(14px)',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl"
        style={{
          background: bg,
          border: `1px solid ${border}`,
          backdropFilter: 'blur(28px)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
          animation: 'fadeInScale 0.25s ease-out',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="sticky top-0 flex items-center justify-between p-5 border-b z-10"
          style={{ background: bg, borderColor: border }}
        >
          <div>
            <h2 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '15px', color: text, margin: 0 }}>
              {t.compare.title}
            </h2>
            <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', letterSpacing: '0.1em', color: textSec, margin: '4px 0 0' }}>
              {t.compare.citiesCompared(cities.length)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl transition-colors"
            style={{ color: textSec }}
            onMouseEnter={e => (e.currentTarget.style.background = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            <X size={16} />
          </button>
        </div>

        {/* Overall winner banner */}
        {overallWinner.wins > 0 && totalCategories > 0 && (
          <div className="p-5 border-b" style={{ borderColor: border }}>
            <div
              className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.12)' }}
            >
              <Trophy size={16} style={{ color: green, flexShrink: 0 }} />
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', color: text, margin: 0 }}>
                {t.compare.leads(overallWinner.city.name, overallWinner.wins, totalCategories)}
              </p>
            </div>
          </div>
        )}

        {/* Scrollable content — all sections share one horizontal scroll context */}
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' as any }}>
        <div style={{ minWidth: innerMinW }}>

        {/* City headers */}
        <div
          className="grid gap-3 p-5 pb-3"
          style={{ gridTemplateColumns: colTpl }}
        >
          <div />
          {cities.map(c => {
            const img = cityImage(c);
            return (
              <div key={c.slug} className="text-center">
                {img && (
                  <img
                    src={img}
                    alt=""
                    className="w-full rounded-xl object-cover mb-2"
                    style={{ height: isMobile ? '60px' : '72px' }}
                    loading="lazy"
                  />
                )}
                <div style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 700,
                  fontSize: isMobile ? '13px' : '14px',
                  color: text,
                  marginBottom: '2px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {c.name}
                </div>
                <div style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '10px',
                  letterSpacing: '0.08em',
                  color: textSec,
                  marginBottom: '6px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {c.country}
                </div>
                {c.countryScores && (
                  <span style={{ fontSize: '13px', fontWeight: 800, color: scoreColor(c.countryScores.overall / 10) }}>
                    {(c.countryScores.overall / 10).toFixed(1)}/10
                  </span>
                )}
                <div className="mt-2">
                  <button
                    onClick={() => onRemove(c.slug)}
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '9px',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase' as const,
                      color: textSec,
                      border: `1px solid ${border}`,
                      background: 'transparent',
                      padding: '4px 10px',
                      borderRadius: '20px',
                      cursor: 'pointer',
                    }}
                  >
                    {t.compare.remove}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* QoL Scores */}
        {hasAnyScores && (
          <div className="px-5 pb-3">
            <SectionDivider label={t.compare.qualityOfLife} border={border} textSec={textSec} />
            <div className="space-y-1">
              {SCORE_DIMENSIONS.map(dim => {
                const w = scoreWinner(dim);
                return (
                  <div
                    key={dim}
                    className="grid items-center py-2 px-3 rounded-xl"
                    style={{ gridTemplateColumns: colTpl, gap: isMobile ? '8px' : '12px', background: cardBg }}
                  >
                    <span style={labelStyle}>
                      {t.dimensions[dim as keyof typeof t.dimensions]}
                    </span>
                    {cities.map(c => {
                      const s = getScore(c, dim);
                      const isWinner = w !== null && c.slug === w;

                      if (isMobile) {
                        return (
                          <div key={c.slug} className="text-center">
                            <span style={{
                              fontSize: '14px',
                              fontWeight: 700,
                              color: isWinner ? green : (s > 0 ? scoreColor(s) : textSec),
                            }}>
                              {s > 0 ? s.toFixed(1) : '—'}
                            </span>
                            {isWinner && s > 0 && (
                              <span style={{ display: 'block', fontSize: '8px', color: green, lineHeight: 1 }}>✓</span>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div key={c.slug} className="flex items-center gap-2">
                          <div
                            className="flex-1 h-[5px] rounded-full overflow-hidden"
                            style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${s * 10}%`,
                                background: s > 0
                                  ? `linear-gradient(90deg,${scoreColor(s)}cc,${scoreColor(s)})`
                                  : 'transparent',
                              }}
                            />
                          </div>
                          <span
                            className="text-xs w-10 text-right font-bold shrink-0"
                            style={{ color: isWinner ? green : textSec }}
                          >
                            {s > 0 ? (isWinner ? '✓ ' : '') + s.toFixed(1) : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Financial — objective winners */}
        {availableObjective.length > 0 && (
          <div className="px-5 pb-3">
            <SectionDivider label={t.compare.financial} border={border} textSec={textSec} />
            <div className="space-y-1">
              {availableObjective.map(m => {
                const w = metricWinner(m);
                return (
                  <div
                    key={m.key}
                    className="grid items-center py-2 px-3 rounded-xl"
                    style={{ gridTemplateColumns: colTpl, gap: isMobile ? '8px' : '12px', background: cardBg }}
                  >
                    <div className="flex items-center gap-1.5" style={{ overflow: 'hidden' }}>
                      <span style={{ color: cyan, opacity: 0.7, flexShrink: 0 }}>{m.icon}</span>
                      <span style={labelStyle}>
                        {t.metrics[m.key as keyof typeof t.metrics]}
                      </span>
                    </div>
                    {cities.map(c => {
                      const val = m.getValue(c);
                      const isWinner = w !== null && c.slug === w;
                      return (
                        <div key={c.slug} className="text-center">
                          <span
                            style={{
                              fontFamily: 'Inter, sans-serif',
                              fontSize: isMobile ? '11px' : '12px',
                              fontWeight: isWinner ? 700 : 500,
                              color: isWinner ? green : (val ? text : textSec),
                            }}
                          >
                            {isWinner && val ? '✓ ' : ''}{val || '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Climate — informational */}
        {hasClimate && (
          <div className="px-5 pb-3">
            <SectionDivider label={t.compare.climate} border={border} textSec={textSec} />
            <div className="space-y-1">
              {/* Average temp row */}
              {cities.some(c => getAvgTemp(c) !== null) && (
                <div
                  className="grid items-center py-2 px-3 rounded-xl"
                  style={{ gridTemplateColumns: colTpl, gap: isMobile ? '8px' : '12px', background: cardBg }}
                >
                  <div className="flex items-center gap-1.5" style={{ overflow: 'hidden' }}>
                    <span style={{ color: cyan, opacity: 0.7, flexShrink: 0 }}><Thermometer size={12} /></span>
                    <span style={labelStyle}>{t.metrics.avgTemp}</span>
                  </div>
                  {cities.map(c => {
                    const avg = getAvgTemp(c);
                    const range = tempRange(avg, t);
                    const tColor = avg !== null ? tempColor(avg) : textSec;
                    return (
                      <div key={c.slug} className="text-center">
                        <span style={{
                          fontFamily: 'Inter, sans-serif',
                          fontSize: isMobile ? '13px' : '12px',
                          fontWeight: 600,
                          color: isMobile ? tColor : text,
                        }}>
                          {avg !== null ? `${avg.toFixed(1)}°C` : '—'}
                        </span>
                        {range && (
                          <span style={{
                            display: 'block',
                            fontFamily: '"JetBrains Mono", monospace',
                            fontSize: '9px',
                            letterSpacing: '0.08em',
                            color: textSec,
                            marginTop: '1px',
                          }}>
                            {range}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {/* Rainfall row */}
              {cities.some(c => getTotalRain(c) !== null) && (
                <div
                  className="grid items-center py-2 px-3 rounded-xl"
                  style={{ gridTemplateColumns: colTpl, gap: isMobile ? '8px' : '12px' }}
                >
                  <div className="flex items-center gap-1.5" style={{ overflow: 'hidden' }}>
                    <span style={{ color: cyan, opacity: 0.7, flexShrink: 0 }}><CloudRain size={12} /></span>
                    <span style={labelStyle}>{t.metrics.rainfall}</span>
                  </div>
                  {cities.map(c => {
                    const rain = getTotalRain(c);
                    const range = rainRange(rain, t);
                    return (
                      <div key={c.slug} className="text-center">
                        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: isMobile ? '13px' : '12px', fontWeight: 600, color: text }}>
                          {rain !== null ? `${Math.round(rain)}mm` : '—'}
                        </span>
                        {range && (
                          <span style={{
                            display: 'block',
                            fontFamily: '"JetBrains Mono", monospace',
                            fontSize: '9px',
                            letterSpacing: '0.08em',
                            color: textSec,
                            marginTop: '1px',
                          }}>
                            {range}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Monthly temperature chart */}
            {hasTempChart && (
              <div className="mt-3 space-y-0.5">
                {t.months.short.map((month: string, i: number) => {
                  const temps = cities.map(c => c.climate![i]?.avgTemp ?? 0);
                  const maxTemp = Math.max(...temps);
                  return (
                    <div
                      key={month}
                      className="grid items-center py-1.5 px-3 rounded-lg"
                      style={{
                        gridTemplateColumns: colTpl,
                        gap: isMobile ? '8px' : '12px',
                        background: i % 2 === 0 ? cardBg : 'transparent',
                      }}
                    >
                      <span style={{
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: '10px',
                        letterSpacing: '0.08em',
                        color: textSec,
                      }}>
                        {month}
                      </span>
                      {cities.map(c => {
                        const temp = c.climate![i]?.avgTemp ?? 0;
                        const isBest = temp === maxTemp && cities.length > 1;
                        const color = tempColor(temp);

                        if (isMobile) {
                          return (
                            <div key={c.slug} className="text-center">
                              <span style={{
                                fontFamily: '"JetBrains Mono", monospace',
                                fontSize: '12px',
                                fontWeight: isBest ? 700 : 500,
                                color: color,
                              }}>
                                {temp.toFixed(0)}°
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div key={c.slug} className="flex items-center gap-2">
                            <div
                              className="flex-1 h-[4px] rounded-full overflow-hidden"
                              style={{ background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(5, (temp / 45) * 100)}%`,
                                  background: color,
                                  opacity: isBest ? 1 : 0.5,
                                }}
                              />
                            </div>
                            <span style={{
                              fontFamily: '"JetBrains Mono", monospace',
                              fontSize: '10px',
                              width: '28px',
                              textAlign: 'right',
                              flexShrink: 0,
                              color: isBest ? color : textSec,
                            }}>
                              {temp.toFixed(0)}°
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Country info — purely informational */}
        {availableInfo.length > 0 && (
          <div className="px-5 pb-5">
            <SectionDivider label={t.compare.countryInfo} border={border} textSec={textSec} />
            <div className="space-y-1">
              {availableInfo.map(m => (
                <div
                  key={m.key}
                  className="grid items-center py-2 px-3 rounded-xl"
                  style={{ gridTemplateColumns: colTpl, gap: isMobile ? '8px' : '12px', background: cardBg }}
                >
                  <div className="flex items-center gap-1.5" style={{ overflow: 'hidden' }}>
                    <span style={{ color: textSec, opacity: 0.6, flexShrink: 0 }}>{m.icon}</span>
                    <span style={labelStyle}>
                      {t.metrics[m.key as keyof typeof t.metrics]}
                    </span>
                  </div>
                  {cities.map(c => {
                    const val = m.getValue(c);
                    const color = m.key === 'currentTemp' && c.currentWeather
                      ? tempColor(c.currentWeather.temperature)
                      : m.key === 'currency' || m.key === 'exchangeRate'
                      ? '#f59e0b'
                      : text;
                    return (
                      <div key={c.slug} className="text-center">
                        <span style={{
                          fontFamily: 'Inter, sans-serif',
                          fontSize: isMobile ? '11px' : '12px',
                          fontWeight: 500,
                          color,
                        }}>
                          {val || '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        </div>{/* end inner min-width wrapper */}
        </div>{/* end overflow-x scroll wrapper */}
      </div>
    </div>
  );
}
