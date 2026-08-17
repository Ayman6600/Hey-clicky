import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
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
 * - Native macOS-like pointer cursor (the Clicky companion)
 * - Waveform bar visualizer while listening
 * - Blue speech bubble / Orange "on it!" pill for responses
 * - Yellow dashed circle + pointer for element pointing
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

  if (!isOverlayVisible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[999999] overflow-hidden select-none">
      
      {/* ── Yellow Dashed Pointing Circle at Target ── */}
      {activePointingTarget && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute"
          style={{
            left: activePointingTarget.screenXCoordinate,
            top: activePointingTarget.screenYCoordinate,
          }}
        >
          <div className="pointing-circle" />
          <div className="pointing-arrow" />
        </motion.div>
      )}

      {/* ── Companion Element (Follows Cursor) ── */}
      <motion.div
        animate={{
          x: currentCursorPosition.x + 16,
          y: currentCursorPosition.y + 16,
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
          {/* ── Waveform Bars (visible while listening) ── */}
          {currentVoiceState === 'listening' && (
            <div className="absolute -top-12 left-4">
              <WaveformDotsVisualizer normalizedVolumeLevel={liveAudioVolumeLevel} />
            </div>
          )}

          {/* ── Response Bubble / "on it!" Pill ── */}
          {accumulatedResponseText.length > 0 && (
            <div className="absolute top-4 left-4">
              <ResponseBubbleView
                responseTextContent={accumulatedResponseText}
                isStreamingResponseActive={isStreamingResponseActive}
              />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
