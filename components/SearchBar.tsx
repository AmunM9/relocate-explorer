'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Loader2, MapPin, X } from 'lucide-react';
import type { CitySearchResult } from '@/lib/types';
import { searchCities } from '@/lib/api';
import { useI18n } from '@/lib/i18nContext';

interface SearchBarProps {
  theme: 'dark' | 'light';
  onCitySelect: (result: CitySearchResult) => void;
  isLoading?: boolean;
}

export default function SearchBar({ theme, onCitySelect, isLoading = false }: SearchBarProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CitySearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const dark = theme === 'dark';

  const doSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setOpen(false);
      setSearching(false);
      return;
    }

    // Cancel any in-flight request
    if (abortRef.current) {
      abortRef.current.abort();
    }

    // Create new AbortController for this request
    const controller = new AbortController();
    abortRef.current = controller;

    // Track request sequence
    const thisRequestId = ++requestIdRef.current;

    setSearching(true);
    try {
      const r = await searchCities(trimmed, controller.signal);

      // Stale response guard: only update if this is still the latest request
      if (thisRequestId !== requestIdRef.current) return;

      setResults(r);
      setOpen(r.length > 0);
      setSelectedIndex(-1);
    } catch (e: any) {
      // Ignore aborted requests silently
      if (e?.name === 'AbortError') return;
      // Also guard stale errors
      if (thisRequestId !== requestIdRef.current) return;
      setResults([]);
      setOpen(false);
    } finally {
      // Only clear searching if this is still the latest request
      if (thisRequestId === requestIdRef.current) {
        setSearching(false);
      }
    }
  }, []);

  // Debounced search — 500ms to avoid rapid-fire requests
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    // If query is empty, clear immediately (no debounce needed)
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      setSearching(false);
      // Cancel any in-flight request
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      return;
    }

    // Min 2 chars before searching
    if (query.trim().length < 2) return;

    setSearching(true); // Show spinner immediately for feedback
    debounceRef.current = setTimeout(() => doSearch(query), 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, doSearch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (result: CitySearchResult) => {
    // Cancel any pending search
    if (abortRef.current) abortRef.current.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setOpen(false);
    setQuery('');
    setResults([]);
    setSearching(false);
    onCitySelect(result);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const clearSearch = () => {
    if (abortRef.current) abortRef.current.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQuery('');
    setResults([]);
    setOpen(false);
    setSearching(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      {/* Search Input */}
      <div
        className="flex items-center gap-3 px-4 rounded-xl transition-all"
        style={{
          height: '48px',
          background: dark ? 'rgba(14, 14, 14, 0.88)' : 'rgba(255, 255, 255, 0.88)',
          border: `1px solid ${open ? (dark ? 'rgba(245,245,245,0.2)' : 'rgba(0,0,0,0.2)') : (dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)')}`,
          backdropFilter: 'blur(28px)',
          boxShadow: open
            ? '0 8px 32px rgba(0,0,0,0.4)'
            : '0 4px 20px rgba(0,0,0,0.2)',
        }}
      >
        {(searching || isLoading) ? (
          <Loader2 size={15} className="animate-spin shrink-0" style={{ color: 'rgba(245,245,245,0.5)' }} />
        ) : (
          <Search size={15} className="shrink-0" style={{ color: dark ? 'rgba(255,255,255,0.3)' : '#9ca3af' }} />
        )}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={t.search.placeholder}
          className="bg-transparent outline-none text-sm w-full"
          style={{
            color: dark ? '#F5F5F5' : '#111827',
            caretColor: '#F5F5F5',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 400,
          }}
        />
        {query && (
          <button onClick={clearSearch} className="shrink-0 p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X size={14} style={{ color: dark ? 'rgba(255,255,255,0.4)' : '#9ca3af' }} />
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {open && results.length > 0 && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden z-[60]"
          style={{
            background: dark ? 'rgba(14,14,14,0.97)' : 'rgba(255, 255, 255, 0.98)',
            border: `1px solid ${dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'}`,
            backdropFilter: 'blur(28px)',
            boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          <div className="px-3 py-2">
            <span
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '9px',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: dark ? '#3a3a3a' : '#9ca3af',
              }}
            >
              {t.search.results}
            </span>
          </div>
          {results.map((r, i) => {
            const parts = r.name.split(', ');
            const cityName = parts[0] || '';
            const rest = parts.slice(1).join(', ');
            const isSelected = i === selectedIndex;
            return (
              <button
                key={i}
                onMouseDown={() => handleSelect(r)}
                onMouseEnter={() => setSelectedIndex(i)}
                className="w-full text-left px-3 py-2.5 flex items-center gap-3 transition-all"
                style={{
                  background: isSelected
                    ? (dark ? 'rgba(245,245,245,0.05)' : 'rgba(0,0,0,0.04)')
                    : 'transparent',
                  borderBottom: i < results.length - 1
                    ? `1px solid ${dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}`
                    : 'none',
                }}
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                  }}
                >
                  <MapPin size={13} style={{ color: dark ? '#888888' : '#6b7280' }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-tight truncate"
                    style={{ color: dark ? '#F5F5F5' : '#111827', fontWeight: 500 }}>
                    {cityName}
                  </p>
                  <p className="text-xs truncate mt-0.5"
                    style={{ color: dark ? '#555555' : '#9ca3af', fontFamily: '"JetBrains Mono", monospace', fontSize: '10px' }}>
                    {rest}
                  </p>
                </div>
                {isSelected && (
                  <span
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '9px',
                      padding: '2px 6px',
                      borderRadius: '3px',
                      background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                      color: dark ? '#555555' : '#9ca3af',
                    }}
                  >
                    ↵
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
