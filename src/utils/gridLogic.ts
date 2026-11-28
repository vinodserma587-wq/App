import { COLOR_IDS, GRID_SIZE, PIECE_TEMPLATES } from '../constants/blocks';
import { BlockColorId, DockPiece, Grid, PieceTemplate, ShapeMatrix } from '../types/game';

export function createEmptyGrid(): Grid {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function countPieceCells(matrix: ShapeMatrix): number {
  let count = 0;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) count++;
    }
  }
  return count;
}

export function canPlaceShape(
  grid: Grid,
  matrix: ShapeMatrix,
  startRow: number,
  startCol: number
): boolean {
  const rows = matrix.length;
  const cols = matrix[0].length;

  if (
    startRow < 0 ||
    startCol < 0 ||
    startRow + rows > GRID_SIZE ||
    startCol + cols > GRID_SIZE
  ) {
    return false;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matrix[r][c] === 1 && grid[startRow + r][startCol + c] !== null) {
        return false;
      }
    }
  }

  return true;
}

export function canPieceFitAnywhere(grid: Grid, matrix: ShapeMatrix): boolean {
  const rows = matrix.length;
  const cols = matrix[0].length;
  for (let r = 0; r <= GRID_SIZE - rows; r++) {
    for (let c = 0; c <= GRID_SIZE - cols; c++) {
      if (canPlaceShape(grid, matrix, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function hasAnyValidMove(grid: Grid, pieces: (DockPiece | null)[]): boolean {
  for (const piece of pieces) {
    if (piece && canPieceFitAnywhere(grid, piece.template.matrix)) {
      return true;
    }
  }
  return false;
}

export function getCompletedLinesWithPlacement(
  grid: Grid,
  matrix: ShapeMatrix,
  startRow: number,
  startCol: number
): { completedRows: number[]; completedCols: number[] } {
  const simulated = cloneGrid(grid);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) {
        simulated[startRow + r][startCol + c] = { color: 'cyan' };
      }
    }
  }

  const completedRows: number[] = [];
  const completedCols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (simulated[r].every((cell) => cell !== null)) {
      completedRows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (simulated[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      completedCols.push(c);
    }
  }

  return { completedRows, completedCols };
}

export interface PlacementResult {
  nextGrid: Grid;
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: Array<{ row: number; col: number; color: BlockColorId }>;
  placedCellCount: number;
  isAllClear: boolean;
}

export function applyPiecePlacement(
  grid: Grid,
  piece: DockPiece,
  startRow: number,
  startCol: number
): PlacementResult {
  const nextGrid = cloneGrid(grid);
  const { matrix } = piece.template;
  let placedCellCount = 0;

  // Clear previous justPlaced flags
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (nextGrid[r][c]) {
        nextGrid[r][c] = { color: nextGrid[r][c]!.color, justPlaced: false };
      }
    }
  }

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) {
        nextGrid[startRow + r][startCol + c] = {
          color: piece.color,
          justPlaced: true,
        };
        placedCellCount++;
      }
    }
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (nextGrid[r].every((cell) => cell !== null)) {
      clearedRows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (nextGrid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      clearedCols.push(c);
    }
  }

  const clearedSet = new Set<string>();
  const clearedCells: Array<{ row: number; col: number; color: BlockColorId }> = [];

  for (const r of clearedRows) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key) && nextGrid[r][c]) {
        clearedSet.add(key);
        clearedCells.push({ row: r, col: c, color: nextGrid[r][c]!.color });
      }
    }
  }

  for (const c of clearedCols) {
    for (let r = 0; r < GRID_SIZE; r++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key) && nextGrid[r][c]) {
        clearedSet.add(key);
        clearedCells.push({ row: r, col: c, color: nextGrid[r][c]!.color });
      }
    }
  }

  for (const cell of clearedCells) {
    nextGrid[cell.row][cell.col] = null;
  }

  let remainingBlocks = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (nextGrid[r][c] !== null) remainingBlocks++;
    }
  }

  const isAllClear = clearedCells.length > 0 && remainingBlocks === 0;

  return {
    nextGrid,
    clearedRows,
    clearedCols,
    clearedCells,
    placedCellCount,
    isAllClear,
  };
}

function pickWeightedTemplate(pool: PieceTemplate[]): PieceTemplate {
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of pool) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return pool[0];
}

function randomColor(exclude?: BlockColorId[]): BlockColorId {
  const candidates = exclude
    ? COLOR_IDS.filter((c) => !exclude.includes(c))
    : COLOR_IDS;
  const source = candidates.length > 0 ? candidates : COLOR_IDS;
  return source[Math.floor(Math.random() * source.length)];
}

let pieceCounter = 1;

export function createDockPiece(template: PieceTemplate, color: BlockColorId): DockPiece {
  pieceCounter += 1;
  return {
    instanceId: `piece_${Date.now()}_${pieceCounter}_${Math.random().toString(36).slice(2, 6)}`,
    template,
    color,
  };
}

export function generateThreePieces(grid: Grid): DockPiece[] {
  // Count board fullness to slightly adjust fairness like Block Blast
  let filled = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] !== null) filled++;
    }
  }
  const occupancy = filled / (GRID_SIZE * GRID_SIZE);

  const usedColors: BlockColorId[] = [];
  const chosenTemplates: PieceTemplate[] = [];

  for (let i = 0; i < 3; i++) {
    // Avoid giving multiple huge 3x3 / 5-bar pieces in the same hand
    const hasHugeAlready = chosenTemplates.some((t) => countPieceCells(t.matrix) >= 6);
    const pool = PIECE_TEMPLATES.filter((t) => {
      if (hasHugeAlready && countPieceCells(t.matrix) >= 6) return false;
      if (occupancy > 0.68 && countPieceCells(t.matrix) >= 9) return false;
      return true;
    });
    const template = pickWeightedTemplate(pool);
    chosenTemplates.push(template);
  }

  // Ensure variety: if none of the 3 pieces fit anywhere and board is < 55% full,
  // swap slot 0 for a fitting template so the player gets a fair hand
  const anyFits = chosenTemplates.some((t) => canPieceFitAnywhere(grid, t.matrix));
  if (!anyFits && occupancy < 0.55) {
    const fittingPool = PIECE_TEMPLATES.filter((t) => canPieceFitAnywhere(grid, t.matrix));
    if (fittingPool.length > 0) {
      chosenTemplates[0] = pickWeightedTemplate(fittingPool);
    }
  }

  return chosenTemplates.map((template) => {
    const color = randomColor(usedColors);
    usedColors.push(color);
    return createDockPiece(template, color);
  });
}
