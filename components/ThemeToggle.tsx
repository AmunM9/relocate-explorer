'use client';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
}

export default function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const dark = theme === 'dark';
  return (
    <button
      onClick={onToggle}
      className="w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:scale-105 active:scale-95"
      style={{
        background: dark ? 'rgba(12, 12, 20, 0.85)' : 'rgba(255, 255, 255, 0.85)',
        border: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
        backdropFilter: 'blur(28px)',
        boxShadow: dark ? '0 4px 16px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.08)',
      }}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark
        ? <Sun size={16} color="rgba(255,255,255,0.7)" />
        : <Moon size={16} color="#374151" />
      }
    </button>
  );
}
