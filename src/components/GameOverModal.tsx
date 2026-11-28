import React from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { motion } from 'motion/react';

interface GameOverModalProps {
  score: number;
  highScore: number;
  isNewRecord: boolean;
  linesCleared: number;
  bestCombo: number;
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  score,
  highScore,
  isNewRecord,
  linesCleared,
  bestCombo,
  onPlayAgain,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm rounded-3xl bg-[#131A2A] border border-slate-700/70 p-6 sm:p-7 shadow-2xl text-center"
      >
        <p className="text-xs font-semibold tracking-wider text-rose-400">
          No Moves Left
        </p>
        <h2
          id="game-over-title"
          className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white"
        >
          Game Over
        </h2>

        <div className="mt-6 py-5 border-y border-slate-800/90">
          <div className="text-xs font-medium text-slate-400">Final Score</div>
          <div className="mt-1 font-mono-score text-5xl font-bold text-white tracking-tight">
            {score.toLocaleString()}
          </div>

          {isNewRecord ? (
            <div className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>New High Score</span>
            </div>
          ) : (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-sm text-slate-400">
              <Trophy className="w-4 h-4 text-amber-400/80 shrink-0" />
              <span>Best</span>
              <span className="font-mono-score font-semibold text-slate-200">
                {highScore.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-xs text-slate-400">Lines Cleared</div>
            <div className="mt-0.5 font-mono-score text-xl font-bold text-slate-100">
              {linesCleared}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Peak Combo</div>
            <div className="mt-0.5 font-mono-score text-xl font-bold text-cyan-300">
              {bestCombo > 1 ? `x${bestCombo}` : 'x1'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 w-full min-h-[52px] flex items-center justify-center gap-2.5 rounded-2xl bg-cyan-400 text-slate-950 font-display text-base font-bold shadow-lg shadow-cyan-500/20 hover:bg-cyan-300 active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <RotateCcw className="w-5 h-5 shrink-0" />
          <span>Play Again</span>
        </button>
      </motion.div>
    </motion.div>
  );
};
