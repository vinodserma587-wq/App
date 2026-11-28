import React from 'react';
import { DockPiece } from '../types/game';
import { BlockTile } from './BlockTile';

interface PiecePreviewProps {
  piece: DockPiece;
  cellSize: number;
  gap?: number;
  dimmed?: boolean;
  isFloating?: boolean;
}

export const PiecePreview: React.FC<PiecePreviewProps> = ({
  piece,
  cellSize,
  gap = 3,
  dimmed = false,
  isFloating = false,
}) => {
  const { matrix } = piece.template;
  const rows = matrix.length;
  const cols = matrix[0].length;

  const width = cols * cellSize + Math.max(0, cols - 1) * gap;
  const height = rows * cellSize + Math.max(0, rows - 1) * gap;

  return (
    <div
      className={`grid pointer-events-none ${isFloating ? 'drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]' : ''}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gap: `${gap}px`,
      }}
    >
      {matrix.map((rowArr, r) =>
        rowArr.map((val, c) => (
          <div key={`${r}-${c}`} className="w-full h-full">
            {val === 1 ? (
              <BlockTile
                color={piece.color}
                dimmed={dimmed}
                roundedClass={cellSize >= 30 ? 'rounded-[6px]' : 'rounded-[4px]'}
              />
            ) : null}
          </div>
        ))
      )}
    </div>
  );
};
