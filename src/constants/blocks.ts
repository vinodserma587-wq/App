import { BlockColorId, PieceTemplate } from '../types/game';

export const GRID_SIZE = 8;

export interface BlockColorTheme {
  id: BlockColorId;
  base: string;
  light: string;
  dark: string;
  glow: string;
  particle: string;
  ring: string;
}

export const BLOCK_COLORS: Record<BlockColorId, BlockColorTheme> = {
  cyan: {
    id: 'cyan',
    base: '#06B6D4',
    light: '#67E8F9',
    dark: '#0E7490',
    glow: 'rgba(6, 182, 212, 0.55)',
    particle: '#22D3EE',
    ring: 'rgba(103, 232, 249, 0.7)',
  },
  amber: {
    id: 'amber',
    base: '#F59E0B',
    light: '#FDE68A',
    dark: '#B45309',
    glow: 'rgba(245, 158, 11, 0.55)',
    particle: '#FBBF24',
    ring: 'rgba(253, 230, 138, 0.7)',
  },
  emerald: {
    id: 'emerald',
    base: '#10B981',
    light: '#6EE7B7',
    dark: '#047857',
    glow: 'rgba(16, 185, 129, 0.55)',
    particle: '#34D399',
    ring: 'rgba(110, 231, 183, 0.7)',
  },
  rose: {
    id: 'rose',
    base: '#F43F5E',
    light: '#FDA4AF',
    dark: '#BE123C',
    glow: 'rgba(244, 63, 94, 0.55)',
    particle: '#FB7185',
    ring: 'rgba(253, 164, 175, 0.7)',
  },
  violet: {
    id: 'violet',
    base: '#8B5CF6',
    light: '#C4B5FD',
    dark: '#5B21B6',
    glow: 'rgba(139, 92, 246, 0.55)',
    particle: '#A78BFA',
    ring: 'rgba(196, 181, 253, 0.7)',
  },
  blue: {
    id: 'blue',
    base: '#3B82F6',
    light: '#93C5FD',
    dark: '#1D4ED8',
    glow: 'rgba(59, 130, 246, 0.55)',
    particle: '#60A5FA',
    ring: 'rgba(147, 197, 253, 0.7)',
  },
  orange: {
    id: 'orange',
    base: '#F97316',
    light: '#FDBA74',
    dark: '#C2410C',
    glow: 'rgba(249, 115, 22, 0.55)',
    particle: '#FB923C',
    ring: 'rgba(253, 186, 116, 0.7)',
  },
};

export const COLOR_IDS: BlockColorId[] = [
  'cyan',
  'amber',
  'emerald',
  'rose',
  'violet',
  'blue',
  'orange',
];

export const PIECE_TEMPLATES: PieceTemplate[] = [
  // Single & small lines
  { id: 'dot', name: 'Dot', matrix: [[1]], weight: 4 },
  { id: 'line_2h', name: 'Duo H', matrix: [[1, 1]], weight: 7 },
  { id: 'line_2v', name: 'Duo V', matrix: [[1], [1]], weight: 7 },
  { id: 'line_3h', name: 'Trio H', matrix: [[1, 1, 1]], weight: 8 },
  { id: 'line_3v', name: 'Trio V', matrix: [[1], [1], [1]], weight: 8 },
  { id: 'line_4h', name: 'Bar 4 H', matrix: [[1, 1, 1, 1]], weight: 6 },
  { id: 'line_4v', name: 'Bar 4 V', matrix: [[1], [1], [1], [1]], weight: 6 },
  { id: 'line_5h', name: 'Bar 5 H', matrix: [[1, 1, 1, 1, 1]], weight: 4 },
  { id: 'line_5v', name: 'Bar 5 V', matrix: [[1], [1], [1], [1], [1]], weight: 4 },

  // Squares & rectangles
  {
    id: 'sq_2',
    name: 'Square 2x2',
    matrix: [
      [1, 1],
      [1, 1],
    ],
    weight: 9,
  },
  {
    id: 'sq_3',
    name: 'Square 3x3',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    id: 'rect_2x3',
    name: 'Rect 2x3',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    id: 'rect_3x2',
    name: 'Rect 3x2',
    matrix: [
      [1, 1],
      [1, 1],
      [1, 1],
    ],
    weight: 4,
  },

  // 3-cell Corners
  {
    id: 'corner_tl',
    name: 'Corner TL',
    matrix: [
      [1, 1],
      [1, 0],
    ],
    weight: 6,
  },
  {
    id: 'corner_tr',
    name: 'Corner TR',
    matrix: [
      [1, 1],
      [0, 1],
    ],
    weight: 6,
  },
  {
    id: 'corner_bl',
    name: 'Corner BL',
    matrix: [
      [1, 0],
      [1, 1],
    ],
    weight: 6,
  },
  {
    id: 'corner_br',
    name: 'Corner BR',
    matrix: [
      [0, 1],
      [1, 1],
    ],
    weight: 6,
  },

  // Tetris L & J
  {
    id: 'l_up',
    name: 'L Up',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    weight: 5,
  },
  {
    id: 'j_up',
    name: 'J Up',
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
    weight: 5,
  },
  {
    id: 'l_right',
    name: 'L Right',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
    ],
    weight: 5,
  },
  {
    id: 'j_left',
    name: 'J Left',
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
    ],
    weight: 5,
  },

  // Large 3x3 Corners
  {
    id: 'big_l_tl',
    name: 'Big Corner TL',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
    weight: 3,
  },
  {
    id: 'big_l_br',
    name: 'Big Corner BR',
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
    weight: 3,
  },

  // T-shapes
  {
    id: 't_down',
    name: 'T Down',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    weight: 5,
  },
  {
    id: 't_up',
    name: 'T Up',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    weight: 5,
  },

  // S & Z shapes
  {
    id: 's_h',
    name: 'S Horizontal',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    weight: 4,
  },
  {
    id: 'z_h',
    name: 'Z Horizontal',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    weight: 4,
  },
];
