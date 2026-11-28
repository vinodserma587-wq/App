import React from 'react';
import { BLOCK_COLORS } from '../constants/blocks';
import { BlockColorId } from '../types/game';

interface BlockTileProps {
  color: BlockColorId;
  variant?: 'solid' | 'ghost' | 'preview-clear';
  justPlaced?: boolean;
  dimmed?: boolean;
  roundedClass?: string;
}

export const BlockTile: React.FC<BlockTileProps> = ({
  color,
  variant = 'solid',
  justPlaced = false,
  dimmed = false,
  roundedClass = 'rounded-[6px] sm:rounded-[7px]',
}) => {
  const theme = BLOCK_COLORS[color];

  if (variant === 'ghost') {
    return (
      <div
        className={`w-full h-full ${roundedClass} transition-opacity duration-100`}
        style={{
          backgroundColor: theme.base,
          opacity: 0.36,
          boxShadow: `inset 0 0 0 1.5px ${theme.light}, 0 0 12px ${theme.glow}`,
        }}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full ${roundedClass} overflow-hidden ${
        justPlaced ? 'animate-cell-pop' : ''
      } ${variant === 'preview-clear' ? 'animate-line-pulse' : ''}`}
      style={{
        background: `linear-gradient(155deg, ${theme.light} 0%, ${theme.base} 46%, ${theme.dark} 100%)`,
        boxShadow:
          variant === 'preview-clear'
            ? `inset 0 1px 1px rgba(255,255,255,0.55), inset 0 -2px 4px rgba(0,0,0,0.4), 0 0 16px ${theme.ring}`
            : `inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -2px 4px rgba(0,0,0,0.38), 0 2px 6px rgba(0,0,0,0.35)`,
        opacity: dimmed ? 0.38 : 1,
        filter: dimmed ? 'saturate(0.45)' : undefined,
      }}
    >
      {/* Inner faceted jewel highlight */}
      <div
        className="absolute inset-[14%] rounded-[3px] pointer-events-none"
        style={{
          background:
            'linear-gradient(145deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.16) 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.38)',
        }}
      />
    </div>
  );
};
