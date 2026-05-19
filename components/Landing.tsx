'use client';
import { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18nContext';

interface LandingProps {
  onEnter: () => void;
}

// Each image declares its CSS transform so the keyframe can reference it via --img-transform
const GALLERY = [
  { src: '/cities/city-01.jpg', alt: 'New York City',  w: 360, h: 220, rot: -2.5, z: 3,  pos: { top: '4vh',    left: '2vw'   }, delay: 0,   desktop: true,  mobile: false },
  { src: '/cities/city-02.jpg', alt: 'Tokyo',          w: 220, h: 300, rot:  1.5, z: 5,  pos: { top: '3vh',    left: '26vw'  }, delay: 80,  desktop: true,  mobile: false },
  { src: '/cities/city-03.jpg', alt: 'Paris',          w: 340, h: 210, rot:  2.0, z: 2,  pos: { top: '3vh',    right: '22vw' }, delay: 160, desktop: true,  mobile: false },
  { src: '/cities/city-04.jpg', alt: 'Santorini',      w: 200, h: 280, rot: -1.5, z: 4,  pos: { top: '5vh',    right: '1vw'  }, delay: 240, desktop: true,  mobile: true  },
  { src: '/cities/city-05.jpg', alt: 'Dubai',          w: 380, h: 240, rot:  1.0, z: 6,  pos: { top: '38vh',   left: '0'     }, delay: 100, desktop: true,  mobile: false },
  { src: '/cities/city-09.jpg', alt: 'Cape Town',      w: 300, h: 185, rot:  1.5, z: 2,  pos: { top: '43vh',   right: '1vw'  }, delay: 200, desktop: true,  mobile: false },
  { src: '/cities/city-06.jpg', alt: 'Singapore',      w: 240, h: 320, rot: -2.0, z: 3,  pos: { bottom: '4vh', left: '1vw'   }, delay: 60,  desktop: true,  mobile: false },
  { src: '/cities/city-07.jpg', alt: 'Barcelona',      w: 340, h: 215, rot:  2.5, z: 5,  pos: { bottom: '5vh', left: '28vw'  }, delay: 140, desktop: true,  mobile: false },
  { src: '/cities/city-08.jpg', alt: 'Sydney',         w: 360, h: 195, rot: -1.0, z: 4,  pos: { bottom: '4vh', right: '1vw'  }, delay: 220, desktop: true,  mobile: true  },
];

export default function Landing({ onEnter }: LandingProps) {
  const { t, lang, toggleLang } = useI18n();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const visibleImages = GALLERY.filter(img => isMobile ? img.mobile : img.desktop);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        height: '100dvh',
        background: '#0A0A0A',
        overflow: 'hidden',
      }}
    >
      {/* Minimal editorial nav */}
      <nav
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          padding: '22px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 20,
        }}
      >
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', color: '#F5F5F5', textTransform: 'uppercase' as const }}>
          {t.nav.logo}
        </span>
        <button
          onClick={toggleLang}
          style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: '10px',
            letterSpacing: '0.14em', color: '#555555', textTransform: 'uppercase' as const,
            background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
            padding: '4px 10px', borderRadius: '3px', cursor: 'pointer',
            transition: 'color 0.2s, border-color 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#F5F5F5'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#555555'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
        >
          {lang === 'en' ? 'ES' : 'EN'}
        </button>
      </nav>

      {/* Scattered image mosaic — CSS animations, no JS gate */}
      {visibleImages.map((img, i) => {
        const rotTransform = `rotate(${img.rot}deg)`;
        return (
          <div
            key={img.src}
            className={img.desktop && !img.mobile ? '' : ''}
            style={{
              position: 'absolute',
              ...(img.pos as React.CSSProperties),
              width: img.w,
              height: img.h,
              overflow: 'hidden',
              zIndex: img.z,
              // CSS custom property so keyframe can reference the final transform
              ['--img-transform' as string]: rotTransform,
              animation: `cosmosImageIn 0.9s ease ${img.delay}ms both`,
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.opacity = '1';
              el.style.zIndex = '9';
              el.style.boxShadow = '0 20px 60px rgba(0,0,0,0.7)';
              el.style.transform = `rotate(${img.rot * 0.4}deg) scale(1.02)`;
              el.style.transition = 'transform 0.35s ease, box-shadow 0.35s ease, opacity 0.35s ease';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.opacity = '0.82';
              el.style.zIndex = String(img.z);
              el.style.boxShadow = 'none';
              el.style.transform = rotTransform;
            }}
          >
            <img
              src={img.src}
              alt={img.alt}
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', userSelect: 'none' }}
            />
          </div>
        );
      })}

      {/* Radial vignette for headline legibility — no card chrome */}
      <div
        style={{
          position: 'absolute', inset: 0, zIndex: 8,
          background: 'radial-gradient(ellipse 55% 45% at 50% 52%, rgba(10,10,10,0.55) 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Hero headline — floats above the gallery */}
      <div
        style={{
          position: 'absolute', inset: 0, zIndex: 10,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          textAlign: 'center', padding: '0 24px',
        }}
      >
        <div
          style={{
            animation: 'cosmosHeroIn 1s ease 500ms both',
          }}
        >
          <p style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: '10px',
            letterSpacing: '0.22em', color: '#3a3a3a', textTransform: 'uppercase' as const,
            margin: '0 0 28px 0',
          }}>
            {t.landing.eyebrow}
          </p>

          <h1 style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: 'clamp(48px, 7.5vw, 96px)',
            fontWeight: 800, lineHeight: 0.93, letterSpacing: '-0.035em',
            color: '#F5F5F5', margin: '0',
          }}>
            {t.landing.headline1}
          </h1>
          <h1 style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: 'clamp(48px, 7.5vw, 96px)',
            fontWeight: 800, lineHeight: 0.93, letterSpacing: '-0.035em',
            color: '#888888', margin: '0 0 40px 0',
          }}>
            {t.landing.headline2}
          </h1>

          <p style={{
            fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 400,
            color: '#555555', letterSpacing: '0.03em', lineHeight: 1.8,
            maxWidth: '320px', margin: '0 auto 48px',
          }}>
            {t.landing.body}
            <br />
            {t.landing.body2}
          </p>

          <button
            onClick={onEnter}
            style={{
              fontFamily: 'Inter, sans-serif', fontSize: '11px', fontWeight: 500,
              letterSpacing: '0.15em', textTransform: 'uppercase' as const,
              color: '#F5F5F5', background: 'transparent',
              border: '1px solid rgba(245,245,245,0.18)',
              padding: '15px 40px', borderRadius: '2px',
              cursor: 'pointer',
              transition: 'border-color 0.3s ease, background 0.3s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'rgba(245,245,245,0.5)';
              e.currentTarget.style.background = 'rgba(245,245,245,0.05)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'rgba(245,245,245,0.18)';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            {t.landing.cta} &nbsp;→
          </button>
        </div>
      </div>

      {/* Bottom attribution */}
      <div style={{
        position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
        zIndex: 20, fontFamily: '"JetBrains Mono", monospace', fontSize: '9px',
        letterSpacing: '0.12em', color: '#2a2a2a', textTransform: 'uppercase' as const, whiteSpace: 'nowrap',
      }}>
        {t.landing.attribution}
      </div>
    </div>
  );
}
