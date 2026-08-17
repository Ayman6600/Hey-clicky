import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ResponseBubbleProps {
  responseTextContent: string;
  isStreamingResponseActive: boolean;
}

/**
 * Response bubble matching heyclicky.com's speech bubble + "on it!" pill aesthetic.
 * Shows a blue-bordered speech bubble for longer responses, or a red "on it!" pill
 * for short acknowledgments.
 */
export const ResponseBubbleView: React.FC<ResponseBubbleProps> = ({
  responseTextContent,
  isStreamingResponseActive,
}) => {
  if (!responseTextContent || responseTextContent.trim().length === 0) {
    return null;
  }

  // Filter out [POINT:...] tags from displayed text
  const cleanResponseText = responseTextContent
    .replace(/\[POINT:\d+,\d+:[^:\]]+:?[^\]]*\]/g, '')
    .trim();

  if (cleanResponseText.length === 0) return null;

  // Short responses get the red "on it!" pill style
  const isShortAcknowledgment = cleanResponseText.length < 30;

  if (isShortAcknowledgment) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="response-pill"
        >
          {cleanResponseText}
        </motion.div>
      </AnimatePresence>
    );
  }

  // Longer responses get the blue-bordered speech bubble
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -4 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="speech-bubble"
        style={{ maxWidth: '360px' }}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap m-0">
          {cleanResponseText}
          {isStreamingResponseActive && (
            <span className="inline-block w-0.5 h-4 bg-blue-500 ml-0.5 animate-pulse" />
          )}
        </p>
      </motion.div>
    </AnimatePresence>
  );
};
