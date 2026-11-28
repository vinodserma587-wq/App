export type BlockColorId =
  | 'cyan'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'violet'
  | 'blue'
  | 'orange';

export interface CellData {
  color: BlockColorId;
  justPlaced?: boolean;
}

export type Grid = (CellData | null)[][];

export type ShapeMatrix = number[][];

export interface PieceTemplate {
  id: string;
  name: string;
  matrix: ShapeMatrix;
  weight: number;
}

export interface DockPiece {
  instanceId: string;
  template: PieceTemplate;
  color: BlockColorId;
}

export interface GridPoint {
  row: number;
  col: number;
}

export interface PlacementPreview {
  row: number;
  col: number;
  valid: boolean;
  completedRows: number[];
  completedCols: number[];
}

export interface DragState {
  piece: DockPiece;
  slotIndex: number;
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
  offsetY: number;
}

export interface ComboPopup {
  id: number;
  title: string;
  subtitle: string;
  points: number;
  accentColor: BlockColorId;
  xPercent: number;
  yPercent: number;
}

export interface ParticleBurstEvent {
  id: number;
  cells: Array<{ row: number; col: number; color: BlockColorId }>;
  clearedRows: number[];
  clearedCols: number[];
  isAllClear: boolean;
}

export type GameStatus = 'PLAYING' | 'NO_MOVES' | 'GAME_OVER';
