import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Cpu,
  Monitor,
  MessageSquare,
  Power,
  Keyboard,
  ExternalLink,
  ChevronDown,
  Volume2,
  Sparkles
} from 'lucide-react';
import { AIModelSelection, CompanionVoiceState } from '../types';

interface CompanionPanelProps {
  currentVoiceState: CompanionVoiceState;
  selectedAiModel: AIModelSelection;
  onModelSelectionChanged: (newModel: AIModelSelection) => void;
  onQuitApplicationRequested: () => void;
}

/**
 * Companion panel matching the dark, sleek aesthetic from the macOS Clicky app.
 * This renders inside the borderless system tray popup window.
 */
export const CompanionPanelView: React.FC<CompanionPanelProps> = ({
  currentVoiceState,
  selectedAiModel,
  onModelSelectionChanged,
  onQuitApplicationRequested,
}) => {
  const [isModelDropdownExpanded, setIsModelDropdownExpanded] = useState<boolean>(false);

  const modelDisplayNames: Record<AIModelSelection, { title: string; subtitle: string }> = {
    'claude-3-7-sonnet': { title: 'Claude 3.7 Sonnet', subtitle: 'Fast & smart — default model' },
    'claude-3-5-sonnet': { title: 'Claude 3.5 Sonnet', subtitle: 'Precise vision & reasoning' },
    'claude-3-opus': { title: 'Claude 3 Opus', subtitle: 'Deep analysis, complex tasks' },
  };

  const voiceStateDisplayInfo: Record<CompanionVoiceState, { label: string; color: string; dotColor: string }> = {
    idle: { label: 'Ready', color: 'text-emerald-400', dotColor: 'bg-emerald-500' },
    listening: { label: 'Listening...', color: 'text-blue-400', dotColor: 'bg-blue-500' },
    processing: { label: 'Thinking...', color: 'text-amber-400', dotColor: 'bg-amber-500' },
    responding: { label: 'Speaking', color: 'text-purple-400', dotColor: 'bg-purple-500' },
  };

  const currentStateDisplay = voiceStateDisplayInfo[currentVoiceState];

  return (
    <div className="w-[360px] p-5 rounded-2xl glass-panel text-slate-100 flex flex-col gap-4 select-none">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Clicky logo SVG matching heyclicky.com */}
          <div className="w-9 h-9 rounded-xl bg-white/[0.08] flex items-center justify-center border border-white/[0.06]">
            <svg width="22" height="14" viewBox="0 0 48 31" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M24.3 23.3 L33.4 23.3" />
                <path d="M9.5 12.4 L14.5 6.5 L24.3 23.3" />
                <path d="M27.1 12.4 L32.86 6.5 L38.4 12.4" />
              </g>
            </svg>
          </div>
          <div>
            <h1 className="text-[15px] font-semibold text-white tracking-tight leading-tight">heyclicky</h1>
            <p className="text-[11px] text-slate-400 leading-tight">windows companion</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            {currentVoiceState !== 'idle' && (
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${currentStateDisplay.dotColor} opacity-75`} />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${currentStateDisplay.dotColor}`} />
          </span>
          <span className={`text-[11px] font-medium ${currentStateDisplay.color}`}>
            {currentStateDisplay.label}
          </span>
        </div>
      </div>

      <div className="w-full h-px bg-white/[0.06]" />

      {/* ── Push-to-Talk Shortcut ── */}
      <div className="p-3.5 rounded-xl glass-card flex items-center gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
          <Keyboard className="w-[18px] h-[18px] text-blue-400" />
        </div>
        <div className="flex-1">
          <div className="text-[11px] text-slate-400 font-medium">Push-to-Talk</div>
          <div className="flex items-center gap-1.5 mt-1">
            <kbd className="px-2 py-0.5 rounded-md bg-white/[0.08] text-[11px] font-mono text-slate-200 border border-white/[0.08]">
              Ctrl
            </kbd>
            <span className="text-[10px] text-slate-500">+</span>
            <kbd className="px-2 py-0.5 rounded-md bg-white/[0.08] text-[11px] font-mono text-slate-200 border border-white/[0.08]">
              Space
            </kbd>
            <span className="text-[10px] text-slate-500 ml-1">hold to speak</span>
          </div>
        </div>
        {currentVoiceState === 'listening' && (
          <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
        )}
      </div>

      {/* ── Model Selector ── */}
      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-2">
          <Cpu className="w-3.5 h-3.5 text-slate-500" />
          AI Model
        </label>

        <div className="relative">
          <button
            onClick={() => setIsModelDropdownExpanded(!isModelDropdownExpanded)}
            className="w-full p-3 rounded-xl glass-card flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <div className="text-[13px] font-medium text-white">{modelDisplayNames[selectedAiModel].title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{modelDisplayNames[selectedAiModel].subtitle}</div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${isModelDropdownExpanded ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {isModelDropdownExpanded && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 right-0 top-full mt-1.5 rounded-xl glass-panel z-50 overflow-hidden"
              >
                {(Object.keys(modelDisplayNames) as AIModelSelection[]).map((modelKey) => (
                  <button
                    key={modelKey}
                    onClick={() => {
                      onModelSelectionChanged(modelKey);
                      setIsModelDropdownExpanded(false);
                    }}
                    className={`w-full p-3 text-left transition-colors cursor-pointer border-b border-white/[0.04] last:border-0 ${
                      selectedAiModel === modelKey
                        ? 'bg-blue-500/10'
                        : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedAiModel === modelKey && (
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                      )}
                      <div>
                        <div className="text-[13px] font-medium text-white">{modelDisplayNames[modelKey].title}</div>
                        <div className="text-[11px] text-slate-400">{modelDisplayNames[modelKey].subtitle}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Permissions ── */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 rounded-lg glass-card flex items-center gap-2">
          <Mic className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] text-slate-300">Microphone</span>
        </div>
        <div className="p-2.5 rounded-lg glass-card flex items-center gap-2">
          <Monitor className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] text-slate-300">Screen</span>
        </div>
      </div>

      <div className="w-full h-px bg-white/[0.06]" />

      {/* ── Footer ── */}
      <div className="flex items-center justify-between">
        <a
          href="https://x.com/farzatv"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Feedback</span>
          <ExternalLink className="w-2.5 h-2.5 text-slate-600" />
        </a>

        <button
          onClick={onQuitApplicationRequested}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 text-[11px] font-medium transition-colors cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
          <span>Quit</span>
        </button>
      </div>
    </div>
  );
};
