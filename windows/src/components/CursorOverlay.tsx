import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CompanionVoiceState, PointingTargetCoordinates } from '../types';
import { WaveformDotsVisualizer } from './Waveform';
import { ResponseBubbleView } from './ResponseBubble';

interface CursorOverlayProps {
  currentVoiceState: CompanionVoiceState;
  liveAudioVolumeLevel: number;
  accumulatedResponseText: string;
  isStreamingResponseActive: boolean;
  activePointingTarget: PointingTargetCoordinates | null;
}

/**
 * Full-screen transparent overlay rendering:
 * - Clicky green cursor companion (SVG arrow matching heyclicky.com logo)
 * - Waveform dot visualizer while listening
 * - Speech bubble / "on it!" pill for responses
 * - Yellow dashed circle for element pointing
 * - SVG Bezier arc path from cursor to target
 */
export const CursorOverlayView: React.FC<CursorOverlayProps> = ({
  currentVoiceState,
  liveAudioVolumeLevel,
  accumulatedResponseText,
  isStreamingResponseActive,
  activePointingTarget,
}) => {
  const [currentCursorPosition, setCurrentCursorPosition] = useState<{ x: number; y: number }>({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  });

  // Track mouse position when not pointing
  useEffect(() => {
    const handleMouseMoveEvent = (event: MouseEvent) => {
      if (!activePointingTarget) {
        setCurrentCursorPosition({ x: event.clientX, y: event.clientY });
      }
    };
    window.addEventListener('mousemove', handleMouseMoveEvent);
    return () => window.removeEventListener('mousemove', handleMouseMoveEvent);
  }, [activePointingTarget]);

  // When a pointing target is set, animate cursor position to target
  useEffect(() => {
    if (activePointingTarget) {
      setCurrentCursorPosition({
        x: activePointingTarget.screenXCoordinate,
        y: activePointingTarget.screenYCoordinate,
      });
    }
  }, [activePointingTarget]);

  const isOverlayVisible =
    currentVoiceState !== 'idle' ||
    accumulatedResponseText.length > 0 ||
    activePointingTarget !== null;

  // Compute Bezier path for pointing arc
  const bezierPathData = useMemo(() => {
    if (!activePointingTarget) return null;
    const startX = window.innerWidth / 2;
    const startY = window.innerHeight / 2;
    const endX = activePointingTarget.screenXCoordinate;
    const endY = activePointingTarget.screenYCoordinate;
    const controlX = (startX + endX) / 2;
    const controlY = Math.min(startY, endY) - 120;
    return `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
  }, [activePointingTarget]);

  if (!isOverlayVisible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[999999] overflow-hidden select-none">

      {/* ── SVG Bezier Arc for Pointing ── */}
      {bezierPathData && activePointingTarget && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <motion.path
            d={bezierPathData}
            fill="none"
            stroke="rgba(255, 186, 8, 0.5)"
            strokeWidth="2.5"
            strokeDasharray="8 6"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
          />
        </svg>
      )}

      {/* ── Yellow Dashed Pointing Circle at Target ── */}
      {activePointingTarget && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute"
          style={{
            left: activePointingTarget.screenXCoordinate - 32,
            top: activePointingTarget.screenYCoordinate - 32,
          }}
        >
          <div className="pointing-circle" />
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-500/90 text-white text-[11px] font-semibold whitespace-nowrap shadow-lg"
          >
            {activePointingTarget.targetElementLabel}
          </motion.div>
        </motion.div>
      )}

      {/* ── Clicky Cursor Companion ── */}
      <motion.div
        animate={{
          x: currentCursorPosition.x - 12,
          y: currentCursorPosition.y - 12,
        }}
        transition={{
          type: 'spring',
          damping: 25,
          stiffness: 280,
          mass: 0.4,
        }}
        className="absolute top-0 left-0"
      >
        <div className="relative">
          {/* Listening ring effect */}
          {currentVoiceState === 'listening' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full border-2 border-emerald-400/40 animate-listening-ring" />
            </div>
          )}

          {/* Green Clicky cursor arrow (matching the heyclicky.com logo arrow) */}
          <div className={`clicky-cursor ${currentVoiceState !== 'idle' ? 'animate-pulse-glow' : ''} rounded-full`}>
            <svg width="28" height="28" viewBox="0 0 48 31" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g stroke="#34c759" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M24.3 23.3 L33.4 23.3" />
                <path d="M9.5 12.4 L14.5 6.5 L24.3 23.3" />
                <path d="M27.1 12.4 L32.86 6.5 L38.4 12.4" />
              </g>
            </svg>
          </div>

          {/* Processing spinner */}
          {currentVoiceState === 'processing' && (
            <div className="absolute -top-1 -right-1 w-5 h-5">
              <div className="w-full h-full rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
            </div>
          )}
        </div>

        {/* ── Waveform Dots (visible while listening) ── */}
        {currentVoiceState === 'listening' && (
          <div className="absolute top-10 left-1/2 -translate-x-1/2">
            <WaveformDotsVisualizer normalizedVolumeLevel={liveAudioVolumeLevel} />
          </div>
        )}

        {/* ── Response Bubble / "on it!" Pill ── */}
        {accumulatedResponseText.length > 0 && (
          <div className="absolute top-10 left-8">
            <ResponseBubbleView
              responseTextContent={accumulatedResponseText}
              isStreamingResponseActive={isStreamingResponseActive}
            />
          </div>
        )}
      </motion.div>
    </div>
  );
};
