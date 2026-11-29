import React from 'react';

export type PigMood = 'idle' | 'happy' | 'dizzy' | 'graduated';

interface PigMascotProps {
  mood?: PigMood;
  size?: number;
  className?: string;
}

export const PigMascot: React.FC<PigMascotProps> = ({
  mood = 'idle',
  size = 72,
  className = '',
}) => {
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className={mood === 'idle' || mood === 'happy' ? 'pig-bounce' : ''}
        aria-label={`Piggy Mascot (${mood})`}
      >
        {/* Graduation Cap if graduated */}
        {mood === 'graduated' && (
          <g>
            <rect x="3" y="0" width="10" height="1" fill="#1A1A2E" />
            <rect x="4" y="1" width="8" height="1" fill="#2D2D44" />
            <rect x="13" y="1" width="1" height="3" fill="#FFD166" />
          </g>
        )}

        {/* Happy Hearts */}
        {mood === 'happy' && (
          <g>
            <rect x="1" y="0" width="1" height="1" fill="#EF476F" />
            <rect x="3" y="0" width="1" height="1" fill="#EF476F" />
            <rect x="1" y="1" width="3" height="1" fill="#EF476F" />
            <rect x="2" y="2" width="1" height="1" fill="#EF476F" />
          </g>
        )}

        {/* Ears */}
        <rect x="2" y="2" width="3" height="2" fill="#FF6B9D" />
        <rect x="3" y="3" width="1" height="1" fill="#D9487B" />
        <rect x="11" y="2" width="3" height="2" fill="#FF6B9D" />
        <rect x="12" y="3" width="1" height="1" fill="#D9487B" />

        {/* Outline top */}
        <rect x="4" y="2" width="8" height="1" fill="#1A1A2E" />
        <rect x="2" y="4" width="1" height="8" fill="#1A1A2E" />
        <rect x="13" y="4" width="1" height="8" fill="#1A1A2E" />
        <rect x="3" y="12" width="10" height="1" fill="#1A1A2E" />

        {/* Head Body */}
        <rect x="3" y="3" width="10" height="9" fill="#FF8FB3" />
        <rect x="4" y="4" width="8" height="7" fill="#FFA6C1" />

        {/* Cheeks */}
        <rect x="3" y="8" width="2" height="1" fill="#FF4D88" />
        <rect x="11" y="8" width="2" height="1" fill="#FF4D88" />

        {/* Eyes based on mood */}
        {mood === 'happy' ? (
          <g>
            {/* Happy ^ ^ eyes */}
            <rect x="4" y="6" width="2" height="1" fill="#1A1A2E" />
            <rect x="10" y="6" width="2" height="1" fill="#1A1A2E" />
          </g>
        ) : mood === 'dizzy' ? (
          <g>
            {/* Dizzy X X eyes */}
            <rect x="4" y="5" width="1" height="1" fill="#1A1A2E" />
            <rect x="6" y="5" width="1" height="1" fill="#1A1A2E" />
            <rect x="5" y="6" width="1" height="1" fill="#1A1A2E" />
            <rect x="4" y="7" width="1" height="1" fill="#1A1A2E" />
            <rect x="6" y="7" width="1" height="1" fill="#1A1A2E" />

            <rect x="9" y="5" width="1" height="1" fill="#1A1A2E" />
            <rect x="11" y="5" width="1" height="1" fill="#1A1A2E" />
            <rect x="10" y="6" width="1" height="1" fill="#1A1A2E" />
            <rect x="9" y="7" width="1" height="1" fill="#1A1A2E" />
            <rect x="11" y="7" width="1" height="1" fill="#1A1A2E" />
          </g>
        ) : (
          <g>
            {/* Normal cute eyes with white sparkle */}
            <rect x="4" y="5" width="2" height="2" fill="#1A1A2E" />
            <rect x="4" y="5" width="1" height="1" fill="#FFFFFF" />
            <rect x="10" y="5" width="2" height="2" fill="#1A1A2E" />
            <rect x="10" y="5" width="1" height="1" fill="#FFFFFF" />
          </g>
        )}

        {/* Snout */}
        <rect x="6" y="8" width="4" height="3" fill="#FF5C93" />
        <rect x="7" y="9" width="1" height="1" fill="#1A1A2E" />
        <rect x="9" y="9" width="1" height="1" fill="#1A1A2E" />

        {/* Little feet / collar */}
        <rect x="4" y="13" width="8" height="2" fill="#06D6A0" />
        <rect x="5" y="15" width="2" height="1" fill="#1A1A2E" />
        <rect x="9" y="15" width="2" height="1" fill="#1A1A2E" />
      </svg>
    </div>
  );
};
