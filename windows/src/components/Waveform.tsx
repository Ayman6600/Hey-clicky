import React from 'react';

interface WaveformDotsVisualizerProps {
  normalizedVolumeLevel: number;
  dotCount?: number;
}

/**
 * Waveform visualizer matching the heyclicky.com dot-circle pattern.
 * Each dot scales and changes opacity based on the mic volume level,
 * with a sine-wave distribution so center dots are tallest.
 */
export const WaveformDotsVisualizer: React.FC<WaveformDotsVisualizerProps> = ({
  normalizedVolumeLevel,
  dotCount = 14,
}) => {
  return (
    <div className="waveform-dots">
      {Array.from({ length: dotCount }).map((_, dotIndex) => {
        // Bell-curve distribution: center dots respond more to volume
        const centerDistanceNormalized = Math.abs(dotIndex - dotCount / 2) / (dotCount / 2);
        const bellCurveMultiplier = 1 - centerDistanceNormalized * 0.6;

        // Scale each dot between base size and max based on volume
        const baseScale = 0.5;
        const dynamicScale = baseScale + normalizedVolumeLevel * bellCurveMultiplier * 1.8;
        const clampedScale = Math.max(0.4, Math.min(2.2, dynamicScale));

        // Opacity follows volume
        const dynamicOpacity = 0.25 + normalizedVolumeLevel * bellCurveMultiplier * 0.75;

        return (
          <div
            key={`waveform-dot-${dotIndex}`}
            className="waveform-dot"
            style={{
              transform: `scale(${clampedScale})`,
              opacity: dynamicOpacity,
            }}
          />
        );
      })}
    </div>
  );
};
