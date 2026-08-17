/**
 * ElevenLabs Text-To-Speech (TTS) Client for Clicky Windows
 * Sends response text to `/tts` via Worker proxy and plays MPEG audio via WebAudio API.
 */

import { getActiveWorkerProxyUrl } from './workerProxy';

export interface ElevenLabsAudioPlaybackCallbacks {
  onAudioPlaybackStarted?: () => void;
  onAudioPlaybackCompleted?: () => void;
  onAudioPlaybackError?: (errorMessage: string) => void;
}

export class ElevenLabsTTSPlayer {
  private currentAudioElement: HTMLAudioElement | null = null;
  private isCurrentlyPlayingAudio: boolean = false;

  public getIsPlaying(): boolean {
    return this.isCurrentlyPlayingAudio;
  }

  public async convertTextToSpeechAndPlay(
    textToSynthesize: string,
    callbacks?: ElevenLabsAudioPlaybackCallbacks
  ): Promise<void> {
    try {
      this.stopCurrentAudioPlayback();

      // Clean pointing tags from text before sending to TTS engine
      const cleanedTextForSpeech = textToSynthesize
        .replace(/\[POINT:\d+,\d+:[^:\]]+:?[^\]]*\]/g, '')
        .trim();

      if (cleanedTextForSpeech.length === 0) {
        return;
      }

      const activeWorkerUrl = getActiveWorkerProxyUrl();
      const ttsEndpointUrl = `${activeWorkerUrl}/tts`;

      const requestPayload = {
        text: cleanedTextForSpeech,
        model_id: 'eleven_flash_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      };

      const response = await fetch(ttsEndpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const errorDetailsText = await response.text();
        throw new Error(`ElevenLabs TTS proxy failed (${response.status}): ${errorDetailsText}`);
      }

      const audioBlobData = await response.blob();
      const audioObjectUrl = URL.createObjectURL(audioBlobData);

      this.currentAudioElement = new Audio(audioObjectUrl);
      this.isCurrentlyPlayingAudio = true;

      this.currentAudioElement.onplay = () => {
        callbacks?.onAudioPlaybackStarted?.();
      };

      this.currentAudioElement.onended = () => {
        this.isCurrentlyPlayingAudio = false;
        URL.revokeObjectURL(audioObjectUrl);
        callbacks?.onAudioPlaybackCompleted?.();
      };

      this.currentAudioElement.onerror = (errorEvent) => {
        this.isCurrentlyPlayingAudio = false;
        URL.revokeObjectURL(audioObjectUrl);
        callbacks?.onAudioPlaybackError?.('Error playing audio stream');
      };

      await this.currentAudioElement.play();
    } catch (error: any) {
      this.isCurrentlyPlayingAudio = false;
      console.error('[ElevenLabs] TTS error:', error);
      callbacks?.onAudioPlaybackError?.(error?.message || 'Failed to synthesize audio');
    }
  }

  public stopCurrentAudioPlayback(): void {
    if (this.currentAudioElement) {
      this.currentAudioElement.pause();
      this.currentAudioElement.currentTime = 0;
      this.currentAudioElement = null;
    }
    this.isCurrentlyPlayingAudio = false;
  }
}
