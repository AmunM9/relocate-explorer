import { scoreColor } from '@/lib/scoreColor';

interface ScoreBarProps {
  label: string;
  score: number;
  theme?: 'dark' | 'light';
}

export default function ScoreBar({ label, score, theme = 'dark' }: ScoreBarProps) {
  const color = scoreColor(score);
  const pct = (score / 10) * 100;
  const dark = theme === 'dark';
  const textSec = dark ? 'rgba(255,255,255,0.5)' : '#6b7280';
  const noData = score === 0;

  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] w-28 shrink-0 truncate font-medium" style={{ color: textSec }}>{label}</span>
      <div className="flex-1 h-[5px] rounded-full overflow-hidden" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
        {!noData && (
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(90deg, ${color}cc, ${color})`,
              transition: 'width 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)',
              boxShadow: `0 0 8px ${color}40`,
            }}
          />
        )}
      </div>
      <span className="text-[11px] font-bold w-8 text-right shrink-0" style={{ color: noData ? textSec : color }}>
        {noData ? 'N/A' : score.toFixed(1)}
      </span>
    </div>
  );
}
