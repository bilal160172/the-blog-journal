import { useEffect, useState } from 'react';
import { isMediaReference, resolveMediaUrl } from '../lib/media';
import type { ImagePlateTheme } from '../types/blog';

interface EditorialMediaProps {
  src: string;
  alt: string;
  title: string;
  categoryLabel: string;
  plateTheme?: ImagePlateTheme;
  plateIndex?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

const THEME_CLASSES: Record<ImagePlateTheme, { bg: string; fg: string; accent: string; stroke: string }> = {
  obsidian: {
    bg: 'bg-[#121212] text-[#F5F2EC]',
    fg: 'text-[#F5F2EC]',
    accent: 'text-[#C9A84C]',
    stroke: '#C9A84C',
  },
  ivory: {
    bg: 'bg-[#EFECE5] dark:bg-[#191816] text-[#141311] dark:text-[#F5F2EC]',
    fg: 'text-[#141311] dark:text-[#F5F2EC]',
    accent: 'text-[#8C6D20] dark:text-[#C9A84C]',
    stroke: '#9A7B2C',
  },
  bronze: {
    bg: 'bg-[#1E1A14] text-[#F5F2EC]',
    fg: 'text-[#F5F2EC]',
    accent: 'text-[#D6B866]',
    stroke: '#D6B866',
  },
  graphite: {
    bg: 'bg-[#1C1D1F] text-[#F5F2EC]',
    fg: 'text-[#F5F2EC]',
    accent: 'text-[#C9A84C]',
    stroke: '#C9A84C',
  },
};

export function EditorialMedia({
  src,
  alt,
  title,
  categoryLabel,
  plateTheme = 'obsidian',
  plateIndex = 'No. 01',
  className = '',
  imgClassName = '',
  eager = false,
}: EditorialMediaProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => (isMediaReference(src) ? '' : src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (!isMediaReference(src)) {
      setResolvedSrc(src);
      return;
    }
    let active = true;
    resolveMediaUrl(src)
      .then((url) => {
        if (active) {
          setResolvedSrc(url);
          if (!url) setFailed(true);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [src]);

  const theme = THEME_CLASSES[plateTheme] || THEME_CLASSES.obsidian;
  const showPlate = !resolvedSrc || failed;

  if (showPlate) {
    return (
      <div
        role="img"
        aria-label={alt || title}
        className={`relative overflow-hidden select-none flex flex-col justify-between p-6 sm:p-8 ${theme.bg} ${className}`}
      >
        {/* Subtle architectural hairline motif */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 300"
          className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
          preserveAspectRatio="none"
        >
          <line x1="28" y1="28" x2="372" y2="28" stroke={theme.stroke} strokeWidth="0.75" />
          <line x1="28" y1="272" x2="372" y2="272" stroke={theme.stroke} strokeWidth="0.75" />
          <circle cx="320" cy="150" r="88" fill="none" stroke={theme.stroke} strokeWidth="0.75" />
          <line x1="232" y1="150" x2="400" y2="150" stroke={theme.stroke} strokeWidth="0.6" />
          <rect x="28" y="88" width="120" height="124" fill="none" stroke={theme.stroke} strokeWidth="0.6" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4 text-xs tracking-wide font-mono">
          <span className={theme.accent}>{categoryLabel}</span>
          <span className="opacity-70 tabular-nums">{plateIndex}</span>
        </div>

        <div className="relative z-10 max-w-md pt-6">
          <p className={`font-serif text-xl sm:text-2xl leading-snug font-normal ${theme.fg}`}>
            {title}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#ECE8DF] dark:bg-[#171614] ${className}`}>
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-500 ease-out ${imgClassName}`}
      />
    </div>
  );
}
