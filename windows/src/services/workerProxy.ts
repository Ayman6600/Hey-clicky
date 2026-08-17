/**
 * Cloudflare Worker Proxy Config & Helpers for Clicky Windows
 * All requests to Anthropic Claude, AssemblyAI, and ElevenLabs go through the Worker proxy.
 */

export const DEFAULT_CLOUDFLARE_WORKER_PROXY_URL = 'https://clicky-proxy.farza.workers.dev';

export function getActiveWorkerProxyUrl(): string {
  // Can be configured via environment variable or default fallback
  const environmentWorkerUrl = import.meta.env.VITE_CLOUDFLARE_WORKER_PROXY_URL;
  if (environmentWorkerUrl && environmentWorkerUrl.trim().length > 0) {
    return environmentWorkerUrl.trim();
  }
  return DEFAULT_CLOUDFLARE_WORKER_PROXY_URL;
}
