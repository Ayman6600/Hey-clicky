/**
 * AssemblyAI Real-Time Streaming STT Client for Clicky Windows
 * Fetches short-lived token from `/transcribe-token` via Worker proxy,
 * then opens a WebSocket to AssemblyAI `u3-rt-pro` streaming endpoint.
 */

import { getActiveWorkerProxyUrl } from './workerProxy';

export interface AssemblyAISessionCallbacks {
  onPartialTranscriptReceived: (partialText: string) => void;
  onFinalTranscriptReceived: (finalText: string) => void;
  onAudioLevelChanged: (normalizedVolumeLevel: number) => void;
  onErrorOccurred: (errorMessage: string) => void;
}

export class AssemblyAIStreamingSessionManager {
  private webSocketInstance: WebSocket | null = null;
  private audioContextInstance: AudioContext | null = null;
  private mediaStreamInstance: MediaStream | null = null;
  private audioWorkletNodeInstance: ScriptProcessorNode | null = null;
  private accumulatedFinalTranscriptText: string = '';
  private isSessionActive: boolean = false;

  public async startStreamingDictationSession(callbacks: AssemblyAISessionCallbacks): Promise<void> {
    try {
      this.isSessionActive = true;
      this.accumulatedFinalTranscriptText = '';

      // 1. Fetch short-lived AssemblyAI token from Cloudflare Worker proxy
      const workerUrl = getActiveWorkerProxyUrl();
      const tokenResponse = await fetch(`${workerUrl}/transcribe-token`);
      if (!tokenResponse.ok) {
        throw new Error(`Failed to retrieve transcription token: ${tokenResponse.status}`);
      }
      const tokenResponseJsonData = await tokenResponse.json();
      const temporaryAuthToken = tokenResponseJsonData.token || tokenResponseJsonData;

      // 2. Connect to AssemblyAI WebSocket API v3
      const assemblyWebSocketUrl = `wss://streaming.assemblyai.com/v3/ws?sample_rate=16000&token=${temporaryAuthToken}`;
      this.webSocketInstance = new WebSocket(assemblyWebSocketUrl);

      this.webSocketInstance.onopen = () => {
        console.log('[AssemblyAI] WebSocket connection established successfully.');
        this.initializeMicrophoneAudioCapture(callbacks);
      };

      this.webSocketInstance.onmessage = (messageEvent: MessageEvent) => {
        try {
          const parsedMessageData = JSON.parse(messageEvent.data);
          if (parsedMessageData.message_type === 'PartialTranscript') {
            const partialText = parsedMessageData.text || '';
            callbacks.onPartialTranscriptReceived(
              (this.accumulatedFinalTranscriptText + ' ' + partialText).trim()
            );
          } else if (parsedMessageData.message_type === 'FinalTranscript') {
            const finalTextChunk = parsedMessageData.text || '';
            if (finalTextChunk.trim().length > 0) {
              this.accumulatedFinalTranscriptText = (
                this.accumulatedFinalTranscriptText + ' ' + finalTextChunk
              ).trim();
              callbacks.onFinalTranscriptReceived(this.accumulatedFinalTranscriptText);
            }
          }
        } catch (error) {
          console.error('[AssemblyAI] Error parsing WebSocket message:', error);
        }
      };

      this.webSocketInstance.onerror = (event: Event) => {
        console.error('[AssemblyAI] WebSocket error encountered:', event);
        callbacks.onErrorOccurred('AssemblyAI WebSocket connection error');
      };

      this.webSocketInstance.onclose = () => {
        console.log('[AssemblyAI] WebSocket connection closed.');
      };
    } catch (error: any) {
      console.error('[AssemblyAI] Start dictation session failed:', error);
      callbacks.onErrorOccurred(error?.message || 'Failed to start voice dictation');
    }
  }

  private async initializeMicrophoneAudioCapture(callbacks: AssemblyAISessionCallbacks): Promise<void> {
    try {
      this.mediaStreamInstance = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });

      this.audioContextInstance = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });

      const audioSourceNode = this.audioContextInstance.createMediaStreamSource(this.mediaStreamInstance);
      const bufferSize = 4096;
      this.audioWorkletNodeInstance = this.audioContextInstance.createScriptProcessor(bufferSize, 1, 1);

      this.audioWorkletNodeInstance.onaudioprocess = (audioProcessingEvent: AudioProcessingEvent) => {
        if (!this.isSessionActive || !this.webSocketInstance || this.webSocketInstance.readyState !== WebSocket.OPEN) {
          return;
        }

        const inputAudioBufferChannelData = audioProcessingEvent.inputBuffer.getChannelData(0);

        // Compute RMS volume level for live waveform visualization
        let sumOfSquareAudioSamples = 0;
        for (let i = 0; i < inputAudioBufferChannelData.length; i++) {
          sumOfSquareAudioSamples += inputAudioBufferChannelData[i] * inputAudioBufferChannelData[i];
        }
        const rootMeanSquareVolume = Math.sqrt(sumOfSquareAudioSamples / inputAudioBufferChannelData.length);
        const normalizedVolumeLevel = Math.min(1.0, rootMeanSquareVolume * 5);
        callbacks.onAudioLevelChanged(normalizedVolumeLevel);

        // Convert Float32 audio samples to 16-bit PCM (PCM16 Mono)
        const pcm16Int16ArrayBuffer = new Int16Array(inputAudioBufferChannelData.length);
        for (let index = 0; index < inputAudioBufferChannelData.length; index++) {
          const clampedSampleValue = Math.max(-1, Math.min(1, inputAudioBufferChannelData[index]));
          pcm16Int16ArrayBuffer[index] = clampedSampleValue < 0
            ? clampedSampleValue * 0x8000
            : clampedSampleValue * 0x7FFF;
        }

        // Send binary PCM16 audio packet to AssemblyAI WebSocket
        this.webSocketInstance.send(pcm16Int16ArrayBuffer.buffer);
      };

      audioSourceNode.connect(this.audioWorkletNodeInstance);
      this.audioWorkletNodeInstance.connect(this.audioContextInstance.destination);
    } catch (error) {
      console.error('[AssemblyAI] Microphone access failed:', error);
      callbacks.onErrorOccurred('Microphone access denied or unavailable');
    }
  }

  public async stopStreamingDictationSession(): Promise<string> {
    this.isSessionActive = false;

    if (this.mediaStreamInstance) {
      this.mediaStreamInstance.getTracks().forEach((track) => track.stop());
      this.mediaStreamInstance = null;
    }

    if (this.audioWorkletNodeInstance) {
      this.audioWorkletNodeInstance.disconnect();
      this.audioWorkletNodeInstance = null;
    }

    if (this.audioContextInstance) {
      await this.audioContextInstance.close();
      this.audioContextInstance = null;
    }

    if (this.webSocketInstance && this.webSocketInstance.readyState === WebSocket.OPEN) {
      // Send termination frame payload to AssemblyAI
      this.webSocketInstance.send(JSON.stringify({ terminate_session: true }));
      this.webSocketInstance.close();
      this.webSocketInstance = null;
    }

    return this.accumulatedFinalTranscriptText.trim();
  }
}
