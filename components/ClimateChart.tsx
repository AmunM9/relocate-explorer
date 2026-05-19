'use client';
import type { MonthlyClimate } from '@/lib/types';
import { MONTH_LABELS } from '@/lib/constants';

interface ClimateChartProps {
  climate: MonthlyClimate[];
  theme?: 'dark' | 'light';
}

export default function ClimateChart({ climate, theme = 'dark' }: ClimateChartProps) {
  if (!climate.length) return null;

  const temps = climate.map(m => m.avgTemp);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const range = maxT - minT || 1;

  const W = 380;
  const H = 90;
  const barGap = 4;
  const barW = (W - barGap * 12) / 12;

  const dark = theme === 'dark';
  const labelColor = dark ? 'rgba(255,255,255,0.45)' : '#6b7280';

  // Temperature to color gradient (cool blue → warm orange)
  const tempColor = (t: number) => {
    const norm = (t - minT) / range;
    if (norm < 0.3) return `hsl(210, 70%, ${45 + norm * 30}%)`;
    if (norm < 0.6) return `hsl(${210 - (norm - 0.3) * 300}, 65%, 55%)`;
    return `hsl(${210 - norm * 190}, 75%, ${50 + (1 - norm) * 15}%)`;
  };

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${W} ${H + 24}`} style={{ overflow: 'visible' }}>
        <defs>
          {climate.map((m, i) => {
            const color = tempColor(m.avgTemp);
            return (
              <linearGradient key={i} id={`bar-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.9" />
                <stop offset="100%" stopColor={color} stopOpacity="0.4" />
              </linearGradient>
            );
          })}
        </defs>

        {climate.map((m, i) => {
          const h = ((m.avgTemp - minT) / range) * H * 0.75 + H * 0.15;
          const x = i * (barW + barGap) + barGap / 2;
          const y = H - h;

          return (
            <g key={i}>
              <rect
                x={x} y={y} width={barW} height={h}
                rx={barW / 2}
                fill={`url(#bar-grad-${i})`}
                style={{
                  transition: 'all 0.5s ease',
                  transitionDelay: `${i * 40}ms`,
                }}
              />
              {/* Temperature label on top */}
              <text
                x={x + barW / 2} y={y - 4}
                textAnchor="middle" fontSize="7" fontWeight="600"
                fill={dark ? 'rgba(255,255,255,0.5)' : '#6b7280'}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {m.avgTemp.toFixed(0)}°
              </text>
              {/* Month label */}
              <text
                x={x + barW / 2} y={H + 14}
                textAnchor="middle" fontSize="8" fontWeight="500"
                fill={labelColor}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {MONTH_LABELS[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
