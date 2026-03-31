# AlphaMetricX AI Playground

A production-ready Claude AI chat playground with **voice recognition**, streaming responses, conversation history, and model configuration.

## Features

- 🎤 **Voice input** — click the mic, speak, message sends automatically
- ⌨️ **Text input** — type with Shift+Enter for new lines, Enter to send
- 🌊 **Streaming responses** — see Claude's reply appear in real time
- 💬 **Conversation history** — saved to localStorage, survives page refresh
- ⚙️ **Model settings** — switch models, adjust max tokens, edit system prompt
- 📥 **Export** — download any conversation as a .txt file
- 🔑 **Runtime API key** — enter key via UI banner (no redeploy needed)
- 📱 **Responsive** — works on mobile, tablet, desktop

## Quick Start (Local Dev)

```bash
npm install
cp .env.example .env.local
# Edit .env.local and set VITE_ANTHROPIC_API_KEY=sk-ant-...
npm run dev
# Open http://localhost:5173
```

## Deploy to AWS Amplify

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "feat: AlphaMetricX Playground"
git remote add origin https://github.com/YOUR_ORG/amx-playground.git
git push -u origin main
```

### 2. Connect to Amplify

1. Go to [AWS Amplify Console](https://console.aws.amazon.com/amplify)
2. Click **New app → Host web app**
3. Connect your GitHub repo
4. Amplify auto-detects `amplify.yml` — build settings are pre-configured

### 3. Set Environment Variables

In Amplify Console → **App settings → Environment variables**, add:

| Key | Value |
|-----|-------|
| `VITE_ANTHROPIC_API_KEY` | `sk-ant-api03-...` |
| `VITE_SYSTEM_PROMPT` | *(optional)* Custom system prompt |

### 4. Deploy

Click **Save and deploy**. Amplify will build and host your app.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_ANTHROPIC_API_KEY` | Yes (for prod) | Your Anthropic API key |
| `VITE_SYSTEM_PROMPT` | No | Override the default system prompt |

> **Note:** If `VITE_ANTHROPIC_API_KEY` is not set, users will see a banner prompting them to enter their key via the UI. The key is saved to `localStorage` on their device.

## Voice Recognition

Voice recognition uses the browser's native **Web Speech API** (no external service, no cost).

- ✅ Supported: Chrome, Edge, Safari 14.1+
- ❌ Not supported: Firefox (falls back to text-only gracefully)
- Requires microphone permission on first use
- Speaks → auto-sends when you stop talking

## Architecture

```
src/
├── components/
│   ├── MessageBubble.tsx   # Chat messages with markdown rendering
│   ├── ChatInput.tsx       # Text + voice input bar
│   ├── VoiceButton.tsx     # Mic button + wave visualizer
│   ├── Sidebar.tsx         # Conversation history sidebar
│   ├── SettingsPanel.tsx   # Model config modal
│   └── ApiKeyBanner.tsx    # API key setup banner
├── hooks/
│   └── useVoiceRecognition.ts  # Web Speech API hook
├── lib/
│   └── claude.ts           # Anthropic streaming client
├── types.ts
└── App.tsx                 # Main orchestrator
```

## Security Note

This is a **browser-direct** integration — API calls go from the user's browser to Anthropic. This is fine for internal tools and demos. For a public-facing app, proxy calls through your backend (`alphametricx` Django API) to keep the key server-side.
