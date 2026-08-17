import React from 'react';

interface WaveformVisualizerProps {
  normalizedVolumeLevel: number;
  barCount?: number;
}

/**
 * Waveform visualizer matching the heyclicky.com pill-bar pattern.
 * Each bar scales its height based on the mic volume level,
 * with a sine-wave distribution so center bars are taller.
 */
export const WaveformDotsVisualizer: React.FC<WaveformVisualizerProps> = ({
  normalizedVolumeLevel,
  barCount = 10,
}) => {
  return (
    <div className="waveform-bars">
      {Array.from({ length: barCount }).map((_, barIndex) => {
        // Bell-curve distribution: center bars respond more to volume
        const centerDistanceNormalized = Math.abs(barIndex - barCount / 2) / (barCount / 2);
        const bellCurveMultiplier = 1 - centerDistanceNormalized * 0.6;

        // Base height for bars is 8px, max height is 24px
        const baseHeight = 8;
        const dynamicHeight = baseHeight + (normalizedVolumeLevel * bellCurveMultiplier * 20);
        const clampedHeight = Math.max(8, Math.min(28, dynamicHeight));

        return (
          <div
            key={`waveform-bar-${barIndex}`}
            className="waveform-bar"
            style={{ height: `${clampedHeight}px` }}
          />
        );
      })}
    </div>
  );
};
