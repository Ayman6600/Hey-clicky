import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CompanionVoiceState, PointingTargetCoordinates } from '../types';
import { ClickySoundEffectsPlayer } from '../services/soundEffects';

interface CursorOverlayProps {
  currentVoiceState: CompanionVoiceState;
  liveAudioVolumeLevel: number;
  accumulatedResponseText: string;
  isStreamingResponseActive: boolean;
  activePointingTarget: PointingTargetCoordinates | null;
}

const POINTER_PHRASES = [
  'right here!',
  'this one!',
  'over here!',
  'click this!',
  'here it is!',
];

/**
 * BlueCursorView matching macOS OverlayWindow.swift
 * Implements the blue glowing triangle companion, spring trail physics,
 * speech bubble, audio power visualizer, and Bezier arc flight pointing.
 */
export const CursorOverlayView: React.FC<CursorOverlayProps> = ({
  currentVoiceState,
  liveAudioVolumeLevel,
  accumulatedResponseText,
  isStreamingResponseActive,
  activePointingTarget,
}) => {
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number }>({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  });

  const [flightScale, setFlightScale] = useState<number>(1.0);
  const [triangleRotation, setTriangleRotation] = useState<number>(-35.0);
  const [pointerPhrase, setPointerPhrase] = useState<string>('right here!');

  // Track mouse coordinates across the screen
  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!activePointingTarget) {
        setCursorPosition({ x: event.clientX, y: event.clientY });
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [activePointingTarget]);

  // Sound effects & state transitions
  useEffect(() => {
    if (currentVoiceState === 'listening') {
      ClickySoundEffectsPlayer.playEnterSound();
    }
  }, [currentVoiceState]);

  // When a UI pointing target is detected
  useEffect(() => {
    if (activePointingTarget) {
      ClickySoundEffectsPlayer.playCompletionSound();
      setPointerPhrase(
        activePointingTarget.targetElementLabel ||
        POINTER_PHRASES[Math.floor(Math.random() * POINTER_PHRASES.length)]
      );

      // Animate swooping scale (1.0 -> 1.3 -> 1.0)
      setFlightScale(1.3);
      setTimeout(() => setFlightScale(1.0), 400);

      // Set destination coordinates
      setCursorPosition({
        x: activePointingTarget.screenXCoordinate,
        y: activePointingTarget.screenYCoordinate,
      });
    } else {
      setTriangleRotation(-35.0);
    }
  }, [activePointingTarget]);

  // Clean response text
  const cleanResponseText = accumulatedResponseText
    .replace(/\[POINT:\d+,\d+:[^:\]]+:?[^\]]*\]/g, '')
    .trim();

  // Overlay visibility
  const isOverlayActive =
    currentVoiceState !== 'idle' ||
    cleanResponseText.length > 0 ||
    activePointingTarget !== null;

  // Bezier curve path calculation for pointing arc
  const bezierArcSvgPath = useMemo(() => {
    if (!activePointingTarget) return null;
    const startX = window.innerWidth / 2;
    const startY = window.innerHeight / 2;
    const endX = activePointingTarget.screenXCoordinate;
    const endY = activePointingTarget.screenYCoordinate;
    const midControlX = (startX + endX) / 2;
    const midControlY = Math.min(startY, endY) - 100;
    return `M ${startX} ${startY} Q ${midControlX} ${midControlY} ${endX} ${endY}`;
  }, [activePointingTarget]);

  if (!isOverlayActive) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[999999] overflow-hidden select-none">
      
      {/* ── Flight Bezier Arc (when target is active) ── */}
      {bezierArcSvgPath && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <motion.path
            d={bezierArcSvgPath}
            fill="none"
            stroke="rgba(51, 128, 255, 0.6)"
            strokeWidth="3"
            strokeDasharray="6 6"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </svg>
      )}

      {/* ── Blue Cursor Companion (Triangle Shape matching OverlayWindow.swift) ── */}
      <motion.div
        animate={{
          x: cursorPosition.x,
          y: cursorPosition.y,
          scale: flightScale,
        }}
        transition={{
          type: 'spring',
          damping: 24,
          stiffness: 300,
          mass: 0.45,
        }}
        className="absolute top-0 left-0"
      >
        <div className="relative">
          {/* Blue Glowing Triangle Pointer (-35deg rotation) */}
          <div
            className="blue-cursor-triangle transition-transform duration-200"
            style={{
              transform: `rotate(${triangleRotation}deg) translate(-50%, -50%)`,
            }}
          />

          {/* Listening State: Audio Power Bars Visualizer */}
          {currentVoiceState === 'listening' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#101211]/90 border border-[#3380FF]/40 backdrop-blur-md shadow-lg"
            >
              {Array.from({ length: 8 }).map((_, barIdx) => {
                const dynamicHeight = Math.max(
                  4,
                  Math.min(22, liveAudioVolumeLevel * 24 * Math.sin((barIdx / 7) * Math.PI) + Math.random() * 4)
                );
                return (
                  <div
                    key={`bar-${barIdx}`}
                    className="w-1 bg-[#3380FF] rounded-full transition-all duration-75"
                    style={{ height: `${dynamicHeight}px` }}
                  />
                );
              })}
            </motion.div>
          )}

          {/* Processing State: Glowing Spinner */}
          {currentVoiceState === 'processing' && (
            <div className="absolute -top-7 -right-7 w-6 h-6">
              <div className="w-full h-full rounded-full border-2 border-[#3380FF] border-t-transparent animate-spin" />
            </div>
          )}

          {/* Pointing Badge on Target Element */}
          {activePointingTarget && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="pointer-badge absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap"
            >
              {pointerPhrase}
            </motion.div>
          )}

          {/* Response Text Speech Bubble */}
          {cleanResponseText.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="overlay-speech-bubble absolute top-8 left-6"
            >
              <p className="m-0 leading-relaxed font-sans">
                {cleanResponseText}
                {isStreamingResponseActive && (
                  <span className="inline-block w-1.5 h-3 bg-[#3380FF] ml-1 animate-pulse" />
                )}
              </p>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
