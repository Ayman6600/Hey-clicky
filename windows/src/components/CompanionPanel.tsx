import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Cpu,
  Monitor,
  MessageSquare,
  Power,
  ChevronDown,
  X,
  Sparkles,
  Keyboard
} from 'lucide-react';
import { AIModelSelection, CompanionVoiceState } from '../types';

interface CompanionPanelProps {
  currentVoiceState: CompanionVoiceState;
  selectedAiModel: AIModelSelection;
  onModelSelectionChanged: (newModel: AIModelSelection) => void;
  onQuitApplicationRequested: () => void;
}

/**
 * Native Companion Panel matching macOS CompanionPanelView.swift
 * Designed like Loom's recording panel — dark, rounded, minimal, and special.
 */
export const CompanionPanelView: React.FC<CompanionPanelProps> = ({
  currentVoiceState,
  selectedAiModel,
  onModelSelectionChanged,
  onQuitApplicationRequested,
}) => {
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState<boolean>(false);
  const [emailInputValue, setEmailInputValue] = useState<string>('');
  const [hasSubmittedEmail, setHasSubmittedEmail] = useState<boolean>(false);

  const modelDisplayMap: Record<AIModelSelection, { label: string; tag: string }> = {
    'claude-3-7-sonnet': { label: 'Claude 3.7 Sonnet', tag: 'Fastest' },
    'claude-3-5-sonnet': { label: 'Claude 3.5 Sonnet', tag: 'Precise' },
    'claude-3-opus': { label: 'Claude 3 Opus', tag: 'Deep' },
  };

  const statusTextMap: Record<CompanionVoiceState, string> = {
    idle: 'Ready',
    listening: 'Listening',
    processing: 'Thinking',
    responding: 'Speaking',
  };

  const statusDotColorMap: Record<CompanionVoiceState, string> = {
    idle: '#34D399',      // DS.Colors.success (Emerald 400)
    listening: '#3380FF', // DS.Colors.overlayCursorBlue
    processing: '#FFB224',// DS.Colors.warning
    responding: '#A78BFA',
  };

  return (
    <div className="w-[320px] companion-panel text-[#ECEEED] flex flex-col select-none overflow-hidden">
      
      {/* ── Header (panelHeader) ── */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#373B39]">
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full transition-colors duration-200"
            style={{
              backgroundColor: statusDotColorMap[currentVoiceState],
              boxShadow: `0 0 8px ${statusDotColorMap[currentVoiceState]}`,
            }}
          />
          <span className="text-[14px] font-semibold tracking-tight text-[#ECEEED]">Clicky</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] font-medium text-[#6B736F]">
            {statusTextMap[currentVoiceState]}
          </span>
          <button
            onClick={() => {
              if ((window as any).__TAURI__) {
                (window as any).__TAURI__.invoke('hide_companion_panel_command');
              }
            }}
            className="w-5 h-5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[#6B736F] hover:text-[#ECEEED] transition-colors cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="p-4 flex flex-col gap-3.5">
        
        {/* Permissions / Status Banner */}
        <div className="text-[12px] font-medium text-[#ADB5B2] leading-relaxed">
          Hold <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-[11px] font-mono text-[#ECEEED] border border-white/[0.08]">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-[11px] font-mono text-[#ECEEED] border border-white/[0.08]">Alt</kbd> to talk.
        </div>

        {/* Model Picker Row */}
        <div>
          <label className="text-[11px] font-medium text-[#6B736F] uppercase tracking-wider mb-1.5 block">
            AI Model
          </label>
          <div className="relative">
            <button
              onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
              className="w-full surface-card px-3 py-2 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-[#3380FF]" />
                <span className="text-[13px] font-medium text-[#ECEEED]">
                  {modelDisplayMap[selectedAiModel].label}
                </span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-[#6B736F] transition-transform ${isModelDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {isModelDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute left-0 right-0 top-full mt-1 companion-panel border border-[#373B39] z-50 overflow-hidden shadow-2xl"
                >
                  {(Object.keys(modelDisplayMap) as AIModelSelection[]).map((key) => (
                    <button
                      key={key}
                      onClick={() => {
                        onModelSelectionChanged(key);
                        setIsModelDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between text-[12px] hover:bg-white/[0.06] transition-colors cursor-pointer border-b border-[#373B39] last:border-0 ${
                        selectedAiModel === key ? 'bg-[#3380FF]/15 text-[#60A5FA]' : 'text-[#ECEEED]'
                      }`}
                    >
                      <span>{modelDisplayMap[key].label}</span>
                      <span className="text-[10px] text-[#6B736F] bg-white/[0.06] px-1.5 py-0.5 rounded">
                        {modelDisplayMap[key].tag}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* System Permissions Checklist */}
        <div className="grid grid-cols-2 gap-2">
          <div className="surface-card px-2.5 py-2 flex items-center gap-2">
            <Mic className="w-3.5 h-3.5 text-[#34D399]" />
            <span className="text-[11px] text-[#ADB5B2]">Microphone</span>
          </div>
          <div className="surface-card px-2.5 py-2 flex items-center gap-2">
            <Monitor className="w-3.5 h-3.5 text-[#34D399]" />
            <span className="text-[11px] text-[#ADB5B2]">Screen Content</span>
          </div>
        </div>

        {/* DM Farza feedback button matching macOS button */}
        <a
          href="https://x.com/farzatv"
          target="_blank"
          rel="noopener noreferrer"
          className="surface-card px-3 py-2 flex items-center justify-between text-[#ADB5B2] hover:text-[#ECEEED] text-[12px] font-medium transition-colors"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5 text-[#3380FF]" />
            <span>DM Farza on X</span>
          </div>
          <span className="text-[10px] text-[#6B736F]">Feedback</span>
        </a>
      </div>

      {/* ── Footer ── */}
      <div className="px-4 py-3 border-t border-[#373B39] flex items-center justify-between bg-[#171918]/60">
        <span className="text-[11px] text-[#6B736F]">Clicky for Windows v1.0</span>
        <button
          onClick={onQuitApplicationRequested}
          className="flex items-center gap-1 text-[11px] font-medium text-[#FF6369] hover:text-[#FF8085] transition-colors cursor-pointer"
        >
          <Power className="w-3 h-3" />
          <span>Quit</span>
        </button>
      </div>
    </div>
  );
};
