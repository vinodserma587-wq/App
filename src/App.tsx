import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BlockTile } from './components/BlockTile';
import { GameOverModal } from './components/GameOverModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParticleCanvas } from './components/ParticleCanvas';
import { PiecePreview } from './components/PiecePreview';
import { PWAInstallButton } from './components/PWAInstallButton';
import { BLOCK_COLORS, GRID_SIZE } from './constants/blocks';
import {
  BlockColorId,
  ComboPopup,
  DockPiece,
  DragState,
  GameStatus,
  Grid,
  ParticleBurstEvent,
  PlacementPreview,
} from './types/game';
import {
  applyPiecePlacement,
  canPieceFitAnywhere,
  canPlaceShape,
  createEmptyGrid,
  generateThreePieces,
  getCompletedLinesWithPlacement,
  hasAnyValidMove,
} from './utils/gridLogic';
import { soundFX } from './utils/sound';

const HIGH_SCORE_KEY = 'prismgrid_high_score';
const SAVED_STATE_KEY = 'prismgrid_saved_game_v1';

interface SavedGameState {
  grid: Grid;
  dock: (DockPiece | null)[];
  score: number;
  streak: number;
  movesSinceClear: number;
  linesCleared: number;
  bestCombo: number;
}

function loadHighScore(): number {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch {
    // Ignore storage quota issues
  }
}

function loadSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVED_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (
      !Array.isArray(parsed.grid) ||
      parsed.grid.length !== GRID_SIZE ||
      !Array.isArray(parsed.dock) ||
      parsed.dock.length !== 3
    ) {
      return null;
    }
    if (!hasAnyValidMove(parsed.grid, parsed.dock)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function persistGameState(state: SavedGameState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(SAVED_STATE_KEY);
    } else {
      localStorage.setItem(SAVED_STATE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage issues
  }
}

function buildComboCopy(
  linesCount: number,
  streak: number,
  isAllClear: boolean
): { title: string; subtitle: string } {
  if (isAllClear) {
    return {
      title: 'Board Clear!',
      subtitle: streak > 1 ? `Combo x${streak} · +500 Bonus` : '+500 All-Clear Bonus',
    };
  }
  if (linesCount >= 4) {
    return {
      title: 'Unbelievable!',
      subtitle: streak > 1 ? `4+ Lines · Combo x${streak}` : 'Quad Line Clear',
    };
  }
  if (linesCount === 3) {
    return {
      title: 'Amazing!',
      subtitle: streak > 1 ? `Triple Clear · Combo x${streak}` : 'Triple Line Clear',
    };
  }
  if (linesCount === 2) {
    return {
      title: streak > 1 ? `Combo x${streak}!` : 'Double Clear!',
      subtitle: streak > 1 ? '2 Lines Cleared' : 'Nice Multi-Line',
    };
  }
  if (streak >= 2) {
    return {
      title: `Combo x${streak}!`,
      subtitle: 'Streak Active',
    };
  }
  return {
    title: 'Clear!',
    subtitle: '+80 Line Bonus',
  };
}

export default function App() {
  const initialSaved = useMemo(() => loadSavedGame(), []);

  const [grid, setGrid] = useState<Grid>(() => initialSaved?.grid ?? createEmptyGrid());
  const [dock, setDock] = useState<(DockPiece | null)[]>(
    () => initialSaved?.dock ?? generateThreePieces(createEmptyGrid())
  );
  const [score, setScore] = useState<number>(() => initialSaved?.score ?? 0);
  const [displayScore, setDisplayScore] = useState<number>(() => initialSaved?.score ?? 0);
  const [highScore, setHighScore] = useState<number>(() =>
    Math.max(loadHighScore(), initialSaved?.score ?? 0)
  );
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [streak, setStreak] = useState<number>(() => initialSaved?.streak ?? 0);
  const [movesSinceClear, setMovesSinceClear] = useState<number>(
    () => initialSaved?.movesSinceClear ?? 0
  );
  const [linesCleared, setLinesCleared] = useState<number>(
    () => initialSaved?.linesCleared ?? 0
  );
  const [bestCombo, setBestCombo] = useState<number>(() => initialSaved?.bestCombo ?? 1);
  const [gameStatus, setGameStatus] = useState<GameStatus>('PLAYING');
  const [muted, setMuted] = useState<boolean>(() => soundFX.isMuted());

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [preview, setPreview] = useState<PlacementPreview | null>(null);
  const [burstEvent, setBurstEvent] = useState<ParticleBurstEvent | null>(null);
  const [popups, setPopups] = useState<ComboPopup[]>([]);
  const [boardJoltKey, setBoardJoltKey] = useState<number>(0);

  const [boardCellSize, setBoardCellSize] = useState<number>(44);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const popupCounterRef = useRef<number>(1);
  const burstCounterRef = useRef<number>(1);
  const gameOverTimeoutRef = useRef<number | null>(null);

  // Keep live board cell measurement updated on resize
  useEffect(() => {
    const el = gridContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setBoardCellSize(rect.width / GRID_SIZE);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Smoothly animate displayed score toward target score
  useEffect(() => {
    if (displayScore === score) return;
    const diff = score - displayScore;
    if (Math.abs(diff) <= 2) {
      setDisplayScore(score);
      return;
    }
    const raf = requestAnimationFrame(() => {
      const step = Math.ceil(diff * 0.28);
      setDisplayScore((prev) => Math.min(score, prev + step));
    });
    return () => cancelAnimationFrame(raf);
  }, [score, displayScore]);

  // Persist active game state
  useEffect(() => {
    if (gameStatus === 'PLAYING') {
      persistGameState({
        grid,
        dock,
        score,
        streak,
        movesSinceClear,
        linesCleared,
        bestCombo,
      });
    } else {
      persistGameState(null);
    }
  }, [grid, dock, score, streak, movesSinceClear, linesCleared, bestCombo, gameStatus]);

  useEffect(() => {
    return () => {
      if (gameOverTimeoutRef.current !== null) {
        window.clearTimeout(gameOverTimeoutRef.current);
      }
    };
  }, []);

  const dockFitStatus = useMemo(() => {
    return dock.map((piece) =>
      piece ? canPieceFitAnywhere(grid, piece.template.matrix) : false
    );
  }, [grid, dock]);

  const computeSnappedPlacement = useCallback(
    (drag: DragState, currentGrid: Grid): PlacementPreview | null => {
      const el = gridContainerRef.current;
      if (!el) return null;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return null;

      const cellSize = rect.width / GRID_SIZE;
      const matrix = drag.piece.template.matrix;
      const rows = matrix.length;
      const cols = matrix[0].length;

      const pieceLeft = drag.clientX - (cols * cellSize) / 2;
      const pieceTop = drag.clientY + drag.offsetY - (rows * cellSize) / 2;

      const exactCol = (pieceLeft - rect.left) / cellSize;
      const exactRow = (pieceTop - rect.top) / cellSize;

      // Reject if dragged way outside the grid bounds
      if (
        exactCol < -1.1 ||
        exactRow < -1.1 ||
        exactCol + cols > GRID_SIZE + 1.1 ||
        exactRow + rows > GRID_SIZE + 1.1
      ) {
        return null;
      }

      const candidateRow = Math.round(exactRow);
      const candidateCol = Math.round(exactCol);

      let chosenRow: number | null = null;
      let chosenCol: number | null = null;

      if (canPlaceShape(currentGrid, matrix, candidateRow, candidateCol)) {
        chosenRow = candidateRow;
        chosenCol = candidateCol;
      } else {
        // Magnetic snap to closest valid neighbor within 0.6 cells
        let bestDist = Infinity;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = candidateRow + dr;
            const nc = candidateCol + dc;
            const dist = Math.hypot(nr - exactRow, nc - exactCol);
            if (dist <= 0.65 && canPlaceShape(currentGrid, matrix, nr, nc) && dist < bestDist) {
              bestDist = dist;
              chosenRow = nr;
              chosenCol = nc;
            }
          }
        }
      }

      if (chosenRow === null || chosenCol === null) {
        return null;
      }

      const { completedRows, completedCols } = getCompletedLinesWithPlacement(
        currentGrid,
        matrix,
        chosenRow,
        chosenCol
      );

      return {
        row: chosenRow,
        col: chosenCol,
        valid: true,
        completedRows,
        completedCols,
      };
    },
    []
  );

  const commitPlacement = useCallback(
    (drag: DragState, target: PlacementPreview) => {
      const result = applyPiecePlacement(grid, drag.piece, target.row, target.col);
      const clearedLineCount = result.clearedRows.length + result.clearedCols.length;

      let nextStreak = streak;
      let nextMovesSinceClear = movesSinceClear;

      if (clearedLineCount > 0) {
        nextStreak = streak + 1;
        nextMovesSinceClear = 0;
      } else {
        nextMovesSinceClear = movesSinceClear + 1;
        if (nextMovesSinceClear >= 3) {
          nextStreak = 0;
        }
      }

      const placementPoints = result.placedCellCount * 10;
      const lineMultiplier =
        clearedLineCount === 0
          ? 0
          : clearedLineCount === 1
            ? 1
            : clearedLineCount === 2
              ? 2.2
              : clearedLineCount === 3
                ? 3.8
                : 5.5;
      const streakMultiplier = nextStreak > 1 ? 1 + (nextStreak - 1) * 0.35 : 1;
      const clearPoints =
        clearedLineCount > 0
          ? Math.round(result.clearedCells.length * 12 * lineMultiplier * streakMultiplier)
          : 0;
      const allClearBonus = result.isAllClear ? 500 : 0;
      const earnedPoints = placementPoints + clearPoints + allClearBonus;

      const nextScore = score + earnedPoints;
      setGrid(result.nextGrid);
      setScore(nextScore);
      setStreak(nextStreak);
      setMovesSinceClear(nextMovesSinceClear);

      if (clearedLineCount > 0) {
        setLinesCleared((prev) => prev + clearedLineCount);
        setBestCombo((prev) => Math.max(prev, nextStreak));
      }

      if (nextScore > highScore) {
        setHighScore(nextScore);
        saveHighScore(nextScore);
        setIsNewRecord(true);
      }

      // Trigger audio + optional Android haptic feedback
      if (clearedLineCount > 0) {
        soundFX.playClear(clearedLineCount, Math.max(1, nextStreak));
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(clearedLineCount >= 2 ? [18, 25, 24] : 16);
          } catch {
            // Ignore vibration permission errors
          }
        }
      } else {
        soundFX.playPlace();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(8);
          } catch {
            // Ignore
          }
        }
      }

      // Particle burst & combo popup when lines clear
      if (clearedLineCount > 0) {
        burstCounterRef.current += 1;
        setBurstEvent({
          id: burstCounterRef.current,
          cells: result.clearedCells,
          clearedRows: result.clearedRows,
          clearedCols: result.clearedCols,
          isAllClear: result.isAllClear,
        });

        if (clearedLineCount >= 2 || nextStreak >= 2 || result.isAllClear) {
          setBoardJoltKey((prev) => prev + 1);
        }

        const avgRow =
          result.clearedCells.reduce((acc, c) => acc + c.row, 0) /
          Math.max(1, result.clearedCells.length);
        const avgCol =
          result.clearedCells.reduce((acc, c) => acc + c.col, 0) /
          Math.max(1, result.clearedCells.length);

        const copy = buildComboCopy(clearedLineCount, nextStreak, result.isAllClear);
        const popupId = ++popupCounterRef.current;
        const newPopup: ComboPopup = {
          id: popupId,
          title: copy.title,
          subtitle: copy.subtitle,
          points: clearPoints + allClearBonus,
          accentColor: drag.piece.color,
          xPercent: Math.min(78, Math.max(22, ((avgCol + 0.5) / GRID_SIZE) * 100)),
          yPercent: Math.min(76, Math.max(24, ((avgRow + 0.5) / GRID_SIZE) * 100)),
        };

        setPopups((prev) => [...prev.slice(-2), newPopup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== popupId));
        }, 1150);
      }

      // Update dock: remove placed piece, refill if all 3 used
      let nextDock = dock.map((item, idx) => (idx === drag.slotIndex ? null : item));
      const remainingCount = nextDock.filter(Boolean).length;

      if (remainingCount === 0) {
        nextDock = generateThreePieces(result.nextGrid);
        window.setTimeout(() => soundFX.playDeal(), 90);
      }

      setDock(nextDock);

      // Check for No Moves Left / Game Over
      if (!hasAnyValidMove(result.nextGrid, nextDock)) {
        setGameStatus('NO_MOVES');
        soundFX.playGameOver();
        if (gameOverTimeoutRef.current !== null) {
          window.clearTimeout(gameOverTimeoutRef.current);
        }
        gameOverTimeoutRef.current = window.setTimeout(() => {
          setGameStatus('GAME_OVER');
        }, 550);
      }
    },
    [grid, streak, movesSinceClear, score, highScore, dock]
  );

  // Global pointer listeners while dragging
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      e.preventDefault();
      const updated: DragState = {
        ...dragState,
        clientX: e.clientX,
        clientY: e.clientY,
      };
      setDragState(updated);
      setPreview(computeSnappedPlacement(updated, grid));
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      const finalDrag: DragState = {
        ...dragState,
        clientX: e.clientX,
        clientY: e.clientY,
      };
      const placement = computeSnappedPlacement(finalDrag, grid);

      setDragState(null);
      setPreview(null);

      if (placement && placement.valid) {
        commitPlacement(finalDrag, placement);
      } else {
        soundFX.playInvalid();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState, grid, computeSnappedPlacement, commitPlacement]);

  const handlePiecePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    piece: DockPiece,
    slotIndex: number
  ) => {
    if (gameStatus !== 'PLAYING') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    soundFX.playPickup();

    const offsetY =
      e.pointerType === 'touch' ? -Math.max(76, boardCellSize * 1.95) : 0;

    const nextDrag: DragState = {
      piece,
      slotIndex,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      clientX: e.clientX,
      clientY: e.clientY,
      offsetY,
    };

    setDragState(nextDrag);
    setPreview(computeSnappedPlacement(nextDrag, grid));
  };

  const handleRestart = () => {
    if (gameOverTimeoutRef.current !== null) {
      window.clearTimeout(gameOverTimeoutRef.current);
      gameOverTimeoutRef.current = null;
    }
    const freshGrid = createEmptyGrid();
    setGrid(freshGrid);
    setDock(generateThreePieces(freshGrid));
    setScore(0);
    setDisplayScore(0);
    setIsNewRecord(false);
    setStreak(0);
    setMovesSinceClear(0);
    setLinesCleared(0);
    setBestCombo(1);
    setDragState(null);
    setPreview(null);
    setPopups([]);
    setGameStatus('PLAYING');
    soundFX.playDeal();
  };

  const handleToggleMute = () => {
    const nextMuted = soundFX.toggleMute();
    setMuted(nextMuted);
  };

  // Precompute ghost cells & predictive clearing cells for O(1) render lookup
  const ghostCellsMap = useMemo(() => {
    const map = new Map<string, BlockColorId>();
    if (!dragState || !preview) return map;
    const { matrix } = dragState.piece.template;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c] === 1) {
          map.set(`${preview.row + r},${preview.col + c}`, dragState.piece.color);
        }
      }
    }
    return map;
  }, [dragState, preview]);

  const completedRowSet = useMemo(
    () => new Set(preview?.completedRows ?? []),
    [preview]
  );
  const completedColSet = useMemo(
    () => new Set(preview?.completedCols ?? []),
    [preview]
  );

  // Compute compact dock cell size proportional to board cell size
  const dockCellSize = Math.max(16, Math.min(24, Math.round(boardCellSize * 0.48)));

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden flex flex-col bg-[#0B0F19] text-slate-100 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 34%, rgba(30, 41, 59, 0.55) 0%, rgba(11, 15, 25, 1) 70%)',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Top Bar: Clean 1-row compact HUD */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-2.5 pb-1.5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="PrismGrid icon"
            className="w-8 h-8 rounded-lg shrink-0 shadow-sm"
          />
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            PrismGrid
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/70 active:scale-[0.96] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart game"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/70 active:scale-[0.96] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Game Workspace: Mobile single-column stack / Desktop balanced 2-column arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pb-3 flex flex-col lg:grid lg:grid-cols-[1fr_290px] lg:items-center lg:gap-10 justify-between overflow-hidden">
        {/* Left / Center Column: Score Strip (mobile) + 8x8 Glowing Grid + 3-Piece Dock */}
        <div className="flex-1 flex flex-col items-center justify-between lg:justify-center lg:gap-6 w-full max-w-[460px] mx-auto min-h-0">
          {/* Score & Best Header (Clean unboxed typographic hierarchy) */}
          <div className="w-full flex items-end justify-between px-1 pt-0.5 pb-1 shrink-0">
            <div className="flex items-center gap-2 text-slate-400">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[11px] font-medium leading-none text-slate-400">
                  Best
                </span>
                <span className="font-mono-score text-base sm:text-lg font-bold text-amber-300 leading-tight">
                  {highScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="text-center">
              <div className="font-mono-score text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none">
                {displayScore.toLocaleString()}
              </div>
            </div>

            <div className="flex flex-col items-end min-w-[68px]">
              <span className="text-[11px] font-medium leading-none text-slate-400">
                Combo
              </span>
              <span
                className={`font-mono-score text-base sm:text-lg font-bold leading-tight transition-colors ${
                  streak >= 2 ? 'text-cyan-300' : 'text-slate-500'
                }`}
              >
                {streak >= 2 ? `x${streak}` : 'x1'}
              </span>
            </div>
          </div>

          {/* 8x8 Dark-Themed Glowing Grid Board */}
          <div className="relative flex items-center justify-center w-full shrink-0 my-auto">
            <div
              key={boardJoltKey}
              className={`relative rounded-2xl sm:rounded-3xl bg-[#131A2A] p-2 sm:p-3 border border-slate-700/45 shadow-[0_0_48px_rgba(6,182,212,0.12),inset_0_1px_1px_rgba(255,255,255,0.06)] ${
                boardJoltKey > 0 ? 'animate-board-jolt' : ''
              }`}
              style={{
                width: 'min(92vw, 49dvh, 436px)',
                height: 'min(92vw, 49dvh, 436px)',
              }}
            >
              {/* Subtle outer edge glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-2xl sm:rounded-3xl opacity-50"
                style={{
                  boxShadow:
                    streak >= 2
                      ? '0 0 28px rgba(34, 211, 238, 0.22)'
                      : '0 0 22px rgba(59, 130, 246, 0.12)',
                }}
              />

              {/* Inner 8x8 Grid */}
              <div
                ref={gridContainerRef}
                role="grid"
                aria-label="8 by 8 puzzle grid"
                className="relative w-full h-full grid grid-cols-8 grid-rows-8 gap-[4px] sm:gap-[5px] touch-none"
              >
                {grid.map((rowArr, r) =>
                  rowArr.map((cell, c) => {
                    const key = `${r},${c}`;
                    const ghostColor = ghostCellsMap.get(key);
                    const willClear =
                      completedRowSet.has(r) || completedColSet.has(c);
                    const previewHighlightColor =
                      preview && dragState
                        ? BLOCK_COLORS[dragState.piece.color]
                        : null;

                    return (
                      <div
                        key={key}
                        className="relative w-full h-full rounded-[6px] sm:rounded-[7px] bg-[#192238] border border-slate-700/35 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]"
                        style={
                          willClear && !cell && !ghostColor && previewHighlightColor
                            ? {
                                boxShadow: `inset 0 0 10px ${previewHighlightColor.glow}`,
                              }
                            : undefined
                        }
                      >
                        {cell ? (
                          <BlockTile
                            color={
                              willClear && dragState
                                ? dragState.piece.color
                                : cell.color
                            }
                            variant={willClear ? 'preview-clear' : 'solid'}
                            justPlaced={cell.justPlaced}
                          />
                        ) : ghostColor ? (
                          <BlockTile color={ghostColor} variant="ghost" />
                        ) : null}
                      </div>
                    );
                  })
                )}

                {/* 60fps Particle Explosion Canvas Overlay */}
                <ParticleCanvas burstEvent={burstEvent} />

                {/* Floating Combo / Clear Text Popups */}
                <AnimatePresence>
                  {popups.map((popup) => (
                    <motion.div
                      key={popup.id}
                      initial={{ opacity: 0, scale: 0.7, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: -22 }}
                      exit={{ opacity: 0, scale: 0.95, y: -40 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 text-center whitespace-nowrap"
                      style={{
                        left: `${popup.xPercent}%`,
                        top: `${popup.yPercent}%`,
                      }}
                    >
                      <div
                        className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        style={{ color: BLOCK_COLORS[popup.accentColor].light }}
                      >
                        {popup.title}
                      </div>
                      <div className="font-mono-score text-xs sm:text-sm font-bold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                        {popup.subtitle} · +{popup.points}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Brief No Moves Left Banner before Modal */}
                {gameStatus === 'NO_MOVES' && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/45 rounded-xl backdrop-blur-[2px]">
                    <span className="font-display text-2xl font-extrabold text-rose-300 tracking-tight drop-shadow-lg">
                      No Moves Left
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom 3-Piece Spawn Dock (Natural Thumb Zone) */}
          <section
            aria-label="Available block pieces"
            className="w-full shrink-0 pt-2 pb-1"
          >
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 items-center justify-items-center rounded-2xl bg-[#111827]/90 border border-slate-800/90 px-2.5 py-3 min-h-[112px] sm:min-h-[126px] touch-none">
              {dock.map((piece, idx) => {
                const isBeingDragged = dragState?.slotIndex === idx;
                const canFit = dockFitStatus[idx];

                return (
                  <div
                    key={piece ? piece.instanceId : `empty-${idx}`}
                    onPointerDown={
                      piece
                        ? (e) => handlePiecePointerDown(e, piece, idx)
                        : undefined
                    }
                    className={`w-full h-full min-h-[88px] flex items-center justify-center rounded-xl touch-none transition-transform duration-150 ${
                      piece
                        ? 'cursor-grab active:cursor-grabbing hover:bg-slate-800/35'
                        : 'pointer-events-none'
                    }`}
                  >
                    {piece && !isBeingDragged ? (
                      <motion.div
                        initial={{ scale: 0.72, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          duration: 0.2,
                          delay: idx * 0.04,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <PiecePreview
                          piece={piece}
                          cellSize={dockCellSize}
                          gap={2.5}
                          dimmed={!canFit}
                        />
                      </motion.div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Desktop Side Panel (Visible on lg+ viewports for full desktop presence) */}
        <aside className="hidden lg:flex flex-col gap-6 rounded-3xl bg-[#131A2A]/90 border border-slate-800/90 p-6 shadow-xl">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Session Stats
            </h2>
            <div className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="text-slate-400">Lines Cleared</span>
                <span className="font-mono-score font-bold text-slate-100">
                  {linesCleared}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="text-slate-400">Active Combo</span>
                <span className="font-mono-score font-bold text-cyan-300">
                  {streak >= 2 ? `x${streak}` : 'x1'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Peak Combo</span>
                <span className="font-mono-score font-bold text-amber-300">
                  {bestCombo > 1 ? `x${bestCombo}` : 'x1'}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-5">
            <h3 className="font-display text-base font-bold text-white">
              How to Play
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <li>1. Drag any of the 3 shapes onto the 8x8 glowing grid.</li>
              <li>2. Complete full rows or columns to blast them clear.</li>
              <li>3. Chain consecutive line clears to build your Combo multiplier.</li>
              <li>4. Game ends when none of the remaining shapes fit.</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={handleRestart}
            className="mt-1 w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RotateCcw className="w-4 h-4" />
            <span>New Game</span>
          </button>
        </aside>
      </main>

      {/* Floating Dragged Piece Layer (Offset above finger on touchscreens) */}
      {dragState && (
        <div
          aria-hidden="true"
          className="fixed z-40 pointer-events-none will-change-transform"
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${dragState.clientX}px, ${
              dragState.clientY + dragState.offsetY
            }px, 0) translate(-50%, -50%)`,
          }}
        >
          <PiecePreview
            piece={dragState.piece}
            cellSize={Math.max(24, boardCellSize - 5)}
            gap={4.5}
            isFloating
          />
        </div>
      )}

      {/* Game Over Modal */}
      {gameStatus === 'GAME_OVER' && (
        <GameOverModal
          score={score}
          highScore={highScore}
          isNewRecord={isNewRecord}
          linesCleared={linesCleared}
          bestCombo={bestCombo}
          onPlayAgain={handleRestart}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
