/**
 * Claude Vision & Streaming API Client for Clicky Windows
 * Communicates with Anthropic Claude via the Cloudflare Worker proxy (`POST /chat`).
 */

import { getActiveWorkerProxyUrl } from './workerProxy';
import { ConversationChatMessage, AIModelSelection } from '../types';

export interface SendMessageOptions {
  userTranscriptText: string;
  screenSnapshotBase64ImageData?: string;
  selectedAiModel: AIModelSelection;
  previousConversationHistory: ConversationChatMessage[];
  onStreamingDeltaTextReceived: (accumulatedResponseText: string) => void;
  onPointTagDetected: (xCoordinate: number, yCoordinate: number, targetLabel: string, screenIdentifier: string) => void;
}

export async function sendChatMessageToClaude({
  userTranscriptText,
  screenSnapshotBase64ImageData,
  selectedAiModel,
  previousConversationHistory,
  onStreamingDeltaTextReceived,
  onPointTagDetected,
}: SendMessageOptions): Promise<string> {
  const activeWorkerUrl = getActiveWorkerProxyUrl();
  const chatEndpointUrl = `${activeWorkerUrl}/chat`;

  // Map internal model selection to Anthropic model API string
  let anthropicModelName = 'claude-3-7-sonnet-20250219';
  if (selectedAiModel === 'claude-3-opus') {
    anthropicModelName = 'claude-3-opus-20240229';
  } else if (selectedAiModel === 'claude-3-5-sonnet') {
    anthropicModelName = 'claude-3-5-sonnet-20241022';
  }

  // System prompt establishing Clicky persona and cursor pointing capabilities
  const systemInstructionPrompt = `You are Clicky, a friendly, concise, and smart AI tutor and companion sitting next to the user's cursor on Windows.
Keep responses short, conversational, and direct (1-3 sentences max unless explaining a complex step).

IMPORTANT - UI POINTING CAPABILITY:
When helping the user, if you refer to a specific UI button, element, or region on their screen, embed a pointing tag in your response format:
[POINT:x,y:label:screenN]
Where:
- x, y are screen coordinates (in percentage 0-100 or screen pixel coordinates)
- label is a short description of the element
- screenN is the screen identifier (e.g. screen1, screen2)

Example: "To mute your microphone, click here [POINT:850,1020:Mute Button:screen1]."`;

  // Format message payload for Anthropic Messages API
  const formattedMessagesPayload: Array<{
    role: 'user' | 'assistant';
    content: Array<{ type: string; text?: string; source?: { type: string; media_type: string; data: string } }>;
  }> = [];

  // Add past conversation context
  for (const pastMessage of previousConversationHistory) {
    formattedMessagesPayload.push({
      role: pastMessage.messageRole,
      content: [{ type: 'text', text: pastMessage.textContent }],
    });
  }

  // Build current user input content array (text + optional screen capture)
  const currentUserMessageContent: Array<any> = [
    { type: 'text', text: userTranscriptText }
  ];

  if (screenSnapshotBase64ImageData && screenSnapshotBase64ImageData.length > 0) {
    currentUserMessageContent.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/jpeg',
        data: screenSnapshotBase64ImageData,
      },
    });
  }

  formattedMessagesPayload.push({
    role: 'user',
    content: currentUserMessageContent,
  });

  const requestBodyPayload = {
    model: anthropicModelName,
    max_tokens: 1024,
    system: systemInstructionPrompt,
    stream: true,
    messages: formattedMessagesPayload,
  };

  const response = await fetch(chatEndpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBodyPayload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorText}`);
  }

  if (!response.body) {
    throw new Error('ReadableStream not supported by browser environment.');
  }

  const streamReader = response.body.getReader();
  const textDecoder = new TextDecoder('utf-8');
  let accumulatedResponseText = '';
  let pendingBufferString = '';

  while (true) {
    const { done, value } = await streamReader.read();
    if (done) break;

    pendingBufferString += textDecoder.decode(value, { stream: true });
    const lineSplitArray = pendingBufferString.split('\n');
    pendingBufferString = lineSplitArray.pop() || '';

    for (const currentLine of lineSplitArray) {
      const trimmedLine = currentLine.trim();
      if (trimmedLine.startsWith('data: ')) {
        const jsonStringData = trimmedLine.slice(6);
        if (jsonStringData === '[DONE]') continue;

        try {
          const parsedEventData = JSON.parse(jsonStringData);
          if (
            parsedEventData.type === 'content_block_delta' &&
            parsedEventData.delta &&
            parsedEventData.delta.text
          ) {
            const newTextChunk = parsedEventData.delta.text;
            accumulatedResponseText += newTextChunk;
            onStreamingDeltaTextReceived(accumulatedResponseText);

            // Check for pointing tag in response
            const pointTagMatchResult = accumulatedResponseText.match(/\[POINT:(\d+),(\d+):([^:]+):?([^\]]*)\]/);
            if (pointTagMatchResult) {
              const xCoord = parseInt(pointTagMatchResult[1], 10);
              const yCoord = parseInt(pointTagMatchResult[2], 10);
              const targetLabel = pointTagMatchResult[3];
              const screenId = pointTagMatchResult[4] || 'screen1';
              onPointTagDetected(xCoord, yCoord, targetLabel, screenId);
            }
          }
        } catch (error) {
          // Skip unparseable SSE lines
        }
      }
    }
  }

  return accumulatedResponseText;
}
