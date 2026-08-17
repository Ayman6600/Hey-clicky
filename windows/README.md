# Clicky for Windows

This directory contains the **native Windows companion app** for Clicky, built with **Tauri v2**, **Rust**, **React 18**, and **TypeScript**.

## Features

- **System Tray Companion**: Lives in the Windows system tray with a dark glassmorphism floating control panel.
- **Global Push-To-Talk**: Press and hold `Ctrl + Alt` to capture microphone voice input and send active display screenshot to Claude.
- **AssemblyAI Real-Time STT**: Streams 16kHz PCM16 audio over WebSockets using short-lived tokens from the Cloudflare Worker proxy.
- **Claude Vision & SSE Streaming**: Sends screenshot + voice transcript to Anthropic Claude 3.7 Sonnet / Opus via `POST /chat` on the Cloudflare Worker proxy.
- **ElevenLabs TTS**: Synthesizes response speech audio via `POST /tts` on the Worker proxy.
- **Transparent Cursor Companion & Element Pointing**: Renders glowing blue companion cursor, audio waveform visualizer, text bubble, and Bezier curve pointing animations on a transparent click-through overlay spanning all monitors.

## Prerequisites

- **Windows 10 / 11**
- **Node.js 18+** & `npm`
- **Rust Toolchain**: `rustup` with `x86_64-pc-windows-msvc` target
- **Visual Studio 2022** with "Desktop development with C++" workload installed (for Tauri v2 Windows compilation)

## Setup & Running Locally

1. Install Node.js dependencies:
   ```bash
   cd windows
   npm install
   ```

2. Run in development mode (starts Vite + Tauri dev window):
   ```bash
   npm run tauri dev
   ```

3. Typecheck & Build production bundle:
   ```bash
   npm run typecheck
   npm run build
   ```

4. Build standalone Windows executable (`.msi` and `.exe` installers):
   ```bash
   npm run tauri build
   ```

Output installers will be saved in `windows/src-tauri/target/release/bundle/msi/` and `nsis/`.
