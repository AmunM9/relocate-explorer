'use client';
import { useEffect, useState } from 'react';
import { scoreColor } from '@/lib/scoreColor';
import { SCORE_DIMENSIONS } from '@/lib/constants';
import { useI18n } from '@/lib/i18nContext';

interface RadarChartProps {
  scores: Record<string, number>;
  size?: number;
  theme?: 'dark' | 'light';
}

export default function RadarChart({ scores, size = 220, theme = 'dark' }: RadarChartProps) {
  const { t } = useI18n();
  const [animated, setAnimated] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 100); return () => clearTimeout(t); }, []);

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.30;
  const n = SCORE_DIMENSIONS.length;

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const point = (i: number, val: number): [number, number] => {
    const a = angleFor(i);
    const dist = (val / 10) * r;
    return [cx + Math.cos(a) * dist, cy + Math.sin(a) * dist];
  };

  const dataPoints = SCORE_DIMENSIONS.map((dim, i) => point(i, animated ? (scores[dim] || 0) : 0));
  const polygonStr = dataPoints.map(p => p.join(',')).join(' ');

  const dark = theme === 'dark';
  const axisColor = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  const labelColor = dark ? 'rgba(255,255,255,0.55)' : '#6b7280';

  const gradId = `radar-grad-${size}`;

  // Per-label offset: push labels further on the sides where they'd overlap
  const getLabelOffset = (i: number): number => {
    const a = angleFor(i);
    const cosA = Math.cos(a);
    // Extra offset for near-horizontal labels (|cos| close to 1)
    return r + 18 + Math.abs(cosA) * 8;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      overflow="visible"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="radar-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.8" />
        </linearGradient>
        <filter id="radar-glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background rings */}
      {[2, 4, 6, 8, 10].map(v => (
        <polygon
          key={v}
          fill="none"
          stroke={axisColor}
          strokeWidth="0.5"
          points={SCORE_DIMENSIONS.map((_, i) => point(i, v).join(',')).join(' ')}
        />
      ))}

      {/* Axis lines */}
      {SCORE_DIMENSIONS.map((_, i) => {
        const [px, py] = point(i, 10);
        return <line key={i} x1={cx} y1={cy} x2={px} y2={py} stroke={axisColor} strokeWidth="0.5" />;
      })}

      {/* Data polygon */}
      <polygon
        fill={`url(#${gradId})`}
        stroke="url(#radar-stroke)"
        strokeWidth="1.5"
        points={polygonStr}
        style={{ transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        filter="url(#radar-glow)"
      />

      {/* Data points */}
      {animated && dataPoints.map(([px, py], i) => {
        const score = scores[SCORE_DIMENSIONS[i]] || 0;
        return (
          <g key={i}>
            <circle cx={px} cy={py} r={4} fill={scoreColor(score)} opacity={0.3} />
            <circle cx={px} cy={py} r={2.5} fill={scoreColor(score)} stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" />
          </g>
        );
      })}

      {/* Labels — overflow:visible prevents clipping at SVG edges */}
      {SCORE_DIMENSIONS.map((dim, i) => {
        const a = angleFor(i);
        const offset = getLabelOffset(i);
        const lx = cx + Math.cos(a) * offset;
        const ly = cy + Math.sin(a) * offset;
        // Anchor by horizontal position relative to center
        const anchor = lx < cx - 4 ? 'end' : lx > cx + 4 ? 'start' : 'middle';
        const label = t.dimensionsShort[dim as keyof typeof t.dimensionsShort];
        return (
          <text
            key={i}
            x={lx}
            y={ly}
            textAnchor={anchor}
            dominantBaseline="middle"
            fontSize="9.5"
            fill={labelColor}
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight="500"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}
