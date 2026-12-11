'use client';

import React, { useState } from 'react';

export type CharacterId =
  | 'driver_0'
  | 'driver_1'
  | 'driver_2'
  | 'sameer'
  | 'adrian'
  | 'victor'
  | 'maya'
  | 'imran'
  | 'zara'
  | 'kabir'
  | 'rohan'
  | 'elena'
  | 'dev'
  | 'nisha'
  | 'meera';

const AVAILABLE_PHOTOS = new Set<CharacterId>([
  'driver_0',
  'driver_1',
  'driver_2',
  'sameer',
  'adrian',
  'victor',
  'maya',
  'imran',
  'zara',
  'kabir',
  'rohan',
  'elena',
  'dev',
  'nisha',
  'meera',
]);

export function resolveSpeakerCharacterId(
  speaker: string,
  playerAvatarIndex = 0
): CharacterId | null {
  const s = speaker.toLowerCase();
  if (s === 'player' || s === 'you') {
    return (`driver_${Math.min(2, Math.max(0, playerAvatarIndex))}`) as CharacterId;
  }
  if (s.includes('sameer')) return 'sameer';
  if (s.includes('adrian')) return 'adrian';
  if (s.includes('victor')) return 'victor';
  if (s.includes('maya')) return 'maya';
  if (s.includes('imran')) return 'imran';
  if (s.includes('zara')) return 'zara';
  if (s.includes('kabir')) return 'kabir';
  if (s.includes('rohan')) return 'rohan';
  if (s.includes('elena')) return 'elena';
  if (s.includes('dev')) return 'dev';
  if (s.includes('nisha')) return 'nisha';
  if (s.includes('meera')) return 'meera';
  return null;
}

interface Props {
  characterId: CharacterId;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CharacterPortrait: React.FC<Props> = ({
  characterId,
  alt,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = AVAILABLE_PHOTOS.has(characterId) && !imgFailed;

  if (!hasPhoto) {
    const accent = characterId === 'elena' ? '#22d3ee' : '#facc15';
    const initial = alt.trim().charAt(0).toUpperCase() || '?';
    return (
      <div className={`portrait-frame portrait-${size} portrait-fallback ${className}`}>
        <svg viewBox="0 0 80 80" className="portrait-svg-fallback" aria-label={alt}>
          <defs>
            <linearGradient id={`noir-${characterId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#091120" />
              <stop offset="100%" stopColor="#1b2942" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill={`url(#noir-${characterId})`} />
          <circle cx="40" cy="30" r="14" fill="#0f172a" stroke={accent} strokeWidth="2" />
          <path
            d="M16 74 C16 51, 64 51, 64 74 Z"
            fill="#0f172a"
            stroke={accent}
            strokeWidth="2"
          />
          <text
            x="40"
            y="35"
            textAnchor="middle"
            fill={accent}
            fontSize="14"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            {initial}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className={`portrait-frame portrait-${size} ${className}`}>
      <img
        src={`/images/characters/${characterId}.jpg`}
        alt={alt}
        loading="lazy"
        className="portrait-img"
        onError={() => setImgFailed(true)}
      />
      <div className="portrait-vignette" aria-hidden="true" />
    </div>
  );
};
