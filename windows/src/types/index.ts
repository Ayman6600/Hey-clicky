/**
 * Type Definitions for Clicky Windows Companion App
 */

export type CompanionVoiceState = 'idle' | 'listening' | 'processing' | 'responding';

export type AIModelSelection = 'claude-3-7-sonnet' | 'claude-3-5-sonnet' | 'claude-3-opus';

export interface PointingTargetCoordinates {
  screenXCoordinate: number;
  screenYCoordinate: number;
  targetElementLabel: string;
  targetScreenIdentifier?: string;
}

export interface ConversationChatMessage {
  messageIdentifier: string;
  messageRole: 'user' | 'assistant';
  textContent: string;
  timestampCreated: number;
  screenSnapshotBase64?: string;
}

export interface AppConfigurationSettings {
  cloudWorkerProxyUrl: string;
  selectedAiModel: AIModelSelection;
  showCursorCompanionAlways: boolean;
  pushToTalkShortcutKeyCombo: string;
  enableTextToSpeechAudio: boolean;
  audioVolumeLevel: number;
}
