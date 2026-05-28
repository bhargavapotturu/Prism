# Prism — AI-Powered YouTube Q&A Chrome Extension

Ask questions about any YouTube video and get instant answers with timestamps. Prism uses Google's Gemini AI to understand video transcripts and provide cited, interactive responses.

## Features

- **Timestamp Citations + Click-to-Seek** — Every answer includes `[mm:ss]` timestamps that jump the video to that moment when clicked. Never scrub the timeline again.
- **Multimodal Frame Capture** — Click a camera button to capture the current video frame and ask visual questions ("What's happening on screen?"). Answers describe what's visible.
- **Spoiler-Safe Mode** — Toggle a switch to restrict the AI's context to only the part of the video you've watched so far. Stay safe from spoilers.
- **Auto-Suggested Questions + Quiz Mode** — On video load, see smart starter questions as clickable chips. Use "Quiz me" to generate a 5-question comprehension quiz with interactive reveal and citations.

## Install

### From Source (Unpacked Development Extension)

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/bhargavapotturu/prism.git
   cd prism
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build the extension:**
   ```bash
   npm run build
   ```
   This generates a `dist/` folder with the compiled extension.

4. **Load into Chrome:**
   - Open `chrome://extensions` in your browser
   - Toggle **"Developer mode"** (top-right corner)
   - Click **"Load unpacked"**
   - Select the `dist/` folder
   - Prism now appears in your extensions list

5. **Verify:**
   - Navigate to any `youtube.com/watch` page
   - You should see the **"Ask Prism"** vertical tab on the right side
   - If you don't see it, refresh the page or check `chrome://extensions` that Prism is enabled

## Get a Gemini API Key

Prism requires a free Google Gemini API key to function. Here's how to get one:

1. Visit **[Google AI Studio](https://aistudio.google.com/apikey)** (opens in a new tab)
2. Click **"Create API Key"** (you may need to sign in with a Google account)
3. Copy the generated key (starts with `AIza…`)
4. In Chrome, go to **Extensions → Prism → Options**
5. Paste the key into the **"Gemini API Key"** field
6. Click **"Save"**
7. Click **"Test connection"** to verify the key works
8. If you see a green ✓, you're ready to go

**Free tier limits:** Gemini free tier allows ~60 requests per minute. Excessive questions within a minute may trigger a rate-limit error; wait a moment and try again.

## Usage

1. **Open any YouTube video** (`youtube.com/watch?v=…`)
2. **Click the "Ask Prism" tab** on the right side of the page to expand the sidebar
3. **Ask a question** using a suggested chip or by typing your own
4. **Watch the answer stream back** with timestamps highlighted in blue
5. **Click any `[mm:ss]` timestamp** to jump the video to that moment
6. **Use the camera icon** to capture a frame and ask visual questions
7. **Toggle "Spoiler-safe"** to restrict answers to your current playhead position
8. **Click "Quiz me"** for a comprehension quiz with citations

**Tips:**
- Chat history is saved per-video in your browser. Close and reopen Prism on the same video to restore your conversation.
- Suggested questions are generated once per video load; wait a few seconds for them to appear.
- For best results, use videos with captions. Videos without captions fall back to title, channel, and description metadata.

## Limitations

- **YouTube only** — Prism works exclusively on YouTube watch pages
- **Chrome desktop only** — Mobile Chrome does not support unpacked extensions
- **Captions required (mostly)** — Videos without captions are answered using title, description, and channel metadata (less detailed)
- **No multimodal fallback** — If Gemini doesn't support multimodal requests at the time of use, frame capture answers may be degraded
- **API key stored locally** — Your Gemini API key is saved in `chrome.storage.sync` (your Chrome sync account) and never sent anywhere except to Google's Gemini API. The extension has no backend server.
- **Rate limits apply** — Google Gemini free tier limits requests to ~60/min; paid tier quotas differ
- **Manifest V3 only** — This extension uses Chrome's latest extension standard; older Chrome versions may not support it

## Tech Stack

- **TypeScript** — Strict type safety across all code
- **Vite + @crxjs/vite-plugin** — Fast builds, Manifest V3 bundling
- **React + Tailwind CSS v4** — Responsive sidebar UI, scoped to shadow DOM
- **@google/generative-ai SDK** — Gemini API client with streaming and context caching
- **vitest** — Unit tests for transcripts, prompts, and LLM logic
- **@vitejs/plugin-react** — JSX support

## Development

### Available Scripts

```bash
npm run dev       # Start dev server with hot reload (watch mode)
npm run build     # Build for production (output: dist/)
npm run typecheck # Run TypeScript type checker
npm run test      # Run unit tests (vitest)
npm test -- --run # Run tests once (CI mode)
```

### Project Structure

```
src/
  background/       # Service worker, message router, LLM integration
  content/          # Content script, YouTube DOM injection, React mount
  sidebar/          # Sidebar UI components (React)
  options/          # Options page (API key settings)
  transcript/       # YouTube transcript fetching and utilities
  llm/              # Gemini client, prompt templates, streaming
  shared/           # Shared types, message schema, utilities
tests/              # Unit tests (vitest)
docs/               # Documentation (test plan, demo script)
vite.config.ts      # Vite + crxjs config
```

### Extending Prism

The **`LLMClient` interface** (`src/llm/types.ts`) is pluggable. To swap Gemini for another LLM (OpenAI, Claude, etc.):
1. Create a new file (e.g., `src/llm/openai.ts`) implementing the `LLMClient` interface
2. Update `src/background/router.ts` to instantiate the new client
3. No UI or message-schema changes required

## Manual Testing

See `docs/test-plan.md` for a comprehensive QA checklist covering:
- Build and load verification
- Happy path (short video, streaming, seek)
- Long videos and spoiler-safe mode
- No-captions fallback
- SPA navigation
- API key validation
- Rate-limit handling
- Frame capture
- Quiz mode
- Per-video persistence
- Collapse/expand
- And more...

For a demo walkthrough of all features, see `docs/demo-script.md` (90-second video script).

## License

MIT. See LICENSE file (to be added to the repository).

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Write or update tests for your changes
4. Ensure `npm run typecheck` and `npm test` pass
5. Submit a pull request

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Extension doesn't appear on youtube.com | Refresh the page. Check `chrome://extensions` that Prism is enabled. |
| "API key not configured" error | Go to **Extensions → Prism → Options**, paste your key, save, and test. |
| "API key invalid" error | Verify your key at [AI Studio](https://aistudio.google.com/apikey). Make sure it's not expired. |
| Suggested questions don't appear | Wait 3–5 seconds after page load. The LLM generates them asynchronously. |
| Video doesn't seek to timestamp | Some YouTube videos (e.g., live streams) may not allow seeking. Try another video. |
| Rate-limit error (429) | You've asked too many questions in 1 minute. Wait 30–60 seconds and try again. |
| Frame capture button not visible | Ensure the sidebar is fully expanded (~380px wide). The camera icon is in the input area. |

## Support & Feedback

Found a bug? Have a feature request? Please [open an issue](https://github.com/yourusername/prism/issues) on GitHub.

---

**Built with ❤️ using Gemini AI, Vite, React, and TypeScript.**
