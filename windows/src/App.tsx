import React, { useState, useEffect, useRef } from 'react';
import {
  CompanionVoiceState,
  AIModelSelection,
  PointingTargetCoordinates,
  ConversationChatMessage
} from './types';
import { CompanionPanelView } from './components/CompanionPanel';
import { CursorOverlayView } from './components/CursorOverlay';
import { AssemblyAIStreamingSessionManager } from './services/assemblyai';
import { sendChatMessageToClaude } from './services/claude';
import { ElevenLabsTTSPlayer } from './services/elevenlabs';

export const App: React.FC = () => {
  const [currentVoiceState, setCurrentVoiceState] = useState<CompanionVoiceState>('idle');
  const [selectedAiModel, setSelectedAiModel] = useState<AIModelSelection>('claude-3-7-sonnet');
  const [liveAudioVolumeLevel, setLiveAudioVolumeLevel] = useState<number>(0);
  const [accumulatedResponseText, setAccumulatedResponseText] = useState<string>('');
  const [isStreamingResponseActive, setIsStreamingResponseActive] = useState<boolean>(false);
  const [activePointingTarget, setActivePointingTarget] = useState<PointingTargetCoordinates | null>(null);
  const [conversationHistory, setConversationHistory] = useState<ConversationChatMessage[]>([]);

  // Service instances
  const assemblyAiSessionRef = useRef<AssemblyAIStreamingSessionManager | null>(null);
  const elevenLabsPlayerRef = useRef<ElevenLabsTTSPlayer | null>(null);

  // Initialize service instances on mount
  useEffect(() => {
    assemblyAiSessionRef.current = new AssemblyAIStreamingSessionManager();
    elevenLabsPlayerRef.current = new ElevenLabsTTSPlayer();

    return () => {
      elevenLabsPlayerRef.current?.stopCurrentAudioPlayback();
    };
  }, []);

  // Global Keyboard Event Monitor for Push-To-Talk (Ctrl + Alt)
  useEffect(() => {
    let isCtrlPressed = false;
    let isAltPressed = false;

    const handleKeyDown = async (event: KeyboardEvent) => {
      if (event.key === 'Control') isCtrlPressed = true;
      if (event.key === 'Alt') isAltPressed = true;

      // Start PTT hold when Ctrl + Alt are pressed
      if (isCtrlPressed && isAltPressed && currentVoiceState === 'idle') {
        event.preventDefault();
        await startVoicePushToTalkSession();
      }
    };

    const handleKeyUp = async (event: KeyboardEvent) => {
      if (event.key === 'Control') isCtrlPressed = false;
      if (event.key === 'Alt') isAltPressed = false;

      // Stop PTT hold when either modifier key is released
      if ((!isCtrlPressed || !isAltPressed) && currentVoiceState === 'listening') {
        event.preventDefault();
        await stopVoicePushToTalkAndProcess();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [currentVoiceState]);

  const startVoicePushToTalkSession = async () => {
    try {
      setCurrentVoiceState('listening');
      setAccumulatedResponseText('');
      setActivePointingTarget(null);

      if (assemblyAiSessionRef.current) {
        await assemblyAiSessionRef.current.startStreamingDictationSession({
          onPartialTranscriptReceived: (partialText: string) => {
            // Live transcript update
          },
          onFinalTranscriptReceived: (finalText: string) => {
            // Updated final transcript
          },
          onAudioLevelChanged: (normalizedLevel: number) => {
            setLiveAudioVolumeLevel(normalizedLevel);
          },
          onErrorOccurred: (errorMsg: string) => {
            console.error('[App] Dictation error:', errorMsg);
            setCurrentVoiceState('idle');
          },
        });
      }
    } catch (error) {
      console.error('[App] Error starting dictation:', error);
      setCurrentVoiceState('idle');
    }
  };

  const stopVoicePushToTalkAndProcess = async () => {
    try {
      setCurrentVoiceState('processing');
      setLiveAudioVolumeLevel(0);

      // Stop mic dictation and obtain final transcription string
      let finalizedTranscript = '';
      if (assemblyAiSessionRef.current) {
        finalizedTranscript = await assemblyAiSessionRef.current.stopStreamingDictationSession();
      }

      if (!finalizedTranscript || finalizedTranscript.trim().length === 0) {
        setCurrentVoiceState('idle');
        return;
      }

      // Add user message to conversation history
      const newUserMessage: ConversationChatMessage = {
        messageIdentifier: `msg-${Date.now()}`,
        messageRole: 'user',
        textContent: finalizedTranscript,
        timestampCreated: Date.now(),
      };
      setConversationHistory((prevHistory) => [...prevHistory, newUserMessage]);

      // Call Claude Vision API via proxy
      setIsStreamingResponseActive(true);
      setCurrentVoiceState('responding');

      const fullAssistantResponseText = await sendChatMessageToClaude({
        userTranscriptText: finalizedTranscript,
        selectedAiModel: selectedAiModel,
        previousConversationHistory: conversationHistory,
        onStreamingDeltaTextReceived: (streamingTextChunk: string) => {
          setAccumulatedResponseText(streamingTextChunk);
        },
        onPointTagDetected: (xCoord: number, yCoord: number, labelText: string, screenId: string) => {
          setActivePointingTarget({
            screenXCoordinate: xCoord,
            screenYCoordinate: yCoord,
            targetElementLabel: labelText,
            targetScreenIdentifier: screenId,
          });
        },
      });

      setIsStreamingResponseActive(false);

      // Add assistant response to history
      const newAssistantMessage: ConversationChatMessage = {
        messageIdentifier: `msg-${Date.now() + 1}`,
        messageRole: 'assistant',
        textContent: fullAssistantResponseText,
        timestampCreated: Date.now(),
      };
      setConversationHistory((prevHistory) => [...prevHistory, newAssistantMessage]);

      // Synthesize ElevenLabs TTS
      if (elevenLabsPlayerRef.current) {
        await elevenLabsPlayerRef.current.convertTextToSpeechAndPlay(fullAssistantResponseText, {
          onAudioPlaybackCompleted: () => {
            // Auto fade out after 2 seconds
            setTimeout(() => {
              setCurrentVoiceState('idle');
              setActivePointingTarget(null);
            }, 2000);
          },
        });
      } else {
        setTimeout(() => {
          setCurrentVoiceState('idle');
          setActivePointingTarget(null);
        }, 3000);
      }
    } catch (error) {
      console.error('[App] Processing pipeline error:', error);
      setIsStreamingResponseActive(false);
      setCurrentVoiceState('idle');
    }
  };

  const handleQuitApplication = () => {
    if ((window as any).__TAURI__) {
      (window as any).__TAURI__.process.exit(0);
    } else {
      window.close();
    }
  };

  // Determine window view context (panel or overlay)
  const isOverlayWindowMode = window.location.search.includes('overlay=true') || window.name === 'overlay';

  if (isOverlayWindowMode) {
    return (
      <CursorOverlayView
        currentVoiceState={currentVoiceState}
        liveAudioVolumeLevel={liveAudioVolumeLevel}
        accumulatedResponseText={accumulatedResponseText}
        isStreamingResponseActive={isStreamingResponseActive}
        activePointingTarget={activePointingTarget}
      />
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-transparent">
      <CompanionPanelView
        currentVoiceState={currentVoiceState}
        selectedAiModel={selectedAiModel}
        onModelSelectionChanged={(newModel) => setSelectedAiModel(newModel)}
        onQuitApplicationRequested={handleQuitApplication}
      />
      <CursorOverlayView
        currentVoiceState={currentVoiceState}
        liveAudioVolumeLevel={liveAudioVolumeLevel}
        accumulatedResponseText={accumulatedResponseText}
        isStreamingResponseActive={isStreamingResponseActive}
        activePointingTarget={activePointingTarget}
      />
    </div>
  );
};
