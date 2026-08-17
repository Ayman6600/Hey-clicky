import React, { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { register, unregister } from '@tauri-apps/plugin-global-shortcut';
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

  // Global Keyboard Event Monitor for Push-To-Talk
  useEffect(() => {
    const registerGlobalShortcut = async () => {
      try {
        // Use Tauri v2 global shortcut plugin
        await register('CommandOrControl+Space', async (event) => {
          if (event.state === 'Pressed') {
            setCurrentVoiceState((prevState) => {
              if (prevState === 'idle') {
                startVoicePushToTalkSession();
                return 'listening';
              }
              return prevState;
            });
          } else if (event.state === 'Released') {
            setCurrentVoiceState((prevState) => {
              if (prevState === 'listening') {
                stopVoicePushToTalkAndProcess();
                return 'processing';
              }
              return prevState;
            });
          }
        });
        console.log('[App] Global shortcut registered: Ctrl+Space');
      } catch (error) {
        console.error('[App] Failed to register global shortcut', error);
      }
    };

    registerGlobalShortcut();

    return () => {
      unregister('CommandOrControl+Space').catch(console.error);
    };
  }, []);

  const startVoicePushToTalkSession = async () => {
    try {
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

      // Call screen capture backend BEFORE calling Claude
      let screenshotBase64 = '';
      try {
        const captureResult = await invoke<{ screenshot_base64_jpeg: string }>('capture_screen_command');
        screenshotBase64 = captureResult.screenshot_base64_jpeg;
        console.log('[App] Screen capture successful, size:', screenshotBase64.length);
      } catch (captureError) {
        console.error('[App] Failed to capture screen:', captureError);
      }

      // Call Claude Vision API via proxy
      setIsStreamingResponseActive(true);
      setCurrentVoiceState('responding');

      const fullAssistantResponseText = await sendChatMessageToClaude({
        userTranscriptText: finalizedTranscript,
        screenSnapshotBase64ImageData: screenshotBase64,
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

  const handleQuitApplication = async () => {
    try {
      await unregister('CommandOrControl+Space');
    } catch (e) {}
    
    if ((window as any).__TAURI__) {
      (window as any).__TAURI__.process?.exit?.(0);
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
